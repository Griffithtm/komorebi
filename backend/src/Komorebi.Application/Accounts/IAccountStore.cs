namespace Komorebi.Application.Accounts;

public sealed record AccountSettings(string FullName, string? CurrentLevel, int DailyGoal, bool ShowFurigana,
    bool ShowHanViet, string WritingGrid, bool ShowStrokeHint, bool SoundEnabled);

public sealed record Account(long UserId, string Email, string Role, bool EmailVerified, bool MustChangePassword,
    string Status, string? PasswordHash, AccountSettings Settings);

public sealed record Notification(long Id, string EventType, string Message, string? LinkPath,
    DateTime CreatedAt, DateTime? ReadAt);

public interface IAccountStore
{
    Task<bool> RegisterAsync(string email, string name, string password, CancellationToken ct);
    Task<Account?> LoginAsync(string email, string password, CancellationToken ct);
    Task<Account?> FindAsync(long id, CancellationToken ct);
    Task<Account?> UpdateAsync(long id, AccountSettings settings, CancellationToken ct);
    Task<Account?> ChangePasswordAsync(long id, string oldPassword, string newPassword, CancellationToken ct);
    Task<IReadOnlyList<Notification>> NotificationsAsync(long id, CancellationToken ct);
    Task<bool> ReadNotificationAsync(long id, long notificationId, CancellationToken ct);
}

public sealed class AccountStoreUnavailableException(Exception? inner = null)
    : Exception("The account store is unavailable.", inner);
