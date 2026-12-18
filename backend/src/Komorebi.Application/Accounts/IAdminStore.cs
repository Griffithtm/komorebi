namespace Komorebi.Application.Accounts;

public sealed record AccountMetrics(
    int Total,
    IReadOnlyDictionary<string, int> ByRole,
    IReadOnlyDictionary<string, int> ByStatus);

public sealed record UnreviewedContent(int Exams, int GrammarVersions);

public sealed record DailyActivePoint(DateOnly Date, int ActiveLearners);

public sealed record AdminDashboard(
    AccountMetrics Accounts,
    int PendingTeacherApplications,
    UnreviewedContent UnreviewedContent,
    int OpenContentReports,
    IReadOnlyList<DailyActivePoint> DailyActiveLearners);

public sealed record AdminAccountItem(
    long UserId,
    string? FullName,
    string? Email,
    string AccountType,
    string Status,
    bool EmailVerified,
    bool MustChangePassword,
    short FailedLoginCount,
    DateTime? LockedUntil,
    DateTime? DeletionRequestedAt,
    DateTime? LastLoginAt,
    DateTime CreatedAt,
    string? TeacherApplicationStatus);

public sealed record AdminAccountPage(
    IReadOnlyList<AdminAccountItem> Items,
    int Total,
    int Page,
    int PageSize);

public enum AdminPatchOutcome
{
    Ok,
    NotFound,
    LastActiveAdmin,
    InvalidTransition,
}

public sealed record AdminPatchResult(AdminPatchOutcome Outcome, AdminAccountItem? Account = null);

public sealed record AuditLogItem(
    long AuditLogId,
    long ActorId,
    string ActorName,
    string? ActorEmail,
    string Action,
    string TargetType,
    long TargetId,
    string TargetLabel,
    string? Reason,
    DateTime CreatedAt);

public sealed record AuditLogPage(
    IReadOnlyList<AuditLogItem> Items,
    int Total,
    int Page,
    int PageSize);

public sealed record BulkContentManagerInput(string FullName, string Email, string TemporaryPassword);

public sealed record BulkImportResult(
    IReadOnlyList<AdminAccountItem> Created,
    IReadOnlyList<string> DuplicateEmails);

public interface IAdminStore
{
    Task<AdminDashboard> GetDashboardAsync(int days, CancellationToken ct);
    Task<AdminAccountPage> ListAccountsAsync(string? query, string? accountType, string? status, bool lockedOnly,
        int page, int pageSize, CancellationToken ct);
    Task<AdminAccountItem?> CreateStaffAccountAsync(long actorId, string fullName, string email, string accountType,
        string temporaryPassword, CancellationToken ct);
    Task<IReadOnlyList<string>> FindExistingEmailsAsync(IReadOnlyList<string> emails, CancellationToken ct);
    Task<BulkImportResult> BulkCreateContentManagersAsync(long actorId, IReadOnlyList<BulkContentManagerInput> items,
        CancellationToken ct);
    Task<AdminPatchResult> UpdateAccountAsync(long actorId, long targetId, string? status, bool unlock,
        string? reason, CancellationToken ct);
    Task<AuditLogPage> ListAuditLogsAsync(string? actor, string? action, long? targetUserId,
        DateOnly? from, DateOnly? to, int page, int pageSize, CancellationToken ct);
}
