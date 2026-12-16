using System.Text.Json;
using Komorebi.Api.Accounts;
using Komorebi.Api.Common;
using Komorebi.Application.Accounts;
using Komorebi.Infrastructure.Accounts;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.FileProviders;
using Microsoft.Extensions.Logging.Abstractions;
using Npgsql;
using Xunit;
using Password = BCrypt.Net.BCrypt;

namespace Komorebi.Tests.Accounts;

public sealed class AccountFlowTests
{
    private static string? GetConnectionString()
    {
        var env = Environment.GetEnvironmentVariable("KOMOREBI_TEST_DB");
        if (!string.IsNullOrWhiteSpace(env))
            return env;
        var config = new ConfigurationBuilder()
            .AddUserSecrets(typeof(AccountController).Assembly, optional: true)
            .Build();
        return config.GetConnectionString("Komorebi");
    }

    private static NpgsqlDataSource RequireDataSource()
    {
        var cs = GetConnectionString();
        Assert.False(string.IsNullOrWhiteSpace(cs), "ConnectionStrings:Komorebi phải được cấu hình để chạy integration test.");
        return NpgsqlDataSource.Create(cs!);
    }

    private static string UniqueEmail(string tag) =>
        $"t003-{tag}-{Guid.NewGuid():N}@komorebi-test.invalid";

    private static async Task CleanupUsersAsync(NpgsqlDataSource ds, params string[] emails)
    {
        await using var db = await ds.OpenConnectionAsync();
        await using var cmd = new NpgsqlCommand("DELETE FROM public.user_account WHERE lower(email) = ANY(@emails)", db);
        cmd.Parameters.AddWithValue("emails", emails.Select(e => e.ToLowerInvariant()).ToArray());
        await cmd.ExecuteNonQueryAsync();
    }

    [Fact]
    public async Task CreateSessionReturns409PendingDeletionAnd403StaffGoogleAnd401InvalidToken()
    {
        var pendingAt = new DateTime(2026, 12, 10, 0, 0, 0, DateTimeKind.Utc);
        var fakeStore = new StubAccountStore(
            loginResult: new AuthResult(AuthOutcome.PendingDeletion, DeletionRequestedAt: pendingAt),
            googleResult: new AuthResult(AuthOutcome.StaffGoogleForbidden));

        var emptyConfig = new ConfigurationBuilder().Build();
        var fakeEnv = new StubHostEnvironment();
        var controller = new AccountController(fakeStore, new StubGoogleVerifier(null), new StubAvatarStorage(), emptyConfig, fakeEnv, NullLogger<AccountController>.Instance)
        {
            ControllerContext = new ControllerContext { HttpContext = new DefaultHttpContext() },
        };

        var invalidEx = await Assert.ThrowsAsync<ApiFailureException>(() =>
            controller.CreateSession(new AccountController.SessionRequest(null, null, "bad-jwt"), CancellationToken.None));
        Assert.Equal(401, invalidEx.Status);
        Assert.Equal("INVALID_GOOGLE_CREDENTIAL", invalidEx.ErrorCode);

        var pending = await controller.CreateSession(
            new AccountController.SessionRequest("user@test.com", "Password123"), CancellationToken.None);
        var obj = Assert.IsType<ObjectResult>(pending);
        Assert.Equal(409, obj.StatusCode);
        var json = JsonSerializer.Serialize(obj.Value, new JsonSerializerOptions { PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower });
        using var doc = JsonDocument.Parse(json);
        Assert.Equal("ACCOUNT_PENDING_DELETION", doc.RootElement.GetProperty("error_code").GetString());
        Assert.Equal(pendingAt, doc.RootElement.GetProperty("deletion_requested_at").GetDateTime().ToUniversalTime());

        var staffController = new AccountController(fakeStore, new StubGoogleVerifier(new GoogleIdentity("sub-1", "admin@test.com", "Admin")), new StubAvatarStorage(), emptyConfig, fakeEnv, NullLogger<AccountController>.Instance)
        {
            ControllerContext = new ControllerContext { HttpContext = new DefaultHttpContext() },
        };
        var staffEx = await Assert.ThrowsAsync<ApiFailureException>(() =>
            staffController.CreateSession(new AccountController.SessionRequest(null, null, "valid-jwt"), CancellationToken.None));
        Assert.Equal(403, staffEx.Status);
        Assert.Equal("GOOGLE_LOGIN_FORBIDDEN", staffEx.ErrorCode);
    }

    [Fact]
    public async Task LockoutAfterFiveFailuresBlocksPasswordAndGoogleUntilOtpReset()
    {
        await using var ds = RequireDataSource();
        var email = UniqueEmail("lock");
        var store = new PostgresAccountStore(ds);
        var resetStore = new PostgresPasswordResetStore(ds);
        try
        {
            Assert.True(await store.RegisterAsync(email, "Lock User", "Secret123", CancellationToken.None));

            for (var i = 0; i < 5; i++)
            {
                var failed = await store.LoginAsync(email, "Wrong1234", false, CancellationToken.None);
                Assert.Equal(AuthOutcome.InvalidCredentials, failed.Outcome);
            }

            // Correct password is still blocked during 15-minute lock
            var blockedPassword = await store.LoginAsync(email, "Secret123", false, CancellationToken.None);
            Assert.Equal(AuthOutcome.InvalidCredentials, blockedPassword.Outcome);

            // Google login is also blocked while locked
            var blockedGoogle = await store.LoginWithGoogleAsync(
                new GoogleIdentity("sub-lock-" + Guid.NewGuid().ToString("N"), email, "Lock User"), false, CancellationToken.None);
            Assert.Equal(AuthOutcome.InvalidCredentials, blockedGoogle.Outcome);

            // OTP password reset unlocks the account (T13)
            var otpHash = new string('A', 64);
            Assert.Equal(email, await resetStore.IssueCodeAsync(email, otpHash, CancellationToken.None));
            Assert.True(await resetStore.ResetPasswordAsync(email, otpHash, "NewSecret123", CancellationToken.None));

            var unlocked = await store.LoginAsync(email, "NewSecret123", false, CancellationToken.None);
            Assert.Equal(AuthOutcome.Ok, unlocked.Outcome);
            Assert.True(unlocked.Account!.EmailVerified);
        }
        finally
        {
            await CleanupUsersAsync(ds, email);
        }
    }

    [Fact]
    public async Task GoogleOAuthCreatesLogsInLinksLearnerAndForbidsStaff()
    {
        await using var ds = RequireDataSource();
        var freshEmail = UniqueEmail("gnew");
        var linkEmail = UniqueEmail("glink");
        var staffEmail = UniqueEmail("gstaff");
        var store = new PostgresAccountStore(ds);
        try
        {
            // T05: Create new Learner via Google
            var subNew = "sub-new-" + Guid.NewGuid().ToString("N");
            var created = await store.LoginWithGoogleAsync(new GoogleIdentity(subNew, freshEmail, "Google Learner"), false, CancellationToken.None);
            Assert.Equal(AuthOutcome.Ok, created.Outcome);
            Assert.Equal("LEARNER", created.Account!.Role);
            Assert.True(created.Account.EmailVerified);
            Assert.Null(created.Account.PasswordHash);
            Assert.Equal(subNew, created.Account.GoogleSub);

            // T06: Returning Google user logs in by sub
            var returning = await store.LoginWithGoogleAsync(new GoogleIdentity(subNew, freshEmail, "Google Learner"), false, CancellationToken.None);
            Assert.Equal(AuthOutcome.Ok, returning.Outcome);
            Assert.Equal(created.Account.UserId, returning.Account!.UserId);

            // T07: Link existing password Learner by email (BR-08)
            Assert.True(await store.RegisterAsync(linkEmail, "Link Learner", "Secret123", CancellationToken.None));
            var subLink = "sub-link-" + Guid.NewGuid().ToString("N");
            var linked = await store.LoginWithGoogleAsync(new GoogleIdentity(subLink, linkEmail, "Link Learner"), false, CancellationToken.None);
            Assert.Equal(AuthOutcome.Ok, linked.Outcome);
            Assert.Equal(subLink, linked.Account!.GoogleSub);
            Assert.True(linked.Account.EmailVerified);
            Assert.Null(linked.Account.PasswordHash);

            // BR-08(d): Staff (ADMIN / CONTENT_MANAGER) forbidden
            await using (var db = await ds.OpenConnectionAsync())
            await using (var cmd = new NpgsqlCommand("""
                INSERT INTO public.user_account(account_type, email, full_name, password_hash)
                VALUES ('ADMIN', @email, 'Staff Admin', @hash)
                """, db))
            {
                cmd.Parameters.AddWithValue("email", staffEmail);
                cmd.Parameters.AddWithValue("hash", Password.HashPassword("AdminPass123", 11));
                await cmd.ExecuteNonQueryAsync();
            }

            var staffAttempt = await store.LoginWithGoogleAsync(
                new GoogleIdentity("sub-staff-" + Guid.NewGuid().ToString("N"), staffEmail, "Staff Admin"), false, CancellationToken.None);
            Assert.Equal(AuthOutcome.StaffGoogleForbidden, staffAttempt.Outcome);
        }
        finally
        {
            await CleanupUsersAsync(ds, freshEmail, linkEmail, staffEmail);
        }
    }

    [Fact]
    public async Task PendingDeletionAllowsCancelWithin30DaysAndBlocksAfter30Days()
    {
        await using var ds = RequireDataSource();
        var activeWindowEmail = UniqueEmail("del30");
        var expiredEmail = UniqueEmail("delexp");
        var store = new PostgresAccountStore(ds);
        try
        {
            Assert.True(await store.RegisterAsync(activeWindowEmail, "Pending User", "Secret123", CancellationToken.None));
            Assert.True(await store.RegisterAsync(expiredEmail, "Expired User", "Secret123", CancellationToken.None));

            await using (var db = await ds.OpenConnectionAsync())
            {
                await using (var cmd = new NpgsqlCommand("""
                    UPDATE public.user_account SET status = 'PENDING_DELETION', deletion_requested_at = now() - interval '5 days'
                    WHERE lower(email) = lower(@email)
                    """, db))
                {
                    cmd.Parameters.AddWithValue("email", activeWindowEmail);
                    await cmd.ExecuteNonQueryAsync();
                }

                await using (var cmd = new NpgsqlCommand("""
                    UPDATE public.user_account SET status = 'PENDING_DELETION', deletion_requested_at = now() - interval '31 days'
                    WHERE lower(email) = lower(@email)
                    """, db))
                {
                    cmd.Parameters.AddWithValue("email", expiredEmail);
                    await cmd.ExecuteNonQueryAsync();
                }
            }

            // Within 30 days without cancel_deletion -> PendingDeletion
            var needConfirm = await store.LoginAsync(activeWindowEmail, "Secret123", cancelDeletion: false, CancellationToken.None);
            Assert.Equal(AuthOutcome.PendingDeletion, needConfirm.Outcome);
            Assert.NotNull(needConfirm.DeletionRequestedAt);

            // Within 30 days with cancel_deletion = true -> restored ACTIVE (T27)
            var restored = await store.LoginAsync(activeWindowEmail, "Secret123", cancelDeletion: true, CancellationToken.None);
            Assert.Equal(AuthOutcome.Ok, restored.Outcome);
            Assert.Equal("ACTIVE", restored.Account!.Status);

            // Past 30 days -> blocked even with cancel_deletion = true
            var expired = await store.LoginAsync(expiredEmail, "Secret123", cancelDeletion: true, CancellationToken.None);
            Assert.Equal(AuthOutcome.InvalidCredentials, expired.Outcome);
        }
        finally
        {
            await CleanupUsersAsync(ds, activeWindowEmail, expiredEmail);
        }
    }

    [Fact]
    public async Task ExportJsonIsolatesLearnerDataAndSupportsGooglePasswordAvatarAndSoftDelete()
    {
        await using var ds = RequireDataSource();
        var emailA = UniqueEmail("expA");
        var emailB = UniqueEmail("expB");
        var store = new PostgresAccountStore(ds);
        try
        {
            // Create Google-only userA and password userB
            var resA = await store.LoginWithGoogleAsync(new GoogleIdentity("sub-exp-" + Guid.NewGuid().ToString("N"), emailA, "User A"), false, CancellationToken.None);
            Assert.Equal(AuthOutcome.Ok, resA.Outcome);
            var userA = resA.Account!;

            Assert.True(await store.RegisterAsync(emailB, "User B", "Secret123", CancellationToken.None));
            var resB = await store.LoginAsync(emailB, "Secret123", false, CancellationToken.None);
            var userB = resB.Account!;

            // T17: Google-only user sets first password without currentPassword
            var withPass = await store.SetPasswordAsync(userA.UserId, null, "FirstPass123", CancellationToken.None);
            Assert.NotNull(withPass?.PasswordHash);

            // T22 & T23: Set and clear avatar_key
            var (withAvatar, prev1) = await store.SetAvatarAsync(userA.UserId, $"{userA.UserId}/a.jpg", CancellationToken.None);
            Assert.Null(prev1);
            Assert.Equal($"{userA.UserId}/a.jpg", withAvatar!.AvatarKey);
            var (clearedAvatar, prev2) = await store.SetAvatarAsync(userA.UserId, null, CancellationToken.None);
            Assert.Equal($"{userA.UserId}/a.jpg", prev2);
            Assert.Null(clearedAvatar!.AvatarKey);

            // Seed distinct mastery rows for userA and userB from seeded study_item
            long itemA, itemB;
            await using (var db = await ds.OpenConnectionAsync())
            {
                await using var pick = new NpgsqlCommand("SELECT item_id FROM public.study_item ORDER BY item_id LIMIT 2", db);
                await using var r = await pick.ExecuteReaderAsync();
                Assert.True(await r.ReadAsync());
                itemA = r.GetInt64(0);
                Assert.True(await r.ReadAsync());
                itemB = r.GetInt64(0);
            }

            await using (var db = await ds.OpenConnectionAsync())
            await using (var ins = new NpgsqlCommand("""
                INSERT INTO public.mastery(learner_id, item_id, mastery_level, due_on)
                VALUES (@a, @itemA, 3, CURRENT_DATE), (@b, @itemB, 5, CURRENT_DATE)
                """, db))
            {
                ins.Parameters.AddWithValue("a", userA.UserId);
                ins.Parameters.AddWithValue("itemA", itemA);
                ins.Parameters.AddWithValue("b", userB.UserId);
                ins.Parameters.AddWithValue("itemB", itemB);
                await ins.ExecuteNonQueryAsync();
            }

            // T28: Export JSON isolates userA from userB
            var exportA = await store.ExportAsync(userA.UserId, CancellationToken.None);
            Assert.NotNull(exportA);
            Assert.Equal(userA.UserId, exportA.Account.UserId);
            Assert.Single(exportA.Mastery);
            Assert.Equal(itemA, exportA.Mastery[0].ItemId);

            var exportB = await store.ExportAsync(userB.UserId, CancellationToken.None);
            Assert.NotNull(exportB);
            Assert.Single(exportB.Mastery);
            Assert.Equal(itemB, exportB.Mastery[0].ItemId);

            // T26: SoftDelete is idempotent for Learner
            var del1 = await store.SoftDeleteAsync(userA.UserId, CancellationToken.None);
            var del2 = await store.SoftDeleteAsync(userA.UserId, CancellationToken.None);
            Assert.Equal(SoftDeleteOutcome.Deleted, del1.Outcome);
            Assert.NotNull(del1.DeletionRequestedAt);
            Assert.Equal(del1.DeletionRequestedAt, del2.DeletionRequestedAt);
        }
        finally
        {
            await using (var db = await ds.OpenConnectionAsync())
            await using (var delM = new NpgsqlCommand("""
                DELETE FROM public.mastery WHERE learner_id IN (
                    SELECT user_id FROM public.user_account WHERE lower(email) = ANY(@emails))
                """, db))
            {
                delM.Parameters.AddWithValue("emails", new[] { emailA.ToLowerInvariant(), emailB.ToLowerInvariant() });
                await delM.ExecuteNonQueryAsync();
            }
            await CleanupUsersAsync(ds, emailA, emailB);
        }
    }

    [Fact]
    public async Task GooglePreHijackClearsUnverifiedPasswordPreservesVerifiedAndBr10BlocksActiveTeacherClasses()
    {
        await using var ds = RequireDataSource();
        var unverifiedEmail = UniqueEmail("hijack");
        var verifiedEmail = UniqueEmail("verif");
        var teacherEmail = UniqueEmail("tclass");
        var store = new PostgresAccountStore(ds);
        var resetStore = new PostgresPasswordResetStore(ds);
        try
        {
            // TC-BF01-17: Case-insensitive duplicate email rejected
            Assert.True(await store.RegisterAsync(unverifiedEmail, "Fake Registrant", "Attacker123", CancellationToken.None));
            Assert.False(await store.RegisterAsync(unverifiedEmail.ToUpperInvariant(), "Dup Upper", "Attacker123", CancellationToken.None));

            // TC-BF01-23 (BR-08c): Unverified email claimed via Google -> clears old password_hash!
            var claimed = await store.LoginWithGoogleAsync(
                new GoogleIdentity("sub-hijack-" + Guid.NewGuid().ToString("N"), unverifiedEmail, "Real Owner"), false, CancellationToken.None);
            Assert.Equal(AuthOutcome.Ok, claimed.Outcome);
            Assert.True(claimed.Account!.EmailVerified);
            Assert.Null(claimed.Account.PasswordHash);
            var attackerRetry = await store.LoginAsync(unverifiedEmail, "Attacker123", false, CancellationToken.None);
            Assert.Equal(AuthOutcome.InvalidCredentials, attackerRetry.Outcome);

            // TC-BF01-22 (BR-08b): Verified email linked via Google -> preserves password_hash!
            Assert.True(await store.RegisterAsync(verifiedEmail, "Verified Owner", "OwnerPass123", CancellationToken.None));
            var otpHash = new string('B', 64);
            await resetStore.IssueCodeAsync(verifiedEmail, otpHash, CancellationToken.None);
            Assert.True(await resetStore.ResetPasswordAsync(verifiedEmail, otpHash, "OwnerPass123", CancellationToken.None));

            var linkedVerified = await store.LoginWithGoogleAsync(
                new GoogleIdentity("sub-ver-" + Guid.NewGuid().ToString("N"), verifiedEmail, "Verified Owner"), false, CancellationToken.None);
            Assert.Equal(AuthOutcome.Ok, linkedVerified.Outcome);
            Assert.NotNull(linkedVerified.Account!.PasswordHash);
            Assert.Equal(AuthOutcome.Ok, (await store.LoginAsync(verifiedEmail, "OwnerPass123", false, CancellationToken.None)).Outcome);

            // TC-BF01-20 (BR-07): 6 wrong OTP attempts wipe reset_otp_hash & reset_otp_expires_at
            var otp2 = new string('C', 64);
            var wrongOtp = new string('D', 64);
            await resetStore.IssueCodeAsync(verifiedEmail, otp2, CancellationToken.None);
            for (var i = 0; i < 6; i++)
                Assert.False(await resetStore.ResetPasswordAsync(verifiedEmail, wrongOtp, "NewPass123", CancellationToken.None));
            Assert.False(await resetStore.ResetPasswordAsync(verifiedEmail, otp2, "NewPass123", CancellationToken.None));

            // TC-BF01-48(a) (BR-10): Teacher with ACTIVE classroom blocked from SoftDelete until archived
            Assert.True(await store.RegisterAsync(teacherEmail, "Class Teacher", "Secret123", CancellationToken.None));
            var teacher = (await store.LoginAsync(teacherEmail, "Secret123", false, CancellationToken.None)).Account!;
            var joinCode = Guid.NewGuid().ToString("N")[..6].ToUpperInvariant();

            await using (var db = await ds.OpenConnectionAsync())
            await using (var insClass = new NpgsqlCommand("""
                INSERT INTO public.classroom(teacher_id, class_name, join_code, status)
                VALUES (@tid, 'Lớp N5 Test', @code, 'ACTIVE')
                """, db))
            {
                insClass.Parameters.AddWithValue("tid", teacher.UserId);
                insClass.Parameters.AddWithValue("code", joinCode);
                await insClass.ExecuteNonQueryAsync();
            }

            var blockedDelete = await store.SoftDeleteAsync(teacher.UserId, CancellationToken.None);
            Assert.Equal(SoftDeleteOutcome.HasActiveClasses, blockedDelete.Outcome);

            await using (var db = await ds.OpenConnectionAsync())
            await using (var arch = new NpgsqlCommand(
                "UPDATE public.classroom SET status = 'ARCHIVED', archived_at = now() WHERE teacher_id = @tid", db))
            {
                arch.Parameters.AddWithValue("tid", teacher.UserId);
                await arch.ExecuteNonQueryAsync();
            }

            var allowedDelete = await store.SoftDeleteAsync(teacher.UserId, CancellationToken.None);
            Assert.Equal(SoftDeleteOutcome.Deleted, allowedDelete.Outcome);
        }
        finally
        {
            await using (var db = await ds.OpenConnectionAsync())
            await using (var delC = new NpgsqlCommand("""
                DELETE FROM public.classroom WHERE teacher_id IN (
                    SELECT user_id FROM public.user_account WHERE lower(email) = ANY(@emails))
                """, db))
            {
                delC.Parameters.AddWithValue("emails", new[] { teacherEmail.ToLowerInvariant() });
                await delC.ExecuteNonQueryAsync();
            }
            await CleanupUsersAsync(ds, unverifiedEmail, verifiedEmail, teacherEmail);
        }
    }

    [Fact]
    public async Task TenConcurrentFailedLoginsSerializeViaRowLockAndLockAtFive()
    {
        await using var ds = RequireDataSource();
        var email = UniqueEmail("conc");
        var store = new PostgresAccountStore(ds);
        try
        {
            Assert.True(await store.RegisterAsync(email, "Concurrent User", "Secret123", CancellationToken.None));
            var tasks = Enumerable.Range(0, 10)
                .Select(_ => store.LoginAsync(email, "WrongPass1", false, CancellationToken.None));
            var results = await Task.WhenAll(tasks);
            Assert.All(results, r => Assert.Equal(AuthOutcome.InvalidCredentials, r.Outcome));

            await using var db = await ds.OpenConnectionAsync();
            await using var cmd = new NpgsqlCommand(
                "SELECT failed_login_count, locked_until FROM public.user_account WHERE lower(email) = lower(@email)", db);
            cmd.Parameters.AddWithValue("email", email);
            await using var reader = await cmd.ExecuteReaderAsync();
            Assert.True(await reader.ReadAsync());
            Assert.Equal((short)5, reader.GetInt16(0));
            Assert.False(reader.IsDBNull(1));
        }
        finally
        {
            await CleanupUsersAsync(ds, email);
        }
    }

    [Fact]
    public async Task NotificationsFilterLimitZeroReadIdempotentAndIsolateUsers()
    {
        await using var ds = RequireDataSource();
        var emailA = UniqueEmail("notifA");
        var emailB = UniqueEmail("notifB");
        var store = new PostgresAccountStore(ds);
        var writer = new PostgresNotificationWriter(ds);
        try
        {
            Assert.True(await store.RegisterAsync(emailA, "Notif A", "Secret123", CancellationToken.None));
            Assert.True(await store.RegisterAsync(emailB, "Notif B", "Secret123", CancellationToken.None));
            var userA = (await store.LoginAsync(emailA, "Secret123", false, CancellationToken.None)).Account!;
            var userB = (await store.LoginAsync(emailB, "Secret123", false, CancellationToken.None)).Account!;

            await writer.WriteAsync(new NotificationDraft(userA.UserId, "APPLICATION_APPROVED", "Đã duyệt đơn", "/teacher"), CancellationToken.None);
            await writer.WriteAsync(new NotificationDraft(userA.UserId, "ASSIGNMENT_CREATED", "Bài tập mới", "/classes"), CancellationToken.None);
            await writer.WriteAsync(new NotificationDraft(userB.UserId, "REPORT_HANDLED", "Đã xử lý báo lỗi", "/dictionary"), CancellationToken.None);

            // T52: limit = 0 returns empty items + accurate unread_count
            var badge = await store.NotificationsAsync(userA.UserId, unreadOnly: false, eventType: null, limit: 0, CancellationToken.None);
            Assert.Empty(badge.Items);
            Assert.Equal(2, badge.UnreadCount);

            // T53: filter by event_type keeps total unread_count
            var filtered = await store.NotificationsAsync(userA.UserId, unreadOnly: false, eventType: "APPLICATION_APPROVED", limit: 50, CancellationToken.None);
            Assert.Single(filtered.Items);
            Assert.Equal(2, filtered.UnreadCount);
            var firstId = filtered.Items[0].Id;

            // Cross-user isolation: userB cannot mark userA's notification
            Assert.Null(await store.ReadNotificationAsync(userB.UserId, firstId, CancellationToken.None));

            // T54: Mark 1 read is idempotent
            Assert.Equal(1, await store.ReadNotificationAsync(userA.UserId, firstId, CancellationToken.None));
            Assert.Equal(1, await store.ReadNotificationAsync(userA.UserId, firstId, CancellationToken.None));

            // T51: unread_only returns only the remaining unread notification
            var unreadOnly = await store.NotificationsAsync(userA.UserId, unreadOnly: true, eventType: null, limit: 50, CancellationToken.None);
            Assert.Single(unreadOnly.Items);
            Assert.Equal("ASSIGNMENT_CREATED", unreadOnly.Items[0].EventType);

            // T55: Mark all read is idempotent and does not touch userB
            Assert.Equal(0, await store.ReadAllNotificationsAsync(userA.UserId, CancellationToken.None));
            Assert.Equal(0, await store.ReadAllNotificationsAsync(userA.UserId, CancellationToken.None));
            var badgeB = await store.NotificationsAsync(userB.UserId, unreadOnly: false, eventType: null, limit: 0, CancellationToken.None);
            Assert.Equal(1, badgeB.UnreadCount);
        }
        finally
        {
            await using (var db = await ds.OpenConnectionAsync())
            await using (var delN = new NpgsqlCommand("""
                DELETE FROM public.notification WHERE recipient_id IN (
                    SELECT user_id FROM public.user_account WHERE lower(email) = ANY(@emails))
                """, db))
            {
                delN.Parameters.AddWithValue("emails", new[] { emailA.ToLowerInvariant(), emailB.ToLowerInvariant() });
                await delN.ExecuteNonQueryAsync();
            }
            await CleanupUsersAsync(ds, emailA, emailB);
        }
    }

    private sealed class StubGoogleVerifier(GoogleIdentity? identity) : IGoogleTokenVerifier
    {
        public Task<GoogleIdentity?> VerifyAsync(string credential, CancellationToken ct) => Task.FromResult(identity);
    }

    private sealed class StubAvatarStorage : IAvatarStorage
    {
        public Task<string> SaveAsync(long userId, Stream content, string extension, CancellationToken ct) => Task.FromResult($"{userId}/test{extension}");
        public Task DeleteAsync(string avatarKey, CancellationToken ct) => Task.CompletedTask;
    }

    private sealed class StubHostEnvironment : IWebHostEnvironment
    {
        public string ApplicationName { get; set; } = "Komorebi.Tests";
        public IFileProvider WebRootFileProvider { get; set; } = new NullFileProvider();
        public string WebRootPath { get; set; } = "";
        public string EnvironmentName { get; set; } = "Development";
        public string ContentRootPath { get; set; } = "";
        public IFileProvider ContentRootFileProvider { get; set; } = new NullFileProvider();
    }

    private sealed class StubAccountStore(AuthResult loginResult, AuthResult googleResult) : IAccountStore
    {
        public Task<bool> RegisterAsync(string email, string name, string password, CancellationToken ct) => Task.FromResult(true);
        public Task<string?> IssueEmailVerificationOtpAsync(string email, string hash, CancellationToken ct) => Task.FromResult<string?>(email);
        public Task<bool> VerifyEmailOtpAsync(string email, string hash, CancellationToken ct) => Task.FromResult(true);
        public Task<AuthResult> LoginAsync(string email, string password, bool cancelDeletion, CancellationToken ct, bool requireEmailVerification = false) => Task.FromResult(loginResult);
        public Task<AuthResult> LoginWithGoogleAsync(GoogleIdentity identity, bool cancelDeletion, CancellationToken ct) => Task.FromResult(googleResult);
        public Task<Account?> FindAsync(long id, CancellationToken ct) => Task.FromResult<Account?>(null);
        public Task<AccountExport?> ExportAsync(long id, CancellationToken ct) => Task.FromResult<AccountExport?>(null);
        public Task<Account?> UpdateAsync(long id, AccountSettings settings, CancellationToken ct) => Task.FromResult<Account?>(null);
        public Task<Account?> SetPasswordAsync(long id, string? currentPassword, string newPassword, CancellationToken ct) => Task.FromResult<Account?>(null);
        public Task<(Account? Account, string? PreviousAvatarKey)> SetAvatarAsync(long id, string? avatarKey, CancellationToken ct) => Task.FromResult<(Account?, string?)>((null, null));
        public Task<SoftDeleteResult> SoftDeleteAsync(long id, CancellationToken ct) => Task.FromResult(new SoftDeleteResult(SoftDeleteOutcome.Forbidden));
        public Task<NotificationList> NotificationsAsync(long id, bool unreadOnly, string? eventType, int limit, CancellationToken ct) => Task.FromResult(new NotificationList([], 0));
        public Task<int?> ReadNotificationAsync(long id, long notificationId, CancellationToken ct) => Task.FromResult<int?>(0);
        public Task<int> ReadAllNotificationsAsync(long id, CancellationToken ct) => Task.FromResult(0);
    }
}
