namespace Komorebi.Application.Classes;

public sealed record Gradebook(string AssignmentId, string ClassId, string Title, DateTime DueAt,
    IReadOnlyList<GradeEntry> Items);

public sealed record GradeEntry(string LearnerId, string LearnerName, string MembershipStatus, string SubmissionStatus,
    bool IsLate, DateTime? StartedAt, DateTime? SubmittedAt, int? ExamScore,
    GradeProgress? Progress, SubmissionComment Feedback);

public sealed record GradeProgress(int CurrentStreak, int? N5Percent, int? N4Percent);
public sealed record SubmissionComment(string? Comment, DateTime? CommentedAt);

public interface IGradebookStore
{
    Task<Gradebook> ReadAsync(long teacherId, long classId, long assignmentId, CancellationToken ct);
    Task<SubmissionComment> SaveCommentAsync(long teacherId, long classId, long assignmentId, long learnerId,
        string? comment, CancellationToken ct);
}
