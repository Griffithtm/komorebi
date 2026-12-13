using System.Text.Json.Serialization;

namespace Komorebi.Application.Curriculum;

public interface IExamAttempts
{
    Task<IReadOnlyList<ExamAttemptSummary>> ListAsync(long learnerId, CancellationToken cancellationToken);
    Task<ExamAttemptState> StartAsync(long learnerId, long examId, string mode, CancellationToken cancellationToken);
    Task<ExamAttemptState> FindAsync(long learnerId, long attemptId, CancellationToken cancellationToken);
    Task<ExamAttemptState> SaveAsync(long learnerId, long attemptId, long questionId, short option, CancellationToken cancellationToken);
    Task<ExamAttemptState> SubmitAsync(long learnerId, long attemptId, string section, CancellationToken cancellationToken);
    Task<ExamAttemptState> AbandonAsync(long learnerId, long attemptId, CancellationToken cancellationToken);
}

public sealed record ExamAttemptSummary(
    string Id, string ExamId, string ExamTitle, string ExamType, string Level, string Mode, string Status,
    DateTime StartedAt, DateTime? FinishedAt, short XpAwarded, int? TotalScore, int? BestScore);

public sealed record ExamAttemptState(
    ExamAttemptSummary Attempt, string? ActiveSection, DateTime ServerNow,
    DateTime? DeadlineAt, IReadOnlyList<AttemptQuestion> Questions, ExamResult? Result);

public sealed record AttemptQuestion(
    string Id, string Section, string Type, string Prompt, string? AudioKey, string? ImageKey,
    AttemptQuestionGroup? Group, IReadOnlyList<AttemptOption> Options, short? SelectedOption,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] AttemptFeedback? Feedback);

public sealed record AttemptQuestionGroup(string? Passage, string? AudioKey, string? ImageKey);
public sealed record AttemptOption(short OptionNo, string Content);
public sealed record AttemptFeedback(short? CorrectOption, string? Explanation);
public sealed record ExamResult(int? LanguageScore, int? ListeningScore, int? TotalScore, bool? IsPassed, bool IsProvisional);

public enum AttemptErrorKind { NotFound, InvalidInput, Conflict }

public sealed class ExamAttemptException(AttemptErrorKind kind, string code, string message) : Exception(message)
{
    public AttemptErrorKind Kind { get; } = kind;
    public string Code { get; } = code;
}
