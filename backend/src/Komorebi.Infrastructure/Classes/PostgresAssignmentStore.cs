using Komorebi.Application.Classes;
using Komorebi.Infrastructure.Curriculum;
using Komorebi.Infrastructure.Practice;
using Npgsql;
using NpgsqlTypes;

namespace Komorebi.Infrastructure.Classes;

internal sealed class PostgresAssignmentStore(string? connectionString) : IAssignmentStore
{
    private const string Columns = """
        SELECT a.assignment_id::text, a.classroom_id::text, c.class_name, a.assignment_type, a.title, a.status,
               a.due_at, a.assigned_at, a.closed_at, a.exam_id::text, e.title,
               content.ids, content.titles, content.levels,
        """;
    private const string Sources = """
         FROM public.assignment a JOIN public.classroom c ON c.classroom_id = a.classroom_id
         LEFT JOIN public.exam e ON e.exam_id = a.exam_id
         LEFT JOIN LATERAL (
             SELECT array_agg(i.item_id::text ORDER BY i.item_id) AS ids,
                    array_agg(i.item_text ORDER BY i.item_id) AS titles,
                    array_agg(i.level_code ORDER BY i.item_id) AS levels
             FROM public.assignment_item ai JOIN public.study_item i ON i.item_id = ai.item_id
             WHERE ai.assignment_id = a.assignment_id
              AND (@include_hidden OR i.item_type <> 'GRAMMAR' OR EXISTS (
                  SELECT 1 FROM public.grammar_version g WHERE g.item_id = i.item_id AND g.status = 'PUBLISHED'
              ))
         ) content ON true
        """;
    private const string TeacherSelect = Columns + """
        (SELECT count(*)::int FROM public.submission x JOIN public.class_member m
            ON m.classroom_id = x.classroom_id AND m.learner_id = x.learner_id
         WHERE x.assignment_id = a.assignment_id AND m.status = 'ACTIVE' AND x.status IN ('NOT_STARTED', 'IN_PROGRESS'))
        """ + Sources;
    private const string AssignableItem = """
        i.item_type = @item_type AND (
            (i.stroke_svg_key = ANY(@keys) AND (i.item_type = 'KANJI' OR i.kana_group IN ('BASIC','VOICED')))
            OR (i.item_type = 'GRAMMAR' AND EXISTS (
                SELECT 1 FROM public.grammar_version g WHERE g.item_id = i.item_id AND g.status = 'PUBLISHED')))
        """;

    public async Task<IReadOnlyList<AssignmentContent>> ListContentAsync(string type, string search, CancellationToken ct)
    {
        await using var db = await OpenAsync(ct);
        var isExam = type == "EXAM";
        var statement = isExam ? """
            SELECT exam_id::text, title, level_code FROM public.exam
            WHERE status = 'PUBLISHED' AND strpos(lower(title || ' ' || level_code), lower(@search)) > 0
            ORDER BY title, exam_id LIMIT 100
            """ : "SELECT i.item_id::text, i.item_text, i.level_code FROM public.study_item i WHERE " + AssignableItem + """
             AND strpos(lower(i.item_text || ' ' || i.level_code || ' ' ||
                 coalesce(i.romaji, i.han_viet, i.point_code, '')), lower(@search)) > 0
             ORDER BY i.level_code, i.item_id LIMIT 100
            """;
        await using var command = new NpgsqlCommand(statement, db);
        command.Parameters.AddWithValue("search", search);
        if (!isExam)
        {
            command.Parameters.AddWithValue("item_type", type[..^4]);
            command.Parameters.AddWithValue("keys", PostgresWritingStore.ReferenceKeys);
        }
        await using var reader = await command.ExecuteReaderAsync(ct);
        var items = new List<AssignmentContent>();
        while (await reader.ReadAsync(ct))
            items.Add(new AssignmentContent(reader.GetString(0), reader.GetString(1), reader.GetString(2)));
        return items;
    }

    public async Task<IReadOnlyList<TeacherAssignment>> ListTeachingAsync(long teacherId, CancellationToken ct)
    {
        await using var db = await OpenAsync(ct);
        await using var command = new NpgsqlCommand(TeacherSelect + " WHERE c.teacher_id = @account ORDER BY a.assigned_at DESC, a.assignment_id DESC", db);
        command.Parameters.AddWithValue("account", teacherId);
        command.Parameters.AddWithValue("include_hidden", true);
        await using var reader = await command.ExecuteReaderAsync(ct);
        var items = new List<TeacherAssignment>();
        while (await reader.ReadAsync(ct)) items.Add(new TeacherAssignment(ReadAssignment(reader), reader.GetInt32(14)));
        return items;
    }

    public async Task<IReadOnlyList<LearnerAssignment>> ListMineAsync(long learnerId, CancellationToken ct)
    {
        await using var db = await OpenAsync(ct);
        await using var command = new NpgsqlCommand(Columns +
            " s.status, s.started_at, s.submitted_at, coalesce(s.is_late, false), score.total_score" + Sources + """
             JOIN public.v_submission s ON s.assignment_id = a.assignment_id
             JOIN public.class_member m ON m.classroom_id = a.classroom_id AND m.learner_id = s.learner_id
             LEFT JOIN public.v_exam_attempt_score score ON score.exam_attempt_id = s.exam_attempt_id
               AND score.learner_id = s.learner_id AND score.exam_id = a.exam_id AND score.mode = 'MOCK'
             WHERE s.learner_id = @account AND m.status = 'ACTIVE'
             ORDER BY a.due_at, a.assignment_id
            """, db);
        command.Parameters.AddWithValue("account", learnerId);
        command.Parameters.AddWithValue("include_hidden", false);
        await using var reader = await command.ExecuteReaderAsync(ct);
        var items = new List<LearnerAssignment>();
        while (await reader.ReadAsync(ct))
            items.Add(new LearnerAssignment(ReadAssignment(reader), reader.GetString(14), Date(reader, 15), Date(reader, 16),
                reader.GetBoolean(17), reader.IsDBNull(18) ? null : reader.GetInt32(18)));
        return items;
    }

    public async Task<TeacherAssignment> CreateAsync(long teacherId, long classId, AssignmentInput input, CancellationToken ct)
    {
        await using var db = await OpenAsync(ct);
        await using var tx = await db.BeginTransactionAsync(ct);
        await RequireActiveClassAsync(db, tx, teacherId, classId, ct);
        var examId = input.ExamId;
        if (input.GeneratedExam is { } generated)
            examId = await PostgresGeneratedExam.CreateAsync(db, tx, teacherId, input.Title, generated, ct);
        else
            await ValidateContentAsync(db, tx, input, ct);

        await using var insert = new NpgsqlCommand("""
            INSERT INTO public.assignment(classroom_id, assignment_type, title, exam_id, due_at, assigned_at)
            SELECT @class, @type, @title, @exam_id, @due, statement_timestamp() WHERE @due > statement_timestamp()
            RETURNING assignment_id
            """, db, tx);
        insert.Parameters.AddWithValue("class", classId);
        insert.Parameters.AddWithValue("type", input.Type);
        insert.Parameters.AddWithValue("title", input.Title);
        insert.Parameters.AddWithValue("exam_id", NpgsqlDbType.Bigint, (object?)examId ?? DBNull.Value);
        insert.Parameters.AddWithValue("due", input.DueAt);
        if (await insert.ExecuteScalarAsync(ct) is not long id) throw InvalidDeadline();

        // BR-31: the selected item IDs, learner slots and notice are committed with the assignment.
        await using var initialize = new NpgsqlCommand("""
            INSERT INTO public.assignment_item(assignment_id, item_id) SELECT @id, unnest(@items);
            WITH enrolled AS (
                INSERT INTO public.submission(assignment_id, classroom_id, learner_id)
                SELECT @id, @class, learner_id FROM public.class_member WHERE classroom_id = @class AND status = 'ACTIVE'
                RETURNING learner_id
            ) INSERT INTO public.notification(recipient_id, event_type, message, link_path)
              SELECT learner_id, 'ASSIGNMENT_CREATED', @message, '/learner/classes/assignments' FROM enrolled;
            """, db, tx);
        initialize.Parameters.AddWithValue("id", id);
        initialize.Parameters.AddWithValue("class", classId);
        initialize.Parameters.AddWithValue("items", input.ItemIds);
        initialize.Parameters.AddWithValue("message", "Bạn có bài giao mới: " + input.Title);
        await initialize.ExecuteNonQueryAsync(ct);
        return await ReadAndCommitAsync(db, tx, id, ct);
    }

    public Task<TeacherAssignment> ChangeDeadlineAsync(long teacherId, long classId, long assignmentId,
        DateTime dueAt, CancellationToken ct) => ChangeAsync(teacherId, classId, assignmentId, dueAt, ct);

    public Task<TeacherAssignment> CloseAsync(long teacherId, long classId, long assignmentId, CancellationToken ct) =>
        ChangeAsync(teacherId, classId, assignmentId, null, ct);

    private async Task<TeacherAssignment> ChangeAsync(long teacherId, long classId, long assignmentId,
        DateTime? dueAt, CancellationToken ct)
    {
        await using var db = await OpenAsync(ct);
        await using var tx = await db.BeginTransactionAsync(ct);
        await RequireActiveClassAsync(db, tx, teacherId, classId, ct);
        await using var assigned = new NpgsqlCommand("""
            SELECT status FROM public.assignment WHERE assignment_id = @id AND classroom_id = @class
            """, db, tx);
        assigned.Parameters.AddWithValue("id", assignmentId);
        assigned.Parameters.AddWithValue("class", classId);
        var status = await assigned.ExecuteScalarAsync(ct) as string ?? throw NotFound();
        if (status != "OPEN") throw new ClassroomFailure(409, "ASSIGNMENT_CLOSED", "Bài giao đã đóng.");

        // Materialize elapsed exam timers before marking still-unfinished submissions missed.
        var closedAt = dueAt.HasValue ? (DateTime?)null :
            await PostgresExamAttempts.SettleForClassClosureAsync(db, tx, classId, assignmentId, ct);
        var sql = dueAt.HasValue
            ? "UPDATE public.assignment SET due_at = @due WHERE assignment_id = @id AND @due > greatest(statement_timestamp(), assigned_at)"
            : """
                UPDATE public.assignment SET status = 'CLOSED', closed_at = @closed WHERE assignment_id = @id;
                UPDATE public.submission SET status = 'MISSED'
                WHERE assignment_id = @id AND status IN ('NOT_STARTED', 'IN_PROGRESS');
                """;
        await using var update = new NpgsqlCommand(sql, db, tx);
        update.Parameters.AddWithValue("id", assignmentId);
        if (dueAt.HasValue) update.Parameters.AddWithValue("due", dueAt.Value);
        else update.Parameters.AddWithValue("closed", closedAt!.Value);
        if (await update.ExecuteNonQueryAsync(ct) == 0) throw InvalidDeadline();
        return await ReadAndCommitAsync(db, tx, assignmentId, ct);
    }

    private static async Task ValidateContentAsync(NpgsqlConnection db, NpgsqlTransaction tx, AssignmentInput input,
        CancellationToken ct)
    {
        var valid = false;
        if (input.ExamId is long examId)
        {
            await using var exam = new NpgsqlCommand("SELECT exam_id FROM public.exam WHERE exam_id = @id AND status = 'PUBLISHED' FOR SHARE", db, tx);
            exam.Parameters.AddWithValue("id", examId);
            valid = await exam.ExecuteScalarAsync(ct) is long;
        }
        else
        {
            var sql = "SELECT i.item_id FROM public.study_item i WHERE i.item_id = ANY(@items) AND " + AssignableItem +
                      " ORDER BY i.item_id FOR SHARE OF i";
            await using var items = new NpgsqlCommand(sql, db, tx);
            items.Parameters.AddWithValue("item_type", input.Type[..^4]);
            items.Parameters.AddWithValue("keys", PostgresWritingStore.ReferenceKeys);
            items.Parameters.AddWithValue("items", input.ItemIds);
            await using var reader = await items.ExecuteReaderAsync(ct);
            var count = 0;
            while (await reader.ReadAsync(ct)) count++;
            valid = count == input.ItemIds.Length;
        }

        if (!valid)
            throw new ClassroomFailure(400, "INVALID_ASSIGNMENT_CONTENT", "Có nội dung chưa công bố hoặc không thuộc loại bài giao đã chọn.");
    }

    private static async Task RequireActiveClassAsync(NpgsqlConnection db, NpgsqlTransaction tx, long teacherId,
        long classId, CancellationToken ct)
    {
        // BR-30: lock in the same order used for joining and archiving a class.
        await using var command = new NpgsqlCommand("""
            SELECT status FROM public.classroom WHERE classroom_id = @id AND teacher_id = @teacher FOR UPDATE
            """, db, tx);
        command.Parameters.AddWithValue("id", classId);
        command.Parameters.AddWithValue("teacher", teacherId);
        var status = await command.ExecuteScalarAsync(ct) as string ?? throw NotFound();
        if (status != "ACTIVE")
            throw new ClassroomFailure(409, "CLASS_ARCHIVED", "Lớp đã lưu trữ và không thể sửa bài giao.");
    }

    private static async Task<TeacherAssignment> ReadAndCommitAsync(NpgsqlConnection db, NpgsqlTransaction tx,
        long assignmentId, CancellationToken ct)
    {
        await using var command = new NpgsqlCommand(TeacherSelect + " WHERE a.assignment_id = @id", db, tx);
        command.Parameters.AddWithValue("id", assignmentId);
        command.Parameters.AddWithValue("include_hidden", true);
        TeacherAssignment result;
        await using (var reader = await command.ExecuteReaderAsync(ct))
        {
            if (!await reader.ReadAsync(ct)) throw NotFound();
            result = new TeacherAssignment(ReadAssignment(reader), reader.GetInt32(14));
        }
        await tx.CommitAsync(ct);
        return result;
    }

    private static AssignmentInfo ReadAssignment(NpgsqlDataReader reader)
    {
        var items = new List<AssignmentContent>();
        if (!reader.IsDBNull(11))
        {
            var ids = reader.GetFieldValue<string[]>(11);
            var titles = reader.GetFieldValue<string[]>(12);
            var levels = reader.GetFieldValue<string[]>(13);
            for (var index = 0; index < ids.Length; index++)
                items.Add(new AssignmentContent(ids[index], titles[index], levels[index]));
        }
        return new AssignmentInfo(reader.GetString(0), reader.GetString(1), reader.GetString(2), reader.GetString(3),
            reader.GetString(4), reader.GetString(5), reader.GetDateTime(6), reader.GetDateTime(7), Date(reader, 8),
            Text(reader, 9), Text(reader, 10), items);
    }

    private async Task<NpgsqlConnection> OpenAsync(CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(connectionString))
            throw new ClassroomFailure(503, "ASSIGNMENTS_UNAVAILABLE", "Dữ liệu bài giao tạm thời không khả dụng.");
        var db = new NpgsqlConnection(connectionString);
        try { await db.OpenAsync(ct); return db; }
        catch { await db.DisposeAsync(); throw; }
    }

    private static DateTime? Date(NpgsqlDataReader reader, int index) => reader.IsDBNull(index) ? null : reader.GetDateTime(index);
    private static string? Text(NpgsqlDataReader reader, int index) => reader.IsDBNull(index) ? null : reader.GetString(index);
    private static ClassroomFailure NotFound() => new(404, "ASSIGNMENT_NOT_FOUND", "Không tìm thấy lớp hoặc bài giao.");
    private static ClassroomFailure InvalidDeadline() => new(400, "INVALID_ASSIGNMENT_DEADLINE", "Hạn nộp phải ở tương lai.");
}
