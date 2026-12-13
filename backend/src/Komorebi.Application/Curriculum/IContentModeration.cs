namespace Komorebi.Application.Curriculum;

public enum ModerationKind { Exam, Grammar }
public enum ModerationAction { Review, Hide, Restore }

public interface IContentModeration
{
    Task<ModerationPage> ListAsync(string state, string? source, int page, CancellationToken cancellationToken);
    Task<ModerationDetail?> GetAsync(ModerationKind kind, long id, CancellationToken cancellationToken);
    Task<ModerationEntry?> ChangeAsync(
        ModerationKind kind, long id, ModerationAction action, long actor, string? reason, CancellationToken cancellationToken);
}

public sealed record ModerationEntry(
    string Kind, string Id, string Title, string Level, string Status, DateTime PublishedAt, DateTime? ReviewedAt,
    bool AiAssisted, string? HiddenReason, short? VersionNo);

public sealed record ModerationPage(IReadOnlyList<ModerationEntry> Items, int Page, bool HasMore);
public sealed record ModerationDetail(
    ModerationEntry Entry, string? Structure, string? Explanation, string? Source, string? SourceNote,
    IReadOnlyList<GrammarExample> Examples, IReadOnlyList<ModerationQuestion> Questions);
public sealed record ModerationQuestion(
    string Id, string? Section, string Prompt, string? Explanation, string? Source, string? SourceNote,
    string? AudioKey, string? ImageKey, ModerationGroup? Group, IReadOnlyList<ModerationOption> Options);
public sealed record ModerationGroup(string? Passage, string? AudioKey, string? ImageKey, string Source, string? SourceNote);
public sealed record ModerationOption(short OptionNo, string Text, bool IsCorrect);

public sealed class ModerationConflictException()
    : Exception("Nội dung hiện nằm ngoài phạm vi hậu kiểm.");
