using Komorebi.Application.Dictionary;
using Npgsql;
using NpgsqlTypes;

namespace Komorebi.Infrastructure.Dictionary;

internal sealed partial class PostgresDictionaryStore
{
    // Loại nội dung bị báo lỗi: KANJI, WORD, GRAMMAR (lấy từ study_item), còn lại là QUESTION hoặc EXAM.
    private const string ReportKind =
        "coalesce(item.item_type, CASE WHEN report.question_id IS NOT NULL THEN 'QUESTION' ELSE 'EXAM' END)";

    // Một báo lỗi có đúng một trong ba cột item_id, question_id, exam_id (ck_content_report_target), nên chỉ một LEFT JOIN khớp.
    private const string ReportQuery = $"""
        SELECT report.report_id, coalesce(report.item_id, report.question_id, report.exam_id), {ReportKind},
               coalesce(item.item_text, left(question.prompt, 100), exam.title), report.description,
               report.status, report.created_at, report.handler_note
        FROM public.content_report AS report
        LEFT JOIN public.study_item AS item ON item.item_id = report.item_id
        LEFT JOIN public.question ON question.question_id = report.question_id
        LEFT JOIN public.exam ON exam.exam_id = report.exam_id
        """;

    public Task<IReadOnlyList<DictionaryReport>> ListMineAsync(long reporterId, CancellationToken cancellationToken) =>
        ReadAsync<IReadOnlyList<DictionaryReport>>(async connection =>
        {
            await using var command = Command(connection, ReportQuery + """

                WHERE report.reporter_id = @reporter_id
                ORDER BY report.created_at DESC, report.report_id DESC
                LIMIT 50
                """);
            Parameter(command, "reporter_id", NpgsqlDbType.Bigint, reporterId);
            return await ReadReportsAsync(command, cancellationToken);
        }, cancellationToken);

    public Task<DictionaryReport?> SubmitAsync(long reporterId, long? itemId, long? questionId, long? examId, string description,
        CancellationToken cancellationToken) =>
        ReadAsync<DictionaryReport?>(async connection =>
        {
            // target có một dòng khi nội dung tồn tại. Kana không nhận báo lỗi.
            // ON CONFLICT dựa vào ux_content_report_open: mỗi người một báo lỗi OPEN cho một nội dung (BR-21).
            const string sql = """
                WITH target AS (
                    SELECT 1
                    WHERE EXISTS (SELECT 1 FROM public.study_item
                                  WHERE item_id = @item_id AND item_type IN ('KANJI', 'WORD', 'GRAMMAR'))
                       OR EXISTS (SELECT 1 FROM public.question WHERE question_id = @question_id)
                       OR EXISTS (SELECT 1 FROM public.exam WHERE exam_id = @exam_id)
                ), new_report AS (
                    INSERT INTO public.content_report (reporter_id, item_id, question_id, exam_id, description)
                    SELECT @reporter_id, @item_id, @question_id, @exam_id, @description FROM target
                    ON CONFLICT (reporter_id, item_id, question_id, exam_id) WHERE status = 'OPEN' DO NOTHING
                    RETURNING report_id
                )
                SELECT new_report.report_id FROM target LEFT JOIN new_report ON TRUE
                """;
            await using var command = Command(connection, sql);
            Parameter(command, "reporter_id", NpgsqlDbType.Bigint, reporterId);
            Parameter(command, "item_id", NpgsqlDbType.Bigint, itemId);
            Parameter(command, "question_id", NpgsqlDbType.Bigint, questionId);
            Parameter(command, "exam_id", NpgsqlDbType.Bigint, examId);
            Parameter(command, "description", NpgsqlDbType.Text, description);
            var result = await command.ExecuteScalarAsync(cancellationToken);
            if (result is null) return null;                                         // không có dòng: nội dung không tồn tại
            if (result is DBNull) throw new DictionaryReportAlreadyOpenException();  // có nội dung nhưng không chèn được
            return await FindReportAsync(connection, (long)result, null, cancellationToken);
        }, cancellationToken);

    private static async Task<IReadOnlyList<DictionaryReport>> ReadReportsAsync(NpgsqlCommand command, CancellationToken cancellationToken)
    {
        await using var rows = await command.ExecuteReaderAsync(cancellationToken);
        var reports = new List<DictionaryReport>();
        while (await rows.ReadAsync(cancellationToken)) reports.Add(Report(rows));
        return reports;
    }

    private static DictionaryReport Report(NpgsqlDataReader row) => new(Id(row, 0), Id(row, 1),
        row.GetString(2), row.GetString(3), row.GetString(4), row.GetString(5), row.GetDateTime(6), OptionalText(row, 7));
}
