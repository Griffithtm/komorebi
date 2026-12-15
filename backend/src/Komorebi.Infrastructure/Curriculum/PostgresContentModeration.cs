using System.Data;
using System.Globalization;
using Komorebi.Application.Curriculum;
using Komorebi.Infrastructure.Classes;
using Npgsql;
using NpgsqlTypes;

namespace Komorebi.Infrastructure.Curriculum;

internal sealed class PostgresContentModeration(string? connectionString) : IContentModeration
{
    private const int PageSize = 30;

    private const string EligibleContent = """
        SELECT 'exams' AS kind, e.exam_id AS id, e.title, e.level_code, e.status, e.published_at, e.reviewed_at,
               EXISTS (
                 SELECT 1 FROM exam_question eq
                 JOIN question q ON q.question_id = eq.question_id
                 LEFT JOIN question_group g ON g.question_group_id = q.question_group_id
                 WHERE eq.exam_id = e.exam_id AND (q.source = 'AI_ASSISTED' OR g.source = 'AI_ASSISTED')
               ) AS ai_assisted, e.hidden_reason, NULL::smallint AS version_no
        FROM exam e WHERE e.status IN ('PUBLISHED', 'HIDDEN') AND e.exam_type IN ('FULL', 'SHORT')
        UNION ALL
        SELECT 'grammar', v.grammar_version_id, i.item_text, i.level_code, v.status, v.published_at, v.reviewed_at,
               v.source = 'AI_ASSISTED', v.hidden_reason, v.version_no
        FROM grammar_version v JOIN study_item i ON i.item_id = v.item_id
        WHERE v.status IN ('PUBLISHED', 'HIDDEN') AND i.item_type = 'GRAMMAR'
        """;

    public Task<ModerationPage> ListAsync(string state, string? source, int page, CancellationToken cancellationToken) =>
        UseConnectionAsync(async connection =>
        {
            await using var command = Command(connection, null, $"""
                WITH content AS ({EligibleContent})
                SELECT * FROM content
                WHERE (@state = 'ALL' OR
                       @state = 'HIDDEN' AND status = 'HIDDEN' OR
                       @state = 'PENDING' AND status = 'PUBLISHED' AND reviewed_at IS NULL OR
                       @state = 'REVIEWED' AND status = 'PUBLISHED' AND reviewed_at IS NOT NULL)
                  AND (@source IS NULL OR ai_assisted = (@source = 'AI_ASSISTED'))
                ORDER BY ai_assisted DESC, published_at, kind, id
                LIMIT @limit OFFSET @offset
                """);
            command.Parameters.AddWithValue("state", state);
            command.Parameters.AddWithValue("source", NpgsqlDbType.Varchar, (object?)source ?? DBNull.Value);
            command.Parameters.AddWithValue("limit", PageSize + 1);
            command.Parameters.AddWithValue("offset", (page - 1) * PageSize);
            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            var results = new List<ModerationEntry>();
            while (await reader.ReadAsync(cancellationToken)) results.Add(Read(reader));
            var hasMore = results.Count > PageSize;
            if (hasMore) results.RemoveAt(PageSize);
            return new ModerationPage(results, page, hasMore);
        }, cancellationToken);

    public Task<ModerationEntry?> ChangeAsync(
        ModerationKind kind, long id, ModerationAction action, long actor, string? reason, CancellationToken cancellationToken) =>
        UseConnectionAsync<ModerationEntry?>(async connection =>
        {
            var target = Target.For(kind);
            await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
            var before = await LockTargetAsync(connection, transaction, target, id, cancellationToken);
            if (before is null) return null;
            if (before.Status is not ("PUBLISHED" or "HIDDEN")) throw new ModerationConflictException();

            var change = NeedsUpdate(before, action);
            if (change)
            {
                await UpdateAsync(connection, transaction, target, id, action, actor, reason, cancellationToken);
                if (kind == ModerationKind.Grammar && action == ModerationAction.Hide)
                    await StudyAssignmentCompletion.ExcludeHiddenGrammarAsync(connection, transaction, id, cancellationToken);
                await WriteAuditAsync(connection, transaction, target, id, action, actor, reason, cancellationToken);
                if (action is ModerationAction.Hide or ModerationAction.Restore)
                    await WriteNotificationsAsync(connection, transaction, target, id, before.Author, action, cancellationToken);
            }

            var result = await FindAsync(connection, transaction, target, id, cancellationToken);
            if (result is null) throw new ModerationConflictException();
            await transaction.CommitAsync(cancellationToken);
            return result;
        }, cancellationToken);

    public Task<ModerationDetail?> GetAsync(ModerationKind kind, long id, CancellationToken cancellationToken) =>
        UseConnectionAsync<ModerationDetail?>(async connection =>
        {
            await using var transaction = await connection.BeginTransactionAsync(IsolationLevel.RepeatableRead, cancellationToken);
            var entry = await FindAsync(connection, transaction, Target.For(kind), id, cancellationToken);
            if (entry is null) return null;

            var questions = await QuestionsAsync(connection, transaction, kind, id, cancellationToken);
            if (kind == ModerationKind.Exam) return new ModerationDetail(entry, null, null, null, null, [], questions);

            await using var command = Command(connection, transaction, """
                SELECT v.structure, v.explanation, v.source, v.source_note,
                       x.example_id, x.sentence_ja, x.meaning_vi, x.source, x.source_ref
                FROM grammar_version v
                LEFT JOIN example_sentence x ON x.grammar_version_id = v.grammar_version_id
                WHERE v.grammar_version_id = @id ORDER BY x.sort_order, x.example_id
                """);
            command.Parameters.AddWithValue("id", id);
            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            if (!await reader.ReadAsync(cancellationToken)) return null;
            var examples = new List<GrammarExample>();
            var result = new ModerationDetail(entry, reader.GetString(0), reader.GetString(1),
                reader.GetString(2), ReadText(reader, 3), examples, questions);
            do
            {
                if (!reader.IsDBNull(4))
                    examples.Add(new GrammarExample(ToId(reader.GetInt64(4)), reader.GetString(5), ReadText(reader, 6),
                        reader.GetString(7), ReadText(reader, 8)));
            } while (await reader.ReadAsync(cancellationToken));
            return result;
        }, cancellationToken);

    public Task<QuestionModerationDetail?> GetQuestionAsync(long id, CancellationToken cancellationToken) =>
        UseConnectionAsync<QuestionModerationDetail?>(async connection =>
        {
            await using var transaction = await connection.BeginTransactionAsync(IsolationLevel.RepeatableRead, cancellationToken);
            var question = await ReadQuestionAsync(connection, transaction, id, cancellationToken);
            if (question is null || question.Level is null) return null;
            var exams = await AffectedExamsForQuestionAsync(connection, transaction, id, cancellationToken);
            await transaction.CommitAsync(cancellationToken);
            return new QuestionModerationDetail(question, exams);
        }, cancellationToken);

    public Task<QuestionGroupModerationDetail?> GetQuestionGroupAsync(long id, CancellationToken cancellationToken) =>
        UseConnectionAsync<QuestionGroupModerationDetail?>(async connection =>
        {
            await using var transaction = await connection.BeginTransactionAsync(IsolationLevel.RepeatableRead, cancellationToken);
            var group = await ReadQuestionGroupAsync(connection, transaction, id, cancellationToken);
            if (group is null) return null;
            var questions = await ReadQuestionsInGroupAsync(connection, transaction, id, cancellationToken);
            var exams = await AffectedExamsForGroupAsync(connection, transaction, id, cancellationToken);
            await transaction.CommitAsync(cancellationToken);
            return new QuestionGroupModerationDetail(group, questions, exams);
        }, cancellationToken);

    public Task<ModeratedItemResult?> ChangeQuestionAsync(
        long id, bool hide, long actor, string? reason, CancellationToken cancellationToken) =>
        ChangeTakeDownAsync("QUESTION", id, hide, actor, reason, false, cancellationToken);

    public Task<ModeratedItemResult?> ChangeQuestionGroupAsync(
        long id, bool hide, long actor, string? reason, CancellationToken cancellationToken) =>
        ChangeTakeDownAsync("QUESTION_GROUP", id, hide, actor, reason, true, cancellationToken);

    private static async Task<IReadOnlyList<ModerationQuestion>> QuestionsAsync(
        NpgsqlConnection connection, NpgsqlTransaction transaction, ModerationKind kind, long id, CancellationToken cancellationToken)
    {
        var from = kind == ModerationKind.Exam
            ? "exam_question eq JOIN question q ON q.question_id = eq.question_id"
            : "question q";
        var filter = kind == ModerationKind.Exam
            ? """
                eq.exam_id = @id
                ORDER BY CASE q.section_code WHEN 'VOCABULARY' THEN 0 WHEN 'GRAMMAR_READING' THEN 1 ELSE 2 END,
                         eq.sort_order, o.option_no
                """
            : "q.grammar_version_id = @id ORDER BY q.sort_order, o.option_no";
        await using var command = Command(connection, transaction, $"""
            SELECT q.question_id, q.level_code, q.section_code, q.question_type, q.prompt, q.source, q.source_note,
                   q.audio_key, q.image_key, q.taken_down_at, q.take_down_reason,
                   g.question_group_id, g.level_code, g.section_code, g.passage, g.audio_key, g.image_key,
                   g.source, g.source_note, g.taken_down_at, g.take_down_reason,
                   o.option_no, o.content, o.is_correct, q.explanation
            FROM {from}
            LEFT JOIN question_group g ON g.question_group_id = q.question_group_id
            LEFT JOIN question_option o ON o.question_id = q.question_id
            WHERE {filter}
            """);
        command.Parameters.AddWithValue("id", id);
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        var questions = new List<ModerationQuestion>();
        List<ModerationOption> options = [];
        long? previous = null;
        while (await reader.ReadAsync(cancellationToken))
        {
            var current = reader.GetInt64(0);
            if (previous != current)
            {
                previous = current;
                options = [];
                var group = reader.IsDBNull(11) ? null : ReadGroup(reader, 11);
                questions.Add(new ModerationQuestion(ToId(current), ReadText(reader, 1), ReadText(reader, 2),
                    reader.GetString(3), reader.GetString(4), ReadText(reader, 5), ReadText(reader, 6),
                    ReadText(reader, 7), ReadText(reader, 8), reader.IsDBNull(9) ? null : reader.GetDateTime(9),
                    ReadText(reader, 10), group, options, ReadText(reader, 24)));
            }
            if (!reader.IsDBNull(21)) options.Add(new ModerationOption(reader.GetInt16(21), reader.GetString(22), reader.GetBoolean(23)));
        }
        return questions;
    }

    private static ModerationGroup ReadGroup(NpgsqlDataReader reader, int start)
    {
        var takenDownAt = reader.IsDBNull(start + 8) ? null : (DateTime?)reader.GetDateTime(start + 8);
        return new ModerationGroup(ToId(reader.GetInt64(start)), reader.GetString(start + 1),
            reader.GetString(start + 2), ReadText(reader, start + 3), ReadText(reader, start + 4),
            ReadText(reader, start + 5), reader.GetString(start + 6), ReadText(reader, start + 7),
            takenDownAt, ReadText(reader, start + 9));
    }

    private static async Task<ModerationQuestion?> ReadQuestionAsync(
        NpgsqlConnection connection, NpgsqlTransaction transaction, long id, CancellationToken cancellationToken)
    {
        await using var command = Command(connection, transaction, """
            SELECT q.question_id, q.level_code, q.section_code, q.question_type, q.prompt, q.source, q.source_note,
                   q.audio_key, q.image_key, q.taken_down_at, q.take_down_reason,
                   g.question_group_id, g.level_code, g.section_code, g.passage, g.audio_key, g.image_key,
                   g.source, g.source_note, g.taken_down_at, g.take_down_reason,
                   o.option_no, o.content, o.is_correct, q.explanation
            FROM question q
            LEFT JOIN question_group g ON g.question_group_id = q.question_group_id
            LEFT JOIN question_option o ON o.question_id = q.question_id
            WHERE q.question_id = @id
            ORDER BY o.option_no
            """);
        command.Parameters.AddWithValue("id", id);
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        if (!await reader.ReadAsync(cancellationToken)) return null;
        var options = new List<ModerationOption>();
        ModerationQuestion? question = null;
        do
        {
            if (options.Count == 0)
            {
                var group = reader.IsDBNull(11) ? null : ReadGroup(reader, 11);
                question = new ModerationQuestion(ToId(id), ReadText(reader, 1), ReadText(reader, 2),
                    reader.GetString(3), reader.GetString(4), ReadText(reader, 5), ReadText(reader, 6),
                    ReadText(reader, 7), ReadText(reader, 8), reader.IsDBNull(9) ? null : reader.GetDateTime(9),
                    ReadText(reader, 10), group, options, ReadText(reader, 24));
            }
            if (!reader.IsDBNull(21)) options.Add(new ModerationOption(reader.GetInt16(21), reader.GetString(22), reader.GetBoolean(23)));
        } while (await reader.ReadAsync(cancellationToken));
        return question;
    }

    private static async Task<ModerationGroup?> ReadQuestionGroupAsync(
        NpgsqlConnection connection, NpgsqlTransaction transaction, long id, CancellationToken cancellationToken)
    {
        await using var command = Command(connection, transaction, """
            SELECT question_group_id, level_code, section_code, passage, audio_key, image_key, source,
                   source_note, taken_down_at, take_down_reason
            FROM question_group WHERE question_group_id = @id
            """);
        command.Parameters.AddWithValue("id", id);
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        if (!await reader.ReadAsync(cancellationToken)) return null;
        return new ModerationGroup(ToId(reader.GetInt64(0)), reader.GetString(1), reader.GetString(2),
            ReadText(reader, 3), ReadText(reader, 4), ReadText(reader, 5), reader.GetString(6),
            ReadText(reader, 7), reader.IsDBNull(8) ? null : reader.GetDateTime(8), ReadText(reader, 9));
    }

    private static async Task<IReadOnlyList<ModerationQuestion>> ReadQuestionsInGroupAsync(
        NpgsqlConnection connection, NpgsqlTransaction transaction, long id, CancellationToken cancellationToken)
    {
        await using var command = Command(connection, transaction, """
            SELECT q.question_id, q.level_code, q.section_code, q.question_type, q.prompt, q.source, q.source_note,
                   q.audio_key, q.image_key, q.taken_down_at, q.take_down_reason,
                   o.option_no, o.content, o.is_correct, q.explanation
            FROM question q
            LEFT JOIN question_option o ON o.question_id = q.question_id
            WHERE q.question_group_id = @id
            ORDER BY q.sort_order, o.option_no
            """);
        command.Parameters.AddWithValue("id", id);
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        var questions = new List<ModerationQuestion>();
        var options = new List<ModerationOption>();
        long? previous = null;
        while (await reader.ReadAsync(cancellationToken))
        {
            var current = reader.GetInt64(0);
            if (previous != current)
            {
                options = [];
                previous = current;
                questions.Add(new ModerationQuestion(ToId(current), ReadText(reader, 1), ReadText(reader, 2),
                    reader.GetString(3), reader.GetString(4), ReadText(reader, 5), ReadText(reader, 6),
                    ReadText(reader, 7), ReadText(reader, 8), reader.IsDBNull(9) ? null : reader.GetDateTime(9),
                    ReadText(reader, 10), null, options, ReadText(reader, 14)));
            }
            if (!reader.IsDBNull(11)) options.Add(new ModerationOption(reader.GetInt16(11), reader.GetString(12), reader.GetBoolean(13)));
        }
        return questions;
    }

    private static Task<IReadOnlyList<AffectedExam>> AffectedExamsForQuestionAsync(
        NpgsqlConnection connection, NpgsqlTransaction transaction, long id, CancellationToken cancellationToken) =>
        AffectedExamsAsync(connection, transaction, """
            SELECT DISTINCT e.exam_id, e.title, e.level_code, e.exam_type, e.status
            FROM exam_question eq JOIN exam e ON e.exam_id = eq.exam_id
            WHERE eq.question_id = @id
            ORDER BY e.exam_id
            """, id, cancellationToken);

    private static Task<IReadOnlyList<AffectedExam>> AffectedExamsForGroupAsync(
        NpgsqlConnection connection, NpgsqlTransaction transaction, long id, CancellationToken cancellationToken) =>
        AffectedExamsAsync(connection, transaction, """
            SELECT DISTINCT e.exam_id, e.title, e.level_code, e.exam_type, e.status
            FROM question q JOIN exam_question eq ON eq.question_id = q.question_id
            JOIN exam e ON e.exam_id = eq.exam_id
            WHERE q.question_group_id = @id
            ORDER BY e.exam_id
            """, id, cancellationToken);

    private static async Task<IReadOnlyList<AffectedExam>> AffectedExamsAsync(
        NpgsqlConnection connection, NpgsqlTransaction transaction, string sql, long id, CancellationToken cancellationToken)
    {
        await using var command = Command(connection, transaction, sql);
        command.Parameters.AddWithValue("id", id);
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        var exams = new List<AffectedExam>();
        while (await reader.ReadAsync(cancellationToken))
            exams.Add(new AffectedExam(ToId(reader.GetInt64(0)), reader.GetString(1), reader.GetString(2),
                reader.GetString(3), reader.IsDBNull(4) ? null : reader.GetString(4)));
        return exams;
    }

    private async Task<ModeratedItemResult?> ChangeTakeDownAsync(
        string kind, long id, bool hide, long actor, string? reason, bool isGroup, CancellationToken cancellationToken) =>
        await UseConnectionAsync<ModeratedItemResult?>(async connection =>
        {
            await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
            var table = isGroup ? "question_group" : "question";
            var primaryKey = isGroup ? "question_group_id" : "question_id";
            await using var lockCommand = Command(connection, transaction, $"""
                SELECT taken_down_by, taken_down_at, take_down_reason
                {(isGroup ? "" : ", grammar_version_id")}
                FROM {table} WHERE {primaryKey} = @id FOR UPDATE
                """);
            lockCommand.Parameters.AddWithValue("id", id);
            await using var reader = await lockCommand.ExecuteReaderAsync(cancellationToken);
            if (!await reader.ReadAsync(cancellationToken)) return null;
            if (!isGroup && !reader.IsDBNull(3)) return null;

            var hidden = !reader.IsDBNull(0) && !reader.IsDBNull(1) && !reader.IsDBNull(2);
            var hiddenReason = ReadText(reader, 2);
            if (!hidden && (!reader.IsDBNull(0) || !reader.IsDBNull(1) || !reader.IsDBNull(2)))
                throw new ModerationConflictException();
            await reader.DisposeAsync();
            if (hidden != hide)
            {
                await using var update = Command(connection, transaction, hide
                    ? $"UPDATE {table} SET taken_down_by = @actor, taken_down_at = now(), take_down_reason = @reason WHERE {primaryKey} = @id"
                    : $"UPDATE {table} SET taken_down_by = NULL, taken_down_at = NULL, take_down_reason = NULL WHERE {primaryKey} = @id");
                update.Parameters.AddWithValue("id", id);
                if (hide)
                {
                    update.Parameters.AddWithValue("actor", actor);
                    update.Parameters.AddWithValue("reason", reason!);
                }
                await update.ExecuteNonQueryAsync(cancellationToken);
                if (hide) hiddenReason = reason;

                await using var audit = Command(connection, transaction, isGroup
                    ? "INSERT INTO audit_log (actor_id, action, target_question_group_id, reason) VALUES (@actor, @action, @id, @reason)"
                    : "INSERT INTO audit_log (actor_id, action, target_question_id, reason) VALUES (@actor, @action, @id, @reason)");
                audit.Parameters.AddWithValue("actor", actor);
                audit.Parameters.AddWithValue("action", hide ? "TAKE_DOWN" : "RESTORE");
                audit.Parameters.AddWithValue("id", id);
                audit.Parameters.AddWithValue("reason", NpgsqlDbType.Varchar, (object?)reason ?? DBNull.Value);
                await audit.ExecuteNonQueryAsync(cancellationToken);
            }

            var exams = isGroup
                ? await AffectedExamsForGroupAsync(connection, transaction, id, cancellationToken)
                : await AffectedExamsForQuestionAsync(connection, transaction, id, cancellationToken);
            await transaction.CommitAsync(cancellationToken);
            return new ModeratedItemResult(kind, ToId(id), hide, hide ? hiddenReason : null, exams);
        }, cancellationToken);

    private static async Task<ModerationEntry?> FindAsync(
        NpgsqlConnection connection, NpgsqlTransaction transaction, Target target, long id, CancellationToken cancellationToken)
    {
        await using var command = Command(connection, transaction, $"""
            WITH content AS ({EligibleContent})
            SELECT * FROM content WHERE kind = @kind AND id = @id
            """);
        command.Parameters.AddWithValue("kind", target.Kind);
        command.Parameters.AddWithValue("id", id);
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        return await reader.ReadAsync(cancellationToken) ? Read(reader) : null;
    }

    private static bool NeedsUpdate(LockedTarget before, ModerationAction action) => action switch
    {
        ModerationAction.Review => !before.AlreadyReviewed,
        ModerationAction.Hide => before.Status == "PUBLISHED",
        _ => before.Status == "HIDDEN",
    };

    private static async Task<LockedTarget?> LockTargetAsync(
        NpgsqlConnection connection, NpgsqlTransaction transaction, Target target, long id, CancellationToken cancellationToken)
    {
        await using var command = Command(connection, transaction, $"""
            SELECT status, reviewed_at IS NOT NULL, created_by
            FROM {target.Table} WHERE {target.PrimaryKey} = @id FOR UPDATE
            """);
        command.Parameters.AddWithValue("id", id);
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        return await reader.ReadAsync(cancellationToken) ? new LockedTarget(ReadText(reader, 0), reader.GetBoolean(1), reader.GetInt64(2)) : null;
    }

    private static async Task UpdateAsync(NpgsqlConnection connection, NpgsqlTransaction transaction, Target target,
        long id, ModerationAction action, long actor, string? reason, CancellationToken cancellationToken)
    {
        var fields = action switch
        {
            ModerationAction.Review => "reviewed_by = @actor, reviewed_at = now()",
            ModerationAction.Hide => "status = 'HIDDEN', hidden_by = @actor, hidden_at = now(), hidden_reason = @reason",
            _ => "status = 'PUBLISHED', hidden_by = NULL, hidden_at = NULL, hidden_reason = NULL",
        };
        await using var command = Command(connection, transaction, $"UPDATE {target.Table} SET {fields} WHERE {target.PrimaryKey} = @id");
        command.Parameters.AddWithValue("id", id);
        if (action is ModerationAction.Review or ModerationAction.Hide) command.Parameters.AddWithValue("actor", actor);
        if (action == ModerationAction.Hide) command.Parameters.AddWithValue("reason", reason!);
        await command.ExecuteNonQueryAsync(cancellationToken);
    }

    private static async Task WriteAuditAsync(NpgsqlConnection connection, NpgsqlTransaction transaction, Target target,
        long id, ModerationAction action, long actor, string? reason, CancellationToken cancellationToken)
    {
        var auditAction = action switch
        {
            ModerationAction.Review => "MARK_REVIEWED",
            ModerationAction.Hide => "TAKE_DOWN",
            _ => "RESTORE",
        };
        await using var command = Command(connection, transaction, $"""
            INSERT INTO audit_log (actor_id, action, {target.AuditKey}, reason)
            VALUES (@actor, @action, @id, @reason)
            """);
        command.Parameters.AddWithValue("id", id);
        command.Parameters.AddWithValue("actor", actor);
        command.Parameters.AddWithValue("action", auditAction);
        command.Parameters.AddWithValue("reason", NpgsqlDbType.Varchar, (object?)reason ?? DBNull.Value);
        await command.ExecuteNonQueryAsync(cancellationToken);
    }

    private static async Task WriteNotificationsAsync(NpgsqlConnection connection, NpgsqlTransaction transaction, Target target,
        long id, long authorId, ModerationAction action, CancellationToken cancellationToken)
    {
        var hide = action == ModerationAction.Hide;
        var message = target.Kind == "exams"
            ? hide ? "Đề của bạn đã bị gỡ sau hậu kiểm." : "Đề của bạn đã được khôi phục."
            : hide ? "Phiên bản ngữ pháp của bạn đã bị gỡ sau hậu kiểm." : "Phiên bản ngữ pháp của bạn đã được khôi phục.";
        await using var notifyAuthor = Command(connection, transaction, """
            INSERT INTO notification (recipient_id, event_type, message)
            SELECT user_id, @event, @message FROM user_account WHERE user_id = @author AND status <> 'DELETED'
            """);
        notifyAuthor.Parameters.AddWithValue("event", hide ? "CONTENT_TAKEN_DOWN" : "CONTENT_RESTORED");
        notifyAuthor.Parameters.AddWithValue("message", message);
        notifyAuthor.Parameters.AddWithValue("author", authorId);
        await notifyAuthor.ExecuteNonQueryAsync(cancellationToken);

        if (!hide || target.Kind != "exams") return;
        await using var notifyTeachers = Command(connection, transaction, """
            INSERT INTO notification (recipient_id, event_type, message, link_path)
            SELECT c.teacher_id, 'ASSIGNED_EXAM_TAKEN_DOWN', 'Đề trong bài giao đã bị gỡ: ' || a.title, '/teacher/classes/assignments'
            FROM assignment a JOIN classroom c ON c.classroom_id = a.classroom_id
            JOIN user_account u ON u.user_id = c.teacher_id
            WHERE a.exam_id = @id AND a.status = 'OPEN' AND u.status <> 'DELETED'
            """);
        notifyTeachers.Parameters.AddWithValue("id", id);
        await notifyTeachers.ExecuteNonQueryAsync(cancellationToken);
    }

    private async Task<T> UseConnectionAsync<T>(Func<NpgsqlConnection, Task<T>> operation, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(connectionString)) throw new CurriculumUnavailableException();
        try
        {
            await using var connection = new NpgsqlConnection(connectionString);
            await connection.OpenAsync(cancellationToken);
            return await operation(connection);
        }
        catch (Exception exception) when (exception is NpgsqlException or TimeoutException or ArgumentException)
        {
            cancellationToken.ThrowIfCancellationRequested();
            throw new CurriculumUnavailableException(exception);
        }
    }

    private static NpgsqlCommand Command(NpgsqlConnection connection, NpgsqlTransaction? transaction, string sql) =>
        new(sql, connection, transaction) { CommandTimeout = 5 };

    private static ModerationEntry Read(NpgsqlDataReader reader) =>
        new(reader.GetString(0), ToId(reader.GetInt64(1)), reader.GetString(2),
            reader.GetString(3), reader.GetString(4), reader.GetDateTime(5), reader.IsDBNull(6) ? null : reader.GetDateTime(6),
            reader.GetBoolean(7), ReadText(reader, 8), reader.IsDBNull(9) ? null : reader.GetInt16(9));

    private static string? ReadText(NpgsqlDataReader reader, int ordinal) =>
        reader.IsDBNull(ordinal) ? null : reader.GetString(ordinal);

    private static string ToId(long id) => id.ToString(CultureInfo.InvariantCulture);

    private sealed record Target(string Kind, string Table, string PrimaryKey, string AuditKey)
    {
        public static Target For(ModerationKind kind) => kind == ModerationKind.Exam
            ? new Target("exams", "exam", "exam_id", "target_exam_id")
            : new Target("grammar", "grammar_version", "grammar_version_id", "target_grammar_version_id");
    }
    private sealed record LockedTarget(string? Status, bool AlreadyReviewed, long Author);
}
