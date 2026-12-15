using Komorebi.Application.Dictionary;
using NpgsqlTypes;

namespace Komorebi.Infrastructure.Dictionary;

internal sealed partial class PostgresDictionaryStore
{
    // FR-807, BR-19, BR-21: gom mỗi bảng một lần và đệm nhóm rỗng bằng VALUES, tránh truy vấn từng mục.
    public Task<DictionaryDashboard> DashboardAsync(CancellationToken cancellationToken) => ReadAsync(async connection =>
    {
        const string sql = """
            WITH item_counts AS (
                SELECT level_code, count(*) FILTER (WHERE NOT meaning_vi_verified)::integer AS unverified,
                       count(*) FILTER (WHERE topic_id IS NULL)::integer AS without_topic
                FROM public.study_item WHERE item_type IN ('KANJI', 'WORD') GROUP BY level_code
            ), report_counts AS (
                SELECT item.item_type, count(*)::integer AS total
                FROM public.content_report AS report JOIN public.study_item AS item ON item.item_id = report.item_id
                WHERE report.status = 'OPEN' AND item.item_type IN ('KANJI', 'WORD') GROUP BY item.item_type
            ), question_counts AS (
                SELECT level_code, section_code, count(*)::integer AS total
                FROM public.question WHERE level_code IN ('N5', 'N4') GROUP BY level_code, section_code
            )
            SELECT 'LEVEL' AS category, levels.code AS key, '' AS section,
                   coalesce(counts.unverified, 0) AS first_count, coalesce(counts.without_topic, 0) AS second_count
            FROM (VALUES ('N5'), ('N4')) AS levels(code)
            LEFT JOIN item_counts AS counts ON counts.level_code = levels.code
            UNION ALL
            SELECT 'REPORT', kinds.code, '', coalesce(counts.total, 0), 0
            FROM (VALUES ('KANJI'), ('WORD')) AS kinds(code)
            LEFT JOIN report_counts AS counts ON counts.item_type = kinds.code
            UNION ALL
            SELECT 'QUESTION', levels.code, sections.code, coalesce(counts.total, 0), 0
            FROM (VALUES ('N5'), ('N4')) AS levels(code)
            CROSS JOIN (VALUES ('VOCABULARY'), ('GRAMMAR_READING'), ('LISTENING')) AS sections(code)
            LEFT JOIN question_counts AS counts ON counts.level_code = levels.code AND counts.section_code = sections.code
            ORDER BY category, key DESC, section
            """;
        await using var command = Command(connection, sql);
        await using var rows = await command.ExecuteReaderAsync(cancellationToken);
        var levels = new List<DictionaryDashboardLevel>();
        var reports = new List<DictionaryDashboardReport>();
        var questions = new List<DictionaryDashboardQuestion>();
        while (await rows.ReadAsync(cancellationToken))
        {
            switch (rows.GetString(0))
            {
                case "LEVEL": levels.Add(new DictionaryDashboardLevel(rows.GetString(1), rows.GetInt32(3), rows.GetInt32(4))); break;
                case "REPORT": reports.Add(new DictionaryDashboardReport(rows.GetString(1), rows.GetInt32(3))); break;
                case "QUESTION": questions.Add(new DictionaryDashboardQuestion(rows.GetString(1), rows.GetString(2), rows.GetInt32(3))); break;
            }
        }
        return new DictionaryDashboard(levels, reports, questions);
    }, cancellationToken);

    // BR-20: lọc người sửa trước LIMIT và dùng mã làm khóa phụ khi cùng thời điểm nhập.
    public Task<IReadOnlyList<DictionaryRecentChange>> MyChangesAsync(long staffId, CancellationToken cancellationToken) =>
        ReadAsync<IReadOnlyList<DictionaryRecentChange>>(async connection =>
        {
            const string sql = """
                SELECT change.item_change_id, item.item_id, item.item_text, change.field_name,
                       change.old_value, change.new_value, change.change_source, change.changed_at
                FROM public.item_change AS change JOIN public.study_item AS item ON item.item_id = change.item_id
                WHERE change.changed_by = @staff AND item.item_type IN ('KANJI', 'WORD')
                ORDER BY change.changed_at DESC, change.item_change_id DESC LIMIT 20
                """;
            await using var command = Command(connection, sql);
            Parameter(command, "staff", NpgsqlDbType.Bigint, staffId);
            await using var rows = await command.ExecuteReaderAsync(cancellationToken);
            var result = new List<DictionaryRecentChange>();
            while (await rows.ReadAsync(cancellationToken))
                result.Add(new DictionaryRecentChange(Id(rows, 0), Id(rows, 1), rows.GetString(2), rows.GetString(3),
                    OptionalText(rows, 4), OptionalText(rows, 5), rows.GetString(6), rows.GetDateTime(7)));
            return result;
        }, cancellationToken);

    // FR-807: chỉ lấy thông báo bị gỡ của chính mình; tuyệt đối không đánh dấu đã đọc.
    public Task<IReadOnlyList<DictionaryTakenDown>> TakenDownAsync(long staffId, CancellationToken cancellationToken) =>
        ReadAsync<IReadOnlyList<DictionaryTakenDown>>(async connection =>
        {
            const string sql = """
                SELECT notification_id, message, created_at FROM public.notification
                WHERE recipient_id = @staff AND event_type = 'CONTENT_TAKEN_DOWN'
                ORDER BY created_at DESC, notification_id DESC LIMIT 20
                """;
            await using var command = Command(connection, sql);
            Parameter(command, "staff", NpgsqlDbType.Bigint, staffId);
            await using var rows = await command.ExecuteReaderAsync(cancellationToken);
            var result = new List<DictionaryTakenDown>();
            while (await rows.ReadAsync(cancellationToken))
                result.Add(new DictionaryTakenDown(Id(rows, 0), rows.GetString(1), rows.GetDateTime(2)));
            return result;
        }, cancellationToken);
}
