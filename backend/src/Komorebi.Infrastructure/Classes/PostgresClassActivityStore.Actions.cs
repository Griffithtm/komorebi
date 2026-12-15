using Komorebi.Application.Accounts;
using Komorebi.Application.Classes;
using Npgsql;

namespace Komorebi.Infrastructure.Classes;

internal sealed partial class PostgresClassActivityStore
{
    public async Task<int> UpdateVisibilityAsync(long actor, bool isExperiencePublic, bool isCertificatePublic,
        bool isContactPublic, CancellationToken ct)
    {
        await using var db = await OpenAsync(ct);
        await using var cmd = new NpgsqlCommand("""
            UPDATE public.teacher_application SET is_experience_public = @experience,
                is_certificate_public = @certificate, is_contact_public = @contact
            WHERE applicant_id = @actor AND status = 'APPROVED'
            """, db);
        cmd.Parameters.AddWithValue("actor", actor);
        cmd.Parameters.AddWithValue("experience", isExperiencePublic);
        cmd.Parameters.AddWithValue("certificate", isCertificatePublic);
        cmd.Parameters.AddWithValue("contact", isContactPublic);
        if (await cmd.ExecuteNonQueryAsync(ct) != 1) throw Missing();
        return 1;
    }

    public Task<int> ExtendDeadlinesAsync(long actor, long classId, long[] assignmentIds, DateTime dueAt, CancellationToken ct) =>
        ChangeGroupAsync(actor, classId, assignmentIds, """
            UPDATE public.assignment SET due_at = @due
            WHERE classroom_id = @class AND assignment_id = ANY(@ids) AND status = 'OPEN'
                AND @due > greatest(due_at, statement_timestamp())
            """, cmd => cmd.Parameters.AddWithValue("due", dueAt),
            "Chọn các bài còn mở và một hạn mới trong tương lai, muộn hơn tất cả hạn cũ.", ct);

    public Task<int> GroupFeedbackAsync(long actor, long classId, long assignmentId, long[] learnerIds,
        string comment, CancellationToken ct) =>
        ChangeGroupAsync(actor, classId, learnerIds, """
            UPDATE public.submission s SET teacher_comment = @comment, commented_at = statement_timestamp()
            FROM public.class_member m JOIN public.user_account u ON u.user_id = m.learner_id
            WHERE m.classroom_id = @class AND s.classroom_id = m.classroom_id AND s.learner_id = m.learner_id
              AND s.assignment_id = @assignment AND s.learner_id = ANY(@ids)
              AND s.status = 'SUBMITTED' AND s.teacher_comment IS NULL AND m.status = 'ACTIVE' AND u.status = 'ACTIVE'
            """, cmd =>
            {
                cmd.Parameters.AddWithValue("assignment", assignmentId);
                cmd.Parameters.AddWithValue("comment", comment);
            }, "Chỉ chọn học viên đang học, đã nộp và chưa có nhận xét. Vui lòng tải lại bảng điểm.", ct);

    private async Task<int> ChangeGroupAsync(long actor, long classId, long[] ids, string sql,
        Action<NpgsqlCommand> bind, string conflict, CancellationToken ct)
    {
        await using var db = await OpenAsync(ct);
        await using var tx = await db.BeginTransactionAsync(ct);
        await LockRoomAsync(db, tx, actor, classId, ct);
        await using var cmd = new NpgsqlCommand(sql, db, tx);
        cmd.Parameters.AddWithValue("class", classId);
        cmd.Parameters.AddWithValue("ids", ids);
        bind(cmd);
        var changed = await cmd.ExecuteNonQueryAsync(ct);
        // Roll back the entire batch if a row was ineligible or changed since selection.
        if (changed != ids.Length) throw Conflict(conflict);
        await tx.CommitAsync(ct);
        return changed;
    }

    // FR-809. A stable link distinguishes two assignments with the same title and different deadlines.
    private const string Audience = """
        SELECT u.full_name, a.due_at, EXISTS (
            SELECT 1 FROM public.notification n WHERE n.recipient_id = s.learner_id
              AND n.event_type = 'ASSIGNMENT_DUE_SOON' AND n.link_path = target.link
        ) AS reminded, s.learner_id, target.link, a.title
        FROM public.classroom c JOIN public.assignment a ON c.classroom_id = a.classroom_id
        JOIN public.submission s ON s.assignment_id = a.assignment_id
        JOIN public.class_member m ON m.classroom_id = c.classroom_id AND m.learner_id = s.learner_id
        JOIN public.user_account u ON u.user_id = s.learner_id
        CROSS JOIN LATERAL (
            SELECT '/learner/classes/assignments?assignment=' || a.assignment_id ||
                '&due=' || (extract(epoch FROM a.due_at) * 1000000)::bigint AS link
        ) target
        WHERE c.teacher_id = @actor AND c.classroom_id = @class_id AND a.assignment_id = @assignment_id
          AND c.status = 'ACTIVE' AND m.status = 'ACTIVE' AND u.status = 'ACTIVE' AND a.status = 'OPEN'
          AND a.due_at > statement_timestamp() AND a.due_at <= statement_timestamp() + interval '24 hours'
          AND s.status IN ('NOT_STARTED','IN_PROGRESS')
        ORDER BY s.learner_id
        """;

    public Task<IReadOnlyList<ReminderAudienceRow>> ReminderAudienceAsync(long actor, long classId,
        long assignmentId, CancellationToken ct) =>
        QueryAsync(Audience, actor, ct, r => new ReminderAudienceRow(r.GetString(0), r.GetDateTime(1), r.GetBoolean(2)),
            ("class_id", classId), ("assignment_id", assignmentId));

    public async Task<int> SendRemindersAsync(long actor, long classId, long assignmentId, CancellationToken ct)
    {
        await using var db = await OpenAsync(ct);
        await using var tx = await db.BeginTransactionAsync(ct);
        // Serialize with other sends, deadline changes, membership changes and archive operations.
        await LockRoomAsync(db, tx, actor, classId, ct);
        await using var check = new NpgsqlCommand("""
            SELECT status = 'OPEN' AND due_at > statement_timestamp()
                AND due_at <= statement_timestamp() + interval '24 hours'
            FROM public.assignment WHERE classroom_id = @class AND assignment_id = @assignment
            """, db, tx);
        check.Parameters.AddWithValue("class", classId);
        check.Parameters.AddWithValue("assignment", assignmentId);
        if (await check.ExecuteScalarAsync(ct) is not bool eligible) throw Missing();
        if (!eligible) throw Conflict("Chỉ nhắc bài đang mở trong 24 giờ trước hạn nộp.");

        await using var cmd = new NpgsqlCommand(Audience + " FOR UPDATE OF s", db, tx);
        cmd.Parameters.AddWithValue("actor", actor);
        cmd.Parameters.AddWithValue("class_id", classId);
        cmd.Parameters.AddWithValue("assignment_id", assignmentId);
        var drafts = new List<NotificationDraft>();
        await using (var reader = await cmd.ExecuteReaderAsync(ct))
        {
            while (await reader.ReadAsync(ct))
            {
                if (reader.GetBoolean(2)) continue;
                var due = reader.GetDateTime(1).AddHours(7);
                var message = $"Bài {reader.GetString(5)} đến hạn lúc {due:HH:mm dd/MM/yyyy} (giờ Việt Nam).";
                drafts.Add(new NotificationDraft(reader.GetInt64(3), "ASSIGNMENT_DUE_SOON", message, reader.GetString(4)));
            }
        }
        foreach (var draft in drafts) await notifications.WriteAsync(db, tx, draft, ct);
        await tx.CommitAsync(ct);
        return drafts.Count;
    }

    private static async Task LockRoomAsync(NpgsqlConnection db, NpgsqlTransaction tx,
        long actor, long classId, CancellationToken ct)
    {
        await using var cmd = new NpgsqlCommand("""
            SELECT status FROM public.classroom WHERE teacher_id = @actor AND classroom_id = @class FOR UPDATE
            """, db, tx);
        cmd.Parameters.AddWithValue("actor", actor);
        cmd.Parameters.AddWithValue("class", classId);
        var status = await cmd.ExecuteScalarAsync(ct) as string ?? throw Missing();
        if (status != "ACTIVE") throw Conflict("Lớp đã lưu trữ.");
    }

    private static ClassroomFailure Missing() =>
        new(404, "CLASS_ACTIVITY_NOT_FOUND", "Không tìm thấy dữ liệu trong phạm vi quản lý.");
    private static ClassroomFailure Conflict(string message) => new(409, "CLASS_ACTIVITY_CONFLICT", message);
}
