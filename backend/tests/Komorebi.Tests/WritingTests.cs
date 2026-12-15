using System.Text.Json;
using Komorebi.Domain.Practice;
using Xunit;

namespace Komorebi.Tests;

public sealed class WritingTests
{
    internal static string Root()
    {
        var dir = new DirectoryInfo(AppContext.BaseDirectory);
        while (dir is not null && !File.Exists(Path.Combine(dir.FullName, "AGENTS.md"))) dir = dir.Parent;
        return dir!.FullName;
    }
    [Fact]
    public void JavascriptAndServerReplayAgreeOnSharedKanjiVgCases()
    {
        var root = Root();
        var resources = JsonSerializer.Deserialize<Dictionary<string, double[][][]>>(File.ReadAllText(Path.Combine(root,
            "backend/src/Komorebi.Infrastructure/Practice/writing-references.json")))!;
        using var fixture = JsonDocument.Parse(File.ReadAllText(Path.Combine(root, "frontend/tests/fixtures/writing-parity.json")));
        foreach (var c in fixture.RootElement.EnumerateArray())
        {
            var events = c.GetProperty("events").EnumerateArray().Select(e => new WritingEvent(e.GetProperty("type").GetString()!,
                e.TryGetProperty("points", out var p) ? JsonSerializer.Deserialize<double[][]>(p) : null)).ToArray();
            var grade = WritingGrader.Grade(resources[c.GetProperty("key").GetString()!], events, c.GetProperty("activity").GetString()!);
            var expected = c.GetProperty("expected");
            Assert.Equal(expected.GetProperty("complete").GetBoolean(), grade.Complete);
            Assert.Equal(expected.GetProperty("stroke_error_count").GetInt32(), grade.StrokeErrorCount);
            Assert.Equal(expected.GetProperty("used_hint").GetBoolean(), grade.UsedHint);
            Assert.Equal(expected.GetProperty("is_passed").ValueKind == JsonValueKind.Null ? (bool?)null : expected.GetProperty("is_passed").GetBoolean(), grade.IsPassed);
        }
    }
    [Fact]
    public void EventsAfterCompletionAndZeroLengthCannotBeGraded()
    {
        double[][] stroke = [[.1, .1], [.8, .1]];
        Assert.Throws<ArgumentException>(() => WritingGrader.Grade([stroke], [new("STROKE", stroke), new("HINT")], "RECALL"));
        Assert.Throws<ArgumentException>(() => WritingGrader.Grade([stroke], [new("STROKE", [[.1, .1], [.1, .1]])], "RECALL"));
    }
}
