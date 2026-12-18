using System.Data.Common;
using System.Globalization;
using System.Security.Claims;
using Komorebi.Api.Accounts;
using Komorebi.Api.Common;
using Komorebi.Application.Accounts;
using Komorebi.Application.Classes;
using Komorebi.Infrastructure.Accounts;
using Komorebi.Infrastructure.Classes;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using Npgsql;
using Xunit;
using Password = BCrypt.Net.BCrypt;

namespace Komorebi.Tests.Accounts;

public sealed class AdminFlowTests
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

    private static string UniqueEmail(string tag) =>
        $"t006-{tag}-{Guid.NewGuid():N}@komorebi-test.invalid";

    private static async Task<long> InsertAdminAsync(NpgsqlDataSource ds, string email, string name)
    {
        await using var db = await ds.OpenConnectionAsync();
        await using var cmd = new NpgsqlCommand("""
            INSERT INTO public.user_account(account_type, email, full_name, password_hash, email_verified)
            VALUES ('ADMIN', @email, @name, @hash, true) RETURNING user_id
            """, db);
        cmd.Parameters.AddWithValue("email", email);
        cmd.Parameters.AddWithValue("name", name);
        cmd.Parameters.AddWithValue("hash", Password.HashPassword("AdminPass123", 11));
        return (long)(await cmd.ExecuteScalarAsync())!;
    }

    private static async Task CleanupAsync(NpgsqlDataSource adminDs, params string[] emails)
    {
        var normalized = emails.Select(e => e.ToLowerInvariant()).ToArray();
        await using var db = await adminDs.OpenConnectionAsync();
        await using (var delAudit = new NpgsqlCommand("""
            DELETE FROM public.audit_log
            WHERE actor_id IN (SELECT user_id FROM public.user_account WHERE lower(email) = ANY(@emails))
               OR target_user_id IN (SELECT user_id FROM public.user_account WHERE lower(email) = ANY(@emails))
               OR target_application_id IN (
                   SELECT application_id FROM public.teacher_application
                   WHERE applicant_id IN (SELECT user_id FROM public.user_account WHERE lower(email) = ANY(@emails)))
            """, db))
        {
            delAudit.Parameters.AddWithValue("emails", normalized);
            await delAudit.ExecuteNonQueryAsync();
        }
        await using (var delNotif = new NpgsqlCommand("""
            DELETE FROM public.notification
            WHERE recipient_id IN (SELECT user_id FROM public.user_account WHERE lower(email) = ANY(@emails))
            """, db))
        {
            delNotif.Parameters.AddWithValue("emails", normalized);
            await delNotif.ExecuteNonQueryAsync();
        }
        await using (var delApps = new NpgsqlCommand("""
            DELETE FROM public.teacher_application
            WHERE applicant_id IN (SELECT user_id FROM public.user_account WHERE lower(email) = ANY(@emails))
            """, db))
        {
            delApps.Parameters.AddWithValue("emails", normalized);
            await delApps.ExecuteNonQueryAsync();
        }
        await using (var delUsers = new NpgsqlCommand(
            "DELETE FROM public.user_account WHERE lower(email) = ANY(@emails)", db))
        {
            delUsers.Parameters.AddWithValue("emails", normalized);
            await delUsers.ExecuteNonQueryAsync();
        }
    }

    [Fact]
    public async Task CreateStaffAccountWritesAuditLogSearchesUnaccentAndRollsBackOnAuditFailure()
    {
        var (appCs, adminCs) = GetConnectionStrings();
        await using var appDs = NpgsqlDataSource.Create(appCs);
        await using var adminDs = NpgsqlDataSource.Create(adminCs);

        var actorEmail = UniqueEmail("actor");
        var cmEmail = UniqueEmail("cm");
        var failEmail = UniqueEmail("rollback");
        try
        {
            var actorId = await InsertAdminAsync(appDs, actorEmail, "Admin Gốc");
            var store = new PostgresAdminStore(appDs, new PostgresAuditLogWriter(appDs));

            // T35/T36: Create CM + audit_log in 1 transaction
            var created = await store.CreateStaffAccountAsync(actorId, "Nguyễn Văn Hùng", cmEmail, "CONTENT_MANAGER", "TempPass123", CancellationToken.None);
            Assert.NotNull(created);
            Assert.Equal("CONTENT_MANAGER", created.AccountType);
            Assert.True(created.MustChangePassword);
            Assert.True(created.EmailVerified);

            // T30: Search via f_unaccent
            var found = await store.ListAccountsAsync("nguyen van hung", "CONTENT_MANAGER", "ACTIVE", false, 1, 20, CancellationToken.None);
            Assert.Contains(found.Items, a => a.UserId == created.UserId);

            // Verify audit_log row exists
            await using (var db = await appDs.OpenConnectionAsync())
            await using (var check = new NpgsqlCommand(
                "SELECT count(*)::int FROM public.audit_log WHERE actor_id = @actor AND target_user_id = @target AND action = 'CREATE_ACCOUNT'", db))
            {
                check.Parameters.AddWithValue("actor", actorId);
                check.Parameters.AddWithValue("target", created.UserId);
                Assert.Equal(1, (int)(await check.ExecuteScalarAsync())!);
            }

            // Rollback proof: if audit writer fails, user_account INSERT must also roll back
            var failingStore = new PostgresAdminStore(appDs, new FailingAuditLogWriter());
            await Assert.ThrowsAsync<InvalidOperationException>(() =>
                failingStore.CreateStaffAccountAsync(actorId, "Rollback User", failEmail, "CONTENT_MANAGER", "TempPass123", CancellationToken.None));

            var afterRollback = await store.ListAccountsAsync(failEmail, null, null, false, 1, 20, CancellationToken.None);
            Assert.Empty(afterRollback.Items);
        }
        finally
        {
            await CleanupAsync(adminDs, actorEmail, cmEmail, failEmail);
        }
    }

    [Fact]
    public async Task DeactivateGuardsLastActiveAdminAndSupportsReactivateAndUnlock()
    {
        var (appCs, adminCs) = GetConnectionStrings();
        await using var appDs = NpgsqlDataSource.Create(appCs);
        await using var adminDs = NpgsqlDataSource.Create(adminCs);

        var admin1Email = UniqueEmail("adm1");
        var admin2Email = UniqueEmail("adm2");
        try
        {
            var admin1Id = await InsertAdminAsync(appDs, admin1Email, "Admin 1");
            var store = new PostgresAdminStore(appDs, new PostgresAuditLogWriter(appDs));

            // Self-deactivation blocked with 409 LAST_ACTIVE_ADMIN via controller
            var controller = new AdminController(store)
            {
                ControllerContext = new ControllerContext
                {
                    HttpContext = new DefaultHttpContext
                    {
                        User = new ClaimsPrincipal(new ClaimsIdentity(
                        [
                            new Claim(ClaimTypes.NameIdentifier, admin1Id.ToString(CultureInfo.InvariantCulture)),
                            new Claim(ClaimTypes.Role, "ADMIN"),
                            new Claim("password_ready", "1"),
                        ], "test")),
                    },
                },
            };

            var selfEx = await Assert.ThrowsAsync<ApiFailureException>(() =>
                controller.UpdateAccount(admin1Id.ToString(CultureInfo.InvariantCulture),
                    new AdminController.PatchAccountRequest(Status: "INACTIVE", Reason: "Thử tự khóa"), CancellationToken.None));
            Assert.Equal(409, selfEx.Status);
            Assert.Equal("LAST_ACTIVE_ADMIN", selfEx.ErrorCode);

            // With a second active Admin, Admin1 can deactivate, reactivate, and unlock Admin2
            var admin2Id = await InsertAdminAsync(appDs, admin2Email, "Admin 2");
            var deactivated = await store.UpdateAccountAsync(admin1Id, admin2Id, "INACTIVE", false, "Tạm nghỉ", CancellationToken.None);
            Assert.Equal(AdminPatchOutcome.Ok, deactivated.Outcome);
            Assert.Equal("INACTIVE", deactivated.Account!.Status);

            var reactivated = await store.UpdateAccountAsync(admin1Id, admin2Id, "ACTIVE", false, "Quay lại", CancellationToken.None);
            Assert.Equal(AdminPatchOutcome.Ok, reactivated.Outcome);
            Assert.Equal("ACTIVE", reactivated.Account!.Status);

            // Lock Admin2 then unlock via Admin PATCH
            await using (var db = await appDs.OpenConnectionAsync())
            await using (var lockCmd = new NpgsqlCommand(
                "UPDATE public.user_account SET failed_login_count = 5, locked_until = now() + interval '15 minutes' WHERE user_id = @id", db))
            {
                lockCmd.Parameters.AddWithValue("id", admin2Id);
                await lockCmd.ExecuteNonQueryAsync();
            }

            var unlocked = await store.UpdateAccountAsync(admin1Id, admin2Id, null, unlock: true, "Mở khóa hỗ trợ", CancellationToken.None);
            Assert.Equal(AdminPatchOutcome.Ok, unlocked.Outcome);
            Assert.Equal(0, unlocked.Account!.FailedLoginCount);
            Assert.Null(unlocked.Account.LockedUntil);

            // Dashboard returns 7 Vietnam-date DAU points and includes our accounts
            var dashboard = await store.GetDashboardAsync(7, CancellationToken.None);
            Assert.Equal(7, dashboard.DailyActiveLearners.Count);
            Assert.True(dashboard.Accounts.Total >= 2);
            Assert.True(dashboard.Accounts.ByRole["ADMIN"] >= 2);
        }
        finally
        {
            await CleanupAsync(adminDs, admin1Email, admin2Email);
        }
    }

    [Fact]
    public async Task TeacherApplicationsFilterFiveStatusesAtomicReviewAndAuditLogsQuery()
    {
        var (appCs, adminCs) = GetConnectionStrings();
        await using var appDs = NpgsqlDataSource.Create(appCs);
        await using var adminDs = NpgsqlDataSource.Create(adminCs);

        var adminEmail = UniqueEmail("ta-admin");
        var pendingEmail = UniqueEmail("ta-pend");
        var approveEmail = UniqueEmail("ta-appr");
        var rejectEmail = UniqueEmail("ta-rej");
        var withdrawEmail = UniqueEmail("ta-with");
        var suspendEmail = UniqueEmail("ta-susp");

        var services = new ServiceCollection();
        services.AddClasses(appCs);
        await using var sp = services.BuildServiceProvider();
        var appStore = sp.GetRequiredService<ITeacherApplicationStore>();
        var accountStore = new PostgresAccountStore(appDs);
        var adminStore = new PostgresAdminStore(appDs, new PostgresAuditLogWriter(appDs));

        try
        {
            var adminId = await InsertAdminAsync(appDs, adminEmail, "Quản trị Duyệt");
            var details = new TeacherApplicationDetails("3 năm dạy N5", "JLPT N2", "Ngữ pháp N5", "Hà Nội", "zalo:0900", true, true, true);

            async Task<(long UserId, long AppId)> SubmitLearnerAsync(string email, string name)
            {
                Assert.True(await accountStore.RegisterAsync(email, name, "Secret123", CancellationToken.None));
                var user = (await accountStore.LoginAsync(email, "Secret123", false, CancellationToken.None)).Account!;
                var submitted = await appStore.SubmitAsync(user.UserId, details, CancellationToken.None);
                return (user.UserId, long.Parse(submitted.Id, CultureInfo.InvariantCulture));
            }

            var (_, pendingAppId) = await SubmitLearnerAsync(pendingEmail, "Trần Chờ Duyệt");
            var (approveUid, approveAppId) = await SubmitLearnerAsync(approveEmail, "Lê Đã Duyệt");
            var (rejectUid, rejectAppId) = await SubmitLearnerAsync(rejectEmail, "Phạm Từ Chối");
            var (withdrawUid, withdrawAppId) = await SubmitLearnerAsync(withdrawEmail, "Đỗ Rút Đơn");
            var (_, suspendAppId) = await SubmitLearnerAsync(suspendEmail, "Hoàng Tạm Ngưng");

            // T43: Approve atomically writes teacher_application + audit_log + notification
            var approved = await appStore.DecideAsync(adminId, approveAppId, approve: true, "Đủ điều kiện", CancellationToken.None);
            Assert.Equal("APPROVED", approved.Status);

            // T44: Reject atomically writes teacher_application + audit_log + notification
            var rejected = await appStore.DecideAsync(adminId, rejectAppId, approve: false, "Thiếu chứng chỉ", CancellationToken.None);
            Assert.Equal("REJECTED", rejected.Status);

            // Withdraw & Suspend so all 5 statuses exist
            await appStore.WithdrawAsync(withdrawUid, withdrawAppId, CancellationToken.None);
            await using (var db = await appDs.OpenConnectionAsync())
            await using (var susp = new NpgsqlCommand(
                "UPDATE public.teacher_application SET status = 'SUSPENDED', decided_by = @admin, decided_at = now(), decision_reason = 'Tạm ngưng kiểm tra' WHERE application_id = @id", db))
            {
                susp.Parameters.AddWithValue("admin", adminId);
                susp.Parameters.AddWithValue("id", suspendAppId);
                await susp.ExecuteNonQueryAsync();
            }

            // Verify notifications created for approve & reject
            var approveNotifs = await accountStore.NotificationsAsync(approveUid, false, "APPLICATION_APPROVED", 10, CancellationToken.None);
            Assert.Single(approveNotifs.Items);
            var rejectNotifs = await accountStore.NotificationsAsync(rejectUid, false, "APPLICATION_REJECTED", 10, CancellationToken.None);
            Assert.Single(rejectNotifs.Items);

            // T40-T42, T45: Filter all 5 statuses + search q + pending_count
            foreach (var (st, expectedId) in new[]
            {
                ("PENDING", pendingAppId), ("APPROVED", approveAppId), ("REJECTED", rejectAppId),
                ("WITHDRAWN", withdrawAppId), ("SUSPENDED", suspendAppId),
            })
            {
                var list = await appStore.ListForAdminAsync(st, null, CancellationToken.None);
                Assert.Contains(list.Items, i => i.Id == expectedId.ToString(CultureInfo.InvariantCulture));
                Assert.True(list.PendingCount >= 1);
            }

            var searched = await appStore.ListForAdminAsync("ALL", "tran cho duyet", CancellationToken.None);
            Assert.Contains(searched.Items, i => i.Id == pendingAppId.ToString(CultureInfo.InvariantCulture));

            // T46-T48: Audit log filters by actor (f_unaccent), action, vn_date range, and resolves target_label
            var vnToday = DateOnly.FromDateTime(DateTime.UtcNow.AddHours(7));
            var logs = await adminStore.ListAuditLogsAsync("quan tri duyet", "APPROVE", null, vnToday, vnToday, 1, 10, CancellationToken.None);
            var entry = Assert.Single(logs.Items, x => x.TargetId == approveAppId);
            Assert.Equal("TEACHER_APPLICATION", entry.TargetType);
            Assert.Contains("Lê Đã Duyệt", entry.TargetLabel);
        }
        finally
        {
            await CleanupAsync(adminDs, adminEmail, pendingEmail, approveEmail, rejectEmail, withdrawEmail, suspendEmail);
        }
    }

    [Fact]
    public async Task PurgeJobsCleanExpiredAccounts30DaysAndAuditLogs180Days()
    {
        var (appCs, adminCs) = GetConnectionStrings();
        await using var appDs = NpgsqlDataSource.Create(appCs);
        await using var adminDs = NpgsqlDataSource.Create(adminCs);

        var adminEmail = UniqueEmail("purge-admin");
        var expiredEmail = UniqueEmail("purge-exp");
        var recentEmail = UniqueEmail("purge-rec");
        long? expiredUserId = null;
        var tempRoot = Path.Combine(Path.GetTempPath(), "komorebi-purge-test-" + Guid.NewGuid().ToString("N"));
        try
        {
            var adminId = await InsertAdminAsync(appDs, adminEmail, "Purge Admin");
            var accountStore = new PostgresAccountStore(appDs);
            Assert.True(await accountStore.RegisterAsync(expiredEmail, "Expired Learner", "Secret123", CancellationToken.None));
            Assert.True(await accountStore.RegisterAsync(recentEmail, "Recent Learner", "Secret123", CancellationToken.None));
            expiredUserId = (await accountStore.LoginAsync(expiredEmail, "Secret123", false, CancellationToken.None)).Account!.UserId;
            var recentUserId = (await accountStore.LoginAsync(recentEmail, "Secret123", false, CancellationToken.None)).Account!.UserId;

            await using (var db = await appDs.OpenConnectionAsync())
            {
                await using (var cmd = new NpgsqlCommand("""
                    UPDATE public.user_account SET status = 'PENDING_DELETION', deletion_requested_at = now() - interval '31 days'
                    WHERE user_id = @id
                    """, db))
                {
                    cmd.Parameters.AddWithValue("id", expiredUserId.Value);
                    await cmd.ExecuteNonQueryAsync();
                }

                await using (var cmd = new NpgsqlCommand("""
                    UPDATE public.user_account SET status = 'PENDING_DELETION', deletion_requested_at = now() - interval '5 days'
                    WHERE user_id = @id
                    """, db))
                {
                    cmd.Parameters.AddWithValue("id", recentUserId);
                    await cmd.ExecuteNonQueryAsync();
                }

                // Insert 1 old audit_log (181 days) and 1 recent audit_log (now)
                await using (var cmd = new NpgsqlCommand("""
                    INSERT INTO public.audit_log(actor_id, action, target_user_id, created_at)
                    VALUES (@admin, 'UNLOCK', @target, now() - interval '181 days'),
                           (@admin, 'UNLOCK', @target, now())
                    """, db))
                {
                    cmd.Parameters.AddWithValue("admin", adminId);
                    cmd.Parameters.AddWithValue("target", recentUserId);
                    await cmd.ExecuteNonQueryAsync();
                }
            }

            // T29: AccountPurgeJob purges 31-day account (nulls 8 personal columns) and spares 5-day account
            var accountJob = new AccountPurgeJob(appDs, new LocalAvatarStorage(tempRoot), NullLogger<AccountPurgeJob>.Instance);
            var purgedCount = await accountJob.PurgeOnceAsync(CancellationToken.None);
            Assert.True(purgedCount >= 1);

            await using (var db = await appDs.OpenConnectionAsync())
            {
                await using (var check = new NpgsqlCommand("""
                    SELECT status, email, full_name, password_hash, google_sub, avatar_key,
                           reset_otp_hash, reset_otp_expires_at, deletion_requested_at, deleted_at
                    FROM public.user_account WHERE user_id = @id
                    """, db))
                {
                    check.Parameters.AddWithValue("id", expiredUserId.Value);
                    await using var r = await check.ExecuteReaderAsync();
                    Assert.True(await r.ReadAsync());
                    Assert.Equal("DELETED", r.GetString(0));
                    for (var i = 1; i <= 8; i++) Assert.True(r.IsDBNull(i));
                    Assert.False(r.IsDBNull(9));
                }

                await using (var checkRecent = new NpgsqlCommand(
                    "SELECT status FROM public.user_account WHERE user_id = @id", db))
                {
                    checkRecent.Parameters.AddWithValue("id", recentUserId);
                    Assert.Equal("PENDING_DELETION", (string)(await checkRecent.ExecuteScalarAsync())!);
                }
            }

            // T50: AuditLogPurgeJob deletes > 180 day row via KomorebiAdmin and spares recent row
            var auditJob = new AuditLogPurgeJob(adminCs, NullLogger<AuditLogPurgeJob>.Instance);
            var deletedLogs = await auditJob.PurgeOnceAsync(CancellationToken.None);
            Assert.True(deletedLogs >= 1);

            await using (var db = await appDs.OpenConnectionAsync())
            await using (var checkLogs = new NpgsqlCommand(
                "SELECT count(*)::int FROM public.audit_log WHERE actor_id = @admin AND target_user_id = @target", db))
            {
                checkLogs.Parameters.AddWithValue("admin", adminId);
                checkLogs.Parameters.AddWithValue("target", recentUserId);
                Assert.Equal(1, (int)(await checkLogs.ExecuteScalarAsync())!);
            }
        }
        finally
        {
            await CleanupAsync(adminDs, adminEmail, expiredEmail, recentEmail);
            if (expiredUserId.HasValue)
            {
                await using var db = await adminDs.OpenConnectionAsync();
                await using var delDeleted = new NpgsqlCommand("DELETE FROM public.user_account WHERE user_id = @id", db);
                delDeleted.Parameters.AddWithValue("id", expiredUserId.Value);
                await delDeleted.ExecuteNonQueryAsync();
            }
            if (Directory.Exists(tempRoot))
                Directory.Delete(tempRoot, recursive: true);
        }
    }

    [Fact]
    public async Task AuditImmutabilityConcurrentLastAdminMidnightVnDateAndDoubleReviewAreEnforced()
    {
        var (appCs, adminCs) = GetConnectionStrings();
        await using var appDs = NpgsqlDataSource.Create(appCs);
        await using var adminDs = NpgsqlDataSource.Create(adminCs);

        var admin1Email = UniqueEmail("c-adm1");
        var admin2Email = UniqueEmail("c-adm2");
        var learnerEmail = UniqueEmail("c-learn");

        var services = new ServiceCollection();
        services.AddClasses(appCs);
        await using var sp = services.BuildServiceProvider();
        var appStore = sp.GetRequiredService<ITeacherApplicationStore>();
        var accountStore = new PostgresAccountStore(appDs);
        var adminStore = new PostgresAdminStore(appDs, new PostgresAuditLogWriter(appDs));

        try
        {
            var admin1Id = await InsertAdminAsync(appDs, admin1Email, "Concurrent Admin 1");
            var admin2Id = await InsertAdminAsync(appDs, admin2Email, "Concurrent Admin 2");

            // TC-BF01-35 (BR-34): jlpt_app role cannot DELETE or UPDATE audit_log (42501 insufficient_privilege)
            await using (var db = await appDs.OpenConnectionAsync())
            {
                var delEx = await Assert.ThrowsAsync<PostgresException>(async () =>
                {
                    await using var cmd = new NpgsqlCommand("DELETE FROM public.audit_log WHERE audit_log_id = -1", db);
                    await cmd.ExecuteNonQueryAsync();
                });
                Assert.Equal("42501", delEx.SqlState);
            }

            // TC-BF01-33 (BR-09): Concurrent mutual deactivation leaves at least 1 active Admin in the database
            var mutual = await Task.WhenAll(
                adminStore.UpdateAccountAsync(admin1Id, admin2Id, "INACTIVE", false, "Race 1", CancellationToken.None),
                adminStore.UpdateAccountAsync(admin2Id, admin1Id, "INACTIVE", false, "Race 2", CancellationToken.None));

            await using (var db = await appDs.OpenConnectionAsync())
            await using (var countAdmins = new NpgsqlCommand(
                "SELECT count(*)::int FROM public.user_account WHERE account_type = 'ADMIN' AND status = 'ACTIVE'", db))
            {
                var remainingActiveAdmins = (int)(await countAdmins.ExecuteScalarAsync())!;
                Assert.True(remainingActiveAdmins >= 1);
            }

            // Ensure admin1 is ACTIVE for subsequent checks
            await adminStore.UpdateAccountAsync(admin2Id, admin1Id, "ACTIVE", false, "Restore", CancellationToken.None);

            // TC-BF01-48(b) (BR-28): Double-reviewing an already decided teacher application throws 409 APPLICATION_NOT_PENDING
            Assert.True(await accountStore.RegisterAsync(learnerEmail, "Midnight Learner", "Secret123", CancellationToken.None));
            var learner = (await accountStore.LoginAsync(learnerEmail, "Secret123", false, CancellationToken.None)).Account!;
            var submitted = await appStore.SubmitAsync(learner.UserId,
                new TeacherApplicationDetails("2 năm", null, "N5", "Đà Nẵng", "mail@test", true, false, true), CancellationToken.None);
            var appId = long.Parse(submitted.Id, CultureInfo.InvariantCulture);

            await appStore.DecideAsync(admin1Id, appId, approve: true, "Duyệt lần 1", CancellationToken.None);
            var dupEx = await Assert.ThrowsAsync<ClassroomFailure>(() =>
                appStore.DecideAsync(admin1Id, appId, approve: false, "Từ chối lại", CancellationToken.None));
            Assert.Equal(409, dupEx.Status);
            Assert.Equal("APPLICATION_NOT_PENDING", dupEx.Code);

            // TC-BF01-37 (ARCH-02): Activity at 17:30 UTC of previous day == 00:30 Vietnam time today (vnToday)
            var vnToday = DateOnly.FromDateTime(DateTime.UtcNow.AddHours(7));
            var utcYesterday1730 = vnToday.AddDays(-1).ToDateTime(new TimeOnly(17, 30), DateTimeKind.Utc);

            long itemId;
            await using (var db = await appDs.OpenConnectionAsync())
            {
                await using (var pick = new NpgsqlCommand("SELECT item_id FROM public.study_item ORDER BY item_id LIMIT 1", db))
                    itemId = (long)(await pick.ExecuteScalarAsync())!;

                await using (var insAttempt = new NpgsqlCommand("""
                    INSERT INTO public.practice_attempt(learner_id, client_attempt_id, activity, item_id, is_passed, xp_awarded, practiced_at)
                    VALUES (@lid, @cid, 'QUIZ', @item, true, 5, @ts)
                    """, db))
                {
                    insAttempt.Parameters.AddWithValue("lid", learner.UserId);
                    insAttempt.Parameters.AddWithValue("cid", Guid.NewGuid());
                    insAttempt.Parameters.AddWithValue("item", itemId);
                    insAttempt.Parameters.AddWithValue("ts", utcYesterday1730);
                    await insAttempt.ExecuteNonQueryAsync();
                }

                await using (var insLog = new NpgsqlCommand("""
                    INSERT INTO public.audit_log(actor_id, action, target_user_id, reason, created_at)
                    VALUES (@actor, 'UNLOCK', @target, 'vn-midnight-test', @ts)
                    """, db))
                {
                    insLog.Parameters.AddWithValue("actor", admin1Id);
                    insLog.Parameters.AddWithValue("target", learner.UserId);
                    insLog.Parameters.AddWithValue("ts", utcYesterday1730);
                    await insLog.ExecuteNonQueryAsync();
                }
            }

            var dash = await adminStore.GetDashboardAsync(7, CancellationToken.None);
            var todayPoint = Assert.Single(dash.DailyActiveLearners, p => p.Date == vnToday);
            Assert.True(todayPoint.ActiveLearners >= 1);

            var logsToday = await adminStore.ListAuditLogsAsync(null, "UNLOCK", learner.UserId, vnToday, vnToday, 1, 10, CancellationToken.None);
            Assert.Contains(logsToday.Items, l => l.Reason == "vn-midnight-test");
        }
        finally
        {
            await using (var db = await adminDs.OpenConnectionAsync())
            await using (var delPa = new NpgsqlCommand("""
                DELETE FROM public.practice_attempt WHERE learner_id IN (
                    SELECT user_id FROM public.user_account WHERE lower(email) = ANY(@emails))
                """, db))
            {
                delPa.Parameters.AddWithValue("emails", new[] { learnerEmail.ToLowerInvariant() });
                await delPa.ExecuteNonQueryAsync();
            }
            await CleanupAsync(adminDs, admin1Email, admin2Email, learnerEmail);
        }
    }

    [Fact]
    public async Task BulkImportContentManagersCreatesNewAndSkipsExistingEmails()
    {
        var (appCs, adminCs) = GetConnectionStrings();
        await using var appDs = NpgsqlDataSource.Create(appCs);
        await using var adminDs = NpgsqlDataSource.Create(adminCs);
        var auditWriter = new PostgresAuditLogWriter(appDs);
        var adminStore = new PostgresAdminStore(appDs, auditWriter);

        var tag = Guid.NewGuid().ToString("N")[..8];
        var adminEmail = $"admin-bulk-{tag}@example.test";
        var cm1Email = $"cm-bulk1-{tag}@example.test";
        var cm2Email = $"cm-bulk2-{tag}@example.test";
        var cm3Email = $"cm-bulk3-{tag}@example.test";

        try
        {
            var adminId = await InsertAdminAsync(adminDs, adminEmail, "Admin Nhập CSV");

            var created = await adminStore.BulkCreateContentManagersAsync(adminId, [
                new BulkContentManagerInput("Biên tập 1", cm1Email, "TempPass123!"),
                new BulkContentManagerInput("Biên tập 2", cm2Email, "TempPass123!"),
            ], CancellationToken.None);

            Assert.Empty(created.DuplicateEmails);
            Assert.Equal(2, created.Created.Count);
            Assert.All(created.Created, item =>
            {
                Assert.Equal("CONTENT_MANAGER", item.AccountType);
                Assert.True(item.MustChangePassword);
                Assert.True(item.EmailVerified);
            });

            var existing = await adminStore.FindExistingEmailsAsync([cm1Email, cm3Email], CancellationToken.None);
            Assert.Single(existing, cm1Email);

            var auditPage = await adminStore.ListAuditLogsAsync(adminEmail, "CREATE_ACCOUNT", null, null, null, 1, 10, CancellationToken.None);
            Assert.Equal(2, auditPage.Total);

            // Second batch contains 1 new email (cm3) + 1 existing email (cm1) -> creates cm3 and skips cm1
            var partialRun = await adminStore.BulkCreateContentManagersAsync(adminId, [
                new BulkContentManagerInput("Biên tập 3", cm3Email, "TempPass123!"),
                new BulkContentManagerInput("Trùng Email", cm1Email, "TempPass123!"),
            ], CancellationToken.None);

            Assert.Single(partialRun.Created, item => item.Email == cm3Email);
            Assert.Single(partialRun.DuplicateEmails, cm1Email);

            var searchCm3 = await adminStore.ListAccountsAsync(cm3Email, null, null, false, 1, 10, CancellationToken.None);
            Assert.Single(searchCm3.Items);
        }
        finally
        {
            await CleanupAsync(adminDs, adminEmail, cm1Email, cm2Email, cm3Email);
        }
    }

    [Fact]
    public async Task OtpIssueEnforcesSixtySecondCooldownForResetAndVerification()
    {
        var (appCs, adminCs) = GetConnectionStrings();
        await using var appDs = NpgsqlDataSource.Create(appCs);
        await using var adminDs = NpgsqlDataSource.Create(adminCs);
        var accountStore = new PostgresAccountStore(appDs);
        var resetStore = new PostgresPasswordResetStore(appDs);

        var tag = Guid.NewGuid().ToString("N")[..8];
        var verifyEmail = $"otp-ver-{tag}@example.test";
        var resetEmail = $"otp-rst-{tag}@example.test";

        try
        {
            Assert.True(await accountStore.RegisterAsync(verifyEmail, "Verify Cooldown", "Secret123!", CancellationToken.None));
            Assert.Equal(verifyEmail, await accountStore.IssueEmailVerificationOtpAsync(verifyEmail, new string('1', 64), CancellationToken.None));
            Assert.Null(await accountStore.IssueEmailVerificationOtpAsync(verifyEmail, new string('2', 64), CancellationToken.None));

            Assert.True(await accountStore.RegisterAsync(resetEmail, "Reset Cooldown", "Secret123!", CancellationToken.None));
            Assert.Equal(resetEmail, await resetStore.IssueCodeAsync(resetEmail, new string('A', 64), CancellationToken.None));
            Assert.Null(await resetStore.IssueCodeAsync(resetEmail, new string('B', 64), CancellationToken.None));
        }
        finally
        {
            await CleanupAsync(adminDs, verifyEmail, resetEmail);
        }
    }

    private sealed class FailingAuditLogWriter : IAuditLogWriter
    {
        public Task WriteAsync(AuditLogEntry entry, CancellationToken ct) => throw new InvalidOperationException("Simulated audit failure");
        public Task WriteAsync(DbConnection connection, DbTransaction? transaction, AuditLogEntry entry, CancellationToken ct) =>
            throw new InvalidOperationException("Simulated audit failure");
    }
}
