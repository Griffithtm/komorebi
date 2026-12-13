using System.Globalization;
using Komorebi.Application.Curriculum;
using Komorebi.Infrastructure.Classes;
using Komorebi.Infrastructure.Practice;
using Npgsql;

namespace Komorebi.Infrastructure.Curriculum;

internal sealed class PostgresGrammarExercises(string? connectionString) : IGrammarExercises
{
    public Task<GrammarExerciseSet?> GetAsync(long itemId, CancellationToken cancellationToken) =>
        RunAsync<GrammarExerciseSet?>(async (connection, transaction) =>
        {
            var version = await ReadVersionAsync(connection, transaction, itemId, cancellationToken);
            if (version is null)
                return null;

            var questions = await ReadQuestionsAsync(connection, transaction, version.Value.Id, cancellationToken);
            if (questions.Count > 0)
                EnsureReady(questions);

            return new GrammarExerciseSet(version.Value.Number, questions.Select(question => new GrammarExerciseQuestion(
                Id(question.Id), question.Type, question.Prompt,
                question.Options.Select(option => new GrammarExerciseOption(option.Number, option.Content)).ToArray())).ToArray());
        }, cancellationToken);

    public Task<GrammarExerciseResult> SubmitAsync(long learnerId, long itemId, short versionNo, Guid clientAttemptId,
        IReadOnlyDictionary<long, short> answers, CancellationToken cancellationToken) =>
        RunAsync(async (connection, transaction) =>
        {
            await using var learner = CreateCommand(connection, transaction, """
                SELECT user_id FROM public.user_account
                WHERE user_id = @learner AND status = 'ACTIVE' FOR NO KEY UPDATE
                """, ("learner", learnerId));
            if (await learner.ExecuteScalarAsync(cancellationToken) is null)
                throw new GrammarExerciseException(GrammarExerciseFailure.Missing, "GRAMMAR_LEARNER_UNAVAILABLE", "Người học không khả dụng.");

            var version = await ReadVersionAsync(connection, transaction, itemId, cancellationToken);
            if (version is null)
                throw new GrammarExerciseException(GrammarExerciseFailure.Missing, "GRAMMAR_NOT_FOUND", "Không tìm thấy điểm ngữ pháp đang đăng.");
            if (version.Value.Number != versionNo)
                throw new GrammarExerciseException(GrammarExerciseFailure.Conflict, "GRAMMAR_VERSION_CHANGED",
                    "Bài ngữ pháp đã có phiên bản mới. Vui lòng tải lại bài tập.");

            var questions = await ReadQuestionsAsync(connection, transaction, version.Value.Id, cancellationToken);
            EnsureReady(questions);
            if (answers.Count != questions.Count || questions.Any(question =>
                !answers.TryGetValue(question.Id, out var number) || number is < 1 or > 4))
                throw new GrammarExerciseException(GrammarExerciseFailure.Invalid, "INVALID_GRAMMAR_ANSWERS",
                    "Chọn một đáp án cho mỗi câu trong phiên bản này.");

            var corrections = questions.Select(question => new GrammarExerciseCorrection(
                Id(question.Id), question.Options.Single(option => option.Correct).Number, question.Explanation)).ToArray();
            var passed = questions.All(question => question.Options.Single(option => option.Correct).Number == answers[question.Id]);
            var previous = await ReadAttemptAsync(connection, transaction, learnerId, clientAttemptId, cancellationToken);
            long attemptId;
            short awarded;
            if (previous is not null)
            {
                if (previous.ItemId != itemId || previous.VersionId != version.Value.Id || previous.Activity != "GRAMMAR")
                    throw new GrammarExerciseException(GrammarExerciseFailure.Conflict, "GRAMMAR_ATTEMPT_REUSED",
                        "Mã lượt đã được dùng cho một bài khác.");
                (attemptId, passed, awarded) = (previous.Id, previous.Passed is true, previous.Xp);
            }
            else
            {
                (attemptId, awarded) = await InsertAttemptAsync(connection, transaction, learnerId, itemId,
                    version.Value.Id, clientAttemptId, passed, cancellationToken);
                await PostgresPracticeMastery.ApplyAsync(connection, transaction, learnerId, itemId, passed, cancellationToken);
                await StudyAssignmentCompletion.RecordGrammarAsync(connection, transaction, learnerId, itemId, cancellationToken);
            }

            await using var mastery = CreateCommand(connection, transaction,
                "SELECT mastery_level, due_on FROM public.mastery WHERE learner_id = @learner AND item_id = @item",
                ("learner", learnerId), ("item", itemId));
            await using var progress = await mastery.ExecuteReaderAsync(cancellationToken);
            if (!await progress.ReadAsync(cancellationToken))
                return new GrammarExerciseResult(Id(attemptId), passed, awarded, 0, null, corrections);
            return new GrammarExerciseResult(Id(attemptId), passed, awarded, progress.GetInt16(0),
                progress.GetFieldValue<DateOnly>(1), corrections);
        }, cancellationToken);

    private static async Task<(long Id, short Number)?> ReadVersionAsync(NpgsqlConnection connection,
        NpgsqlTransaction transaction, long itemId, CancellationToken cancellationToken)
    {
        await using var command = CreateCommand(connection, transaction, """
            SELECT v.grammar_version_id, v.version_no
            FROM public.grammar_version v JOIN public.study_item s ON s.item_id = v.item_id
            WHERE v.item_id = @item AND s.item_type = 'GRAMMAR' AND v.status = 'PUBLISHED'
            FOR SHARE OF v
            """, ("item", itemId));
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        return await reader.ReadAsync(cancellationToken) ? (reader.GetInt64(0), reader.GetInt16(1)) : null;
    }

    private static async Task<List<ExerciseQuestion>> ReadQuestionsAsync(NpgsqlConnection connection,
        NpgsqlTransaction transaction, long versionId, CancellationToken cancellationToken)
    {
        await using var command = CreateCommand(connection, transaction, """
            SELECT q.question_id, q.question_type, q.prompt, q.explanation, o.option_no, o.content, o.is_correct
            FROM public.question q LEFT JOIN public.question_option o ON o.question_id = q.question_id
            WHERE q.grammar_version_id = @version
            ORDER BY q.sort_order, q.question_id, o.option_no
            """, ("version", versionId));
        var questions = new List<ExerciseQuestion>();
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        ExerciseQuestion? question = null;
        while (await reader.ReadAsync(cancellationToken))
        {
            var id = reader.GetInt64(0);
            if (question?.Id != id)
            {
                question = new ExerciseQuestion(id, reader.GetString(1), reader.GetString(2),
                    reader.IsDBNull(3) ? null : reader.GetString(3), []);
                questions.Add(question);
            }
            if (!reader.IsDBNull(4))
                question.Options.Add(new ExerciseOption(reader.GetInt16(4), reader.GetString(5), reader.GetBoolean(6)));
        }
        return questions;
    }

    private static async Task<PastAttempt?> ReadAttemptAsync(NpgsqlConnection connection,
        NpgsqlTransaction transaction, long learnerId, Guid clientAttemptId, CancellationToken cancellationToken)
    {
        await using var command = CreateCommand(connection, transaction, """
            SELECT practice_attempt_id, item_id, grammar_version_id, activity, is_passed, xp_awarded
            FROM public.practice_attempt WHERE learner_id = @learner AND client_attempt_id = @attempt
            """, ("learner", learnerId), ("attempt", clientAttemptId));
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        if (!await reader.ReadAsync(cancellationToken))
            return null;
        return new PastAttempt(reader.GetInt64(0), reader.GetInt64(1), reader.IsDBNull(2) ? null : reader.GetInt64(2),
            reader.GetString(3), reader.IsDBNull(4) ? null : reader.GetBoolean(4), reader.GetInt16(5));
    }

    private static async Task<(long Id, short Xp)> InsertAttemptAsync(NpgsqlConnection connection,
        NpgsqlTransaction transaction, long learnerId, long itemId, long versionId, Guid clientAttemptId, bool passed,
        CancellationToken cancellationToken)
    {
        await using var command = CreateCommand(connection, transaction, """
            INSERT INTO public.practice_attempt (learner_id, client_attempt_id, activity, item_id,
                grammar_version_id, is_passed, xp_awarded)
            SELECT @learner, @attempt, 'GRAMMAR', @item, @version, @passed,
                CASE WHEN @passed AND (SELECT count(*) FROM public.practice_attempt a
                    WHERE a.learner_id = @learner AND a.item_id = @item AND a.xp_awarded > 0
                      AND a.practiced_at >= (public.vn_date(now())::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')) < 3
                    THEN 5 ELSE 0 END
            RETURNING practice_attempt_id, xp_awarded
            """, ("learner", learnerId), ("attempt", clientAttemptId), ("item", itemId), ("version", versionId), ("passed", passed));
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        await reader.ReadAsync(cancellationToken);
        return (reader.GetInt64(0), reader.GetInt16(1));
    }

    private async Task<T> RunAsync<T>(Func<NpgsqlConnection, NpgsqlTransaction, Task<T>> operation, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(connectionString))
            throw new CurriculumUnavailableException();
        try
        {
            await using var connection = new NpgsqlConnection(connectionString);
            await connection.OpenAsync(cancellationToken);
            await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
            var result = await operation(connection, transaction);
            await transaction.CommitAsync(cancellationToken);
            return result;
        }
        catch (Exception exception) when (exception is NpgsqlException or TimeoutException or ArgumentException)
        {
            cancellationToken.ThrowIfCancellationRequested();
            throw new CurriculumUnavailableException(exception);
        }
    }

    private static NpgsqlCommand CreateCommand(NpgsqlConnection connection, NpgsqlTransaction transaction, string sql,
        params (string Name, object Value)[] parameters)
    {
        var command = new NpgsqlCommand(sql, connection, transaction) { CommandTimeout = 5 };
        foreach (var (name, value) in parameters)
            command.Parameters.AddWithValue(name, value);
        return command;
    }

    private static string Id(long id) => id.ToString(CultureInfo.InvariantCulture);

    private static void EnsureReady(IReadOnlyList<ExerciseQuestion> questions)
    {
        if (questions.Count < 2 || questions.Any(question => question.Options.Count != 4 || question.Options.Count(option => option.Correct) != 1))
            throw new GrammarExerciseException(GrammarExerciseFailure.Conflict, "GRAMMAR_EXERCISES_INCOMPLETE",
                "Phiên bản này chưa có đủ bài tập hợp lệ.");
    }

    private sealed record ExerciseQuestion(long Id, string Type, string Prompt, string? Explanation, List<ExerciseOption> Options);
    private sealed record ExerciseOption(short Number, string Content, bool Correct);
    private sealed record PastAttempt(long Id, long ItemId, long? VersionId, string Activity, bool? Passed, short Xp);
}
