namespace Komorebi.Application.Practice;

public sealed record KanaQuizItem(long Id, string Glyph, string Romaji, string Group, string? ConfusableGroup);
public sealed record KanaQuizGrade(bool Passed, short XpAwarded);
public sealed record VocabularyQuizItem(long Id, string Glyph, string Level, string? Reading, IReadOnlyList<string> Meanings, string? AudioKey = null);

public interface IKanaQuizStore
{
    Task<IReadOnlyList<KanaQuizItem>> GetItemsAsync(long learner, string script, CancellationToken ct);
    Task<IReadOnlyList<VocabularyQuizItem>> GetVocabularyAsync(long learner, string kind, CancellationToken ct);
    Task<KanaQuizGrade?> RecordAsync(long learner, long item, Guid attempt, bool passed, CancellationToken ct);
}
