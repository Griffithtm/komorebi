using Komorebi.Application.Classes;
using Npgsql;

namespace Komorebi.Infrastructure.Classes;

internal static class PostgresGeneratedExam
{
    public static async Task<long> CreateAsync(NpgsqlConnection db, NpgsqlTransaction tx, long teacherId, string title,
        GeneratedExamSettings settings, CancellationToken ct)
    {
        var sections = new[]
        {
            (Code: "VOCABULARY", Label: "Từ vựng và chữ", Count: settings.VocabularyCount),
            (Code: "GRAMMAR_READING", Label: "Ngữ pháp và đọc hiểu", Count: settings.GrammarReadingCount),
            (Code: "LISTENING", Label: "Nghe", Count: settings.ListeningCount),
        };
        var times = await ReadShortExamTimesAsync(db, tx, settings.Level, ct);
        var candidates = await ReadCandidatesAsync(db, tx, settings.Level, ct);
        var selected = new List<(long Id, string Section, short Position)>();
        var missing = new List<string>();
        foreach (var section in sections)
        {
            var groups = candidates.Where(question => question.Section == section.Code)
                .GroupBy(question => (question.GroupId, SingleId: question.GroupId.HasValue ? 0 : question.Id))
                .Select(group => group.Select(question => question.Id).ToArray())
                .ToArray();
            Random.Shared.Shuffle(groups);
            var questions = SelectWholeGroups(groups, section.Count);
            if (questions is null)
            {
                missing.Add(section.Label);
                continue;
            }
            for (var index = 0; index < questions.Count; index++)
                selected.Add((questions[index], section.Code, checked((short)(index + 1))));
        }
        if (missing.Count > 0)
            throw new ClassroomFailure(409, "INSUFFICIENT_GENERATED_EXAM_ITEMS",
                "Không đủ câu hợp lệ cho các phần: " + string.Join(", ", missing) + ". Chọn số câu khác hoặc đổi cấp.");

        await using var exam = new NpgsqlCommand("""
            INSERT INTO public.exam(level_code, exam_type, title, vocabulary_minutes,
                grammar_reading_minutes, listening_minutes, status, created_by)
            VALUES (@level, 'GENERATED', @title, @vocabulary, @grammar, @listening, NULL, @teacher)
            RETURNING exam_id
            """, db, tx);
        exam.Parameters.AddWithValue("level", settings.Level);
        exam.Parameters.AddWithValue("title", title);
        exam.Parameters.AddWithValue("vocabulary", times.Vocabulary);
        exam.Parameters.AddWithValue("grammar", times.Grammar);
        exam.Parameters.AddWithValue("listening", times.Listening);
        exam.Parameters.AddWithValue("teacher", teacherId);
        var examId = (long)(await exam.ExecuteScalarAsync(ct))!;

        await using var include = new NpgsqlCommand("""
            INSERT INTO public.exam_question(exam_id, question_id, level_code, section_code, sort_order)
            SELECT @exam, items.id, @level, items.section, items.position
            FROM unnest(@ids, @sections, @positions) AS items(id, section, position)
            """, db, tx);
        include.Parameters.AddWithValue("exam", examId);
        include.Parameters.AddWithValue("level", settings.Level);
        include.Parameters.AddWithValue("ids", selected.Select(item => item.Id).ToArray());
        include.Parameters.AddWithValue("sections", selected.Select(item => item.Section).ToArray());
        include.Parameters.AddWithValue("positions", selected.Select(item => item.Position).ToArray());
        await include.ExecuteNonQueryAsync(ct);
        return examId;
    }

    private static async Task<(short Vocabulary, short Grammar, short Listening)> ReadShortExamTimesAsync(
        NpgsqlConnection db, NpgsqlTransaction tx, string level, CancellationToken ct)
    {
        await using var command = new NpgsqlCommand("""
            SELECT vocabulary_minutes, grammar_reading_minutes, listening_minutes
            FROM public.exam WHERE level_code = @level AND status = 'PUBLISHED' AND exam_type = 'SHORT'
            ORDER BY published_at DESC, exam_id DESC
            LIMIT 1
            """, db, tx);
        command.Parameters.AddWithValue("level", level);
        await using var reader = await command.ExecuteReaderAsync(ct);
        if (!await reader.ReadAsync(ct))
            throw new ClassroomFailure(409, "GENERATED_EXAM_TIMING_UNAVAILABLE",
                "Cấp này chưa có đề rút gọn đã công bố để lấy thời lượng từng phần.");
        return (reader.GetInt16(0), reader.GetInt16(1), reader.GetInt16(2));
    }

    private static async Task<List<(long Id, long? GroupId, string Section)>> ReadCandidatesAsync(
        NpgsqlConnection db, NpgsqlTransaction tx, string level, CancellationToken ct)
    {
        // BR-32: exclude incomplete groups even if their surviving questions are individually eligible.
        await using var command = new NpgsqlCommand("""
            WITH eligible AS (
                SELECT q.question_id, q.question_group_id, q.section_code, q.sort_order
                FROM public.question q
                LEFT JOIN public.question_group g ON g.question_group_id = q.question_group_id
                WHERE q.level_code = @level AND q.taken_down_at IS NULL AND g.taken_down_at IS NULL
                  AND (q.section_code <> 'LISTENING' OR coalesce(q.audio_key, g.audio_key) IS NOT NULL)
                  AND (SELECT count(*) = 4 AND count(*) FILTER (WHERE o.is_correct) = 1
                       FROM public.question_option o WHERE o.question_id = q.question_id)
            ), published_questions AS (
                SELECT eq.exam_id, eq.question_id, q.question_group_id
                FROM public.exam e
                JOIN public.exam_question eq ON eq.exam_id = e.exam_id
                JOIN eligible q ON q.question_id = eq.question_id
                WHERE e.level_code = @level AND e.status = 'PUBLISHED'
            ), published_groups AS (
                SELECT p.question_group_id FROM published_questions p
                WHERE p.question_group_id IS NOT NULL
                GROUP BY p.exam_id, p.question_group_id
                HAVING count(*) = (SELECT count(*) FROM public.question q WHERE q.question_group_id = p.question_group_id)
            )
            SELECT q.question_id, q.question_group_id, q.section_code
            FROM eligible q
            WHERE q.question_group_id IN (SELECT question_group_id FROM published_groups)
               OR (q.question_group_id IS NULL AND EXISTS (
                   SELECT 1 FROM published_questions p WHERE p.question_id = q.question_id))
            ORDER BY q.section_code, q.question_group_id, q.sort_order, q.question_id
            """, db, tx);
        command.Parameters.AddWithValue("level", level);
        await using var reader = await command.ExecuteReaderAsync(ct);
        var result = new List<(long, long?, string)>();
        while (await reader.ReadAsync(ct))
            result.Add((reader.GetInt64(0), reader.IsDBNull(1) ? null : reader.GetInt64(1), reader.GetString(2)));
        return result;
    }

    private static IReadOnlyList<long>? SelectWholeGroups(long[][] shuffledGroups, int count)
    {
        // Keep one way to attain each total. Descending totals ensure a group is used at most once.
        var choices = new int[count + 1];
        Array.Fill(choices, -1);
        choices[0] = -2;
        var maximum = 0;
        for (var index = 0; index < shuffledGroups.Length; index++)
        {
            var size = shuffledGroups[index].Length;
            maximum = Math.Min(count, maximum + size);
            for (var total = maximum; total >= size; total--)
            {
                if (choices[total] == -1 && choices[total - size] != -1)
                    choices[total] = index;
            }
            if (choices[count] != -1) break;
        }
        if (choices[count] == -1) return null;

        var result = new List<long>(count);
        for (var remaining = count; remaining > 0;)
        {
            var group = shuffledGroups[choices[remaining]];
            result.AddRange(group);
            remaining -= group.Length;
        }
        return result;
    }
}
