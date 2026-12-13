using Komorebi.Application.Dictionary;
using Npgsql;
using NpgsqlTypes;

namespace Komorebi.Infrastructure.Dictionary;

internal sealed partial class PostgresDictionaryStore
{
    public Task<IReadOnlyList<DictionaryReport>> ListMineAsync(long reporterId, CancellationToken cancellationToken) =>
        ReadAsync<IReadOnlyList<DictionaryReport>>(async connection =>
        {
            const string sql = """
                SELECT report.report_id, item.item_id, item.item_type, item.item_text, report.description,
                       report.status, report.created_at, report.handler_note
                FROM public.content_report AS report
                JOIN public.study_item AS item ON item.item_id = report.item_id
                WHERE report.reporter_id = @reporter_id AND item.item_type IN ('KANJI', 'WORD')
                ORDER BY report.created_at DESC, report.report_id DESC
                LIMIT 50
                """;
            await using var command = Command(connection, sql);
            Parameter(command, "reporter_id", NpgsqlDbType.Bigint, reporterId);
            await using var rows = await command.ExecuteReaderAsync(cancellationToken);
            var reports = new List<DictionaryReport>();
            while (await rows.ReadAsync(cancellationToken)) reports.Add(Report(rows));
            return reports;
        }, cancellationToken);

    public Task<DictionaryReport?> SubmitAsync(long reporterId, long itemId, string description, CancellationToken cancellationToken) =>
        ReadAsync<DictionaryReport?>(async connection =>
        {
            const string sql = """
                WITH target AS (
                    SELECT item.item_id, item.item_type, item.item_text
                    FROM public.study_item AS item
                    WHERE item.item_id = @item_id AND item.item_type IN ('KANJI', 'WORD')
                ), new_report AS (
                    INSERT INTO public.content_report (reporter_id, item_id, description)
                    SELECT @reporter_id, target.item_id, @description FROM target
                    ON CONFLICT (reporter_id, item_id, question_id, exam_id) WHERE status = 'OPEN' DO NOTHING
                    RETURNING report_id, item_id, description, status, created_at, handler_note
                )
                SELECT report.report_id, target.item_id, target.item_type, target.item_text, report.description,
                       report.status, report.created_at, report.handler_note
                FROM target LEFT JOIN new_report AS report ON report.item_id = target.item_id
                """;
            await using var command = Command(connection, sql);
            Parameter(command, "reporter_id", NpgsqlDbType.Bigint, reporterId);
            Parameter(command, "item_id", NpgsqlDbType.Bigint, itemId);
            Parameter(command, "description", NpgsqlDbType.Text, description);
            await using var rows = await command.ExecuteReaderAsync(cancellationToken);
            if (!await rows.ReadAsync(cancellationToken)) return null;
            if (rows.IsDBNull(0)) throw new DictionaryReportAlreadyOpenException();
            return Report(rows);
        }, cancellationToken);

    private static DictionaryReport Report(NpgsqlDataReader row) => new(Id(row, 0), Id(row, 1),
        row.GetString(2), row.GetString(3), row.GetString(4), row.GetString(5), row.GetDateTime(6), OptionalText(row, 7));
}
