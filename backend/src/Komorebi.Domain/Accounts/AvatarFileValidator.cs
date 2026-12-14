namespace Komorebi.Domain.Accounts;

public sealed record ValidatedAvatar(string Extension, string ContentType);

public static class AvatarFileValidator
{
    public const long MaxBytes = 2 * 1024 * 1024;

    private static readonly byte[] PngMagic = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];

    public static ValidatedAvatar? Validate(long length, ReadOnlySpan<byte> header)
    {
        if (length <= 0 || length > MaxBytes)
            return null;
        if (header.Length >= 3 && header[0] == 0xFF && header[1] == 0xD8 && header[2] == 0xFF)
            return new ValidatedAvatar(".jpg", "image/jpeg");
        if (header.Length >= PngMagic.Length && header[..PngMagic.Length].SequenceEqual(PngMagic))
            return new ValidatedAvatar(".png", "image/png");
        return null;
    }
}
