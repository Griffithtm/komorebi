using Komorebi.Application.Practice;
using Komorebi.Domain.Practice;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Komorebi.Infrastructure.Practice;

internal sealed class PostgresPublicKanaReader(KanaDbContext db) : IPublicKanaReader
{
    public async Task<IReadOnlyList<PublicKanaEntry>> ListAsync(KanaFilter filter, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(db.Database.GetConnectionString()))
            throw new KanaUnavailableException();

        try
        {
            // V001 requires the romaji and grid coordinates for every KANA row.
            return await db.StudyItems.AsNoTracking()
                .Where(item => item.Type == "KANA" && item.Script == filter.Script && item.Group == filter.Group)
                .OrderBy(item => item.RowNo)
                .ThenBy(item => item.ColNo)
                .ThenBy(item => item.Id)
                .Select(item => new PublicKanaEntry(item.Id, item.Glyph, item.Script!, item.Group!, item.Romaji!,
                    item.RowNo!.Value, item.ColNo!.Value, item.StrokeSvgKey, item.AudioKey))
                .ToListAsync(cancellationToken);
        }
        catch (Exception error) when (!cancellationToken.IsCancellationRequested && IsConnectionFailure(error))
        {
            throw new KanaUnavailableException(error);
        }
    }

    private static bool IsConnectionFailure(Exception error) =>
        error is NpgsqlException or TimeoutException
            or InvalidOperationException { InnerException: NpgsqlException or TimeoutException };
}
