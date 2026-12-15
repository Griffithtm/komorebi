namespace Komorebi.Application.Classes;

public sealed record AssignmentContent(string Id, string Title, string Level);

public sealed record GeneratedExamSettings(string Level, int VocabularyCount, int GrammarReadingCount, int ListeningCount);

public sealed record AssignmentInput(string Type, string Title, DateTime DueAt, long? ExamId, long[] ItemIds,
    GeneratedExamSettings? GeneratedExam = null);

public record AssignmentInfo(string Id, string ClassId, string ClassName, string Type, string Title, string Status,
    DateTime DueAt, DateTime AssignedAt, DateTime? ClosedAt, string? ExamId, string? ExamTitle,
    IReadOnlyList<AssignmentContent> Items);

public sealed record TeacherAssignment : AssignmentInfo
{
    public TeacherAssignment(AssignmentInfo assignment, int pendingCount) : base(assignment) => PendingCount = pendingCount;
    public int PendingCount { get; }
}

public sealed record LearnerAssignment : AssignmentInfo
{
    public LearnerAssignment(AssignmentInfo assignment, string submissionStatus, DateTime? startedAt,
        DateTime? submittedAt, bool isLate, int? examScore) : base(assignment) =>
        (SubmissionStatus, StartedAt, SubmittedAt, IsLate, ExamScore) = (submissionStatus, startedAt, submittedAt, isLate, examScore);

    public string SubmissionStatus { get; }
    public DateTime? StartedAt { get; }
    public DateTime? SubmittedAt { get; }
    public bool IsLate { get; }
    public int? ExamScore { get; }
}

public interface IAssignmentStore
{
    Task<IReadOnlyList<AssignmentContent>> ListContentAsync(string type, string search, CancellationToken ct);
    Task<IReadOnlyList<TeacherAssignment>> ListTeachingAsync(long teacherId, CancellationToken ct);
    Task<IReadOnlyList<LearnerAssignment>> ListMineAsync(long learnerId, CancellationToken ct);
    Task<TeacherAssignment> CreateAsync(long teacherId, long classId, AssignmentInput input, CancellationToken ct);
    Task<TeacherAssignment> ChangeDeadlineAsync(long teacherId, long classId, long assignmentId, DateTime dueAt, CancellationToken ct);
    Task<TeacherAssignment> CloseAsync(long teacherId, long classId, long assignmentId, CancellationToken ct);
}
