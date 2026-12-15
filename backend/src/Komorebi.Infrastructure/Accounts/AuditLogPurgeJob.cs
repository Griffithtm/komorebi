using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Npgsql;

namespace Komorebi.Infrastructure.Accounts;

public sealed class AuditLogPurgeJob(
    string? adminConnectionString,
    ILogger<AuditLogPurgeJob> logger) : BackgroundService
{
    public async Task<int> PurgeOnceAsync(CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(adminConnectionString))
        {
            logger.LogWarning("Bỏ qua AuditLogPurgeJob vì chưa cấu hình ConnectionStrings:KomorebiAdmin.");
            return 0;
        }

        await using var db = new NpgsqlConnection(adminConnectionString);
        await db.OpenAsync(ct);
        await using var cmd = new NpgsqlCommand(
            "DELETE FROM public.audit_log WHERE created_at < now() - interval '180 days'", db);
        var deleted = await cmd.ExecuteNonQueryAsync(ct);
        if (deleted > 0)
            logger.LogInformation("AuditLogPurgeJob đã dọn {Count} bản ghi audit_log quá 180 ngày.", deleted);
        return deleted;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromHours(24));
        do
        {
            try { await PurgeOnceAsync(stoppingToken); }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { break; }
            catch (Exception ex) { logger.LogWarning(ex, "AuditLogPurgeJob gặp lỗi tạm thời."); }
        }
        while (await timer.WaitForNextTickAsync(stoppingToken));
    }
}
