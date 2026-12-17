using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Komorebi.Api.Accounts;
using Komorebi.Application.Accounts;
using Komorebi.Infrastructure.Accounts;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Npgsql;
using Xunit;
using Password = BCrypt.Net.BCrypt;

namespace Komorebi.Tests.Accounts;

public sealed class Bf01HttpSecurityTests
{
    private static (string AppCs, string AdminCs) GetConnectionStrings()
    {
        var config = new ConfigurationBuilder()
            .AddUserSecrets(typeof(AccountController).Assembly, optional: true)
            .Build();
        var appCs = Environment.GetEnvironmentVariable("KOMOREBI_TEST_DB") ?? config.GetConnectionString("Komorebi");
        var adminCs = Environment.GetEnvironmentVariable("KOMOREBI_TEST_ADMIN_DB") ?? config.GetConnectionString("KomorebiAdmin") ?? appCs;
        Assert.False(string.IsNullOrWhiteSpace(appCs), "ConnectionStrings:Komorebi phải được cấu hình.");
        return (appCs!, adminCs!);
    }

    private static WebApplicationFactory<Program> CreateFactory(string avatarRoot, Dictionary<string, string?>? extra = null)
    {
        var (appCs, adminCs) = GetConnectionStrings();
        return new WebApplicationFactory<Program>().WithWebHostBuilder(builder =>
        {
            builder.ConfigureAppConfiguration((_, cfg) =>
            {
                var settings = new Dictionary<string, string?>
                {
                    ["ConnectionStrings:Komorebi"] = appCs,
                    ["ConnectionStrings:KomorebiAdmin"] = adminCs,
                    ["Storage:AvatarRoot"] = avatarRoot,
                    ["Accounts:RequireEmailVerification"] = "false",
                };
                if (extra is not null)
                {
                    foreach (var kv in extra) settings[kv.Key] = kv.Value;
                }
                cfg.AddInMemoryCollection(settings);
            });
            builder.ConfigureTestServices(services =>
            {
                // Minimal hosting can read the connection string before the test configuration is applied.
                services.RemoveAll<NpgsqlDataSource>();
                services.AddSingleton(_ => NpgsqlDataSource.Create(appCs));
                services.RemoveAll<IPasswordResetStore>();
                services.AddScoped<IPasswordResetStore, PostgresPasswordResetStore>();
            });
        });
    }

    private static HttpRequestMessage Req(HttpMethod method, string url, object? jsonBody = null, bool withCsrf = true)
    {
        var msg = new HttpRequestMessage(method, url);
        if (withCsrf) msg.Headers.Add("X-Komorebi-Request", "1");
        if (jsonBody is not null) msg.Content = JsonContent.Create(jsonBody);
        return msg;
    }

    private static string UniqueEmail(string tag) =>
        $"http-{tag}-{Guid.NewGuid():N}@komorebi-test.invalid";

    private static async Task CleanupAsync(params string[] emails)
    {
        var (_, adminCs) = GetConnectionStrings();
        var normalized = emails.Select(e => e.ToLowerInvariant()).ToArray();
        await using var ds = NpgsqlDataSource.Create(adminCs);
        await using var db = await ds.OpenConnectionAsync();
        await using (var delAudit = new NpgsqlCommand("""
            DELETE FROM public.audit_log
            WHERE actor_id IN (SELECT user_id FROM public.user_account WHERE lower(email) = ANY(@emails))
               OR target_user_id IN (SELECT user_id FROM public.user_account WHERE lower(email) = ANY(@emails))
            """, db))
        {
            delAudit.Parameters.AddWithValue("emails", normalized);
            await delAudit.ExecuteNonQueryAsync();
        }
        await using (var delUsers = new NpgsqlCommand("DELETE FROM public.user_account WHERE lower(email) = ANY(@emails)", db))
        {
            delUsers.Parameters.AddWithValue("emails", normalized);
            await delUsers.ExecuteNonQueryAsync();
        }
    }

    [Fact]
    public async Task CsrfOriginAndUnauthenticatedGuardsCoverAllProtectedEndpoints()
    {
        var avatarRoot = Path.Combine(Path.GetTempPath(), "komorebi-http-sec-" + Guid.NewGuid().ToString("N"));
        try
        {
            await using var factory = CreateFactory(avatarRoot);
            using var client = factory.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = false });

            // TC-BF01-07: Missing X-Komorebi-Request header -> 400 INVALID_REQUEST_ORIGIN with ARCH-01 envelope
            foreach (var (method, path) in new[]
            {
                (HttpMethod.Post, "/api/v1/accounts"),
                (HttpMethod.Post, "/api/v1/auth/session"),
                (HttpMethod.Delete, "/api/v1/auth/session"),
                (HttpMethod.Patch, "/api/v1/account/me"),
                (HttpMethod.Delete, "/api/v1/account/me"),
                (HttpMethod.Patch, "/api/v1/notifications"),
            })
            {
                using var res = await client.SendAsync(Req(method, path, new { }, withCsrf: false));
                Assert.Equal(HttpStatusCode.BadRequest, res.StatusCode);
                using var doc = JsonDocument.Parse(await res.Content.ReadAsStringAsync());
                Assert.Equal("INVALID_REQUEST_ORIGIN", doc.RootElement.GetProperty("error_code").GetString());
                Assert.False(string.IsNullOrWhiteSpace(doc.RootElement.GetProperty("request_id").GetString()));
            }

            // TC-BF01-08: Sec-Fetch-Site: cross-site blocked even with X-Komorebi-Request: 1
            using (var cross = Req(HttpMethod.Post, "/api/v1/auth/session", new { email = "a@b.com", password = "Password1" }))
            {
                cross.Headers.Add("Sec-Fetch-Site", "cross-site");
                using var res = await client.SendAsync(cross);
                Assert.Equal(HttpStatusCode.BadRequest, res.StatusCode);
            }

            // TC-BF01-09: Unauthenticated calls to every protected BF-01 endpoint -> 401 AUTHENTICATION_REQUIRED
            foreach (var (method, path) in new[]
            {
                (HttpMethod.Get, "/api/v1/account/me"),
                (HttpMethod.Patch, "/api/v1/account/me"),
                (HttpMethod.Delete, "/api/v1/account/me"),
                (HttpMethod.Post, "/api/v1/account/me/avatar"),
                (HttpMethod.Get, "/api/v1/notifications"),
                (HttpMethod.Patch, "/api/v1/notifications"),
                (HttpMethod.Get, "/api/v1/admin/dashboard"),
                (HttpMethod.Get, "/api/v1/admin/accounts"),
                (HttpMethod.Post, "/api/v1/admin/accounts"),
                (HttpMethod.Patch, "/api/v1/admin/accounts/1"),
                (HttpMethod.Get, "/api/v1/admin/audit-logs"),
                (HttpMethod.Get, "/api/v1/admin/teacher-applications"),
                (HttpMethod.Patch, "/api/v1/admin/teacher-applications/1"),
            })
            {
                using var req = path.EndsWith("/avatar", StringComparison.Ordinal)
                    ? new HttpRequestMessage(method, path) { Headers = { { "X-Komorebi-Request", "1" } }, Content = new MultipartFormDataContent() }
                    : Req(method, path, method == HttpMethod.Get ? null : new { });
                using var res = await client.SendAsync(req);
                Assert.Equal(HttpStatusCode.Unauthorized, res.StatusCode);
                using var doc = JsonDocument.Parse(await res.Content.ReadAsStringAsync());
                Assert.Equal("AUTHENTICATION_REQUIRED", doc.RootElement.GetProperty("error_code").GetString());
            }
        }
        finally
        {
            if (Directory.Exists(avatarRoot)) Directory.Delete(avatarRoot, recursive: true);
        }
    }

    [Fact]
    public async Task RbacCookieFlagsMassAssignmentAvatarStaticAndSessionRevocationWorkEndToEnd()
    {
        var avatarRoot = Path.Combine(Path.GetTempPath(), "komorebi-http-rbac-" + Guid.NewGuid().ToString("N"));
        var learnerEmail = UniqueEmail("learner");
        var adminEmail = UniqueEmail("admin");
        var cmEmail = UniqueEmail("cm");
        try
        {
            var (appCs, _) = GetConnectionStrings();
            await using (var ds = NpgsqlDataSource.Create(appCs))
            await using (var db = await ds.OpenConnectionAsync())
            await using (var ins = new NpgsqlCommand("""
                INSERT INTO public.user_account(account_type, email, full_name, password_hash, email_verified)
                VALUES ('ADMIN', @email, 'HTTP Admin', @hash, true)
                """, db))
            {
                ins.Parameters.AddWithValue("email", adminEmail);
                ins.Parameters.AddWithValue("hash", Password.HashPassword("AdminPass123", 11));
                await ins.ExecuteNonQueryAsync();
            }

            await using var factory = CreateFactory(avatarRoot);
            using var learnerClient = factory.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = true });
            using var adminClient = factory.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = true });
            using var cmClient = factory.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = true });

            // Register & Login Learner; verify Set-Cookie flags (TC-BF01-14)
            using (var reg = await learnerClient.SendAsync(Req(HttpMethod.Post, "/api/v1/accounts",
                new { full_name = "HTTP Learner", email = learnerEmail, password = "Password123" })))
                Assert.Equal(HttpStatusCode.Created, reg.StatusCode);

            using (var loginRes = await learnerClient.SendAsync(Req(HttpMethod.Post, "/api/v1/auth/session",
                new { email = learnerEmail, password = "Password123" })))
            {
                Assert.Equal(HttpStatusCode.OK, loginRes.StatusCode);
                var cookieHeader = string.Join(";", loginRes.Headers.GetValues("Set-Cookie")).ToLowerInvariant();
                Assert.Contains("komorebi_session=", cookieHeader);
                Assert.Contains("httponly", cookieHeader);
                Assert.Contains("samesite=strict", cookieHeader);
            }

            // TC-BF01-10: Learner blocked with 403 FORBIDDEN on all 7 Admin endpoints
            foreach (var (method, path) in new[]
            {
                (HttpMethod.Get, "/api/v1/admin/dashboard"),
                (HttpMethod.Get, "/api/v1/admin/accounts"),
                (HttpMethod.Post, "/api/v1/admin/accounts"),
                (HttpMethod.Patch, "/api/v1/admin/accounts/1"),
                (HttpMethod.Get, "/api/v1/admin/audit-logs"),
                (HttpMethod.Get, "/api/v1/admin/teacher-applications"),
                (HttpMethod.Patch, "/api/v1/admin/teacher-applications/1"),
            })
            {
                using var res = await learnerClient.SendAsync(Req(method, path, method == HttpMethod.Get ? null : new { }));
                Assert.Equal(HttpStatusCode.Forbidden, res.StatusCode);
            }

            // TC-BF01-12 & TC-BF01-26: Mass Assignment & Study Settings boundaries
            using (var mass = await learnerClient.SendAsync(Req(HttpMethod.Patch, "/api/v1/account/me", new { role = "ADMIN" })))
                Assert.Equal(HttpStatusCode.BadRequest, mass.StatusCode);
            using (var empty = await learnerClient.SendAsync(Req(HttpMethod.Patch, "/api/v1/account/me", new { })))
                Assert.Equal(HttpStatusCode.BadRequest, empty.StatusCode);
            using (var okGoal1 = await learnerClient.SendAsync(Req(HttpMethod.Patch, "/api/v1/account/me", new { daily_goal = 1 })))
                Assert.Equal(HttpStatusCode.OK, okGoal1.StatusCode);
            using (var okGoal20 = await learnerClient.SendAsync(Req(HttpMethod.Patch, "/api/v1/account/me", new { daily_goal = 20 })))
                Assert.Equal(HttpStatusCode.OK, okGoal20.StatusCode);
            using (var badGoal0 = await learnerClient.SendAsync(Req(HttpMethod.Patch, "/api/v1/account/me", new { daily_goal = 0 })))
                Assert.Equal(HttpStatusCode.BadRequest, badGoal0.StatusCode);
            using (var badGoal21 = await learnerClient.SendAsync(Req(HttpMethod.Patch, "/api/v1/account/me", new { daily_goal = 21 })))
                Assert.Equal(HttpStatusCode.BadRequest, badGoal21.StatusCode);

            // TC-BF01-47 & TC-BF01-27: Upload real PNG -> GET /avatars/... -> overwrite deletes old file -> clear deletes 2nd file
            byte[] pngBytes =
            [
                0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,
                0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52,
            ];
            async Task<string> UploadPngAsync()
            {
                using var form = new MultipartFormDataContent();
                var fileContent = new ByteArrayContent(pngBytes);
                fileContent.Headers.ContentType = new MediaTypeHeaderValue("image/png");
                form.Add(fileContent, "file", "avatar.png");
                using var req = new HttpRequestMessage(HttpMethod.Post, "/api/v1/account/me/avatar") { Content = form };
                req.Headers.Add("X-Komorebi-Request", "1");
                using var res = await learnerClient.SendAsync(req);
                Assert.Equal(HttpStatusCode.OK, res.StatusCode);
                using var doc = JsonDocument.Parse(await res.Content.ReadAsStringAsync());
                return doc.RootElement.GetProperty("avatar_url").GetString()!;
            }

            var url1 = await UploadPngAsync();
            using (var fetch1 = await learnerClient.GetAsync(url1))
            {
                Assert.Equal(HttpStatusCode.OK, fetch1.StatusCode);
                Assert.Equal("image/png", fetch1.Content.Headers.ContentType?.MediaType);
                Assert.Equal(pngBytes, await fetch1.Content.ReadAsByteArrayAsync());
            }

            var url2 = await UploadPngAsync();
            Assert.NotEqual(url1, url2);
            using (var oldFetch = await learnerClient.GetAsync(url1))
                Assert.Equal(HttpStatusCode.NotFound, oldFetch.StatusCode);

            using (var clearRes = await learnerClient.SendAsync(new HttpRequestMessage(HttpMethod.Patch, "/api/v1/account/me")
            {
                Headers = { { "X-Komorebi-Request", "1" } },
                Content = new StringContent("{\"avatar_key\":null}", System.Text.Encoding.UTF8, "application/json"),
            }))
                Assert.Equal(HttpStatusCode.OK, clearRes.StatusCode);
            using (var clearedFetch = await learnerClient.GetAsync(url2))
                Assert.Equal(HttpStatusCode.NotFound, clearedFetch.StatusCode);

            // Admin login: TC-BF01-13 (staff blocked from study settings & self soft-delete) + TC-BF01-11 (CM must_change_password)
            using (var admLogin = await adminClient.SendAsync(Req(HttpMethod.Post, "/api/v1/auth/session",
                new { email = adminEmail, password = "AdminPass123" })))
                Assert.Equal(HttpStatusCode.OK, admLogin.StatusCode);

            using (var staffStudy = await adminClient.SendAsync(Req(HttpMethod.Patch, "/api/v1/account/me", new { daily_goal = 5 })))
                Assert.Equal(HttpStatusCode.Forbidden, staffStudy.StatusCode);
            using (var staffDel = await adminClient.SendAsync(Req(HttpMethod.Delete, "/api/v1/account/me")))
                Assert.Equal(HttpStatusCode.Forbidden, staffDel.StatusCode);

            // Admin creates CM (must_change_password = true)
            string cmId;
            using (var createCm = await adminClient.SendAsync(Req(HttpMethod.Post, "/api/v1/admin/accounts", new
            {
                full_name = "HTTP CM", email = cmEmail, account_type = "CONTENT_MANAGER", temporary_password = "TempPass123",
            })))
            {
                Assert.Equal(HttpStatusCode.Created, createCm.StatusCode);
                using var doc = JsonDocument.Parse(await createCm.Content.ReadAsStringAsync());
                cmId = doc.RootElement.GetProperty("user_id").GetString()!;
            }

            // TC-BF01-11: CM with must_change_password=true blocked from profile edits & notifications until changing password
            using (var cmLogin = await cmClient.SendAsync(Req(HttpMethod.Post, "/api/v1/auth/session",
                new { email = cmEmail, password = "TempPass123" })))
                Assert.Equal(HttpStatusCode.OK, cmLogin.StatusCode);

            using (var blockedNotif = await cmClient.SendAsync(Req(HttpMethod.Get, "/api/v1/notifications")))
                Assert.Equal(HttpStatusCode.Forbidden, blockedNotif.StatusCode);
            using (var blockedName = await cmClient.SendAsync(Req(HttpMethod.Patch, "/api/v1/account/me", new { full_name = "New Name" })))
                Assert.Equal(HttpStatusCode.Forbidden, blockedName.StatusCode);

            using (var changePw = await cmClient.SendAsync(Req(HttpMethod.Patch, "/api/v1/account/me",
                new { current_password = "TempPass123", new_password = "ReadyPass123" })))
                Assert.Equal(HttpStatusCode.OK, changePw.StatusCode);

            using (var readyNotif = await cmClient.SendAsync(Req(HttpMethod.Get, "/api/v1/notifications")))
                Assert.Equal(HttpStatusCode.OK, readyNotif.StatusCode);

            // TC-BF01-15: Admin deactivates CM -> CM's existing session cookie is immediately rejected with 401
            using (var deact = await adminClient.SendAsync(Req(HttpMethod.Patch, $"/api/v1/admin/accounts/{cmId}",
                new { status = "INACTIVE", reason = "Thu hồi quyền kiểm thử" })))
                Assert.Equal(HttpStatusCode.OK, deact.StatusCode);

            using (var revoked = await cmClient.SendAsync(Req(HttpMethod.Get, "/api/v1/account/me")))
                Assert.Equal(HttpStatusCode.Unauthorized, revoked.StatusCode);
        }
        finally
        {
            await CleanupAsync(learnerEmail, adminEmail, cmEmail);
            if (Directory.Exists(avatarRoot)) Directory.Delete(avatarRoot, recursive: true);
        }
    }

    [Fact]
    public async Task PasswordResetAntiEnumeration503AndLoginRateLimit429Work()
    {
        var avatarRoot = Path.Combine(Path.GetTempPath(), "komorebi-http-rl-" + Guid.NewGuid().ToString("N"));
        var email = UniqueEmail("otp");
        try
        {
            // TC-BF01-46(a): Missing Pepper -> 503 PASSWORD_RESET_UNAVAILABLE
            await using (var noSmtpFactory = CreateFactory(avatarRoot, new Dictionary<string, string?>
            {
                ["PasswordReset:Pepper"] = "",
                ["PasswordReset:SmtpHost"] = "",
            }))
            {
                using var c = noSmtpFactory.CreateClient();
                using var res = await c.SendAsync(Req(HttpMethod.Post, "/api/v1/auth/password-reset", new { email }));
                Assert.Equal(HttpStatusCode.ServiceUnavailable, res.StatusCode);
            }

            // TC-BF01-46(b) & TC-BF01-16: Anti-enumeration 202 + Login Rate Limit 429 after 30 requests
            await using var factory = CreateFactory(avatarRoot, new Dictionary<string, string?>
            {
                ["PasswordReset:Pepper"] = new string('P', 64),
                ["PasswordReset:SmtpHost"] = "127.0.0.1",
                ["PasswordReset:SmtpPort"] = "1",
                ["PasswordReset:SmtpTls"] = "false",
                ["PasswordReset:From"] = "noreply@komorebi.test",
            });
            using var client = factory.CreateClient();

            using (var reg = await client.SendAsync(Req(HttpMethod.Post, "/api/v1/accounts",
                new { full_name = "OTP User", email, password = "Password123" })))
                Assert.Equal(HttpStatusCode.Created, reg.StatusCode);

            using var r1 = await client.SendAsync(Req(HttpMethod.Post, "/api/v1/auth/password-reset", new { email }));
            using var r2 = await client.SendAsync(Req(HttpMethod.Post, "/api/v1/auth/password-reset", new { email = UniqueEmail("ghost") }));
            Assert.Equal(HttpStatusCode.Accepted, r1.StatusCode);
            Assert.Equal(HttpStatusCode.Accepted, r2.StatusCode);
            Assert.Equal(await r1.Content.ReadAsStringAsync(), await r2.Content.ReadAsStringAsync());

            // 1 request already used above on "Login" policy (/accounts); send 30 more to cross the 30/min limit
            HttpStatusCode lastStatus = HttpStatusCode.OK;
            for (var i = 0; i < 31; i++)
            {
                using var rl = await client.SendAsync(Req(HttpMethod.Post, "/api/v1/auth/session",
                    new { email = "nobody@komorebi-test.invalid", password = "WrongPassword1" }));
                lastStatus = rl.StatusCode;
                if (lastStatus == HttpStatusCode.TooManyRequests) break;
            }
            Assert.Equal(HttpStatusCode.TooManyRequests, lastStatus);
        }
        finally
        {
            await CleanupAsync(email);
            if (Directory.Exists(avatarRoot)) Directory.Delete(avatarRoot, recursive: true);
        }
    }

    [Fact]
    public async Task EmailVerificationOtpBlocksUnverifiedLoginAndUnlocksAfterValidOtp()
    {
        var avatarRoot = Path.Combine(Path.GetTempPath(), "komorebi-http-otp-" + Guid.NewGuid().ToString("N"));
        var email = UniqueEmail("verify");
        var pepper = new string('V', 64);
        try
        {
            await using var factory = CreateFactory(avatarRoot, new Dictionary<string, string?>
            {
                ["Accounts:RequireEmailVerification"] = "true",
                ["PasswordReset:Pepper"] = pepper,
                ["PasswordReset:SmtpHost"] = "127.0.0.1",
                ["PasswordReset:SmtpPort"] = "1",
                ["PasswordReset:SmtpTls"] = "false",
                ["PasswordReset:From"] = "noreply@komorebi.test",
            });
            using var client = factory.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = true });

            // 1. Register returns email_verification_required = true
            using (var reg = await client.SendAsync(Req(HttpMethod.Post, "/api/v1/accounts",
                new { full_name = "OTP Learner", email, password = "Password123" })))
            {
                Assert.Equal(HttpStatusCode.Created, reg.StatusCode);
                using var doc = JsonDocument.Parse(await reg.Content.ReadAsStringAsync());
                Assert.True(doc.RootElement.GetProperty("email_verification_required").GetBoolean());
            }

            // 2. Login before verification blocked with 403 EMAIL_NOT_VERIFIED
            using (var blocked = await client.SendAsync(Req(HttpMethod.Post, "/api/v1/auth/session",
                new { email, password = "Password123" })))
            {
                Assert.Equal(HttpStatusCode.Forbidden, blocked.StatusCode);
                using var doc = JsonDocument.Parse(await blocked.Content.ReadAsStringAsync());
                Assert.Equal("EMAIL_NOT_VERIFIED", doc.RootElement.GetProperty("error_code").GetString());
            }

            // 3. Wrong OTP returns 400 INVALID_VERIFICATION_CODE; Resend returns 202
            using (var badOtp = await client.SendAsync(Req(HttpMethod.Patch, "/api/v1/accounts",
                new { email, otp = "000000" })))
                Assert.Equal(HttpStatusCode.BadRequest, badOtp.StatusCode);

            using (var resend = await client.SendAsync(Req(HttpMethod.Patch, "/api/v1/accounts",
                new { email, resend = true })))
                Assert.Equal(HttpStatusCode.Accepted, resend.StatusCode);

            // 4. Seed known OTP "654321" hash and verify via HTTP PATCH /api/v1/accounts
            var knownHash = Convert.ToHexString(HMACSHA256.HashData(
                Encoding.UTF8.GetBytes(pepper),
                Encoding.UTF8.GetBytes("verify:" + email.ToLowerInvariant() + ":654321")));
            var (appCs, _) = GetConnectionStrings();
            await using (var ds = NpgsqlDataSource.Create(appCs))
            await using (var db = await ds.OpenConnectionAsync())
            await using (var upd = new NpgsqlCommand(
                "UPDATE public.user_account SET reset_otp_hash = @hash, reset_otp_expires_at = now() + interval '10 minutes', reset_otp_failed_count = 0 WHERE lower(email) = lower(@email)", db))
            {
                upd.Parameters.AddWithValue("hash", knownHash);
                upd.Parameters.AddWithValue("email", email);
                await upd.ExecuteNonQueryAsync();
            }

            using (var verify = await client.SendAsync(Req(HttpMethod.Patch, "/api/v1/accounts",
                new { email, otp = "654321" })))
            {
                Assert.Equal(HttpStatusCode.OK, verify.StatusCode);
                using var doc = JsonDocument.Parse(await verify.Content.ReadAsStringAsync());
                Assert.True(doc.RootElement.GetProperty("verified").GetBoolean());
            }

            // 5. Login now succeeds with email_verified = true
            using var okLogin = await client.SendAsync(Req(HttpMethod.Post, "/api/v1/auth/session",
                new { email, password = "Password123" }));
            Assert.Equal(HttpStatusCode.OK, okLogin.StatusCode);
            using var okDoc = JsonDocument.Parse(await okLogin.Content.ReadAsStringAsync());
            Assert.True(okDoc.RootElement.GetProperty("email_verified").GetBoolean());
        }
        finally
        {
            await CleanupAsync(email);
            if (Directory.Exists(avatarRoot)) Directory.Delete(avatarRoot, recursive: true);
        }
    }

    [Fact]
    public async Task PublicAccountExposesAuthMethodAndActivityTimestamps()
    {
        var avatarRoot = Path.Combine(Path.GetTempPath(), "komorebi-avatars-" + Guid.NewGuid().ToString("N"));
        var email = UniqueEmail("meta");
        using var factory = CreateFactory(avatarRoot);
        using var client = factory.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = true });

        try
        {
            using (var reg = await client.SendAsync(Req(HttpMethod.Post, "/api/v1/accounts",
                new { full_name = "Meta Learner", email, password = "Password123" })))
                Assert.Equal(HttpStatusCode.Created, reg.StatusCode);

            using (var login = await client.SendAsync(Req(HttpMethod.Post, "/api/v1/auth/session",
                new { email, password = "Password123" })))
                Assert.Equal(HttpStatusCode.OK, login.StatusCode);

            using var me = await client.SendAsync(Req(HttpMethod.Get, "/api/v1/account/me"));
            Assert.Equal(HttpStatusCode.OK, me.StatusCode);
            using var doc = JsonDocument.Parse(await me.Content.ReadAsStringAsync());
            var root = doc.RootElement;
            Assert.True(root.GetProperty("has_password").GetBoolean());
            Assert.False(root.GetProperty("has_google").GetBoolean());
            Assert.Equal(JsonValueKind.String, root.GetProperty("last_login_at").ValueKind);
            Assert.Equal(JsonValueKind.String, root.GetProperty("created_at").ValueKind);
        }
        finally
        {
            await CleanupAsync(email);
            if (Directory.Exists(avatarRoot)) Directory.Delete(avatarRoot, recursive: true);
        }
    }
}
