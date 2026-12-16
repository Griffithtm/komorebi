namespace Komorebi.Application.Curriculum;

public interface IGrammarAuthoring
{
    Task<IReadOnlyList<GrammarAuthoringPoint>> ListAsync(
        string? level, string? status, CancellationToken cancellationToken);
    Task<GrammarAuthoringPointDetail> CreatePointAsync(
        CreateGrammarPoint command, long actorId, CancellationToken cancellationToken);
    Task<GrammarAuthoringPointDetail?> GetPointAsync(long itemId, CancellationToken cancellationToken);
    Task<GrammarAuthoringVersion?> CreateVersionDraftAsync(
        long itemId, GrammarVersionWrite command, long actorId, CancellationToken cancellationToken);
    Task<GrammarAuthoringVersion?> GetVersionAsync(
        long itemId, short versionNo, CancellationToken cancellationToken);
    Task<GrammarAuthoringVersion?> UpdateVersionDraftAsync(
        long itemId, short versionNo, GrammarVersionWrite command, long actorId, CancellationToken cancellationToken);
    Task<bool> DeleteVersionDraftAsync(long itemId, short versionNo, CancellationToken cancellationToken);
    Task<GrammarAuthoringVersion?> PublishVersionAsync(
        long itemId, short versionNo, CancellationToken cancellationToken);
    Task<GrammarAuthoringVersion?> ArchiveVersionAsync(
        long itemId, short versionNo, CancellationToken cancellationToken);
}

public sealed record CreateGrammarPoint(
    string PointCode, string Title, string Level, short LessonNo, GrammarVersionWrite InitialVersion);

public sealed record GrammarVersionWrite(
    string Structure, string Explanation, string Source, string? SourceNote,
    IReadOnlyList<GrammarExampleWrite> Examples, IReadOnlyList<GrammarExerciseWrite> Exercises);

public sealed record GrammarExampleWrite(string SentenceJa, string? MeaningVi, string Source, string? SourceRef);

public sealed record GrammarExerciseWrite(
    string Type, string Prompt, string? Explanation, IReadOnlyList<GrammarOptionWrite> Options);

public sealed record GrammarOptionWrite(string Content, bool IsCorrect);

/// <summary>Grammar point summary returned to content authors.</summary>
public sealed record GrammarAuthoringPoint(
    string Id, string PointCode, string Title, string Level, short LessonNo,
    IReadOnlyList<GrammarAuthoringVersionSummary> Versions);

/// <summary>Grammar point with complete version history.</summary>
public sealed record GrammarAuthoringPointDetail(
    string Id, string PointCode, string Title, string Level, short LessonNo,
    IReadOnlyList<GrammarAuthoringVersion> Versions);

/// <summary>Summary of one grammar version.</summary>
public sealed record GrammarAuthoringVersionSummary(
    short VersionNo, string Status, DateTimeOffset CreatedAt, DateTimeOffset? PublishedAt, DateTimeOffset? ReviewedAt);

/// <summary>Grammar version with examples and exercises.</summary>
public sealed record GrammarAuthoringVersion(
    short VersionNo, string Status, DateTimeOffset CreatedAt, DateTimeOffset? PublishedAt, DateTimeOffset? ReviewedAt,
    string Structure, string Explanation, string Source, string? SourceNote,
    IReadOnlyList<GrammarAuthoringExample> Examples, IReadOnlyList<GrammarAuthoringExercise> Exercises);

/// <summary>Example sentence returned for a grammar version.</summary>
public sealed record GrammarAuthoringExample(
    string Id, short SortOrder, string SentenceJa, string? MeaningVi, string Source, string? SourceRef);

/// <summary>Exercise returned for a grammar version.</summary>
public sealed record GrammarAuthoringExercise(
    string Id, short SortOrder, string Type, string Prompt, string? Explanation,
    IReadOnlyList<GrammarAuthoringOption> Options);

/// <summary>Answer option returned for a grammar exercise.</summary>
public sealed record GrammarAuthoringOption(short OptionNo, string Content, bool IsCorrect);

public enum GrammarAuthoringFailure
{
    Missing,
    Conflict,
}

public sealed class GrammarAuthoringException(GrammarAuthoringFailure failure, string message) : Exception(message)
{
    public GrammarAuthoringFailure Failure { get; } = failure;
}
