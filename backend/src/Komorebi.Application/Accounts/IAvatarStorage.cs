namespace Komorebi.Application.Accounts;

public interface IAvatarStorage
{
    Task<string> SaveAsync(long userId, Stream content, string extension, CancellationToken ct);
    Task DeleteAsync(string avatarKey, CancellationToken ct);
}
