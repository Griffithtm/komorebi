namespace Komorebi.Application.Accounts;

public sealed record AccountSettings(string FullName, string? CurrentLevel, int DailyGoal, bool ShowFurigana,
    bool ShowHanViet, string WritingGrid, bool ShowStrokeHint, bool SoundEnabled);

public sealed record Account(long UserId, string Email, string Role, bool EmailVerified, bool MustChangePassword,
    string Status, string? PasswordHash, AccountSettings Settings, string? GoogleSub = null, string? AvatarKey = null,
    DateTime? LastLoginAt = null, DateTime? CreatedAt = null);

public enum AuthOutcome
{
    Ok,
    InvalidCredentials,
    PendingDeletion,
    StaffGoogleForbidden,
    EmailNotVerified,
}

public sealed record AuthResult(AuthOutcome Outcome, Account? Account = null, DateTime? DeletionRequestedAt = null);

public sealed record Notification(long Id, string EventType, string Message, string? LinkPath,
    DateTime CreatedAt, DateTime? ReadAt);

public sealed record NotificationList(IReadOnlyList<Notification> Items, int UnreadCount);

public sealed record ExportMastery(long ItemId, short MasteryLevel, DateOnly DueOn, DateTime UpdatedAt);
public sealed record ExportPracticeAttempt(long PracticeAttemptId, string Activity, long ItemId,
    long? GrammarVersionId, bool? IsPassed, short? StrokeErrorCount, bool? UsedHint, short XpAwarded, DateTime PracticedAt);
public sealed record ExportExamAttempt(long ExamAttemptId, long ExamId, string Mode, string Status,
    DateTime StartedAt, DateTime? FinishedAt, short XpAwarded);
public sealed record ExportSubmission(long AssignmentId, long ClassroomId, long? ExamAttemptId, string Status,
    DateTime? StartedAt, DateTime? SubmittedAt, string? TeacherComment, DateTime? CommentedAt);

public sealed record AccountExport(
    DateTime ExportedAt,
    Account Account,
    IReadOnlyList<ExportMastery> Mastery,
    IReadOnlyList<ExportPracticeAttempt> PracticeAttempts,
    IReadOnlyList<ExportExamAttempt> ExamAttempts,
    IReadOnlyList<ExportSubmission> Submissions);

public enum SoftDeleteOutcome
{
    Deleted,
    Forbidden,
    HasActiveClasses,
}

public sealed record SoftDeleteResult(SoftDeleteOutcome Outcome, DateTime? DeletionRequestedAt = null);

public interface IAccountStore
{
    Task<bool> RegisterAsync(string email, string name, string password, CancellationToken ct);
    Task<string?> IssueEmailVerificationOtpAsync(string email, string hash, CancellationToken ct);
    Task<bool> VerifyEmailOtpAsync(string email, string hash, CancellationToken ct);
    Task<AuthResult> LoginAsync(string email, string password, bool cancelDeletion, CancellationToken ct, bool requireEmailVerification = false);
    Task<AuthResult> LoginWithGoogleAsync(GoogleIdentity identity, bool cancelDeletion, CancellationToken ct);
    Task<Account?> FindAsync(long id, CancellationToken ct);
    Task<AccountExport?> ExportAsync(long id, CancellationToken ct);
    Task<Account?> UpdateAsync(long id, AccountSettings settings, CancellationToken ct);
    Task<Account?> SetPasswordAsync(long id, string? currentPassword, string newPassword, CancellationToken ct);
    Task<(Account? Account, string? PreviousAvatarKey)> SetAvatarAsync(long id, string? avatarKey, CancellationToken ct);
    Task<SoftDeleteResult> SoftDeleteAsync(long id, CancellationToken ct);
    Task<NotificationList> NotificationsAsync(long id, bool unreadOnly, string? eventType, int limit, CancellationToken ct);
    Task<int?> ReadNotificationAsync(long id, long notificationId, CancellationToken ct);
    Task<int> ReadAllNotificationsAsync(long id, CancellationToken ct);
}

public sealed class AccountStoreUnavailableException(Exception? inner = null)
    : Exception("The account store is unavailable.", inner);
