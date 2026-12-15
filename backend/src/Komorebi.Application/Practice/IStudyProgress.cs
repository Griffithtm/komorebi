namespace Komorebi.Application.Practice;

public sealed record ProgressScope(string ScopeType, string ScopeKey, int ItemCount, int MasteredCount, int Percent);
public sealed record StudyProgress(DateOnly Today, int DailyGoal, int PassedToday, int DueCount, int TotalXp,
    int LearnerLevel, int CurrentStreak, int BestStreak, IReadOnlyList<ProgressScope> Scopes);
public sealed record DueStudyItem(string ItemId, string ItemType, string ItemText, string LevelCode, int MasteryLevel, DateOnly DueOn, string? Script);
public sealed record StudyReviewPage(IReadOnlyList<DueStudyItem> Items, string? NextCursor);
public sealed record ItemMastery(int MasteryLevel, DateOnly? DueOn);

public interface IStudyProgress
{
    Task<StudyProgress> GetAsync(long learner, CancellationToken ct);
    Task<StudyReviewPage> ReviewAsync(long learner, ReviewPosition? after, CancellationToken ct);
    Task<ItemMastery?> ItemAsync(long learner, long item, CancellationToken ct);
}
