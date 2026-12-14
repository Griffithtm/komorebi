using Google.Apis.Auth;
using Komorebi.Application.Accounts;

namespace Komorebi.Infrastructure.Accounts;

public sealed class GoogleTokenVerifier(string? clientId) : IGoogleTokenVerifier
{
    public async Task<GoogleIdentity?> VerifyAsync(string credential, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(clientId) || string.IsNullOrWhiteSpace(credential))
            return null;

        try
        {
            var payload = await GoogleJsonWebSignature.ValidateAsync(credential, new GoogleJsonWebSignature.ValidationSettings
            {
                Audience = [clientId],
            });
            if (!payload.EmailVerified || string.IsNullOrWhiteSpace(payload.Subject) || string.IsNullOrWhiteSpace(payload.Email))
                return null;

            var email = payload.Email.Trim();
            var rawName = string.IsNullOrWhiteSpace(payload.Name) ? email.Split('@')[0] : payload.Name.Trim();
            var name = rawName.Length > 100 ? rawName[..100] : rawName;
            return new GoogleIdentity(payload.Subject, email, name);
        }
        catch (InvalidJwtException)
        {
            return null;
        }
    }
}
