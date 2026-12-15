namespace Komorebi.Application.Classes;

public sealed record ApplicationHistoryRow(string ApplicationId, string Status, DateTime SubmittedAt, string Specialty);
public sealed record ApplicationRecordRow(string ApplicationId, string Status, string Specialty, string Region, string Experience, string? Certificate, string ContactChannel, string? DecisionReason, DateTime SubmittedAt, DateTime? DecidedAt);
public sealed record PublicProfileRow(string FullName, string Specialty, string Region, string? Experience, string? Certificate, string? ContactChannel);
public sealed record SuspensionImpactRow(int Classes, int Learners, int Assignments, int Unfinished);
public sealed record ArchiveImpactRow(string Title, DateTime DueAt, int Unfinished);
public sealed record MemberResultsRow(string Title, string Status, DateTime DueAt, DateTime? SubmittedAt, bool IsLate, int? Score, string? Comment);
public sealed record ClassSummaryRow(string Teacher, DateTime JoinedAt, int Total, int Submitted, int Late, int Missed, int Unfinished);
public sealed record CompareClassesRow(string ClassName, int ActiveMembers, int Total, int Submitted, int OnTime);
public sealed record AssignmentResultsRow(string Title, DateTime DueAt, int Total, int Submitted, int Late, int Missed);
public sealed record FollowUpRow(string LearnerName, int Overdue, int Missed, DateTime OldestDue);
public sealed record WeeklyActivityRow(DateOnly Week, int Submitted, int Learners, int Late);
public sealed record ExamBreakdownRow(string Title, string Level, int Attempts, decimal Language, decimal Listening, int Passed, bool Provisional);
public sealed record CommentLogRow(string LearnerName, string Title, string Comment, DateTime CommentedAt);
public sealed record ContentWarningsRow(string Title, string Item, string Kind);
public sealed record ReminderAudienceRow(string LearnerName, DateTime DueAt, bool Reminded);
public sealed record DeadlineCalendarRow(DateOnly Day, int Unfinished, int Overdue, string NextTitle);
public sealed record MyFeedbackRow(string ClassName, string Title, string Comment, DateTime CommentedAt);
public sealed record MyExamResultsRow(string ClassName, string Title, string Level, int Language, int Listening, int Total, bool Passed, bool Provisional);
public sealed record GrammarChecklistRow(string Item, bool Passed);
public sealed record SubmissionReceiptRow(string ClassName, string Title, string Status, DateTime AssignedAt, DateTime DueAt, DateTime? StartedAt, DateTime? SubmittedAt, bool IsLate, string? Comment, DateTime? CommentedAt);
public sealed record MemberOverviewRow(string LearnerName, int Total, int Submitted, int Late, int Missed, decimal? AverageScore);

public interface IClassActivityStore
{
    Task<IReadOnlyList<ApplicationHistoryRow>> ApplicationHistoryAsync(long actor, CancellationToken ct);
    Task<IReadOnlyList<ApplicationRecordRow>> ApplicationRecordAsync(long actor, long applicationId, CancellationToken ct);
    Task<IReadOnlyList<PublicProfileRow>> PublicProfileAsync(long actor, CancellationToken ct);
    Task<int> UpdateVisibilityAsync(long actor, bool isExperiencePublic, bool isCertificatePublic, bool isContactPublic, CancellationToken ct);
    Task<IReadOnlyList<SuspensionImpactRow>> SuspensionImpactAsync(long actor, long applicationId, CancellationToken ct);
    Task<IReadOnlyList<ArchiveImpactRow>> ArchiveImpactAsync(long actor, long classId, CancellationToken ct);
    Task<IReadOnlyList<MemberResultsRow>> MemberResultsAsync(long actor, long classId, long learnerId, CancellationToken ct);
    Task<IReadOnlyList<ClassSummaryRow>> ClassSummaryAsync(long actor, long classId, CancellationToken ct);
    Task<IReadOnlyList<CompareClassesRow>> CompareClassesAsync(long actor, CancellationToken ct);
    Task<IReadOnlyList<AssignmentResultsRow>> AssignmentResultsAsync(long actor, long classId, CancellationToken ct);
    Task<IReadOnlyList<FollowUpRow>> FollowUpAsync(long actor, long classId, CancellationToken ct);
    Task<IReadOnlyList<WeeklyActivityRow>> WeeklyActivityAsync(long actor, long classId, CancellationToken ct);
    Task<IReadOnlyList<ExamBreakdownRow>> ExamBreakdownAsync(long actor, long classId, CancellationToken ct);
    Task<IReadOnlyList<CommentLogRow>> CommentLogAsync(long actor, long classId, CancellationToken ct);
    Task<IReadOnlyList<ContentWarningsRow>> ContentWarningsAsync(long actor, long classId, CancellationToken ct);
    Task<IReadOnlyList<ReminderAudienceRow>> ReminderAudienceAsync(long actor, long classId, long assignmentId, CancellationToken ct);
    Task<int> SendRemindersAsync(long actor, long classId, long assignmentId, CancellationToken ct);
    Task<int> GroupFeedbackAsync(long actor, long classId, long assignmentId, long[] learnerIds, string comment, CancellationToken ct);
    Task<int> ExtendDeadlinesAsync(long actor, long classId, long[] assignmentIds, DateTime dueAt, CancellationToken ct);
    Task<IReadOnlyList<DeadlineCalendarRow>> DeadlineCalendarAsync(long actor, CancellationToken ct);
    Task<IReadOnlyList<MyFeedbackRow>> MyFeedbackAsync(long actor, CancellationToken ct);
    Task<IReadOnlyList<MyExamResultsRow>> MyExamResultsAsync(long actor, CancellationToken ct);
    Task<IReadOnlyList<GrammarChecklistRow>> GrammarChecklistAsync(long actor, long assignmentId, CancellationToken ct);
    Task<IReadOnlyList<SubmissionReceiptRow>> SubmissionReceiptAsync(long actor, long assignmentId, CancellationToken ct);
    Task<IReadOnlyList<MemberOverviewRow>> MemberOverviewAsync(long actor, long classId, CancellationToken ct);
}
