using Komorebi.Application.Dictionary;
using Npgsql;
using NpgsqlTypes;

namespace Komorebi.Infrastructure.Dictionary;

internal sealed partial class PostgresDictionaryStore
{
    public Task<IReadOnlyList<DictionaryReport>> ListForReviewAsync(IReadOnlyList<string> kinds, CancellationToken cancellationToken, DictionaryReportFilter? filter = null) =>
        ReadAsync<IReadOnlyList<DictionaryReport>>(async connection =>
        {
            filter ??= new DictionaryReportFilter();
            await using var command = Command(connection, ReportQuery + $"""

                WHERE {ReportKind} = ANY(@kinds)
                  AND (@status = 'ALL' OR report.status = @status)
                  AND (@kind IS NULL OR {ReportKind} = @kind)
                  AND (@item IS NULL OR report.item_id = @item)
                  AND (@question IS NULL OR report.question_id = @question)
                  AND (@exam IS NULL OR report.exam_id = @exam)
                ORDER BY report.created_at, report.report_id
                LIMIT 50
                """);
            Parameter(command, "kinds", NpgsqlDbType.Array | NpgsqlDbType.Text, kinds.ToArray());
            Parameter(command, "status", NpgsqlDbType.Text, filter.Status);
            Parameter(command, "kind", NpgsqlDbType.Text, filter.Kind);
            Parameter(command, "item", NpgsqlDbType.Bigint, filter.ItemId);
            Parameter(command, "question", NpgsqlDbType.Bigint, filter.QuestionId);
            Parameter(command, "exam", NpgsqlDbType.Bigint, filter.ExamId);
            return await ReadReportsAsync(command, cancellationToken);
        }, cancellationToken);

    public Task<DictionaryReport?> GetForReviewAsync(long id, CancellationToken cancellationToken) =>
        ReadAsync(connection => FindReportAsync(connection, id, null, cancellationToken), cancellationToken);

    public Task<DictionaryReport?> HandleAsync(long id, IReadOnlyList<string> kinds, long staffId, string status, string note,
        string? correctedMeaning, CancellationToken cancellationToken) => ReadAsync<DictionaryReport?>(async connection =>
    {
        await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
        var report = await FindReportAsync(connection, id, transaction, cancellationToken);
        if (report is null) return null;
        if (!kinds.Contains(report.ItemKind)) throw new DictionaryReportOtherRoleException();
        if (report.Status != "OPEN") throw new DictionaryReportAlreadyHandledException();
        // Nghĩa sửa là tùy chọn: báo lỗi về cách đọc hay câu ví dụ thì sửa ở màn biên tập, ở đây chỉ đóng báo lỗi.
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
            ? $"Báo lỗi của bạn về {report.ItemText} đã được xử lý."
            : $"Báo lỗi của bạn về {report.ItemText} đã được bác bỏ.");
        if (await command.ExecuteNonQueryAsync(cancellationToken) != 1)
            throw new DictionaryReportAlreadyHandledException();
        await transaction.CommitAsync(cancellationToken);
        return report with { Status = status, HandlerNote = note };
    }, cancellationToken);

    private static async Task<DictionaryReport?> FindReportAsync(NpgsqlConnection connection, long id,
        NpgsqlTransaction? transaction, CancellationToken cancellationToken)
    {
        var query = ReportQuery + "\nWHERE report.report_id = @id";
        // Chỉ khóa được bảng không nằm phía LEFT JOIN; mục từ được khóa riêng trong CorrectMeaningAsync.
        if (transaction is not null) query += " FOR UPDATE OF report";
        await using var command = Command(connection, query);
        command.Transaction = transaction;
        Parameter(command, "id", NpgsqlDbType.Bigint, id);
        await using var rows = await command.ExecuteReaderAsync(cancellationToken);
        return await rows.ReadAsync(cancellationToken) ? Report(rows) : null;
    }

    private static async Task CorrectMeaningAsync(NpgsqlConnection connection, NpgsqlTransaction transaction, string itemId,
        long staffId, string correctedMeaning, CancellationToken cancellationToken)
    {
        var itemKey = long.Parse(itemId, System.Globalization.CultureInfo.InvariantCulture);
        // Khóa mục từ trước khi sửa nghĩa, để không ghi đè lên một lần sửa ở màn biên tập đang chạy cùng lúc.
        await LoadItemAsync(connection, transaction, "item.item_id = @item_id",
            lockCommand => Parameter(lockCommand, "item_id", NpgsqlDbType.Bigint, itemKey), cancellationToken);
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
        Parameter(command, "item_id", NpgsqlDbType.Bigint, itemKey);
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
