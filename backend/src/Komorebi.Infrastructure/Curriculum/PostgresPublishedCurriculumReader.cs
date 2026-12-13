using System.Globalization;
using Komorebi.Application.Curriculum;
using Npgsql;
using NpgsqlTypes;

namespace Komorebi.Infrastructure.Curriculum;

internal sealed class PostgresPublishedCurriculumReader(string? connectionString) : IPublishedCurriculumReader
{
    public Task<IReadOnlyList<PublishedExam>> ListExamsAsync(string? level, string? examType, CancellationToken cancellationToken) =>
        ReadAsync<IReadOnlyList<PublishedExam>>(async connection =>
        {
            await using var command = CreateCommand(connection, """
                SELECT e.exam_id, e.title, e.level_code, e.exam_type, e.reviewed_at IS NOT NULL,
                       e.vocabulary_minutes, e.grammar_reading_minutes, e.listening_minutes,
                       counts.vocabulary_count, counts.grammar_reading_count, counts.listening_count
                FROM exam e
                CROSS JOIN LATERAL (
                    SELECT count(*) FILTER (WHERE section_code = 'VOCABULARY') AS vocabulary_count,
                           count(*) FILTER (WHERE section_code = 'GRAMMAR_READING') AS grammar_reading_count,
                           count(*) FILTER (WHERE section_code = 'LISTENING') AS listening_count
                    FROM exam_question
                    WHERE exam_id = e.exam_id
                ) AS counts
                WHERE e.status = 'PUBLISHED' AND e.exam_type IN ('FULL', 'SHORT')
                  AND (@level IS NULL OR e.level_code = @level)
                  AND (@exam_type IS NULL OR e.exam_type = @exam_type)
                ORDER BY e.level_code DESC, e.published_at DESC, e.exam_id DESC
                """);
            command.Parameters.AddWithValue("level", NpgsqlDbType.Varchar, (object?)level ?? DBNull.Value);
            command.Parameters.AddWithValue("exam_type", NpgsqlDbType.Varchar, (object?)examType ?? DBNull.Value);
            var exams = new List<PublishedExam>();
            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            while (await reader.ReadAsync(cancellationToken))
            {
                exams.Add(new PublishedExam(
                    ReadId(reader, 0), reader.GetString(1), reader.GetString(2), reader.GetString(3), reader.GetBoolean(4),
                    [
                        new("VOCABULARY", reader.GetInt16(5), reader.GetInt64(8)),
                        new("GRAMMAR_READING", reader.GetInt16(6), reader.GetInt64(9)),
                        new("LISTENING", reader.GetInt16(7), reader.GetInt64(10))
                    ]));
            }
            return exams;
        }, cancellationToken);

    public Task<IReadOnlyList<PublishedGrammarPoint>> ListGrammarAsync(long learnerId, string? level, string? status,
        CancellationToken cancellationToken) =>
        ReadAsync<IReadOnlyList<PublishedGrammarPoint>>(async connection =>
        {
            await using var command = CreateCommand(connection, """
                SELECT i.item_id, i.point_code, i.item_text, i.level_code, i.lesson_no, v.reviewed_at IS NOT NULL
                FROM study_item i
                JOIN grammar_version v ON v.item_id = i.item_id AND v.status = 'PUBLISHED'
                LEFT JOIN mastery m ON m.item_id = i.item_id AND m.learner_id = @learner
                WHERE i.item_type = 'GRAMMAR' AND (@level IS NULL OR i.level_code = @level)
                  AND (@status IS NULL OR (@status = 'DUE' AND m.due_on <= public.vn_date(now()))
                       OR (@status = 'MASTERED' AND m.mastery_level >= 4))
                ORDER BY i.level_code DESC, i.lesson_no, i.item_id
                """);
            command.Parameters.AddWithValue("level", NpgsqlDbType.Varchar, (object?)level ?? DBNull.Value);
            command.Parameters.AddWithValue("status", NpgsqlDbType.Varchar, (object?)status ?? DBNull.Value);
            command.Parameters.AddWithValue("learner", learnerId);
            var points = new List<PublishedGrammarPoint>();
            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            while (await reader.ReadAsync(cancellationToken))
            {
                points.Add(new PublishedGrammarPoint(
                    ReadId(reader, 0), reader.GetString(1), reader.GetString(2), reader.GetString(3),
                    reader.GetInt16(4), reader.GetBoolean(5)));
            }
            return points;
        }, cancellationToken);

    public Task<PublishedGrammarDetail?> GetGrammarAsync(long id, CancellationToken cancellationToken) =>
        ReadAsync<PublishedGrammarDetail?>(async connection =>
        {
            await using var command = CreateCommand(connection, """
                SELECT i.item_id, i.point_code, i.item_text, i.level_code, i.lesson_no, v.reviewed_at IS NOT NULL,
                       v.version_no, v.structure, v.explanation, v.source, v.source_note,
                       x.example_id, x.sentence_ja, x.meaning_vi, x.source, x.source_ref
                FROM study_item i
                JOIN grammar_version v ON v.item_id = i.item_id AND v.status = 'PUBLISHED'
                LEFT JOIN example_sentence x ON x.grammar_version_id = v.grammar_version_id
                WHERE i.item_id = @id AND i.item_type = 'GRAMMAR'
                ORDER BY x.sort_order, x.example_id
                """);
            command.Parameters.AddWithValue("id", NpgsqlDbType.Bigint, id);
            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            if (!await reader.ReadAsync(cancellationToken))
                return null;

            var examples = new List<GrammarExample>();
            var detail = new PublishedGrammarDetail(
                ReadId(reader, 0), reader.GetString(1), reader.GetString(2), reader.GetString(3),
                reader.GetInt16(4), reader.GetBoolean(5), reader.GetInt16(6), reader.GetString(7),
                reader.GetString(8), reader.GetString(9), ReadOptionalText(reader, 10), examples);
            do
            {
                if (!reader.IsDBNull(11))
                    examples.Add(new GrammarExample(ReadId(reader, 11), reader.GetString(12),
                        ReadOptionalText(reader, 13), reader.GetString(14), ReadOptionalText(reader, 15)));
            } while (await reader.ReadAsync(cancellationToken));
            return detail;
        }, cancellationToken);

    private async Task<TResult> ReadAsync<TResult>(
        Func<NpgsqlConnection, Task<TResult>> query, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(connectionString))
            throw new CurriculumUnavailableException();

        try
        {
            await using var connection = new NpgsqlConnection(connectionString);
            await connection.OpenAsync(cancellationToken);
            return await query(connection);
        }
        catch (Exception exception) when (exception is NpgsqlException or TimeoutException or ArgumentException)
        {
            cancellationToken.ThrowIfCancellationRequested();
            throw new CurriculumUnavailableException(exception);
        }
    }

    private static NpgsqlCommand CreateCommand(NpgsqlConnection connection, string sql) =>
        new(sql, connection) { CommandTimeout = 5 };

    private static string ReadId(NpgsqlDataReader reader, int ordinal) =>
        reader.GetInt64(ordinal).ToString(CultureInfo.InvariantCulture);

    private static string? ReadOptionalText(NpgsqlDataReader reader, int ordinal) =>
        reader.IsDBNull(ordinal) ? null : reader.GetString(ordinal);
}
