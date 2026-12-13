namespace Komorebi.Application.Accounts;

public interface IPasswordResetStore
{
    Task<string?> IssueCodeAsync(string email, string hash, CancellationToken ct);
    Task<bool> ResetPasswordAsync(string email, string hash, string newPassword, CancellationToken ct);
}
