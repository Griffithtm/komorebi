using System.Globalization;
using Komorebi.Application.Accounts;

namespace Komorebi.Infrastructure.Accounts;

// shortcut: lưu ảnh trên đĩa cục bộ; đổi sang S3/Azure Blob khi deploy nhiều instance.
public sealed class LocalAvatarStorage(string rootDirectory) : IAvatarStorage
{
    private readonly string _root = Path.GetFullPath(rootDirectory);

    public async Task<string> SaveAsync(long userId, Stream content, string extension, CancellationToken ct)
    {
        var key = $"{userId.ToString(CultureInfo.InvariantCulture)}/{Guid.NewGuid():N}{extension}";
        var fullPath = ResolveSafePath(key);
        Directory.CreateDirectory(Path.GetDirectoryName(fullPath)!);
        await using var target = new FileStream(fullPath, FileMode.CreateNew, FileAccess.Write, FileShare.None, 81920, useAsync: true);
        await content.CopyToAsync(target, ct);
        return key;
    }

    public Task DeleteAsync(string avatarKey, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(avatarKey))
            return Task.CompletedTask;
        var fullPath = ResolveSafePath(avatarKey);
        if (File.Exists(fullPath))
            File.Delete(fullPath);
        return Task.CompletedTask;
    }

    private string ResolveSafePath(string key)
    {
        var combined = Path.GetFullPath(Path.Combine(_root, key.Replace('/', Path.DirectorySeparatorChar)));
        if (!combined.StartsWith(_root + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase))
            throw new InvalidOperationException("Đường dẫn ảnh đại diện không hợp lệ.");
        return combined;
    }
}
