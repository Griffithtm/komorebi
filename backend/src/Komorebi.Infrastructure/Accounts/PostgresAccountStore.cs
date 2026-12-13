using System.Data.Common;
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
        a.daily_goal, a.show_furigana, a.show_han_viet, a.writing_grid, a.show_stroke_hint, a.sound_enabled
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

    public async Task<Account?> LoginAsync(string email, string password, CancellationToken ct)
    {
        await using var db = await ConnectAsync(ct);
        await using var tx = await db.BeginTransactionAsync(ct);
        await using var cmd = new NpgsqlCommand("SELECT " + Columns + """
            , a.failed_login_count, a.locked_until
            FROM public.user_account a LEFT JOIN public.v_teacher t ON t.teacher_id = a.user_id
            WHERE lower(a.email) = lower(@email) FOR UPDATE OF a
            """, db, tx);
        cmd.Parameters.AddWithValue("email", email);
        Account? account = null;
        short failures = 0;
        DateTime? until = null;
        await using (var reader = await cmd.ExecuteReaderAsync(ct))
        {
            if (await reader.ReadAsync(ct))
            {
                account = Read(reader);
                failures = reader.GetInt16(15);
                until = reader.IsDBNull(16) ? null : reader.GetDateTime(16);
            }
        }

        var now = DateTime.UtcNow;
        var correct = Password.Verify(password, account?.PasswordHash ?? DummyHash);
        if (account is not { Status: "ACTIVE", PasswordHash: not null } || until > now)
            return null;
        var nextFailures = correct ? 0 : until.HasValue ? 1 : Math.Min(failures + 1, 5);
        await using var update = new NpgsqlCommand("""
            UPDATE public.user_account SET failed_login_count = @failures,
                locked_until = @until,
                last_login_at = CASE WHEN @correct THEN @now ELSE last_login_at END
            WHERE user_id = @id
            """, db, tx);
        update.Parameters.AddWithValue("id", account.UserId);
        update.Parameters.AddWithValue("failures", (short)nextFailures);
        update.Parameters.AddWithValue("until", NpgsqlDbType.TimestampTz,
            nextFailures == 5 ? now.AddMinutes(15) : DBNull.Value);
        update.Parameters.AddWithValue("now", now);
        update.Parameters.AddWithValue("correct", correct);
        await update.ExecuteNonQueryAsync(ct);
        await tx.CommitAsync(ct);
        return correct ? account : null;
    }

    public async Task<Account?> FindAsync(long id, CancellationToken ct)
    {
        await using var db = await ConnectAsync(ct);
        return await FindAsync(id, db, null, ct);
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

    public async Task<Account?> ChangePasswordAsync(long id, string oldPassword, string newPassword, CancellationToken ct)
    {
        await using var db = await ConnectAsync(ct);
        await using var tx = await db.BeginTransactionAsync(ct);
        var account = await FindAsync(id, db, tx, ct, forUpdate: true);
        if (account is not { Status: "ACTIVE", PasswordHash: { } hash } || !Password.Verify(oldPassword, hash))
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

    public async Task<IReadOnlyList<Notification>> NotificationsAsync(long id, CancellationToken ct)
    {
        await using var db = await ConnectAsync(ct);
        await using var cmd = new NpgsqlCommand("""
            SELECT notification_id, event_type, message, link_path, created_at, read_at FROM public.notification
            WHERE recipient_id = @id ORDER BY created_at DESC, notification_id DESC LIMIT 50
            """, db);
        cmd.Parameters.AddWithValue("id", id);
        await using var reader = await cmd.ExecuteReaderAsync(ct);
        var results = new List<Notification>();
        while (await reader.ReadAsync(ct))
            results.Add(new Notification(reader.GetInt64(0), reader.GetString(1), reader.GetString(2),
                reader.IsDBNull(3) ? null : reader.GetString(3), reader.GetDateTime(4),
                reader.IsDBNull(5) ? null : reader.GetDateTime(5)));
        return results;
    }

    public async Task<bool> ReadNotificationAsync(long id, long notificationId, CancellationToken ct)
    {
        await using var db = await ConnectAsync(ct);
        await using var cmd = new NpgsqlCommand("""
            UPDATE public.notification SET read_at = COALESCE(read_at, now())
            WHERE recipient_id = @id AND notification_id = @notification
            """, db);
        cmd.Parameters.AddWithValue("id", id);
        cmd.Parameters.AddWithValue("notification", notificationId);
        return await cmd.ExecuteNonQueryAsync(ct) > 0;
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
                r.GetBoolean(11), r.GetString(12), r.GetBoolean(13), r.GetBoolean(14)));
    }
}
