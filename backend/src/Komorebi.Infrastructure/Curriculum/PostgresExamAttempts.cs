using System.Globalization;
using Komorebi.Application.Curriculum;
using Npgsql;
using NpgsqlTypes;

namespace Komorebi.Infrastructure.Curriculum;

internal sealed class PostgresExamAttempts(string? connectionString) : IExamAttempts
{
    public Task<IReadOnlyList<ExamAttemptSummary>> ListAsync(long learnerId, CancellationToken cancellationToken) =>
        RunAsync(learnerId, store => store.ListAsync(), cancellationToken);

    public Task<ExamAttemptState> StartAsync(long learnerId, long examId, string mode, CancellationToken cancellationToken) =>
        RunAsync(learnerId, store => store.StartAsync(examId, mode), cancellationToken);

    public Task<ExamAttemptState> FindAsync(long learnerId, long attemptId, CancellationToken cancellationToken) =>
        RunAsync(learnerId, store => store.StateAsync(attemptId), cancellationToken);

    public Task<ExamAttemptState> SaveAsync(long learnerId, long attemptId, long questionId, short option, CancellationToken cancellationToken) =>
        RunAsync(learnerId, store => store.SaveAsync(attemptId, questionId, option), cancellationToken);

    public Task<ExamAttemptState> SubmitAsync(long learnerId, long attemptId, string section, CancellationToken cancellationToken) =>
        RunAsync(learnerId, store => store.SubmitAsync(attemptId, section), cancellationToken);

    public Task<ExamAttemptState> AbandonAsync(long learnerId, long attemptId, CancellationToken cancellationToken) =>
        RunAsync(learnerId, store => store.AbandonAsync(attemptId), cancellationToken);

    internal static Task<DateTime> SettleForClassClosureAsync(NpgsqlConnection connection, NpgsqlTransaction transaction,
        long classroomId, long? assignmentId, CancellationToken cancellationToken) =>
        SettleForClassClosureAsync(connection, transaction, [classroomId], assignmentId, cancellationToken);

    internal static async Task<DateTime> SettleForClassClosureAsync(NpgsqlConnection connection, NpgsqlTransaction transaction,
        long[] classroomIds, long? assignmentId, CancellationToken cancellationToken)
    {
        // The caller holds the classroom lock. Acquire learner locks before touching assignments, as exam requests do.
        await using var learners = new NpgsqlCommand("""
            SELECT u.user_id FROM public.user_account u
            WHERE EXISTS (
                SELECT 1 FROM public.assignment a
                JOIN public.class_member m ON m.classroom_id = a.classroom_id AND m.learner_id = u.user_id
                JOIN public.exam_attempt e ON e.exam_id = a.exam_id AND e.learner_id = u.user_id
                JOIN public.submission s ON s.assignment_id = a.assignment_id AND s.learner_id = u.user_id
                WHERE a.classroom_id = ANY(@classrooms) AND (@assignment IS NULL OR a.assignment_id = @assignment)
                  AND a.status = 'OPEN' AND a.assignment_type IN ('EXAM', 'GENERATED_EXAM') AND m.status = 'ACTIVE'
                  AND s.status IN ('NOT_STARTED','IN_PROGRESS') AND e.started_at > a.assigned_at
                  AND e.mode = 'MOCK' AND e.status = 'IN_PROGRESS'
            )
            ORDER BY u.user_id FOR NO KEY UPDATE OF u
            """, connection, transaction);
        learners.Parameters.AddWithValue("classrooms", classroomIds);
        learners.Parameters.AddWithValue("assignment", NpgsqlDbType.Bigint, (object?)assignmentId ?? DBNull.Value);
        var learnerIds = new List<long>();
        await using (var rows = await learners.ExecuteReaderAsync(cancellationToken))
        {
            while (await rows.ReadAsync(cancellationToken))
                learnerIds.Add(rows.GetInt64(0));
        }

        await using var clock = new NpgsqlCommand("SELECT clock_timestamp()", connection, transaction);
        var closedAt = (DateTime)(await clock.ExecuteScalarAsync(cancellationToken))!;
        foreach (var learner in learnerIds)
            await new Store(connection, transaction, learner, closedAt, cancellationToken).AdvanceExpiredAsync();
        return closedAt;
    }

    private async Task<T> RunAsync<T>(long learnerId, Func<Store, Task<T>> action, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(connectionString))
            throw new CurriculumUnavailableException();

        try
        {
            await using var connection = new NpgsqlConnection(connectionString);
            await connection.OpenAsync(cancellationToken);
            await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
            // Khoá theo người học để các tab cùng dùng một mốc thời gian, lượt và XP.
            await using var learner = new NpgsqlCommand(
                "SELECT user_id FROM user_account WHERE user_id = @learner FOR NO KEY UPDATE", connection, transaction)
                { CommandTimeout = 5 };
            learner.Parameters.AddWithValue("learner", learnerId);
            if (await learner.ExecuteScalarAsync(cancellationToken) is null) throw MissingAttempt();

            await using var clock = new NpgsqlCommand("SELECT clock_timestamp()", connection, transaction) { CommandTimeout = 5 };
            var now = (DateTime)(await clock.ExecuteScalarAsync(cancellationToken))!;
            var store = new Store(connection, transaction, learnerId, now, cancellationToken);
            await store.AdvanceExpiredAsync();
            try
            {
                var result = await action(store);
                await transaction.CommitAsync(cancellationToken);
                return result;
            }
            catch (ExamAttemptException)
            {
                // Lưu các mốc tự nộp đã qua hạn kể cả khi hành động hiện tại bị từ chối.
                await transaction.CommitAsync(cancellationToken);
                throw;
            }
        }
        catch (Exception exception) when (exception is NpgsqlException or TimeoutException or ArgumentException)
        {
            cancellationToken.ThrowIfCancellationRequested();
            throw new CurriculumUnavailableException(exception);
        }
    }

    private static ExamAttemptException MissingAttempt() =>
        new(AttemptErrorKind.NotFound, "ATTEMPT_NOT_FOUND", "Không tìm thấy lượt làm đề.");

    private static ExamAttemptException SectionClosed() =>
        new(AttemptErrorKind.Conflict, "SECTION_CLOSED", "Phần thi này đã đóng hoặc chưa đến lượt.");

    private sealed class Store(
        NpgsqlConnection connection, NpgsqlTransaction transaction, long learnerId, DateTime now,
        CancellationToken cancellationToken)
    {
        private const string WindowSelect = """
            SELECT a.exam_attempt_id, a.exam_id, a.mode, a.status, a.started_at, a.part1_submitted_at, a.part2_submitted_at,
                   e.vocabulary_minutes, e.grammar_reading_minutes, e.listening_minutes
            FROM exam_attempt a JOIN exam e ON e.exam_id = a.exam_id
            WHERE a.learner_id = @learner
            """;

        private const string SummarySelect = """
            SELECT a.exam_attempt_id, e.exam_id, e.title, e.exam_type, e.level_code, a.mode, a.status,
                   a.started_at, a.finished_at, a.xp_awarded, score.total_score,
                   (SELECT max(best.total_score) FROM v_exam_attempt_score best
                    WHERE best.learner_id = a.learner_id AND best.exam_id = a.exam_id),
                   score.language_score, score.listening_score, score.is_passed, score.is_provisional
            FROM exam_attempt a JOIN exam e ON e.exam_id = a.exam_id
            LEFT JOIN v_exam_attempt_score score ON score.exam_attempt_id = a.exam_attempt_id
            WHERE a.learner_id = @learner
            """;
        private const string OpenAssignment = """
            SELECT 1 FROM assignment a
            JOIN class_member m ON m.classroom_id = a.classroom_id AND m.learner_id = @learner
            JOIN submission s ON s.assignment_id = a.assignment_id AND s.learner_id = @learner
            WHERE a.exam_id = e.exam_id AND a.status = 'OPEN' AND m.status = 'ACTIVE'
              AND a.assignment_type = CASE WHEN e.exam_type = 'GENERATED' THEN 'GENERATED_EXAM' ELSE 'EXAM' END
              AND s.status IN ('NOT_STARTED', 'IN_PROGRESS')
            ORDER BY a.assignment_id
            LIMIT 1 FOR SHARE OF a, m
            """;

        public async Task AdvanceExpiredAsync()
        {
            var windows = new List<ExamAttemptWindow>();
            await using (var command = Command(WindowSelect + " AND a.mode = 'MOCK' AND a.status = 'IN_PROGRESS'",
                ("learner", learnerId)))
            await using (var reader = await command.ExecuteReaderAsync(cancellationToken))
            {
                while (await reader.ReadAsync(cancellationToken)) windows.Add(ReadWindow(reader));
            }
            foreach (var window in windows)
            {
                var current = window;
                while (current.Deadline is DateTime deadline && deadline <= now)
                    current = await ClosePartAsync(current, deadline);
            }
        }

        public async Task<IReadOnlyList<ExamAttemptSummary>> ListAsync()
        {
            await using var command = Command(SummarySelect + " ORDER BY a.started_at DESC, a.exam_attempt_id DESC LIMIT 50",
                ("learner", learnerId));
            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            var items = new List<ExamAttemptSummary>();
            while (await reader.ReadAsync(cancellationToken)) items.Add(ReadSummary(reader));
            return items;
        }

        public async Task<ExamAttemptState> StartAsync(long examId, string mode)
        {
            await using var active = Command("""
                SELECT t.exam_attempt_id FROM exam_attempt t JOIN exam e ON e.exam_id = t.exam_id
                WHERE t.learner_id = @learner AND t.exam_id = @exam AND t.mode = @mode AND t.status = 'IN_PROGRESS'
                  AND (e.exam_type <> 'GENERATED' OR (@mode = 'MOCK' AND EXISTS (
                """ + OpenAssignment + ")))", ("learner", learnerId), ("exam", examId), ("mode", mode));
            if (await active.ExecuteScalarAsync(cancellationToken) is long openId) return await StateAsync(openId);

            await using var exam = Command("""
                SELECT (SELECT count(DISTINCT section_code) FROM exam_question eq WHERE eq.exam_id = e.exam_id)
                FROM exam e WHERE e.exam_id = @exam
                  AND ((e.exam_type IN ('FULL', 'SHORT') AND e.status = 'PUBLISHED')
                    OR (@mode = 'MOCK' AND (e.status = 'HIDDEN' OR e.exam_type = 'GENERATED') AND EXISTS (
                """ + OpenAssignment + """
                  )))
                FOR SHARE OF e
                """, ("exam", examId), ("learner", learnerId), ("mode", mode));
            var sectionCount = await exam.ExecuteScalarAsync(cancellationToken);
            if (sectionCount is null)
                throw new ExamAttemptException(AttemptErrorKind.NotFound, "EXAM_NOT_AVAILABLE", "Đề này không mở lượt mới.");
            if ((long)sectionCount != ExamAttemptWindow.Sections.Length)
                throw new ExamAttemptException(AttemptErrorKind.Conflict, "EXAM_INCOMPLETE", "Đề chưa có câu hỏi ở đủ ba phần.");

            await using var create = Command("""
                INSERT INTO exam_attempt (learner_id, exam_id, mode, started_at)
                VALUES (@learner, @exam, @mode, @now)
                RETURNING exam_attempt_id
                """, ("learner", learnerId), ("exam", examId), ("mode", mode), ("now", now));
            var id = (long)(await create.ExecuteScalarAsync(cancellationToken))!;
            if (mode == "MOCK")
                await SyncClassAssignmentsAsync(id, examId, now, now, submitted: false);
            return await StateAsync(id);
        }

        public async Task<ExamAttemptState> StateAsync(long id)
        {
            var window = await WindowAsync(id);
            var (summary, result) = await SummaryAsync(id);
            var questions = window.Status == "ABANDONED" ? [] : await QuestionsAsync(window);
            return new ExamAttemptState(summary, window.ActiveSection, now, window.Deadline, questions, result);
        }

        public async Task<ExamAttemptState> SaveAsync(long id, long questionId, short option)
        {
            var window = await WindowAsync(id);
            if (window.ActiveSection is not string section) throw SectionClosed();

            await using var question = Command("""
                SELECT eq.section_code, EXISTS (
                    SELECT 1 FROM question_option o WHERE o.question_id = eq.question_id AND o.option_no = @option)
                FROM exam_question eq WHERE eq.exam_id = @exam AND eq.question_id = @question
                """, ("exam", window.ExamId), ("question", questionId), ("option", option));
            await using (var reader = await question.ExecuteReaderAsync(cancellationToken))
            {
                if (!await reader.ReadAsync(cancellationToken))
                    throw new ExamAttemptException(AttemptErrorKind.NotFound, "QUESTION_NOT_FOUND", "Câu hỏi không thuộc lượt làm đề.");
                if (window.Mode == "MOCK" && reader.GetString(0) != section) throw SectionClosed();
                if (!reader.GetBoolean(1))
                    throw new ExamAttemptException(AttemptErrorKind.InvalidInput, "INVALID_EXAM_OPTION", "Lựa chọn không hợp lệ.");
            }

            await using var save = Command("""
                INSERT INTO exam_answer (exam_attempt_id, exam_id, question_id, option_no, answered_at)
                VALUES (@id, @exam, @question, @option, @now)
                ON CONFLICT (exam_attempt_id, question_id) DO UPDATE
                SET option_no = EXCLUDED.option_no, answered_at = EXCLUDED.answered_at
                WHERE @mock AND exam_answer.option_no <> EXCLUDED.option_no
                """, ("id", id), ("exam", window.ExamId), ("question", questionId), ("option", option),
                ("now", now), ("mock", window.Mode == "MOCK"));
            await save.ExecuteNonQueryAsync(cancellationToken);
            return await StateAsync(id);
        }

        public async Task<ExamAttemptState> SubmitAsync(long id, string section)
        {
            var window = await WindowAsync(id);
            var part = Array.IndexOf(ExamAttemptWindow.Sections, section);
            if (window.Status == "ABANDONED" || (window.Mode == "MOCK" ? part < 0 : section != "PRACTICE"))
                throw SectionClosed();
            if (window.Status == "SUBMITTED" || (window.Mode == "MOCK" && part < window.NextPart))
                return await StateAsync(id);
            if (section != window.ActiveSection) throw SectionClosed();
            await ClosePartAsync(window, now);
            return await StateAsync(id);
        }

        public async Task<ExamAttemptState> AbandonAsync(long id)
        {
            var window = await WindowAsync(id);
            if (window.Status == "ABANDONED") return await StateAsync(id);
            if (window.Status != "IN_PROGRESS") throw SectionClosed();

            await using var command = Command("""
                UPDATE exam_attempt SET status = 'ABANDONED', finished_at = @now WHERE exam_attempt_id = @id
                """, ("now", now), ("id", id));
            await command.ExecuteNonQueryAsync(cancellationToken);
            if (window.Mode == "MOCK")
            {
                await using var release = Command("""
                    UPDATE public.submission SET status='NOT_STARTED', started_at=NULL, exam_attempt_id=NULL
                    WHERE learner_id=@learner AND exam_attempt_id=@id AND status='IN_PROGRESS'
                    """, ("learner", learnerId), ("id", id));
                await release.ExecuteNonQueryAsync(cancellationToken);
            }
            return await StateAsync(id);
        }

        private async Task<ExamAttemptWindow> ClosePartAsync(ExamAttemptWindow window, DateTime submittedAt)
        {
            var next = window.EndPart(submittedAt);
            if (next.Status == "SUBMITTED")
            {
                await using var finish = Command("""
                    UPDATE exam_attempt SET status = 'SUBMITTED', finished_at = @finished,
                        xp_awarded = CASE WHEN EXISTS (
                            SELECT 1 FROM exam_attempt prior
                            WHERE prior.learner_id = @learner AND prior.exam_id = @exam
                              AND prior.status = 'SUBMITTED' AND prior.xp_awarded > 0
                              AND vn_date(prior.finished_at) = vn_date(@finished)) THEN 0 ELSE 50 END
                    WHERE exam_attempt_id = @id
                    """, ("learner", learnerId), ("exam", window.ExamId), ("finished", submittedAt), ("id", window.Id));
                await finish.ExecuteNonQueryAsync(cancellationToken);
                if (window.Mode == "MOCK")
                    await SyncClassAssignmentsAsync(window.Id, window.ExamId, window.StartedAt, submittedAt, submitted: true);
                return next;
            }

            await using var submit = Command("""
                UPDATE exam_attempt SET part1_submitted_at = @part1, part2_submitted_at = @part2
                WHERE exam_attempt_id = @id
                """, ("part1", next.Part1!.Value),
                ("part2", next.Part2 is DateTime second ? second : new NpgsqlParameter { NpgsqlDbType = NpgsqlDbType.TimestampTz, Value = DBNull.Value }),
                ("id", window.Id));
            await submit.ExecuteNonQueryAsync(cancellationToken);
            return next;
        }

        private async Task SyncClassAssignmentsAsync(long attemptId, long examId, DateTime startedAt,
            DateTime finishedAt, bool submitted)
        {
            await using var update = Command("""
                WITH eligible AS MATERIALIZED (
                    SELECT a.assignment_id
                    FROM public.assignment a
                    JOIN public.class_member m ON m.classroom_id=a.classroom_id AND m.learner_id=@learner
                    JOIN public.submission s ON s.assignment_id=a.assignment_id AND s.learner_id=@learner
                    WHERE a.exam_id=@exam AND a.assignment_type IN ('EXAM', 'GENERATED_EXAM') AND a.status='OPEN'
                      AND m.status='ACTIVE' AND a.assigned_at < @started
                      AND s.status IN ('NOT_STARTED','IN_PROGRESS')
                    ORDER BY a.assignment_id
                    FOR SHARE OF a, m
                )
                UPDATE public.submission s
                SET status=CASE WHEN @submitted THEN 'SUBMITTED' ELSE 'IN_PROGRESS' END,
                    started_at=@started,
                    submitted_at=CASE WHEN @submitted THEN @finished ELSE NULL END,
                    exam_attempt_id=@attempt
                FROM eligible
                WHERE s.assignment_id=eligible.assignment_id AND s.learner_id=@learner
                  AND s.status IN ('NOT_STARTED','IN_PROGRESS')
                """, ("learner", learnerId), ("exam", examId), ("attempt", attemptId), ("started", startedAt),
                ("finished", finishedAt), ("submitted", submitted));
            await update.ExecuteNonQueryAsync(cancellationToken);
        }

        private async Task<ExamAttemptWindow> WindowAsync(long id)
        {
            await using var command = Command(WindowSelect + " AND a.exam_attempt_id = @id", ("learner", learnerId), ("id", id));
            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            return await reader.ReadAsync(cancellationToken) ? ReadWindow(reader) : throw MissingAttempt();
        }

        private async Task<(ExamAttemptSummary, ExamResult?)> SummaryAsync(long id)
        {
            await using var command = Command(SummarySelect + " AND a.exam_attempt_id = @id", ("learner", learnerId), ("id", id));
            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            if (!await reader.ReadAsync(cancellationToken)) throw MissingAttempt();
            var summary = ReadSummary(reader);
            ExamResult? result = summary.Status == "SUBMITTED" && !reader.IsDBNull(15)
                ? new(ReadValue<int>(reader, 12), ReadValue<int>(reader, 13), summary.TotalScore,
                    ReadValue<bool>(reader, 14), reader.GetBoolean(15))
                : null;
            return (summary, result);
        }

        private async Task<IReadOnlyList<AttemptQuestion>> QuestionsAsync(ExamAttemptWindow window)
        {
            // Không chọn đáp án đúng hay giải thích trong SQL trừ khi được phép hiển thị.
            const string sql = """
                SELECT q.question_id, eq.section_code, q.question_type, q.prompt, q.audio_key, q.image_key,
                       g.question_group_id, g.passage, g.audio_key, g.image_key, a.option_no,
                       o.option_no, o.content,
                       CASE WHEN @submitted OR (@practice AND a.option_no IS NOT NULL) THEN correct.option_no END,
                       CASE WHEN @submitted OR (@practice AND a.option_no IS NOT NULL) THEN q.explanation END
                FROM exam_question eq JOIN question q ON q.question_id = eq.question_id
                LEFT JOIN question_group g ON g.question_group_id = q.question_group_id
                LEFT JOIN exam_answer a ON a.exam_attempt_id = @id AND a.question_id = eq.question_id
                LEFT JOIN question_option o ON o.question_id = q.question_id
                LEFT JOIN question_option correct ON correct.question_id = q.question_id AND correct.is_correct
                WHERE eq.exam_id = @exam
                  AND (@submitted OR @practice OR eq.section_code = @section)
                ORDER BY CASE eq.section_code WHEN 'VOCABULARY' THEN 0 WHEN 'GRAMMAR_READING' THEN 1 ELSE 2 END,
                         eq.sort_order, o.option_no
                """;
            await using var command = Command(sql, ("submitted", window.Status == "SUBMITTED"),
                ("practice", window.Mode == "PRACTICE"), ("id", window.Id), ("exam", window.ExamId),
                ("section", window.ActiveSection ?? ""));
            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            var questions = new List<AttemptQuestion>();
            List<AttemptOption> options = [];
            long? currentId = null;
            while (await reader.ReadAsync(cancellationToken))
            {
                var id = reader.GetInt64(0);
                if (currentId != id)
                {
                    currentId = id;
                    options = [];
                    var selected = ReadValue<short>(reader, 10);
                    var canReview = window.Status == "SUBMITTED" || (window.Mode == "PRACTICE" && selected.HasValue);
                    questions.Add(new AttemptQuestion(ToId(id), reader.GetString(1), reader.GetString(2), reader.GetString(3),
                        ReadText(reader, 4), ReadText(reader, 5), reader.IsDBNull(6) ? null :
                            new AttemptQuestionGroup(ReadText(reader, 7), ReadText(reader, 8), ReadText(reader, 9)),
                        options, selected, canReview ? new AttemptFeedback(ReadValue<short>(reader, 13), ReadText(reader, 14)) : null));
                }
                if (!reader.IsDBNull(11)) options.Add(new AttemptOption(reader.GetInt16(11), reader.GetString(12)));
            }
            return questions;
        }

        private NpgsqlCommand Command(string sql, params (string Name, object Value)[] parameters)
        {
            var command = new NpgsqlCommand(sql, connection, transaction) { CommandTimeout = 5 };
            foreach (var (name, value) in parameters)
            {
                if (value is NpgsqlParameter parameter)
                {
                    parameter.ParameterName = name;
                    command.Parameters.Add(parameter);
                }
                else command.Parameters.AddWithValue(name, value);
            }
            return command;
        }

        private static ExamAttemptWindow ReadWindow(NpgsqlDataReader reader) =>
            new(reader.GetInt64(0), reader.GetInt64(1), reader.GetString(2), reader.GetString(3),
                reader.GetDateTime(4), ReadValue<DateTime>(reader, 5), ReadValue<DateTime>(reader, 6),
                reader.GetInt16(7), reader.GetInt16(8), reader.GetInt16(9));

        private static ExamAttemptSummary ReadSummary(NpgsqlDataReader reader) =>
            new(ToId(reader.GetInt64(0)), ToId(reader.GetInt64(1)), reader.GetString(2), reader.GetString(3),
                reader.GetString(4), reader.GetString(5), reader.GetString(6), reader.GetDateTime(7),
                ReadValue<DateTime>(reader, 8), reader.GetInt16(9), ReadValue<int>(reader, 10), ReadValue<int>(reader, 11));

        private static T? ReadValue<T>(NpgsqlDataReader reader, int ordinal) where T : struct =>
            reader.IsDBNull(ordinal) ? null : reader.GetFieldValue<T>(ordinal);

        private static string? ReadText(NpgsqlDataReader reader, int ordinal) =>
            reader.IsDBNull(ordinal) ? null : reader.GetString(ordinal);

        private static string ToId(long id) => id.ToString(CultureInfo.InvariantCulture);
    }
}
