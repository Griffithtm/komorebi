namespace Komorebi.Application.Accounts;

public sealed record GoogleIdentity(string Sub, string Email, string FullName);

public interface IGoogleTokenVerifier
{
    Task<GoogleIdentity?> VerifyAsync(string credential, CancellationToken ct);
}
