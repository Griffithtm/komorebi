using System.Globalization;
using Komorebi.Application.Dictionary;
using Komorebi.Domain.Dictionary;
using Npgsql;
using NpgsqlTypes;

namespace Komorebi.Infrastructure.Dictionary;

internal sealed partial class PostgresDictionaryStore(string? connectionString) : IPublicDictionaryReader, IDictionaryReports
{
    private const string ItemColumns = """
        item.item_id, item.item_type, item.item_text, item.level_code,
        coalesce(item.reading, concat_ws(' · ', item.onyomi, item.kunyomi)) AS reading,
        (SELECT meaning.meaning_vi FROM public.item_meaning AS meaning WHERE meaning.item_id = item.item_id
         ORDER BY meaning.sort_order LIMIT 1) AS meaning_vi,
        item.meaning_vi_verified,
        CASE WHEN @learner IS NOT NULL THEN coalesce((SELECT mastery.mastery_level FROM public.mastery AS mastery
             WHERE mastery.item_id = item.item_id AND mastery.learner_id = @learner), 0)::integer END AS mastery_level
        """;

    public Task<DictionaryPage> SearchAsync(DictionaryFilter filter, CancellationToken cancellationToken) => ReadAsync(async connection =>
    {
        const string sql = """
            SELECT {{ItemColumns}}
            FROM public.study_item AS item
            LEFT JOIN public.mastery AS learned ON learned.item_id = item.item_id AND learned.learner_id = @learner
            WHERE item.item_type IN ('KANJI', 'WORD')
              AND (NOT @due OR learned.due_on <= public.vn_date(now()))
              AND (@radical IS NULL OR item.radical = @radical)
              AND (@strokes IS NULL OR item.stroke_count = @strokes)
              AND (@mastery IS NULL OR (@mastery = 'NEW' AND learned.item_id IS NULL)
                   OR (@mastery = 'LEARNING' AND learned.mastery_level BETWEEN 1 AND 3)
                   OR (@mastery = 'MASTERED' AND learned.mastery_level >= 4))
              AND (@kind IS NULL OR item.item_type = @kind)
              AND (@level IS NULL OR item.level_code = @level)
              AND (@topic_id IS NULL OR item.topic_id = @topic_id)
              AND (NOT @without_topic OR item.topic_id IS NULL)
              AND (@verified IS NULL OR item.meaning_vi_verified = @verified)
              AND (@example_source IS NULL OR EXISTS (SELECT 1 FROM public.example_sentence AS example
                   WHERE example.item_id = item.item_id AND example.source = @example_source))
              AND (@q IS NULL OR strpos(item.item_text, @q) > 0
                   OR strpos(public.f_unaccent(lower(item.han_viet)), public.f_unaccent(lower(@q))) > 0
                   OR EXISTS (SELECT 1 FROM public.item_meaning AS meaning WHERE meaning.item_id = item.item_id
                              AND strpos(public.f_unaccent(lower(meaning.meaning_vi)), public.f_unaccent(lower(@q))) > 0)
                   OR strpos(concat_ws(' ', item.reading, item.onyomi, item.kunyomi), @q) > 0
                   OR (@hiragana IS NOT NULL AND (strpos(item.item_text, @hiragana) > 0 OR strpos(item.item_text, @katakana) > 0
                       OR strpos(replace(concat_ws(' ', item.reading, item.onyomi, item.kunyomi), '.', ''), @hiragana) > 0
                       OR strpos(replace(concat_ws(' ', item.reading, item.onyomi, item.kunyomi), '.', ''), @katakana) > 0)))
            ORDER BY (item.item_text = @q) IS TRUE DESC, item.level_code DESC, item.item_text, item.item_id
            LIMIT @limit OFFSET @offset
            """;
        await using var command = Command(connection, sql.Replace("{{ItemColumns}}", ItemColumns));
        var hiragana = filter.Query is null ? null : KanaSearch.Hiragana(filter.Query);
        Parameter(command, "q", NpgsqlDbType.Text, filter.Query);
        Parameter(command, "due", NpgsqlDbType.Boolean, filter.Due);
        Parameter(command, "radical", NpgsqlDbType.Text, filter.Radical);
        Parameter(command, "strokes", NpgsqlDbType.Integer, filter.StrokeCount);
        Parameter(command, "mastery", NpgsqlDbType.Text, filter.Mastery);
        Parameter(command, "kind", NpgsqlDbType.Text, filter.Kind);
        Parameter(command, "level", NpgsqlDbType.Text, filter.Level);
        Parameter(command, "topic_id", NpgsqlDbType.Bigint, filter.TopicId);
        Parameter(command, "without_topic", NpgsqlDbType.Boolean, filter.WithoutTopic);
        Parameter(command, "verified", NpgsqlDbType.Boolean, filter.Verified);
        Parameter(command, "example_source", NpgsqlDbType.Text, filter.ExampleSource);
        Parameter(command, "hiragana", NpgsqlDbType.Text, hiragana);
        Parameter(command, "katakana", NpgsqlDbType.Text, hiragana is null ? null : KanaSearch.Katakana(hiragana));
        Parameter(command, "limit", NpgsqlDbType.Integer, filter.Limit + 1);
        Parameter(command, "offset", NpgsqlDbType.Integer, filter.Offset);
        Parameter(command, "learner", NpgsqlDbType.Bigint, filter.LearnerId);
        var items = await ReadItemsAsync(command, cancellationToken);
        if (items.Count <= filter.Limit) return new DictionaryPage(items, false);
        items.RemoveAt(items.Count - 1);
        return new DictionaryPage(items, true);
    }, cancellationToken);

    public Task<DictionaryDetail?> GetAsync(long id, long? learnerId, CancellationToken cancellationToken) => ReadAsync<DictionaryDetail?>(async connection =>
    {
        const string sql = """
            SELECT {{ItemColumns}},
                   ARRAY(SELECT meaning.meaning_vi FROM public.item_meaning AS meaning WHERE meaning.item_id = item.item_id
                         ORDER BY meaning.sort_order),
                   item.meaning_en, topic.topic_id, topic.topic_name, item.onyomi, item.kunyomi, item.han_viet,
                   item.radical, item.stroke_count, item.stroke_svg_key, item.furigana, item.part_of_speech, item.audio_key
            FROM public.study_item AS item
            LEFT JOIN public.topic AS topic ON topic.topic_id = item.topic_id
            WHERE item.item_id = @id AND item.item_type IN ('KANJI', 'WORD')
            """;
        await using var command = Command(connection, sql.Replace("{{ItemColumns}}", ItemColumns));
        Parameter(command, "id", NpgsqlDbType.Bigint, id);
        Parameter(command, "learner", NpgsqlDbType.Bigint, learnerId);
        DictionaryDetail detail;
        await using (var row = await command.ExecuteReaderAsync(cancellationToken))
        {
            if (!await row.ReadAsync(cancellationToken)) return null;
            // Cột 0–7 là ItemColumns (đọc bằng Item); chi tiết bắt đầu từ cột 8.
            var topic = row.IsDBNull(10) ? null : new DictionaryTopicSummary(Id(row, 10), row.GetString(11));
            detail = new DictionaryDetail(Item(row), row.GetFieldValue<string[]>(8), OptionalText(row, 9), topic,
                OptionalText(row, 12), OptionalText(row, 13), OptionalText(row, 14), OptionalText(row, 15),
                row.IsDBNull(16) ? null : row.GetInt16(16), OptionalText(row, 17), OptionalText(row, 18),
                OptionalText(row, 19), OptionalText(row, 20), [], [], []);
        }

        return detail.Item.Kind == "WORD"
            ? detail with { Examples = await ExamplesAsync(connection, id, cancellationToken),
                KanjiParts = await KanjiPartsAsync(connection, detail.Item.Text, cancellationToken) }
            : detail with { RelatedWords = await RelatedWordsAsync(connection, id, detail.Item.Text, learnerId, cancellationToken) };
    }, cancellationToken);

    // BR-18: một câu nhóm cả hai cấp, nullif/coalesce giữ cấp rỗng ở 0% mà không chia cho 0.
    public Task<IReadOnlyList<DictionaryLevelProgress>> ProgressAsync(long learnerId, CancellationToken cancellationToken) =>
        ReadAsync<IReadOnlyList<DictionaryLevelProgress>>(async connection =>
        {
            const string sql = """
                SELECT levels.code, count(item.item_id)::integer,
                       count(learned.item_id) FILTER (WHERE learned.mastery_level >= 4)::integer,
                       coalesce((count(learned.item_id) FILTER (WHERE learned.mastery_level >= 4) * 100
                                 / nullif(count(item.item_id), 0)), 0)::integer
                FROM (VALUES ('N5', 1), ('N4', 2)) AS levels(code, position)
                LEFT JOIN public.study_item AS item ON item.level_code = levels.code AND item.item_type IN ('KANJI', 'WORD')
                LEFT JOIN public.mastery AS learned ON learned.item_id = item.item_id AND learned.learner_id = @learner
                GROUP BY levels.code, levels.position
                ORDER BY levels.position
                """;
            await using var command = Command(connection, sql);
            Parameter(command, "learner", NpgsqlDbType.Bigint, learnerId);
            await using var rows = await command.ExecuteReaderAsync(cancellationToken);
            var result = new List<DictionaryLevelProgress>();
            while (await rows.ReadAsync(cancellationToken))
                result.Add(new DictionaryLevelProgress(rows.GetString(0), rows.GetInt32(1), rows.GetInt32(2), rows.GetInt32(3)));
            return result;
        }, cancellationToken);

    public Task<IReadOnlyList<DictionaryTopic>> ListTopicsAsync(string? level, long? learnerId, CancellationToken cancellationToken) =>
        ReadAsync<IReadOnlyList<DictionaryTopic>>(async connection =>
        {
            // % thuộc = số mục có mức ≥ 4 (P-01) ÷ số mục của chủ đề × 100, chia nguyên nên làm tròn xuống. Chủ đề rỗng là 0%.
            const string sql = """
                SELECT topic.topic_id, topic.topic_name, topic.level_code, topic.sort_order, counts.item_count,
                       CASE WHEN @learner IS NOT NULL THEN
                           CASE WHEN counts.item_count = 0 THEN 0 ELSE counts.mastered * 100 / counts.item_count END END
                FROM public.topic AS topic
                CROSS JOIN LATERAL (
                    SELECT count(*)::integer AS item_count,
                           count(*) FILTER (WHERE mastery.mastery_level >= 4)::integer AS mastered
                    FROM public.study_item AS item
                    LEFT JOIN public.mastery AS mastery ON mastery.item_id = item.item_id AND mastery.learner_id = @learner
                    WHERE item.topic_id = topic.topic_id) AS counts
                WHERE @level IS NULL OR topic.level_code = @level
                ORDER BY topic.level_code DESC, topic.sort_order, topic.topic_id
                """;
            await using var command = Command(connection, sql);
            Parameter(command, "level", NpgsqlDbType.Text, level);
            Parameter(command, "learner", NpgsqlDbType.Bigint, learnerId);
            await using var rows = await command.ExecuteReaderAsync(cancellationToken);
            var topics = new List<DictionaryTopic>();
            while (await rows.ReadAsync(cancellationToken))
                topics.Add(new DictionaryTopic(Id(rows, 0), rows.GetString(1), rows.GetString(2), rows.GetInt16(3), rows.GetInt32(4),
                    rows.IsDBNull(5) ? null : rows.GetInt32(5)));
            return topics;
        }, cancellationToken);

    // FR-204: chỉ lấy chữ KANJI có thật, bỏ trùng và sắp theo vị trí đầu trong từ.
    private static async Task<IReadOnlyList<DictionaryKanjiPart>> KanjiPartsAsync(NpgsqlConnection connection, string text, CancellationToken cancellationToken)
    {
        const string sql = """
            SELECT item.item_id, item.item_text,
                   (SELECT meaning_vi FROM public.item_meaning WHERE item_id = item.item_id ORDER BY sort_order LIMIT 1), item.level_code
            FROM public.study_item AS item
            WHERE item.item_type = 'KANJI' AND char_length(item.item_text) = 1 AND strpos(@text, item.item_text) > 0
            ORDER BY strpos(@text, item.item_text), item.item_id
            """;
        await using var command = Command(connection, sql);
        Parameter(command, "text", NpgsqlDbType.Text, text);
        await using var rows = await command.ExecuteReaderAsync(cancellationToken);
        var parts = new List<DictionaryKanjiPart>();
        while (await rows.ReadAsync(cancellationToken))
            parts.Add(new DictionaryKanjiPart(Id(rows, 0), rows.GetString(1), OptionalText(rows, 2), rows.GetString(3)));
        return parts;
    }

    private static async Task<List<DictionaryItem>> RelatedWordsAsync(NpgsqlConnection connection, long id, string text,
        long? learnerId, CancellationToken cancellationToken)
    {
        const string sql = """
            SELECT {{ItemColumns}}
            FROM public.study_item AS item
            WHERE item.item_type = 'WORD' AND strpos(item.item_text, @text) > 0
            ORDER BY (item.topic_id = (SELECT kanji.topic_id FROM public.study_item AS kanji WHERE kanji.item_id = @id)) IS TRUE DESC,
                     item.level_code DESC, char_length(item.item_text), item.item_text, item.item_id
            LIMIT 8
            """;
        await using var command = Command(connection, sql.Replace("{{ItemColumns}}", ItemColumns));
        Parameter(command, "id", NpgsqlDbType.Bigint, id);
        Parameter(command, "text", NpgsqlDbType.Text, text);
        Parameter(command, "learner", NpgsqlDbType.Bigint, learnerId);
        return await ReadItemsAsync(command, cancellationToken);
    }

    private static async Task<IReadOnlyList<DictionaryExample>> ExamplesAsync(NpgsqlConnection connection, long id,
        CancellationToken cancellationToken)
    {
        const string sql = """
            SELECT example.sentence_ja, example.meaning_vi, example.source, example.source_ref
            FROM public.example_sentence AS example
            WHERE example.item_id = @id
            ORDER BY example.sort_order
            """;
        await using var command = Command(connection, sql);
        Parameter(command, "id", NpgsqlDbType.Bigint, id);
        await using var rows = await command.ExecuteReaderAsync(cancellationToken);
        var examples = new List<DictionaryExample>();
        while (await rows.ReadAsync(cancellationToken))
            examples.Add(new DictionaryExample(rows.GetString(0), OptionalText(rows, 1), rows.GetString(2), OptionalText(rows, 3)));
        return examples;
    }

    private async Task<T> ReadAsync<T>(Func<NpgsqlConnection, Task<T>> read, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(connectionString)) throw new DictionaryUnavailableException();
        try
        {
            await using var connection = new NpgsqlConnection(connectionString);
            await connection.OpenAsync(cancellationToken);
            return await read(connection);
        }
        catch (Exception exception) when (exception is NpgsqlException or TimeoutException or ArgumentException && !cancellationToken.IsCancellationRequested)
        {
            throw new DictionaryUnavailableException(exception);
        }
    }

    private static NpgsqlCommand Command(NpgsqlConnection connection, string sql) => new(sql, connection) { CommandTimeout = 5 };

    private static void Parameter(NpgsqlCommand command, string name, NpgsqlDbType type, object? value) =>
        command.Parameters.AddWithValue(name, type, value ?? DBNull.Value);

    private static async Task<List<DictionaryItem>> ReadItemsAsync(NpgsqlCommand command, CancellationToken cancellationToken)
    {
        await using var rows = await command.ExecuteReaderAsync(cancellationToken);
        var items = new List<DictionaryItem>();
        while (await rows.ReadAsync(cancellationToken)) items.Add(Item(rows));
        return items;
    }

    private static DictionaryItem Item(NpgsqlDataReader row) => new(Id(row, 0), row.GetString(1), row.GetString(2),
        row.GetString(3), OptionalText(row, 4), OptionalText(row, 5), row.GetBoolean(6), row.IsDBNull(7) ? null : row.GetInt32(7));

    private static string Id(NpgsqlDataReader row, int column) => row.GetInt64(column).ToString(CultureInfo.InvariantCulture);

    private static string? OptionalText(NpgsqlDataReader row, int column) => row.IsDBNull(column) ? null : row.GetString(column);
}
