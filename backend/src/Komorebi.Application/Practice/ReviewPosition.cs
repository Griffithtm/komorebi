using System.Globalization;
using System.Text;

namespace Komorebi.Application.Practice;

// Continuation only, never an authorization credential; every page still filters the session learner.
public sealed record ReviewPosition(long LearnerId, DateOnly DueOn, long ItemId)
{
    public string Encode() => Convert.ToBase64String(Encoding.UTF8.GetBytes(
        FormattableString.Invariant($"{LearnerId}|{DueOn:yyyy-MM-dd}|{ItemId}")))
        .TrimEnd('=').Replace('+', '-').Replace('/', '_');

    public static ReviewPosition? Decode(string cursor, long learner)
    {
        if (cursor.Length is 0 or > 256) return null;
        try
        {
            var encoded = cursor.Replace('-', '+').Replace('_', '/');
            var fields = Encoding.UTF8.GetString(Convert.FromBase64String(encoded.PadRight((encoded.Length + 3) / 4 * 4, '='))).Split('|');
            if (fields.Length != 3 ||
                !long.TryParse(fields[0], NumberStyles.None, CultureInfo.InvariantCulture, out var owner) || owner != learner ||
                !DateOnly.TryParseExact(fields[1], "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var due) ||
                !long.TryParse(fields[2], NumberStyles.None, CultureInfo.InvariantCulture, out var item) || item <= 0)
                return null;
            var result = new ReviewPosition(owner, due, item);
            return result.Encode() == cursor ? result : null;
        }
        catch (FormatException) { return null; }
    }
}
