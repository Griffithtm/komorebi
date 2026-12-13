using Komorebi.Application.Dictionary;
using Npgsql;
using NpgsqlTypes;

namespace Komorebi.Infrastructure.Dictionary;

internal sealed partial class PostgresDictionaryStore
{
    private const string ReviewQuery = """
        SELECT report.report_id, item.item_id, item.item_type, item.item_text, report.description,
               report.status, report.created_at, report.handler_note
        FROM public.content_report AS report
        JOIN public.study_item AS item ON item.item_id = report.item_id
        WHERE item.item_type IN ('KANJI', 'WORD')
        """;

    public Task<IReadOnlyList<DictionaryReport>> ListOpenAsync(CancellationToken cancellationToken) =>
        ReadAsync<IReadOnlyList<DictionaryReport>>(async connection =>
        {
            await using var command = Command(connection, ReviewQuery + """

                AND report.status = 'OPEN'
                ORDER BY report.created_at, report.report_id
                LIMIT 50
                """);
            await using var rows = await command.ExecuteReaderAsync(cancellationToken);
            var reports = new List<DictionaryReport>();
            while (await rows.ReadAsync(cancellationToken)) reports.Add(Report(rows));
            return reports;
        }, cancellationToken);

    public Task<DictionaryReport?> GetForReviewAsync(long id, CancellationToken cancellationToken) =>
        ReadAsync(connection => FindReportAsync(connection, id, null, cancellationToken), cancellationToken);

    public Task<DictionaryReport?> HandleAsync(long id, long staffId, string status, string note, string? correctedMeaning,
        CancellationToken cancellationToken) => ReadAsync<DictionaryReport?>(async connection =>
    {
        await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
        var report = await FindReportAsync(connection, id, transaction, cancellationToken);
        if (report is null) return null;
        if (report.Status != "OPEN") throw new DictionaryReportAlreadyHandledException();
        if (correctedMeaning is not null)
            await CorrectMeaningAsync(connection, transaction, report.ItemId, staffId, correctedMeaning, cancellationToken);

        const string sql = """
            WITH handled AS (
                UPDATE public.content_report
                SET status = @status, handler_note = @note, handled_by = @staff_id, handled_at = now()
                WHERE report_id = @id AND status = 'OPEN'
                RETURNING reporter_id
            )
            INSERT INTO public.notification (recipient_id, event_type, message, link_path)
            SELECT handled.reporter_id, 'REPORT_HANDLED', @message, '/learner/dictionary/reports'
            FROM handled
            """;
        await using var command = Command(connection, sql);
        command.Transaction = transaction;
        Parameter(command, "id", NpgsqlDbType.Bigint, id);
        Parameter(command, "staff_id", NpgsqlDbType.Bigint, staffId);
        Parameter(command, "status", NpgsqlDbType.Text, status);
        Parameter(command, "note", NpgsqlDbType.Text, note);
        Parameter(command, "message", NpgsqlDbType.Text, status == "RESOLVED"
            ? $"Đã sửa mục từ {report.ItemText} theo báo lỗi của bạn."
            : $"Báo lỗi của bạn về mục từ {report.ItemText} đã được bác bỏ.");
        if (await command.ExecuteNonQueryAsync(cancellationToken) != 1)
            throw new DictionaryReportAlreadyHandledException();
        await transaction.CommitAsync(cancellationToken);
        return report with { Status = status, HandlerNote = note };
    }, cancellationToken);

    private static async Task<DictionaryReport?> FindReportAsync(NpgsqlConnection connection, long id,
        NpgsqlTransaction? transaction, CancellationToken cancellationToken)
    {
        var query = ReviewQuery + "\nAND report.report_id = @id";
        if (transaction is not null) query += " FOR UPDATE OF report, item";
        await using var command = Command(connection, query);
        command.Transaction = transaction;
        Parameter(command, "id", NpgsqlDbType.Bigint, id);
        await using var rows = await command.ExecuteReaderAsync(cancellationToken);
        return await rows.ReadAsync(cancellationToken) ? Report(rows) : null;
    }

    private static async Task CorrectMeaningAsync(NpgsqlConnection connection, NpgsqlTransaction transaction, string itemId,
        long staffId, string correctedMeaning, CancellationToken cancellationToken)
    {
        const string sql = """
            WITH previous AS (
                SELECT (SELECT meaning_vi FROM public.item_meaning WHERE item_id = @item_id AND sort_order = 1) AS meaning_vi
            ), corrected AS (
                INSERT INTO public.item_meaning (item_id, sort_order, meaning_vi)
                SELECT @item_id, 1, @meaning FROM previous
                WHERE previous.meaning_vi IS DISTINCT FROM @meaning
                  AND NOT EXISTS (
                      SELECT 1 FROM public.item_meaning WHERE item_id = @item_id AND meaning_vi = @meaning AND sort_order <> 1)
                ON CONFLICT (item_id, sort_order) DO UPDATE SET meaning_vi = EXCLUDED.meaning_vi
                RETURNING meaning_vi
            )
            INSERT INTO public.item_change (item_id, field_name, old_value, new_value, change_source, changed_by)
            SELECT @item_id, 'MEANING_VI', previous.meaning_vi, corrected.meaning_vi, 'MANUAL', @staff_id
            FROM previous CROSS JOIN corrected
            """;
        await using var command = Command(connection, sql);
        command.Transaction = transaction;
        Parameter(command, "item_id", NpgsqlDbType.Bigint, long.Parse(itemId, System.Globalization.CultureInfo.InvariantCulture));
        Parameter(command, "staff_id", NpgsqlDbType.Bigint, staffId);
        Parameter(command, "meaning", NpgsqlDbType.Text, correctedMeaning);
        try
        {
            if (await command.ExecuteNonQueryAsync(cancellationToken) != 1)
                throw new DictionaryReportMeaningConflictException();
        }
        catch (PostgresException exception) when (exception.SqlState == PostgresErrorCodes.UniqueViolation &&
            exception.ConstraintName == "uq_item_meaning")
        {
            throw new DictionaryReportMeaningConflictException();
        }
    }
}
