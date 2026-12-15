namespace Komorebi.Domain.Practice;

public sealed record WritingEvent(string Type, double[][]? Points = null);
public sealed record WritingGrade(bool Complete, int StrokeErrorCount, bool UsedHint, bool? IsPassed);

public static class WritingGrader
{
    public const string Version = "writing-mouse-v1-candidate";
    private static double Distance(double[] a, double[] b) => Math.Sqrt(Math.Pow(a[0] - b[0], 2) + Math.Pow(a[1] - b[1], 2));
    private static double Length(double[][] p) => p.Skip(1).Select((v, i) => Distance(p[i], v)).Sum();
    public static double[][] Resample(double[][] points)
    {
        if (points.Length < 2 || points.Any(p => p.Length != 2 || p.Any(v => !double.IsFinite(v))))
            throw new ArgumentException("Invalid stroke");
        var lengths = new double[points.Length];
        for (var i = 1; i < points.Length; i++) lengths[i] = lengths[i - 1] + Distance(points[i - 1], points[i]);
        if (lengths[^1] == 0) throw new ArgumentException("Zero length stroke");
        var result = new double[32][];
        var segment = 1;
        for (var i = 0; i < 32; i++)
        {
            var target = lengths[^1] * i / 31;
            while (segment < lengths.Length - 1 && lengths[segment] < target) segment++;
            var size = lengths[segment] - lengths[segment - 1];
            var t = size == 0 ? 0 : (target - lengths[segment - 1]) / size;
            result[i] = [points[segment - 1][0] + t * (points[segment][0] - points[segment - 1][0]),
                points[segment - 1][1] + t * (points[segment][1] - points[segment - 1][1])];
        }
        return result;
    }
    private static double Mean(double[][] a, double[][] b) => a.Select((p, i) => Distance(p, b[i])).Average() / Math.Sqrt(2);
    public static bool Accepts(double[][] reference, double[][] input)
    {
        var expected = Resample(reference);
        var actual = Resample(input);
        var ratio = Length(input) / Length(reference);
        double direction = 0;
        var segments = 0;
        for (var i = 4; i < 32; i += 4)
        {
            var ax = expected[i][0] - expected[i - 4][0]; var ay = expected[i][1] - expected[i - 4][1];
            var bx = actual[i][0] - actual[i - 4][0]; var by = actual[i][1] - actual[i - 4][1];
            var magnitude = Math.Sqrt(ax * ax + ay * ay) * Math.Sqrt(bx * bx + by * by);
            if (magnitude > 1e-12) { direction += (ax * bx + ay * by) / magnitude; segments++; }
        }
        return ratio >= .3 && ratio <= 1.8 && segments > 0 && direction / segments >= .5 &&
            Distance(expected[0], actual[0]) / Math.Sqrt(2) <= .18 &&
            Distance(expected[^1], actual[^1]) / Math.Sqrt(2) <= .18 && Mean(expected, actual) <= .12;
    }
    public static WritingGrade Grade(double[][][] reference, IReadOnlyList<WritingEvent> events, string activity)
    {
        if (reference.Length == 0 || activity is not ("TRACE" or "RECALL")) throw new ArgumentException("Invalid attempt");
        var index = 0; var errors = 0; var currentErrors = 0; var hint = false;
        foreach (var e in events)
        {
            if (index == reference.Length) throw new ArgumentException("Event after completion");
            if (e.Type == "HINT") { hint = true; continue; }
            if (e.Type != "STROKE" || e.Points is null) throw new ArgumentException("Invalid event");
            var accepted = Accepts(reference[index], e.Points);
            var actual = Resample(e.Points);
            var expectedDistance = Mean(Resample(reference[index]), actual);
            var closer = accepted && reference.Where((_, other) => other != index).Any(stroke =>
                Accepts(stroke, e.Points) && Mean(Resample(stroke), actual) + .01 < expectedDistance);
            if (accepted && !closer) { index++; currentErrors = 0; }
            else { errors++; currentErrors++; if (currentErrors >= 3) hint = true; }
        }
        var complete = index == reference.Length;
        return new(complete, errors, hint, activity == "TRACE" ? null : complete && errors <= 2 && !hint);
    }
}
