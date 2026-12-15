using Komorebi.Domain.Accounts;
using Komorebi.Infrastructure.Accounts;
using Xunit;

namespace Komorebi.Tests.Accounts;

public sealed class AvatarFileValidatorTests
{
    [Fact]
    public void AcceptsValidJpegAndPngWithinLimit()
    {
        var jpg = AvatarFileValidator.Validate(1024, [0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10]);
        Assert.NotNull(jpg);
        Assert.Equal(".jpg", jpg.Extension);
        Assert.Equal("image/jpeg", jpg.ContentType);

        var png = AvatarFileValidator.Validate(AvatarFileValidator.MaxBytes, [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);
        Assert.NotNull(png);
        Assert.Equal(".png", png.Extension);
        Assert.Equal("image/png", png.ContentType);
    }

    [Fact]
    public void RejectsSpoofedBytesEmptyAndOversizedFiles()
    {
        // Spoofed text / GIF / SVG bytes
        Assert.Null(AvatarFileValidator.Validate(128, "<html>not-an-image"u8));
        Assert.Null(AvatarFileValidator.Validate(128, "GIF89a1234"u8));
        // Empty or > 2 MB
        Assert.Null(AvatarFileValidator.Validate(0, [0xFF, 0xD8, 0xFF]));
        Assert.Null(AvatarFileValidator.Validate(AvatarFileValidator.MaxBytes + 1, [0xFF, 0xD8, 0xFF]));
        // Truncated PNG header
        Assert.Null(AvatarFileValidator.Validate(100, [0x89, 0x50, 0x4E, 0x47]));
    }

    [Fact]
    public async Task LocalAvatarStorageSavesDeletesAndBlocksPathTraversal()
    {
        var root = Path.Combine(Path.GetTempPath(), "komorebi-avatar-test-" + Guid.NewGuid().ToString("N"));
        try
        {
            var storage = new LocalAvatarStorage(root);
            await using var ms = new MemoryStream([0xFF, 0xD8, 0xFF, 0xE0]);
            var key = await storage.SaveAsync(42, ms, ".jpg", CancellationToken.None);

            var fullPath = Path.Combine(root, key.Replace('/', Path.DirectorySeparatorChar));
            Assert.True(File.Exists(fullPath));

            await storage.DeleteAsync(key, CancellationToken.None);
            Assert.False(File.Exists(fullPath));

            await Assert.ThrowsAsync<InvalidOperationException>(() =>
                storage.DeleteAsync("../outside.jpg", CancellationToken.None));
        }
        finally
        {
            if (Directory.Exists(root))
                Directory.Delete(root, recursive: true);
        }
    }
}
