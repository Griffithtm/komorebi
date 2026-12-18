using System.Data;
using System.Data.Common;
using System.Security.Cryptography;
using Komorebi.Application.Accounts;
using Npgsql;
using NpgsqlTypes;
using Password = BCrypt.Net.BCrypt;

namespace Komorebi.Infrastructure.Accounts;

public sealed class PostgresAccountStore(NpgsqlDataSource? dataSource) : IAccountStore
{
    private const string Columns = """
        a.user_id, a.email, CASE WHEN a.account_type = 'LEARNER' AND t.teacher_id IS NOT NULL THEN 'TEACHER'
             ELSE a.account_type END,
        a.email_verified, a.must_change_password, a.status, a.password_hash, a.full_name, a.current_level,
        a.daily_goal, a.show_furigana, a.show_han_viet, a.writing_grid, a.show_stroke_hint, a.sound_enabled,
        a.google_sub, a.avatar_key, a.last_login_at, a.created_at
        """;
    private const string AccountQuery = "SELECT " + Columns +
        " FROM public.user_account a LEFT JOIN public.v_teacher t ON t.teacher_id = a.user_id";
    private static readonly string DummyHash = Password.HashPassword(Convert.ToHexString(
        System.Security.Cryptography.RandomNumberGenerator.GetBytes(24)), 11);

    public async Task<bool> RegisterAsync(string email, string name, string password, CancellationToken ct)
    {
        var hash = Password.HashPassword(password, 11);
        await using var db = await ConnectAsync(ct);
        await using var cmd = new NpgsqlCommand("""
            INSERT INTO public.user_account(email, full_name, password_hash)
            VALUES (@email, @name, @hash) ON CONFLICT (lower(email)) DO NOTHING
            """, db);
        cmd.Parameters.AddWithValue("email", email);
        cmd.Parameters.AddWithValue("name", name);
        cmd.Parameters.AddWithValue("hash", hash);
        return await cmd.ExecuteNonQueryAsync(ct) > 0;
    }

    public async Task<string?> IssueEmailVerificationOtpAsync(string email, string hash, CancellationToken ct)
    {
        // Chặn gửi lại OTP xác minh trong 60 giây đầu (TTL 10 phút -> còn > 9 phút), vẫn trả 202 theo BR-05
        await using var db = await ConnectAsync(ct);
        await using var cmd = new NpgsqlCommand("""
            UPDATE public.user_account
            SET reset_otp_hash = @hash, reset_otp_expires_at = now() + interval '10 minutes', reset_otp_failed_count = 0
            WHERE lower(email) = lower(@email) AND status = 'ACTIVE' AND NOT email_verified
              AND (reset_otp_expires_at IS NULL OR reset_otp_expires_at <= now() + interval '9 minutes')
            RETURNING email
            """, db);
        cmd.Parameters.AddWithValue("email", email);
        cmd.Parameters.AddWithValue("hash", hash);
        return await cmd.ExecuteScalarAsync(ct) as string;
    }

    public async Task<bool> VerifyEmailOtpAsync(string email, string hash, CancellationToken ct)
    {
        await using var db = await ConnectAsync(ct);
        await using var tx = await db.BeginTransactionAsync(ct);
        await using var find = new NpgsqlCommand("""
            SELECT user_id, reset_otp_hash FROM public.user_account
            WHERE lower(email) = lower(@email) AND status = 'ACTIVE' AND NOT email_verified
              AND reset_otp_hash IS NOT NULL AND reset_otp_expires_at > now()
            FOR UPDATE
            """, db, tx);
        find.Parameters.AddWithValue("email", email);

        long id;
        bool valid;
        await using (var reader = await find.ExecuteReaderAsync(ct))
        {
            if (!await reader.ReadAsync(ct)) return false;
            id = reader.GetInt64(0);
            valid = CryptographicOperations.FixedTimeEquals(
                Convert.FromHexString(hash),
                Convert.FromHexString(reader.GetString(1).Trim()));
        }

        if (valid)
        {
            await using var ok = new NpgsqlCommand("""
                UPDATE public.user_account
                SET email_verified = true, reset_otp_hash = NULL, reset_otp_expires_at = NULL, reset_otp_failed_count = 0
                WHERE user_id = @id
                """, db, tx);
            ok.Parameters.AddWithValue("id", id);
            await ok.ExecuteNonQueryAsync(ct);
        }
        else
        {
            await using var failed = new NpgsqlCommand("""
                UPDATE public.user_account SET
                  reset_otp_hash = CASE WHEN reset_otp_failed_count >= 4 THEN NULL ELSE reset_otp_hash END,
                  reset_otp_expires_at = CASE WHEN reset_otp_failed_count >= 4 THEN NULL ELSE reset_otp_expires_at END,
                  reset_otp_failed_count = CASE WHEN reset_otp_failed_count >= 4 THEN 0 ELSE reset_otp_failed_count + 1 END
                WHERE user_id = @id
                """, db, tx);
            failed.Parameters.AddWithValue("id", id);
            await failed.ExecuteNonQueryAsync(ct);
        }

        await tx.CommitAsync(ct);
        return valid;
    }

    public async Task<AuthResult> LoginAsync(string email, string password, bool cancelDeletion, CancellationToken ct, bool requireEmailVerification = false)
    {
        await using var db = await ConnectAsync(ct);
        await using var tx = await db.BeginTransactionAsync(ct);
        await using var cmd = new NpgsqlCommand("SELECT " + Columns + """
            , a.failed_login_count, a.locked_until, a.deletion_requested_at
            FROM public.user_account a LEFT JOIN public.v_teacher t ON t.teacher_id = a.user_id
            WHERE lower(a.email) = lower(@email) FOR UPDATE OF a
            """, db, tx);
        cmd.Parameters.AddWithValue("email", email);
        Account? account = null;
        short failures = 0;
        DateTime? until = null;
        DateTime? deletionRequestedAt = null;
        await using (var reader = await cmd.ExecuteReaderAsync(ct))
        {
            if (await reader.ReadAsync(ct))
            {
                account = Read(reader);
                failures = reader.GetInt16(19);
                until = reader.IsDBNull(20) ? null : reader.GetDateTime(20);
                deletionRequestedAt = reader.IsDBNull(21) ? null : reader.GetDateTime(21);
            }
        }

        var now = DateTime.UtcNow;
        var correct = Password.Verify(password, account?.PasswordHash ?? DummyHash);
        if (account is null || account.PasswordHash is null ||
            account.Status is not ("ACTIVE" or "PENDING_DELETION") || until > now)
            return new AuthResult(AuthOutcome.InvalidCredentials);

        if (!correct)
        {
            var nextFailures = until.HasValue ? 1 : Math.Min(failures + 1, 5);
            await using var fail = new NpgsqlCommand("""
                UPDATE public.user_account SET failed_login_count = @failures, locked_until = @until
                WHERE user_id = @id
                """, db, tx);
            fail.Parameters.AddWithValue("id", account.UserId);
            fail.Parameters.AddWithValue("failures", (short)nextFailures);
            fail.Parameters.AddWithValue("until", NpgsqlDbType.TimestampTz,
                nextFailures == 5 ? now.AddMinutes(15) : DBNull.Value);
            await fail.ExecuteNonQueryAsync(ct);
            await tx.CommitAsync(ct);
            return new AuthResult(AuthOutcome.InvalidCredentials);
        }

        if (requireEmailVerification && !account.EmailVerified && account.Role is "LEARNER" or "TEACHER")
            return new AuthResult(AuthOutcome.EmailNotVerified);

        if (account.Status == "PENDING_DELETION")
        {
            if (deletionRequestedAt is null || deletionRequestedAt.Value.AddDays(30) <= now)
                return new AuthResult(AuthOutcome.InvalidCredentials);
            if (!cancelDeletion)
                return new AuthResult(AuthOutcome.PendingDeletion, DeletionRequestedAt: deletionRequestedAt);
        }

        await using var ok = new NpgsqlCommand("""
            UPDATE public.user_account SET status = 'ACTIVE', deletion_requested_at = NULL,
                failed_login_count = 0, locked_until = NULL, last_login_at = @now
            WHERE user_id = @id
            """, db, tx);
        ok.Parameters.AddWithValue("id", account.UserId);
        ok.Parameters.AddWithValue("now", now);
        await ok.ExecuteNonQueryAsync(ct);
        var active = account.Status == "ACTIVE" ? account with { LastLoginAt = now } : await FindAsync(account.UserId, db, tx, ct);
        await tx.CommitAsync(ct);
        return new AuthResult(AuthOutcome.Ok, active);
    }

    public async Task<AuthResult> LoginWithGoogleAsync(GoogleIdentity identity, bool cancelDeletion, CancellationToken ct)
    {
        await using var db = await ConnectAsync(ct);
        await using var tx = await db.BeginTransactionAsync(ct);
        await using var find = new NpgsqlCommand("SELECT " + Columns + """
            , a.locked_until, a.deletion_requested_at
            FROM public.user_account a LEFT JOIN public.v_teacher t ON t.teacher_id = a.user_id
            WHERE a.google_sub = @sub OR lower(a.email) = lower(@email)
            ORDER BY (a.google_sub = @sub) DESC NULLS LAST LIMIT 1 FOR UPDATE OF a
            """, db, tx);
        find.Parameters.AddWithValue("sub", identity.Sub);
        find.Parameters.AddWithValue("email", identity.Email);

        Account? account = null;
        DateTime? until = null;
        DateTime? deletionRequestedAt = null;
        await using (var reader = await find.ExecuteReaderAsync(ct))
        {
            if (await reader.ReadAsync(ct))
            {
                account = Read(reader);
                until = reader.IsDBNull(19) ? null : reader.GetDateTime(19);
                deletionRequestedAt = reader.IsDBNull(20) ? null : reader.GetDateTime(20);
            }
        }

        var now = DateTime.UtcNow;
        if (account is null)
        {
            await using var insert = new NpgsqlCommand("""
                INSERT INTO public.user_account(email, full_name, google_sub, email_verified, last_login_at)
                VALUES (@email, @name, @sub, true, @now) RETURNING user_id
                """, db, tx);
            insert.Parameters.AddWithValue("email", identity.Email);
            insert.Parameters.AddWithValue("name", identity.FullName);
            insert.Parameters.AddWithValue("sub", identity.Sub);
            insert.Parameters.AddWithValue("now", now);
            var userId = (long)(await insert.ExecuteScalarAsync(ct))!;
            var created = await FindAsync(userId, db, tx, ct);
            await tx.CommitAsync(ct);
            return new AuthResult(AuthOutcome.Ok, created);
        }

        if (account.Role is "CONTENT_MANAGER" or "ADMIN")
            return new AuthResult(AuthOutcome.StaffGoogleForbidden);
        if (account.Status is not ("ACTIVE" or "PENDING_DELETION") || until > now)
            return new AuthResult(AuthOutcome.InvalidCredentials);
        if (account.GoogleSub is not null && account.GoogleSub != identity.Sub)
            return new AuthResult(AuthOutcome.InvalidCredentials);

        if (account.Status == "PENDING_DELETION")
        {
            if (deletionRequestedAt is null || deletionRequestedAt.Value.AddDays(30) <= now)
                return new AuthResult(AuthOutcome.InvalidCredentials);
            if (!cancelDeletion)
                return new AuthResult(AuthOutcome.PendingDeletion, DeletionRequestedAt: deletionRequestedAt);
        }

        await using var link = new NpgsqlCommand("""
            UPDATE public.user_account
            SET google_sub = COALESCE(google_sub, @sub),
                password_hash = CASE WHEN email_verified THEN password_hash ELSE NULL END,
                email_verified = true,
                status = 'ACTIVE', deletion_requested_at = NULL,
                failed_login_count = 0, locked_until = NULL, last_login_at = @now
            WHERE user_id = @id
            """, db, tx);
        link.Parameters.AddWithValue("id", account.UserId);
        link.Parameters.AddWithValue("sub", identity.Sub);
        link.Parameters.AddWithValue("now", now);
        await link.ExecuteNonQueryAsync(ct);
        var updated = await FindAsync(account.UserId, db, tx, ct);
        await tx.CommitAsync(ct);
        return new AuthResult(AuthOutcome.Ok, updated);
    }

    public async Task<Account?> FindAsync(long id, CancellationToken ct)
    {
        await using var db = await ConnectAsync(ct);
        return await FindAsync(id, db, null, ct);
    }

    public async Task<AccountExport?> ExportAsync(long id, CancellationToken ct)
    {
        await using var db = await ConnectAsync(ct);
        await using var tx = await db.BeginTransactionAsync(IsolationLevel.RepeatableRead, ct);
        await using (var ro = new NpgsqlCommand("SET TRANSACTION READ ONLY", db, tx))
            await ro.ExecuteNonQueryAsync(ct);

        var account = await FindAsync(id, db, tx, ct);
        if (account is not { Status: "ACTIVE" })
            return null;

        var mastery = new List<ExportMastery>();
        await using (var cmd = new NpgsqlCommand("""
            SELECT item_id, mastery_level, due_on, updated_at
            FROM public.mastery WHERE learner_id = @id ORDER BY item_id
            """, db, tx))
        {
            cmd.Parameters.AddWithValue("id", id);
            await using var r = await cmd.ExecuteReaderAsync(ct);
            while (await r.ReadAsync(ct))
                mastery.Add(new ExportMastery(r.GetInt64(0), r.GetInt16(1), r.GetFieldValue<DateOnly>(2), r.GetDateTime(3)));
        }

        var practice = new List<ExportPracticeAttempt>();
        await using (var cmd = new NpgsqlCommand("""
            SELECT practice_attempt_id, activity, item_id, grammar_version_id, is_passed,
                   stroke_error_count, used_hint, xp_awarded, practiced_at
            FROM public.practice_attempt WHERE learner_id = @id ORDER BY practiced_at DESC, practice_attempt_id DESC
            """, db, tx))
        {
            cmd.Parameters.AddWithValue("id", id);
            await using var r = await cmd.ExecuteReaderAsync(ct);
            while (await r.ReadAsync(ct))
                practice.Add(new ExportPracticeAttempt(r.GetInt64(0), r.GetString(1), r.GetInt64(2),
                    r.IsDBNull(3) ? null : r.GetInt64(3), r.IsDBNull(4) ? null : r.GetBoolean(4),
                    r.IsDBNull(5) ? null : r.GetInt16(5), r.IsDBNull(6) ? null : r.GetBoolean(6),
                    r.GetInt16(7), r.GetDateTime(8)));
        }

        var exams = new List<ExportExamAttempt>();
        await using (var cmd = new NpgsqlCommand("""
            SELECT exam_attempt_id, exam_id, mode, status, started_at, finished_at, xp_awarded
            FROM public.exam_attempt WHERE learner_id = @id ORDER BY started_at DESC, exam_attempt_id DESC
            """, db, tx))
        {
            cmd.Parameters.AddWithValue("id", id);
            await using var r = await cmd.ExecuteReaderAsync(ct);
            while (await r.ReadAsync(ct))
                exams.Add(new ExportExamAttempt(r.GetInt64(0), r.GetInt64(1), r.GetString(2), r.GetString(3),
                    r.GetDateTime(4), r.IsDBNull(5) ? null : r.GetDateTime(5), r.GetInt16(6)));
        }

        var submissions = new List<ExportSubmission>();
        await using (var cmd = new NpgsqlCommand("""
            SELECT assignment_id, classroom_id, exam_attempt_id, status, started_at, submitted_at, teacher_comment, commented_at
            FROM public.submission WHERE learner_id = @id ORDER BY assignment_id DESC
            """, db, tx))
        {
            cmd.Parameters.AddWithValue("id", id);
            await using var r = await cmd.ExecuteReaderAsync(ct);
            while (await r.ReadAsync(ct))
                submissions.Add(new ExportSubmission(r.GetInt64(0), r.GetInt64(1), r.IsDBNull(2) ? null : r.GetInt64(2),
                    r.GetString(3), r.IsDBNull(4) ? null : r.GetDateTime(4), r.IsDBNull(5) ? null : r.GetDateTime(5),
                    r.IsDBNull(6) ? null : r.GetString(6), r.IsDBNull(7) ? null : r.GetDateTime(7)));
        }

        await tx.CommitAsync(ct);
        return new AccountExport(DateTime.UtcNow, account, mastery, practice, exams, submissions);
    }

    public async Task<Account?> UpdateAsync(long id, AccountSettings settings, CancellationToken ct)
    {
        await using var db = await ConnectAsync(ct);
        await using var tx = await db.BeginTransactionAsync(ct);
        await using var cmd = new NpgsqlCommand("""
            UPDATE public.user_account SET full_name = @name, current_level = @level, daily_goal = @goal,
                show_furigana = @furigana, show_han_viet = @han, writing_grid = @grid,
                show_stroke_hint = @hint, sound_enabled = @sound
            WHERE user_id = @id AND status = 'ACTIVE' AND NOT must_change_password
            """, db, tx);
        cmd.Parameters.AddWithValue("id", id);
        cmd.Parameters.AddWithValue("name", settings.FullName);
        cmd.Parameters.AddWithValue("level", NpgsqlDbType.Varchar, (object?)settings.CurrentLevel ?? DBNull.Value);
        cmd.Parameters.AddWithValue("goal", (short)settings.DailyGoal);
        cmd.Parameters.AddWithValue("furigana", settings.ShowFurigana);
        cmd.Parameters.AddWithValue("han", settings.ShowHanViet);
        cmd.Parameters.AddWithValue("grid", settings.WritingGrid);
        cmd.Parameters.AddWithValue("hint", settings.ShowStrokeHint);
        cmd.Parameters.AddWithValue("sound", settings.SoundEnabled);
        if (await cmd.ExecuteNonQueryAsync(ct) == 0)
            return null;
        var account = await FindAsync(id, db, tx, ct);
        await tx.CommitAsync(ct);
        return account;
    }

    public async Task<Account?> SetPasswordAsync(long id, string? currentPassword, string newPassword, CancellationToken ct)
    {
        await using var db = await ConnectAsync(ct);
        await using var tx = await db.BeginTransactionAsync(ct);
        var account = await FindAsync(id, db, tx, ct, forUpdate: true);
        if (account is not { Status: "ACTIVE" })
            return null;
        if (account.PasswordHash is { } hash &&
            (string.IsNullOrEmpty(currentPassword) || !Password.Verify(currentPassword, hash)))
            return null;

        await using var cmd = new NpgsqlCommand("""
            UPDATE public.user_account SET password_hash = @hash, must_change_password = false,
                reset_otp_hash = NULL, reset_otp_expires_at = NULL, reset_otp_failed_count = 0
            WHERE user_id = @id
            """, db, tx);
        cmd.Parameters.AddWithValue("id", id);
        cmd.Parameters.AddWithValue("hash", Password.HashPassword(newPassword, 11));
        await cmd.ExecuteNonQueryAsync(ct);
        account = await FindAsync(id, db, tx, ct);
        await tx.CommitAsync(ct);
        return account;
    }

    public async Task<(Account? Account, string? PreviousAvatarKey)> SetAvatarAsync(long id, string? avatarKey, CancellationToken ct)
    {
        await using var db = await ConnectAsync(ct);
        await using var tx = await db.BeginTransactionAsync(ct);
        var current = await FindAsync(id, db, tx, ct, forUpdate: true);
        if (current is not { Status: "ACTIVE", MustChangePassword: false })
            return (null, null);

        await using var cmd = new NpgsqlCommand("""
            UPDATE public.user_account SET avatar_key = @key WHERE user_id = @id
            """, db, tx);
        cmd.Parameters.AddWithValue("id", id);
        cmd.Parameters.AddWithValue("key", NpgsqlDbType.Varchar, (object?)avatarKey ?? DBNull.Value);
        await cmd.ExecuteNonQueryAsync(ct);
        var updated = await FindAsync(id, db, tx, ct);
        await tx.CommitAsync(ct);
        return (updated, current.AvatarKey);
    }

    public async Task<SoftDeleteResult> SoftDeleteAsync(long id, CancellationToken ct)
    {
        await using var db = await ConnectAsync(ct);
        await using var tx = await db.BeginTransactionAsync(ct);

        string? type = null;
        string? status = null;
        await using (var lockCmd = new NpgsqlCommand(
            "SELECT account_type, status FROM public.user_account WHERE user_id = @id FOR UPDATE", db, tx))
        {
            lockCmd.Parameters.AddWithValue("id", id);
            await using var r = await lockCmd.ExecuteReaderAsync(ct);
            if (await r.ReadAsync(ct))
            {
                type = r.GetString(0);
                status = r.GetString(1);
            }
        }

        if (type != "LEARNER" || status is not ("ACTIVE" or "PENDING_DELETION"))
            return new SoftDeleteResult(SoftDeleteOutcome.Forbidden);

        await using (var classCmd = new NpgsqlCommand(
            "SELECT EXISTS(SELECT 1 FROM public.classroom WHERE teacher_id = @id AND status = 'ACTIVE')", db, tx))
        {
            classCmd.Parameters.AddWithValue("id", id);
            if ((bool)(await classCmd.ExecuteScalarAsync(ct))!)
                return new SoftDeleteResult(SoftDeleteOutcome.HasActiveClasses);
        }

        await using var cmd = new NpgsqlCommand("""
            UPDATE public.user_account
            SET status = 'PENDING_DELETION', deletion_requested_at = COALESCE(deletion_requested_at, now())
            WHERE user_id = @id
            RETURNING deletion_requested_at
            """, db, tx);
        cmd.Parameters.AddWithValue("id", id);
        var dt = (DateTime)(await cmd.ExecuteScalarAsync(ct))!;
        await tx.CommitAsync(ct);
        return new SoftDeleteResult(SoftDeleteOutcome.Deleted, dt);
    }

    public async Task<NotificationList> NotificationsAsync(long id, bool unreadOnly, string? eventType, int limit, CancellationToken ct)
    {
        await using var db = await ConnectAsync(ct);

        int unreadCount;
        await using (var countCmd = new NpgsqlCommand(
            "SELECT count(*)::int FROM public.notification WHERE recipient_id = @id AND read_at IS NULL", db))
        {
            countCmd.Parameters.AddWithValue("id", id);
            unreadCount = (int)(await countCmd.ExecuteScalarAsync(ct))!;
        }

        var results = new List<Notification>();
        if (limit > 0)
        {
            await using var cmd = new NpgsqlCommand("""
                SELECT notification_id, event_type, message, link_path, created_at, read_at
                FROM public.notification
                WHERE recipient_id = @id
                  AND (NOT @unreadOnly OR read_at IS NULL)
                  AND (@eventType IS NULL OR event_type = @eventType)
                ORDER BY created_at DESC, notification_id DESC
                LIMIT @limit
                """, db);
            cmd.Parameters.AddWithValue("id", id);
            cmd.Parameters.AddWithValue("unreadOnly", unreadOnly);
            cmd.Parameters.AddWithValue("eventType", NpgsqlDbType.Varchar, (object?)eventType ?? DBNull.Value);
            cmd.Parameters.AddWithValue("limit", limit);
            await using var reader = await cmd.ExecuteReaderAsync(ct);
            while (await reader.ReadAsync(ct))
                results.Add(new Notification(reader.GetInt64(0), reader.GetString(1), reader.GetString(2),
                    reader.IsDBNull(3) ? null : reader.GetString(3), reader.GetDateTime(4),
                    reader.IsDBNull(5) ? null : reader.GetDateTime(5)));
        }

        return new NotificationList(results, unreadCount);
    }

    public async Task<int?> ReadNotificationAsync(long id, long notificationId, CancellationToken ct)
    {
        await using var db = await ConnectAsync(ct);
        await using var tx = await db.BeginTransactionAsync(ct);
        await using (var cmd = new NpgsqlCommand("""
            UPDATE public.notification SET read_at = COALESCE(read_at, now())
            WHERE recipient_id = @id AND notification_id = @notification
            """, db, tx))
        {
            cmd.Parameters.AddWithValue("id", id);
            cmd.Parameters.AddWithValue("notification", notificationId);
            if (await cmd.ExecuteNonQueryAsync(ct) == 0)
                return null;
        }

        int unreadCount;
        await using (var countCmd = new NpgsqlCommand(
            "SELECT count(*)::int FROM public.notification WHERE recipient_id = @id AND read_at IS NULL", db, tx))
        {
            countCmd.Parameters.AddWithValue("id", id);
            unreadCount = (int)(await countCmd.ExecuteScalarAsync(ct))!;
        }

        await tx.CommitAsync(ct);
        return unreadCount;
    }

    public async Task<int> ReadAllNotificationsAsync(long id, CancellationToken ct)
    {
        await using var db = await ConnectAsync(ct);
        await using var cmd = new NpgsqlCommand("""
            UPDATE public.notification SET read_at = now()
            WHERE recipient_id = @id AND read_at IS NULL
            """, db);
        cmd.Parameters.AddWithValue("id", id);
        await cmd.ExecuteNonQueryAsync(ct);
        return 0;
    }

    private static async Task<Account?> FindAsync(long id, NpgsqlConnection db, NpgsqlTransaction? tx,
        CancellationToken ct, bool forUpdate = false)
    {
        var query = AccountQuery + " WHERE a.user_id = @id" + (forUpdate ? " FOR UPDATE OF a" : "");
        await using var cmd = new NpgsqlCommand(query, db, tx);
        cmd.Parameters.AddWithValue("id", id);
        await using var reader = await cmd.ExecuteReaderAsync(ct);
        return await reader.ReadAsync(ct) ? Read(reader) : null;
    }

    private async ValueTask<NpgsqlConnection> ConnectAsync(CancellationToken ct)
    {
        if (dataSource is null)
            throw new AccountStoreUnavailableException();
        return await dataSource.OpenConnectionAsync(ct);
    }

    private static Account Read(DbDataReader r)
    {
        var name = r.IsDBNull(7) ? "" : r.GetString(7);
        return new Account(r.GetInt64(0), r.IsDBNull(1) ? "" : r.GetString(1), r.GetString(2), r.GetBoolean(3),
            r.GetBoolean(4), r.GetString(5), r.IsDBNull(6) ? null : r.GetString(6).TrimEnd(),
            new AccountSettings(name, r.IsDBNull(8) ? null : r.GetString(8), r.GetInt16(9), r.GetBoolean(10),
                r.GetBoolean(11), r.GetString(12), r.GetBoolean(13), r.GetBoolean(14)),
            r.IsDBNull(15) ? null : r.GetString(15),
            r.IsDBNull(16) ? null : r.GetString(16),
            r.IsDBNull(17) ? null : r.GetDateTime(17),
            r.IsDBNull(18) ? null : r.GetDateTime(18));
    }
}
