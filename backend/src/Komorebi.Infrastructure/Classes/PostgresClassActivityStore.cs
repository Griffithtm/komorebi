using Komorebi.Application.Accounts;
using Komorebi.Application.Classes;
using Npgsql;

namespace Komorebi.Infrastructure.Classes;

internal sealed partial class PostgresClassActivityStore(string? connectionString, INotificationWriter notifications)
    : IClassActivityStore
{
    private async Task<NpgsqlConnection> OpenAsync(CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(connectionString))
            throw new ClassroomFailure(503, "CLASS_ACTIVITY_UNAVAILABLE", "Chưa có kết nối dữ liệu lớp học.");
        var db = new NpgsqlConnection(connectionString);
        try { await db.OpenAsync(ct); return db; }
        catch { await db.DisposeAsync(); throw; }
    }

    private async Task<IReadOnlyList<T>> QueryAsync<T>(string sql, long actor, CancellationToken ct,
        Func<NpgsqlDataReader, T> map, params (string Name, long Id)[] ids)
    {
        await using var db = await OpenAsync(ct);
        await using var command = new NpgsqlCommand(sql, db);
        command.Parameters.AddWithValue("actor", actor);
        foreach (var (name, id) in ids) command.Parameters.AddWithValue(name, id);
        await using var reader = await command.ExecuteReaderAsync(ct);
        var rows = new List<T>();
        while (await reader.ReadAsync(ct)) rows.Add(map(reader));
        return rows;
    }

    public Task<IReadOnlyList<ApplicationHistoryRow>> ApplicationHistoryAsync(long actor, CancellationToken ct) =>
        QueryAsync("""
            SELECT application_id::text, status, submitted_at, specialty
            FROM public.teacher_application WHERE applicant_id = @actor ORDER BY application_id DESC
            """, actor, ct, r => new ApplicationHistoryRow(
                r.GetFieldValue<String>(0), r.GetFieldValue<String>(1), r.GetFieldValue<DateTime>(2),
                r.GetFieldValue<String>(3)));

    public Task<IReadOnlyList<ApplicationRecordRow>> ApplicationRecordAsync(long actor, long applicationId, CancellationToken ct) =>
        QueryAsync("""
            SELECT application_id::text, status, specialty, region, experience, certificate, contact_channel,
                   decision_reason, submitted_at, decided_at
            FROM public.teacher_application WHERE applicant_id = @actor AND application_id = @application_id
            """, actor, ct, r => new ApplicationRecordRow(
                r.GetFieldValue<String>(0), r.GetFieldValue<String>(1), r.GetFieldValue<String>(2),
                r.GetFieldValue<String>(3), r.GetFieldValue<String>(4),
                r.IsDBNull(5) ? null : r.GetFieldValue<String>(5), r.GetFieldValue<String>(6),
                r.IsDBNull(7) ? null : r.GetFieldValue<String>(7), r.GetFieldValue<DateTime>(8),
                r.IsDBNull(9) ? null : r.GetFieldValue<DateTime>(9)), ("application_id", applicationId));

    public Task<IReadOnlyList<PublicProfileRow>> PublicProfileAsync(long actor, CancellationToken ct) =>
        QueryAsync("""
            SELECT full_name, specialty, region, experience, certificate, contact_channel
            FROM public.v_teacher WHERE teacher_id = @actor
            """, actor, ct, r => new PublicProfileRow(
                r.GetFieldValue<String>(0), r.GetFieldValue<String>(1), r.GetFieldValue<String>(2),
                r.IsDBNull(3) ? null : r.GetFieldValue<String>(3), r.IsDBNull(4) ? null : r.GetFieldValue<String>(4),
                r.IsDBNull(5) ? null : r.GetFieldValue<String>(5)));

    public Task<IReadOnlyList<SuspensionImpactRow>> SuspensionImpactAsync(long actor, long applicationId, CancellationToken ct) =>
        QueryAsync("""
            WITH rooms AS (
                SELECT c.classroom_id FROM public.classroom c
                JOIN public.teacher_application t ON t.applicant_id = c.teacher_id
                WHERE t.application_id = @application_id AND t.status = 'APPROVED' AND c.status = 'ACTIVE'
            ), tasks AS (
                SELECT a.assignment_id FROM public.assignment a JOIN rooms USING (classroom_id) WHERE a.status = 'OPEN'
            )
            SELECT (SELECT count(*) FROM rooms)::int,
                   (SELECT count(DISTINCT learner_id) FROM public.class_member JOIN rooms USING (classroom_id) WHERE status = 'ACTIVE')::int,
                   (SELECT count(*) FROM tasks)::int,
                   (SELECT count(*) FROM public.submission JOIN tasks USING (assignment_id) WHERE status IN ('NOT_STARTED','IN_PROGRESS'))::int
            WHERE EXISTS (SELECT 1 FROM public.user_account WHERE user_id = @actor AND account_type = 'ADMIN' AND status = 'ACTIVE')
              AND EXISTS (SELECT 1 FROM public.v_teacher WHERE application_id = @application_id)
            """, actor, ct, r => new SuspensionImpactRow(
                r.GetFieldValue<Int32>(0), r.GetFieldValue<Int32>(1), r.GetFieldValue<Int32>(2),
                r.GetFieldValue<Int32>(3)), ("application_id", applicationId));

    public Task<IReadOnlyList<ArchiveImpactRow>> ArchiveImpactAsync(long actor, long classId, CancellationToken ct) =>
        QueryAsync("""
            SELECT a.title, a.due_at, count(s.learner_id) FILTER (WHERE s.status IN ('NOT_STARTED','IN_PROGRESS'))::int
            FROM public.assignment a
            JOIN public.classroom c USING (classroom_id)
            LEFT JOIN public.submission s ON s.assignment_id = a.assignment_id
            WHERE c.teacher_id = @actor AND c.classroom_id = @class_id AND a.status = 'OPEN'
            GROUP BY a.assignment_id ORDER BY a.due_at, a.assignment_id
            """, actor, ct, r => new ArchiveImpactRow(
                r.GetFieldValue<String>(0), r.GetFieldValue<DateTime>(1), r.GetFieldValue<Int32>(2)), ("class_id", classId));

    public Task<IReadOnlyList<MemberResultsRow>> MemberResultsAsync(long actor, long classId, long learnerId, CancellationToken ct) =>
        QueryAsync("""
            SELECT a.title, s.status, a.due_at, s.submitted_at, coalesce(s.is_late, false), x.total_score, s.teacher_comment
            FROM public.v_submission s
            JOIN public.assignment a ON a.assignment_id = s.assignment_id
            JOIN public.classroom c ON c.classroom_id = s.classroom_id
            JOIN public.class_member m ON m.classroom_id = s.classroom_id AND m.learner_id = s.learner_id
            LEFT JOIN public.v_exam_attempt_score x ON x.exam_attempt_id = s.exam_attempt_id AND x.exam_id = a.exam_id
                AND x.learner_id = s.learner_id AND x.mode = 'MOCK' AND s.status = 'SUBMITTED'
            WHERE c.teacher_id = @actor AND c.classroom_id = @class_id AND m.learner_id = @learner_id
            ORDER BY a.due_at DESC, a.assignment_id
            """, actor, ct, r => new MemberResultsRow(
                r.GetFieldValue<String>(0), r.GetFieldValue<String>(1), r.GetFieldValue<DateTime>(2),
                r.IsDBNull(3) ? null : r.GetFieldValue<DateTime>(3), r.GetFieldValue<Boolean>(4),
                r.IsDBNull(5) ? null : r.GetFieldValue<Int32>(5), r.IsDBNull(6) ? null : r.GetFieldValue<String>(6)), ("class_id", classId), ("learner_id", learnerId));

    public Task<IReadOnlyList<ClassSummaryRow>> ClassSummaryAsync(long actor, long classId, CancellationToken ct) =>
        QueryAsync("""
            SELECT coalesce(u.full_name, 'Giáo viên đã xóa tài khoản'), m.joined_at, count(s.assignment_id)::int,
                   count(*) FILTER (WHERE s.status = 'SUBMITTED')::int, count(*) FILTER (WHERE s.is_late)::int,
                   count(*) FILTER (WHERE s.status = 'MISSED')::int,
                   count(*) FILTER (WHERE s.status IN ('NOT_STARTED','IN_PROGRESS'))::int
            FROM public.class_member m JOIN public.classroom c USING (classroom_id)
            JOIN public.user_account u ON u.user_id = c.teacher_id
            LEFT JOIN public.v_submission s ON s.classroom_id = c.classroom_id AND s.learner_id = m.learner_id
            WHERE m.learner_id = @actor AND m.status = 'ACTIVE' AND c.classroom_id = @class_id
            GROUP BY u.full_name, m.joined_at
            """, actor, ct, r => new ClassSummaryRow(
                r.GetFieldValue<String>(0), r.GetFieldValue<DateTime>(1), r.GetFieldValue<Int32>(2),
                r.GetFieldValue<Int32>(3), r.GetFieldValue<Int32>(4), r.GetFieldValue<Int32>(5),
                r.GetFieldValue<Int32>(6)), ("class_id", classId));

    public Task<IReadOnlyList<CompareClassesRow>> CompareClassesAsync(long actor, CancellationToken ct) =>
        QueryAsync("""
            SELECT c.class_name, count(DISTINCT m.learner_id)::int, count(s.assignment_id)::int,
                   count(*) FILTER (WHERE s.status = 'SUBMITTED')::int,
                   count(*) FILTER (WHERE s.status = 'SUBMITTED' AND NOT s.is_late)::int
            FROM public.classroom c
            LEFT JOIN public.class_member m ON m.classroom_id = c.classroom_id AND m.status = 'ACTIVE'
                AND EXISTS (SELECT 1 FROM public.user_account u WHERE u.user_id = m.learner_id AND u.status = 'ACTIVE')
            LEFT JOIN public.v_submission s ON s.classroom_id = c.classroom_id AND s.learner_id = m.learner_id
            WHERE c.teacher_id = @actor GROUP BY c.classroom_id ORDER BY c.class_name, c.classroom_id
            """, actor, ct, r => new CompareClassesRow(
                r.GetFieldValue<String>(0), r.GetFieldValue<Int32>(1), r.GetFieldValue<Int32>(2),
                r.GetFieldValue<Int32>(3), r.GetFieldValue<Int32>(4)));

    public Task<IReadOnlyList<AssignmentResultsRow>> AssignmentResultsAsync(long actor, long classId, CancellationToken ct) =>
        QueryAsync("""
            SELECT a.title, a.due_at, count(s.learner_id)::int, count(*) FILTER (WHERE s.status = 'SUBMITTED')::int,
                   count(*) FILTER (WHERE s.is_late)::int, count(*) FILTER (WHERE s.status = 'MISSED')::int
            FROM public.assignment a
            JOIN public.classroom c USING (classroom_id)
            LEFT JOIN public.v_submission s ON s.assignment_id = a.assignment_id
            WHERE c.teacher_id = @actor AND c.classroom_id = @class_id
            GROUP BY a.assignment_id ORDER BY a.due_at DESC, a.assignment_id
            """, actor, ct, r => new AssignmentResultsRow(
                r.GetFieldValue<String>(0), r.GetFieldValue<DateTime>(1), r.GetFieldValue<Int32>(2),
                r.GetFieldValue<Int32>(3), r.GetFieldValue<Int32>(4), r.GetFieldValue<Int32>(5)), ("class_id", classId));

    public Task<IReadOnlyList<FollowUpRow>> FollowUpAsync(long actor, long classId, CancellationToken ct) =>
        QueryAsync("""
            SELECT u.full_name, count(*) FILTER (WHERE s.status <> 'MISSED')::int,
                   count(*) FILTER (WHERE s.status = 'MISSED')::int, min(a.due_at)
            FROM public.v_submission s
            JOIN public.assignment a ON a.assignment_id = s.assignment_id
            JOIN public.classroom c ON c.classroom_id = s.classroom_id
            JOIN public.class_member m ON m.classroom_id = s.classroom_id AND m.learner_id = s.learner_id
            JOIN public.user_account u ON u.user_id = m.learner_id AND u.status = 'ACTIVE'
            WHERE c.teacher_id = @actor AND c.classroom_id = @class_id AND m.status = 'ACTIVE'
              AND (s.status = 'MISSED' OR (a.status = 'OPEN' AND a.due_at < now() AND s.status IN ('IN_PROGRESS','NOT_STARTED')))
            GROUP BY u.user_id ORDER BY min(a.due_at), u.user_id
            """, actor, ct, r => new FollowUpRow(
                r.GetFieldValue<String>(0), r.GetFieldValue<Int32>(1), r.GetFieldValue<Int32>(2),
                r.GetFieldValue<DateTime>(3)), ("class_id", classId));

    public Task<IReadOnlyList<WeeklyActivityRow>> WeeklyActivityAsync(long actor, long classId, CancellationToken ct) =>
        QueryAsync("""
            SELECT date_trunc('week', s.submitted_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date,
                   count(*)::int, count(DISTINCT s.learner_id)::int, count(*) FILTER (WHERE s.is_late)::int
            FROM public.v_submission s
            JOIN public.assignment a ON a.assignment_id = s.assignment_id
            JOIN public.classroom c ON c.classroom_id = s.classroom_id
            JOIN public.class_member m ON m.classroom_id = s.classroom_id AND m.learner_id = s.learner_id
            WHERE c.teacher_id = @actor AND c.classroom_id = @class_id AND s.status = 'SUBMITTED'
            GROUP BY 1 ORDER BY 1 DESC
            """, actor, ct, r => new WeeklyActivityRow(
                r.GetFieldValue<DateOnly>(0), r.GetFieldValue<Int32>(1), r.GetFieldValue<Int32>(2),
                r.GetFieldValue<Int32>(3)), ("class_id", classId));

    public Task<IReadOnlyList<ExamBreakdownRow>> ExamBreakdownAsync(long actor, long classId, CancellationToken ct) =>
        QueryAsync("""
            SELECT a.title, x.level_code, count(*)::int, round(avg(x.language_score), 1), round(avg(x.listening_score), 1),
                   count(*) FILTER (WHERE x.is_passed)::int, x.is_provisional
            FROM public.v_submission s
            JOIN public.assignment a ON a.assignment_id = s.assignment_id
            JOIN public.classroom c ON c.classroom_id = s.classroom_id
            JOIN public.class_member m ON m.classroom_id = s.classroom_id AND m.learner_id = s.learner_id
            JOIN public.v_exam_attempt_score x ON x.exam_attempt_id = s.exam_attempt_id AND x.exam_id = a.exam_id
                AND x.learner_id = s.learner_id AND x.mode = 'MOCK' AND s.status = 'SUBMITTED'
            WHERE c.teacher_id = @actor AND c.classroom_id = @class_id AND x.total_score IS NOT NULL
            GROUP BY a.assignment_id, x.level_code, x.is_provisional ORDER BY a.assigned_at DESC, a.assignment_id
            """, actor, ct, r => new ExamBreakdownRow(
                r.GetFieldValue<String>(0), r.GetFieldValue<String>(1), r.GetFieldValue<Int32>(2),
                r.GetFieldValue<Decimal>(3), r.GetFieldValue<Decimal>(4), r.GetFieldValue<Int32>(5),
                r.GetFieldValue<Boolean>(6)), ("class_id", classId));

    public Task<IReadOnlyList<CommentLogRow>> CommentLogAsync(long actor, long classId, CancellationToken ct) =>
        QueryAsync("""
            SELECT coalesce(u.full_name, 'Học viên đã xóa tài khoản') ||
                   CASE WHEN m.status = 'ACTIVE' THEN '' ELSE ' · Đã rời lớp' END, a.title, s.teacher_comment, s.commented_at
            FROM public.v_submission s
            JOIN public.assignment a ON a.assignment_id = s.assignment_id
            JOIN public.classroom c ON c.classroom_id = s.classroom_id
            JOIN public.class_member m ON m.classroom_id = s.classroom_id AND m.learner_id = s.learner_id
            JOIN public.user_account u ON u.user_id = m.learner_id
            WHERE c.teacher_id = @actor AND c.classroom_id = @class_id AND s.teacher_comment IS NOT NULL
            ORDER BY s.commented_at DESC, a.assignment_id, s.learner_id
            """, actor, ct, r => new CommentLogRow(
                r.GetFieldValue<String>(0), r.GetFieldValue<String>(1), r.GetFieldValue<String>(2),
                r.GetFieldValue<DateTime>(3)), ("class_id", classId));

    public Task<IReadOnlyList<ContentWarningsRow>> ContentWarningsAsync(long actor, long classId, CancellationToken ct) =>
        QueryAsync("""
            SELECT a.title, coalesce(e.title, i.item_text), a.assignment_type
            FROM public.assignment a
            JOIN public.classroom c USING (classroom_id)
            LEFT JOIN public.exam e ON e.exam_id = a.exam_id
            LEFT JOIN public.assignment_item ai ON ai.assignment_id = a.assignment_id
            LEFT JOIN public.study_item i ON i.item_id = ai.item_id
            WHERE c.teacher_id = @actor AND c.classroom_id = @class_id AND a.status = 'OPEN'
              AND ((a.assignment_type = 'EXAM' AND e.status IN ('HIDDEN','ARCHIVED')) OR
                   (a.assignment_type = 'GRAMMAR_SET' AND i.item_id IS NOT NULL AND NOT EXISTS (
                        SELECT 1 FROM public.grammar_version g WHERE g.item_id = i.item_id AND g.status = 'PUBLISHED'
                   )))
            ORDER BY a.due_at, a.assignment_id, i.item_id
            """, actor, ct, r => new ContentWarningsRow(
                r.GetFieldValue<String>(0), r.GetFieldValue<String>(1), r.GetFieldValue<String>(2)), ("class_id", classId));

    public Task<IReadOnlyList<DeadlineCalendarRow>> DeadlineCalendarAsync(long actor, CancellationToken ct) =>
        QueryAsync("""
            SELECT public.vn_date(a.due_at), count(*)::int, count(*) FILTER (WHERE a.due_at < now())::int,
                   (array_agg(a.title ORDER BY a.due_at, a.assignment_id))[1]
            FROM public.v_submission s
            JOIN public.assignment a ON a.assignment_id = s.assignment_id
            JOIN public.classroom c ON c.classroom_id = s.classroom_id
            JOIN public.class_member m ON m.classroom_id = s.classroom_id AND m.learner_id = s.learner_id
            WHERE s.learner_id = @actor AND m.status = 'ACTIVE' AND a.status = 'OPEN' AND s.status IN ('NOT_STARTED','IN_PROGRESS')
            GROUP BY 1 ORDER BY 1
            """, actor, ct, r => new DeadlineCalendarRow(
                r.GetFieldValue<DateOnly>(0), r.GetFieldValue<Int32>(1), r.GetFieldValue<Int32>(2),
                r.GetFieldValue<String>(3)));

    public Task<IReadOnlyList<MyFeedbackRow>> MyFeedbackAsync(long actor, CancellationToken ct) =>
        QueryAsync("""
            SELECT c.class_name, a.title, s.teacher_comment, s.commented_at
            FROM public.v_submission s
            JOIN public.assignment a ON a.assignment_id = s.assignment_id
            JOIN public.classroom c ON c.classroom_id = s.classroom_id
            JOIN public.class_member m ON m.classroom_id = s.classroom_id AND m.learner_id = s.learner_id
            WHERE s.learner_id = @actor AND m.status = 'ACTIVE' AND s.teacher_comment IS NOT NULL
            ORDER BY s.commented_at DESC, a.assignment_id
            """, actor, ct, r => new MyFeedbackRow(
                r.GetFieldValue<String>(0), r.GetFieldValue<String>(1), r.GetFieldValue<String>(2),
                r.GetFieldValue<DateTime>(3)));

    public Task<IReadOnlyList<MyExamResultsRow>> MyExamResultsAsync(long actor, CancellationToken ct) =>
        QueryAsync("""
            SELECT c.class_name, a.title, x.level_code, x.language_score, x.listening_score,
                   x.total_score, x.is_passed, x.is_provisional
            FROM public.v_submission s
            JOIN public.assignment a ON a.assignment_id = s.assignment_id
            JOIN public.classroom c ON c.classroom_id = s.classroom_id
            JOIN public.class_member m ON m.classroom_id = s.classroom_id AND m.learner_id = s.learner_id
            JOIN public.v_exam_attempt_score x ON x.exam_attempt_id = s.exam_attempt_id AND x.exam_id = a.exam_id
                AND x.learner_id = s.learner_id AND x.mode = 'MOCK' AND s.status = 'SUBMITTED'
            WHERE s.learner_id = @actor AND m.status = 'ACTIVE' AND x.total_score IS NOT NULL ORDER BY s.submitted_at DESC, a.assignment_id
            """, actor, ct, r => new MyExamResultsRow(
                r.GetFieldValue<String>(0), r.GetFieldValue<String>(1), r.GetFieldValue<String>(2),
                r.GetFieldValue<Int32>(3), r.GetFieldValue<Int32>(4), r.GetFieldValue<Int32>(5),
                r.GetFieldValue<Boolean>(6), r.GetFieldValue<Boolean>(7)));

    public Task<IReadOnlyList<GrammarChecklistRow>> GrammarChecklistAsync(long actor, long assignmentId, CancellationToken ct) =>
        QueryAsync("""
            SELECT i.item_text, EXISTS (
                SELECT 1 FROM public.practice_attempt p
                WHERE p.item_id = i.item_id AND p.learner_id = @actor AND p.activity = 'GRAMMAR' AND p.is_passed
                  AND p.practiced_at > a.assigned_at AND p.practiced_at <= coalesce(s.submitted_at, a.closed_at, now())
            )
            FROM public.v_submission s
            JOIN public.assignment a ON a.assignment_id = s.assignment_id
            JOIN public.classroom c ON c.classroom_id = s.classroom_id
            JOIN public.class_member m ON m.classroom_id = s.classroom_id AND m.learner_id = s.learner_id
            JOIN public.assignment_item ai ON ai.assignment_id = a.assignment_id
            JOIN public.study_item i ON i.item_id = ai.item_id
            WHERE s.learner_id = @actor AND m.status = 'ACTIVE' AND a.assignment_id = @assignment_id AND a.assignment_type = 'GRAMMAR_SET'
              AND EXISTS (SELECT 1 FROM public.grammar_version g WHERE g.item_id = i.item_id AND g.status = 'PUBLISHED')
            ORDER BY i.item_id
            """, actor, ct, r => new GrammarChecklistRow(
                r.GetFieldValue<String>(0), r.GetFieldValue<Boolean>(1)), ("assignment_id", assignmentId));

    public Task<IReadOnlyList<SubmissionReceiptRow>> SubmissionReceiptAsync(long actor, long assignmentId, CancellationToken ct) =>
        QueryAsync("""
            SELECT c.class_name, a.title, s.status, a.assigned_at, a.due_at, s.started_at, s.submitted_at,
                   coalesce(s.is_late, false), s.teacher_comment, s.commented_at
            FROM public.v_submission s
            JOIN public.assignment a ON a.assignment_id = s.assignment_id
            JOIN public.classroom c ON c.classroom_id = s.classroom_id
            JOIN public.class_member m ON m.classroom_id = s.classroom_id AND m.learner_id = s.learner_id
            WHERE s.learner_id = @actor AND m.status = 'ACTIVE' AND a.assignment_id = @assignment_id
            """, actor, ct, r => new SubmissionReceiptRow(
                r.GetFieldValue<String>(0), r.GetFieldValue<String>(1), r.GetFieldValue<String>(2),
                r.GetFieldValue<DateTime>(3), r.GetFieldValue<DateTime>(4),
                r.IsDBNull(5) ? null : r.GetFieldValue<DateTime>(5),
                r.IsDBNull(6) ? null : r.GetFieldValue<DateTime>(6), r.GetFieldValue<Boolean>(7),
                r.IsDBNull(8) ? null : r.GetFieldValue<String>(8), r.IsDBNull(9) ? null : r.GetFieldValue<DateTime>(9)), ("assignment_id", assignmentId));

    public Task<IReadOnlyList<MemberOverviewRow>> MemberOverviewAsync(long actor, long classId, CancellationToken ct) =>
        QueryAsync("""
            SELECT u.full_name, count(s.assignment_id)::int, count(*) FILTER (WHERE s.status = 'SUBMITTED')::int,
                   count(*) FILTER (WHERE s.is_late)::int, count(*) FILTER (WHERE s.status = 'MISSED')::int,
                   round(avg(x.total_score), 1)
            FROM public.class_member m JOIN public.classroom c ON c.classroom_id = m.classroom_id
            JOIN public.user_account u ON u.user_id = m.learner_id AND u.status = 'ACTIVE'
            LEFT JOIN public.v_submission s ON s.classroom_id = c.classroom_id AND s.learner_id = m.learner_id
            LEFT JOIN public.assignment a ON a.assignment_id = s.assignment_id
            LEFT JOIN public.v_exam_attempt_score x ON x.exam_attempt_id = s.exam_attempt_id AND x.exam_id = a.exam_id
                AND x.learner_id = s.learner_id AND x.mode = 'MOCK' AND s.status = 'SUBMITTED'
            WHERE c.teacher_id = @actor AND c.classroom_id = @class_id AND m.status = 'ACTIVE'
            GROUP BY u.user_id ORDER BY u.full_name, u.user_id
            """, actor, ct, r => new MemberOverviewRow(
                r.GetFieldValue<String>(0), r.GetFieldValue<Int32>(1), r.GetFieldValue<Int32>(2),
                r.GetFieldValue<Int32>(3), r.GetFieldValue<Int32>(4),
                r.IsDBNull(5) ? null : r.GetFieldValue<Decimal>(5)), ("class_id", classId));
}
