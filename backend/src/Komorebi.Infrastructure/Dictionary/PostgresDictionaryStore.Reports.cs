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

    public Task<IReadOnlyList<DictionaryReport>> ListMineAsync(long reporterId, CancellationToken cancellationToken, string? status = null) =>
        ReadAsync<IReadOnlyList<DictionaryReport>>(async connection =>
        {
            await using var command = Command(connection, ReportQuery + """

                WHERE report.reporter_id = @reporter_id AND (@status IS NULL OR report.status = @status)
                ORDER BY report.created_at DESC, report.report_id DESC
                LIMIT 50
                """);
            Parameter(command, "reporter_id", NpgsqlDbType.Bigint, reporterId);
            Parameter(command, "status", NpgsqlDbType.Text, status);
            return await ReadReportsAsync(command, cancellationToken);
        }, cancellationToken);

    public Task<DictionaryReport?> SubmitAsync(long reporterId, long? itemId, long? questionId, long? examId, string description,
        CancellationToken cancellationToken) =>
        ReadAsync<DictionaryReport?>(async connection =>
        {
            // target có một dòng khi người gửi được thấy nội dung đó, để không lộ câu hỏi hay tên đề chưa công bố:
            // - kanji, từ; điểm ngữ pháp có phiên bản đã công bố (kana không nhận báo lỗi);
            // - đề đã công bố, hoặc đề người gửi đã làm (đề tự sinh, đề bị ẩn sau khi làm);
            // - câu hỏi chưa bị gỡ, nằm trong phiên bản ngữ pháp đã công bố hoặc trong một đề như trên.
            // ON CONFLICT dựa vào ux_content_report_open: mỗi người một báo lỗi OPEN cho một nội dung (BR-21).
            const string sql = """
                WITH visible_exam AS (
                    SELECT exam.exam_id FROM public.exam
                    WHERE exam.status = 'PUBLISHED'
                       OR EXISTS (SELECT 1 FROM public.exam_attempt AS attempt
                                  WHERE attempt.exam_id = exam.exam_id AND attempt.learner_id = @reporter_id)
                ), published_grammar AS (
                    SELECT version.item_id, version.grammar_version_id FROM public.grammar_version AS version
                    WHERE version.status = 'PUBLISHED'
                ), target AS (
                    SELECT 1
                    WHERE EXISTS (SELECT 1 FROM public.study_item AS item
                                  WHERE item.item_id = @item_id AND (item.item_type IN ('KANJI', 'WORD') OR
                                        item.item_type = 'GRAMMAR' AND item.item_id IN (SELECT item_id FROM published_grammar)))
                       OR EXISTS (SELECT 1 FROM public.question
                                  WHERE question.question_id = @question_id AND question.taken_down_at IS NULL
                                    AND (question.grammar_version_id IN (SELECT grammar_version_id FROM published_grammar)
                                         OR question.question_id IN (SELECT link.question_id FROM public.exam_question AS link
                                                                     JOIN visible_exam USING (exam_id))))
                       OR EXISTS (SELECT 1 FROM visible_exam WHERE visible_exam.exam_id = @exam_id)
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

    // BR-21: sửa và rút chia sẻ khóa chủ sở hữu/trạng thái với thao tác xử lý báo lỗi.
    public Task<DictionaryReport?> EditDescriptionAsync(long id, long reporterId, string description, CancellationToken cancellationToken) =>
        ChangeOwnReportAsync(id, reporterId, description, cancellationToken);

    // BR-21: giá trị null là rút báo lỗi; kết quả null nghĩa là không thuộc người gửi.
    public async Task<bool> WithdrawAsync(long id, long reporterId, CancellationToken cancellationToken) =>
        await ChangeOwnReportAsync(id, reporterId, null, cancellationToken) is not null;

    // BR-21: khóa và kiểm quyền trước trạng thái, để báo lỗi của người khác luôn là 404.
    private Task<DictionaryReport?> ChangeOwnReportAsync(long id, long reporterId, string? description, CancellationToken cancellationToken) =>
        ReadAsync<DictionaryReport?>(async connection =>
        {
            await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
            await using (var find = Command(connection, "SELECT status FROM public.content_report WHERE report_id = @id AND reporter_id = @owner FOR UPDATE"))
            {
                find.Transaction = transaction;
                Parameter(find, "id", NpgsqlDbType.Bigint, id);
                Parameter(find, "owner", NpgsqlDbType.Bigint, reporterId);
                var status = await find.ExecuteScalarAsync(cancellationToken) as string;
                if (status is null) return null;
                if (status != "OPEN") throw new DictionaryReportAlreadyHandledException();
            }
            var report = await FindReportAsync(connection, id, transaction, cancellationToken);
            await using var command = Command(connection, description is null
                ? "DELETE FROM public.content_report WHERE report_id = @id"
                : "UPDATE public.content_report SET description = @description WHERE report_id = @id");
            command.Transaction = transaction;
            Parameter(command, "id", NpgsqlDbType.Bigint, id);
            if (description is not null) Parameter(command, "description", NpgsqlDbType.Text, description);
            await command.ExecuteNonQueryAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
            return report! with { Description = description ?? report.Description };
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
