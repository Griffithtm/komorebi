using Komorebi.Application.Classes;
using Npgsql;
using NpgsqlTypes;

namespace Komorebi.Infrastructure.Classes;

internal sealed class PostgresGradebookStore(string? connectionString) : IGradebookStore
{
    public async Task<Gradebook> ReadAsync(long teacherId, long classId, long assignmentId, CancellationToken ct)
    {
        await using var db = await OpenAsync(ct);
        await using var command = new NpgsqlCommand("""
            SELECT a.assignment_id::text, c.classroom_id::text, a.title, a.due_at,
                   s.learner_id::text,
                   CASE WHEN u.status = 'DELETED' THEN 'Học viên đã xóa tài khoản' ELSE u.full_name END,
                   m.status, s.status, coalesce(s.is_late, false), s.started_at, s.submitted_at,
                   score.total_score, s.teacher_comment, s.commented_at, coalesce(streak.current_streak, 0),
                   CASE WHEN EXISTS (SELECT 1 FROM public.study_item WHERE item_type IN ('KANJI', 'WORD') AND level_code = 'N5')
                        THEN coalesce(levels.n5_percent, 0) END,
                   CASE WHEN EXISTS (SELECT 1 FROM public.study_item WHERE item_type IN ('KANJI', 'WORD') AND level_code = 'N4')
                        THEN coalesce(levels.n4_percent, 0) END,
                   m.status = 'ACTIVE' AND u.status = 'ACTIVE'
            FROM public.assignment a
            JOIN public.classroom c ON c.classroom_id = a.classroom_id
            LEFT JOIN public.v_submission s ON s.assignment_id = a.assignment_id
            LEFT JOIN public.class_member m ON m.classroom_id = s.classroom_id AND m.learner_id = s.learner_id
            LEFT JOIN public.user_account u ON u.user_id = s.learner_id
            LEFT JOIN public.v_exam_attempt_score score ON score.exam_attempt_id = s.exam_attempt_id
                AND score.learner_id = s.learner_id AND score.exam_id = a.exam_id AND score.mode = 'MOCK'
            LEFT JOIN public.v_learner_streak streak ON streak.learner_id = s.learner_id
                AND m.status = 'ACTIVE' AND u.status = 'ACTIVE'
            LEFT JOIN LATERAL (
                SELECT max(p.percent) FILTER (WHERE p.scope_key = 'N5') AS n5_percent,
                       max(p.percent) FILTER (WHERE p.scope_key = 'N4') AS n4_percent
                FROM public.v_learner_progress p
                WHERE p.learner_id = s.learner_id AND p.scope_type = 'LEVEL'
            ) levels ON m.status = 'ACTIVE' AND u.status = 'ACTIVE'
            WHERE c.teacher_id = @teacher AND c.classroom_id = @class AND a.assignment_id = @assignment
            ORDER BY CASE WHEN m.status = 'ACTIVE' THEN 0 ELSE 1 END, u.full_name NULLS LAST, s.learner_id
            """, db);
        Bind(command, teacherId, classId, assignmentId);
        await using var reader = await command.ExecuteReaderAsync(ct);
        if (!await reader.ReadAsync(ct)) throw MissingGradebook();

        var items = new List<GradeEntry>();
        var gradebook = new Gradebook(reader.GetString(0), reader.GetString(1), reader.GetString(2), reader.GetDateTime(3), items);
        do
        {
            if (!reader.IsDBNull(4)) items.Add(ReadEntry(reader));
        } while (await reader.ReadAsync(ct));
        return gradebook;
    }

    public async Task<SubmissionComment> SaveCommentAsync(long teacherId, long classId, long assignmentId, long learnerId,
        string? comment, CancellationToken ct)
    {
        await using var db = await OpenAsync(ct);
        await using var command = new NpgsqlCommand("""
            UPDATE public.submission s
            SET teacher_comment = @comment, commented_at = CASE
                WHEN @comment IS NULL THEN NULL
                WHEN s.teacher_comment IS NOT DISTINCT FROM @comment THEN s.commented_at
                ELSE statement_timestamp() END
            FROM public.classroom c
            WHERE c.teacher_id = @teacher AND c.classroom_id = @class AND s.classroom_id = c.classroom_id
              AND s.assignment_id = @assignment AND s.learner_id = @learner
            RETURNING s.teacher_comment, s.commented_at
            """, db);
        Bind(command, teacherId, classId, assignmentId);
        command.Parameters.AddWithValue("learner", learnerId);
        command.Parameters.AddWithValue("comment", NpgsqlDbType.Text, (object?)comment ?? DBNull.Value);
        await using var reader = await command.ExecuteReaderAsync(ct);
        if (!await reader.ReadAsync(ct)) throw MissingGradebook();
        return ReadComment(reader, 0, 1);
    }

    private static GradeEntry ReadEntry(NpgsqlDataReader reader)
    {
        var progress = reader.GetBoolean(17)
            ? new GradeProgress(reader.GetInt32(14), Number(reader, 15), Number(reader, 16))
            : null;
        return new GradeEntry(reader.GetString(4), reader.GetString(5), reader.GetString(6), reader.GetString(7),
            reader.GetBoolean(8), Date(reader, 9), Date(reader, 10), Number(reader, 11), progress, ReadComment(reader, 12, 13));
    }

    private static SubmissionComment ReadComment(NpgsqlDataReader reader, int comment, int timestamp) =>
        new(reader.IsDBNull(comment) ? null : reader.GetString(comment), Date(reader, timestamp));

    private static void Bind(NpgsqlCommand command, long teacherId, long classId, long assignmentId)
    {
        command.Parameters.AddWithValue("teacher", teacherId);
        command.Parameters.AddWithValue("class", classId);
        command.Parameters.AddWithValue("assignment", assignmentId);
    }

    private async Task<NpgsqlConnection> OpenAsync(CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(connectionString))
            throw new ClassroomFailure(503, "GRADEBOOK_UNAVAILABLE", "Bảng điểm tạm thời không khả dụng.");
        var db = new NpgsqlConnection(connectionString);
        try { await db.OpenAsync(ct); return db; }
        catch { await db.DisposeAsync(); throw; }
    }

    private static ClassroomFailure MissingGradebook() =>
        new(404, "GRADEBOOK_NOT_FOUND", "Không tìm thấy bảng điểm hoặc bài làm trong lớp.");

    private static int? Number(NpgsqlDataReader reader, int index) => reader.IsDBNull(index) ? null : reader.GetInt32(index);

    private static DateTime? Date(NpgsqlDataReader reader, int index) => reader.IsDBNull(index) ? null : reader.GetDateTime(index);
}
