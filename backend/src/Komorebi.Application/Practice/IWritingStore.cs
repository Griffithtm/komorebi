using Komorebi.Domain.Practice;

namespace Komorebi.Application.Practice;

public sealed record WritingStroke(int Index, double[][] Points);
public sealed record WritingReference(string ItemId, string ItemType, string Glyph, string ReferenceVersion,
    string GraderVersion, WritingStroke[] Strokes);
public sealed record WritingInput(Guid ClientAttemptId, long ItemId, string Activity, string ReferenceVersion,
    string GraderVersion, WritingEvent[] Events);
public sealed record WritingResult(string PracticeAttemptId, Guid ClientAttemptId, string ItemId, string Activity,
    bool? IsPassed, int StrokeErrorCount, bool UsedHint, int XpAwarded, DateTime PracticedAt);
public sealed record SavedWriting(WritingResult Result, bool Created);
public sealed class WritingFailure(int status, string code, string message) : Exception(message)
{
    public int Status { get; } = status;
    public string Code { get; } = code;
}
public interface IWritingStore
{
    Task<WritingReference> ReferenceAsync(long item, CancellationToken ct);
    Task<SavedWriting> SaveAsync(long learner, WritingInput input, CancellationToken ct);
}
