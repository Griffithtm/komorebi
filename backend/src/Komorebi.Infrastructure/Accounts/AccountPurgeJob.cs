using Komorebi.Application.Accounts;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Npgsql;

namespace Komorebi.Infrastructure.Accounts;

public sealed class AccountPurgeJob(
    NpgsqlDataSource? dataSource,
    IAvatarStorage avatarStorage,
    ILogger<AccountPurgeJob> logger) : BackgroundService
{
    public async Task<int> PurgeOnceAsync(CancellationToken ct)
    {
        if (dataSource is null)
            return 0;

        var avatarKeys = new List<string>();
        var purged = 0;

        await using var db = await dataSource.OpenConnectionAsync(ct);
        await using var tx = await db.BeginTransactionAsync(ct);
        await using (var cmd = new NpgsqlCommand("""
            WITH expired AS (
                SELECT user_id, avatar_key
                FROM public.user_account
                WHERE status = 'PENDING_DELETION'
                  AND deletion_requested_at <= now() - interval '30 days'
                FOR UPDATE SKIP LOCKED
            )
            UPDATE public.user_account u
            SET status = 'DELETED',
                deleted_at = now(),
                deletion_requested_at = NULL,
                email = NULL,
                full_name = NULL,
                password_hash = NULL,
                google_sub = NULL,
                avatar_key = NULL,
                reset_otp_hash = NULL,
                reset_otp_expires_at = NULL,
                reset_otp_failed_count = 0,
                failed_login_count = 0,
                locked_until = NULL
            FROM expired
            WHERE u.user_id = expired.user_id
            RETURNING expired.avatar_key
            """, db, tx))
        await using (var reader = await cmd.ExecuteReaderAsync(ct))
        {
            while (await reader.ReadAsync(ct))
            {
                purged++;
                if (!reader.IsDBNull(0))
                    avatarKeys.Add(reader.GetString(0));
            }
        }
        await tx.CommitAsync(ct);

        foreach (var key in avatarKeys)
        {
            try { await avatarStorage.DeleteAsync(key, ct); }
            catch (Exception ex) { logger.LogWarning(ex, "Không thể xóa tệp ảnh đại diện khi dọn tài khoản."); }
        }

        if (purged > 0)
            logger.LogInformation("AccountPurgeJob đã xóa hẳn {Count} tài khoản quá hạn 30 ngày.", purged);
        return purged;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromHours(24));
        do
        {
            try { await PurgeOnceAsync(stoppingToken); }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { break; }
            catch (Exception ex) { logger.LogWarning(ex, "AccountPurgeJob gặp lỗi tạm thời."); }
        }
        while (await timer.WaitForNextTickAsync(stoppingToken));
    }
}
