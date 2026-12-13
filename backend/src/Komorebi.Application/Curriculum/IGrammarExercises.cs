namespace Komorebi.Application.Curriculum;

public interface IGrammarExercises
{
    Task<GrammarExerciseSet?> GetAsync(long itemId, CancellationToken cancellationToken);
    Task<GrammarExerciseResult> SubmitAsync(long learnerId, long itemId, short versionNo, Guid clientAttemptId,
        IReadOnlyDictionary<long, short> answers, CancellationToken cancellationToken);
}

public sealed record GrammarExerciseSet(short VersionNo, IReadOnlyList<GrammarExerciseQuestion> Questions);
public sealed record GrammarExerciseQuestion(string Id, string Type, string Prompt, IReadOnlyList<GrammarExerciseOption> Options);
public sealed record GrammarExerciseOption(short OptionNo, string Content);
public sealed record GrammarExerciseResult(string AttemptId, bool Passed, short XpAwarded, short MasteryLevel,
    DateOnly? DueOn, IReadOnlyList<GrammarExerciseCorrection> Corrections);
public sealed record GrammarExerciseCorrection(string QuestionId, short CorrectOptionNo, string? Explanation);

public enum GrammarExerciseFailure
{
    Invalid,
    Missing,
    Conflict,
}

public sealed class GrammarExerciseException(GrammarExerciseFailure failure, string code, string message) : Exception(message)
{
    public GrammarExerciseFailure Failure { get; } = failure;
    public string Code { get; } = code;
}
