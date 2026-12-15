using System.Globalization;
using System.Text.Json;
using Komorebi.Api.Accounts;
using Komorebi.Application.Practice;
using Komorebi.Domain.Practice;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Failure = Komorebi.Api.Common.ApiFailureException;

namespace Komorebi.Api.Practice;

[ApiController]
[Route("api/v1/study")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class WritingController(IServiceProvider services) : ControllerBase
{
    private IWritingStore Store => services.GetService<IWritingStore>() ??
        throw new Failure(503, "DATABASE_UNAVAILABLE", "Dịch vụ dữ liệu tạm thời không khả dụng.");
    private static Failure Invalid() => new(400, "INVALID_WRITING_INPUT", "Dữ liệu lượt viết không hợp lệ.");
    private static long Id(string? value)
    {
        if (string.IsNullOrEmpty(value) || value[0] == '0' || !long.TryParse(value, NumberStyles.None, CultureInfo.InvariantCulture, out var id) || id <= 0)
            throw Invalid();
        return id;
    }
    [HttpGet("writing-reference")]
    public async Task<WritingReference> Reference(CancellationToken ct)
    {
        if (Request.Query.Count != 1 || Request.Query["item_id"].Count != 1) throw Invalid();
        var id = Id(Request.Query["item_id"][0]);
        try { return await Store.ReferenceAsync(id, ct); }
        catch (WritingFailure e) { throw new Failure(e.Status, e.Code, e.Message); }
    }
    [Authorize(Policy = AccountSession.LearnerPolicy)]
    [HttpPost("writing-attempts")]
    public async Task<IActionResult> Submit(CancellationToken ct)
    {
        const int maximum = 512 * 1024;
        if (Request.ContentLength > maximum) throw new Failure(413, "WRITING_PAYLOAD_TOO_LARGE", "Lượt viết vượt quá 512 KiB.");
        using var buffer = new MemoryStream();
        var chunk = new byte[8192];
        int count;
        while ((count = await Request.Body.ReadAsync(chunk, ct)) > 0)
        {
            if (buffer.Length + count > maximum) throw new Failure(413, "WRITING_PAYLOAD_TOO_LARGE", "Lượt viết vượt quá 512 KiB.");
            buffer.Write(chunk, 0, count);
        }
        WritingInput input;
        try
        {
            using var doc = JsonDocument.Parse(buffer.ToArray(), new JsonDocumentOptions { MaxDepth = 8 });
            var root = doc.RootElement;
            Keys(root, "client_attempt_id", "item_id", "activity", "reference_version", "grader_version", "events");
            if (!Guid.TryParseExact(root.GetProperty("client_attempt_id").GetString(), "D", out var uuid) || uuid == Guid.Empty) throw Invalid();
            var item = Id(root.GetProperty("item_id").GetString());
            var activity = root.GetProperty("activity").GetString();
            if (activity is not ("TRACE" or "RECALL")) throw Invalid();
            var reference = Version(root.GetProperty("reference_version"));
            var grader = Version(root.GetProperty("grader_version"));
            var events = root.GetProperty("events");
            if (events.ValueKind != JsonValueKind.Array || events.GetArrayLength() is < 1 or > 256) throw Invalid();
            var parsed = events.EnumerateArray().Select(ParseEvent).ToArray();
            if (parsed.Count(e => e.Type == "STROKE") is < 1 or > 128) throw Invalid();
            input = new(uuid, item, activity, reference, grader, parsed);
        }
        catch (Exception e) when (e is JsonException or InvalidOperationException or KeyNotFoundException or FormatException)
        { throw Invalid(); }
        try
        {
            var saved = await Store.SaveAsync(AccountSession.UserId(User), input, ct);
            return StatusCode(saved.Created ? 201 : 200, saved.Result);
        }
        catch (WritingFailure e) { throw new Failure(e.Status, e.Code, e.Message); }
    }
    private static string Version(JsonElement element)
    {
        var text = element.GetString();
        if (text is null || text.Length is < 1 or > 128) throw Invalid();
        return text;
    }
    private static void Keys(JsonElement element, params string[] keys)
    {
        if (element.ValueKind != JsonValueKind.Object) throw Invalid();
        var names = element.EnumerateObject().Select(p => p.Name).ToArray();
        if (names.Length != keys.Length || names.Distinct().Count() != names.Length || keys.Any(k => !names.Contains(k))) throw Invalid();
    }
    private static WritingEvent ParseEvent(JsonElement element)
    {
        var type = element.GetProperty("type").GetString();
        if (type == "HINT") { Keys(element, "type"); return new(type); }
        if (type != "STROKE") throw Invalid();
        Keys(element, "type", "points");
        var points = element.GetProperty("points");
        if (points.ValueKind != JsonValueKind.Array || points.GetArrayLength() is < 2 or > 256) throw Invalid();
        var parsed = points.EnumerateArray().Select(point =>
        {
            if (point.ValueKind != JsonValueKind.Array || point.GetArrayLength() != 2) throw Invalid();
            var pair = point.EnumerateArray().Select(v => v.GetDouble()).ToArray();
            if (pair.Any(v => !double.IsFinite(v) || v < 0 || v > 1)) throw Invalid();
            return pair;
        }).ToArray();
        if (parsed.All(p => p.SequenceEqual(parsed[0]))) throw Invalid();
        return new(type, parsed);
    }
}
