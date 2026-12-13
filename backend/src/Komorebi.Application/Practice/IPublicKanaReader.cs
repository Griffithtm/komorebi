using Komorebi.Domain.Practice;

namespace Komorebi.Application.Practice;

public interface IPublicKanaReader
{
    Task<IReadOnlyList<PublicKanaEntry>> ListAsync(KanaFilter filter, CancellationToken cancellationToken);
}

public sealed record PublicKanaEntry(
    long Id, string Glyph, string Script, string Group, string Romaji,
    short RowNo, short ColNo, string? StrokeSvgKey, string? AudioKey);

public sealed class KanaUnavailableException(Exception? inner = null)
    : Exception("Không đọc được dữ liệu Kana.", inner);
