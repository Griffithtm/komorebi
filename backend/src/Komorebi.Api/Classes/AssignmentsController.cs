using System.Globalization;
using Komorebi.Api.Accounts;
using Komorebi.Api.Common;
using Komorebi.Application.Classes;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;

namespace Komorebi.Api.Classes;

[ApiController]
[Route("api/v1/classes")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class AssignmentsController(IAssignmentStore assignments, ILogger<AssignmentsController> logger) : ControllerBase
{
    private static readonly string[] TimestampFormats = ["yyyy-MM-ddTHH:mm:ssK", "yyyy-MM-ddTHH:mm:ss.FFFFFFFK"];

    [Authorize(Policy = AccountSession.TeacherPolicy)]
    [HttpGet("assignment-content")]
    public Task<IActionResult> Content([FromQuery] string? type, [FromQuery] string? q, CancellationToken ct) => Run(async () =>
    {
        var search = q?.Trim() ?? "";
        if (search.Length > 100 || search.Any(char.IsControl)) throw Invalid("Từ khóa tìm bài không hợp lệ.");
        return Ok(new { Items = await assignments.ListContentAsync(ReadType(type), search, ct) });
    });

    [Authorize(Policy = AccountSession.TeacherPolicy)]
    [HttpGet("teaching/assignments")]
    public Task<IActionResult> Teaching(CancellationToken ct) => Run(async () =>
        Ok(new { Items = await assignments.ListTeachingAsync(AccountSession.UserId(User), ct) }));

    [Authorize(Policy = AccountSession.LearnerPolicy)]
    [HttpGet("my-assignments")]
    public Task<IActionResult> Mine(CancellationToken ct) => Run(async () =>
        Ok(new { Items = await assignments.ListMineAsync(AccountSession.UserId(User), ct) }));

    [Authorize(Policy = AccountSession.TeacherPolicy)]
    [HttpPost("{class_id}/assignments")]
    public Task<IActionResult> Create([FromRoute(Name = "class_id")] string classId, CreateAssignment input,
        CancellationToken ct) => Run(async () =>
    {
        var title = input.Title?.Trim();
        if (string.IsNullOrEmpty(title) || title.Length > 200 || title.Any(char.IsControl))
            throw Invalid("Nhập tên bài giao từ 1 đến 200 ký tự.");
        var type = input.Type == "GENERATED_EXAM" ? input.Type : ReadType(input.Type);
        var dueAt = ReadDeadline(input.DueAt);
        long? examId = null;
        long[] items = [];
        GeneratedExamSettings? generated = null;
        if (type == "GENERATED_EXAM")
        {
            if (input.ExamId is not null || input.ItemIds is not null ||
                input.GeneratedExam is not { Level: "N5" or "N4", VocabularyCount: >= 5 and <= short.MaxValue,
                    GrammarReadingCount: >= 5 and <= short.MaxValue, ListeningCount: >= 5 and <= short.MaxValue } settings)
                throw Invalid("Chọn cấp N5 hoặc N4 và ít nhất 5 câu mỗi phần cho đề tự sinh.");
            generated = new GeneratedExamSettings(settings.Level!, settings.VocabularyCount!.Value,
                settings.GrammarReadingCount!.Value, settings.ListeningCount!.Value);
        }
        else if (input.GeneratedExam is not null)
        {
            throw Invalid("Cấu hình sinh đề chỉ dùng cho bài giao đề tự sinh.");
        }
        else if (type == "EXAM")
        {
            if (input.ItemIds is not null || input.ExamId is null) throw Invalid("Chọn một đề đã công bố cho bài giao.");
            examId = ReadId(input.ExamId);
        }
        else
        {
            if (input.ExamId is not null || input.ItemIds is not { Length: >= 1 and <= 100 })
                throw Invalid("Chọn từ 1 đến 100 mục học cho bộ bài giao.");
            items = input.ItemIds.Select(ReadId).ToArray();
            if (items.Distinct().Count() != items.Length) throw Invalid("Mỗi mục học chỉ được chọn một lần.");
        }

        var submitted = await assignments.CreateAsync(AccountSession.UserId(User), ReadId(classId),
            new AssignmentInput(type, title, dueAt, examId, items, generated), ct);
        return StatusCode(StatusCodes.Status201Created, submitted);
    });

    [Authorize(Policy = AccountSession.TeacherPolicy)]
    [HttpPatch("{class_id}/assignments/{assignment_id}")]
    public Task<IActionResult> ChangeDeadline([FromRoute(Name = "class_id")] string classId,
        [FromRoute(Name = "assignment_id")] string assignmentId, DeadlineInput input, CancellationToken ct) => Run(async () =>
        Ok(await assignments.ChangeDeadlineAsync(AccountSession.UserId(User), ReadId(classId), ReadId(assignmentId),
            ReadDeadline(input.DueAt), ct)));

    [Authorize(Policy = AccountSession.TeacherPolicy)]
    [HttpPost("{class_id}/assignments/{assignment_id}/close")]
    public Task<IActionResult> Close([FromRoute(Name = "class_id")] string classId,
        [FromRoute(Name = "assignment_id")] string assignmentId, CancellationToken ct) => Run(async () =>
        Ok(await assignments.CloseAsync(AccountSession.UserId(User), ReadId(classId), ReadId(assignmentId), ct)));

    private async Task<IActionResult> Run(Func<Task<IActionResult>> action)
    {
        try { return await action(); }
        catch (ClassroomFailure error) { throw new ApiFailureException(error.Status, error.Code, error.Message); }
        catch (Exception error) when (error is NpgsqlException or TimeoutException)
        {
            logger.LogWarning("Assignment database request failed: {ErrorType}", error.GetType().Name);
            throw new ApiFailureException(503, "ASSIGNMENTS_UNAVAILABLE", "Dữ liệu bài giao tạm thời không khả dụng.");
        }
    }

    private static string ReadType(string? type) => type is "KANA_SET" or "KANJI_SET" or "GRAMMAR_SET" or "EXAM"
        ? type : throw Invalid("Loại bài giao không hợp lệ.");

    private static long ReadId(string? id) => id is { Length: >= 1 and <= 19 } && id[0] != '0' &&
        long.TryParse(id, NumberStyles.None, CultureInfo.InvariantCulture, out var value) && value > 0
            ? value : throw Invalid("Mã bài giao, lớp hoặc nội dung không hợp lệ.");

    internal static DateTime ReadDeadline(string? dueAt)
    {
        if (dueAt is { Length: >= 20 } && (dueAt.EndsWith('Z') || (dueAt[^6] is '+' or '-' && dueAt[^3] == ':')) &&
            DateTimeOffset.TryParseExact(dueAt, TimestampFormats, CultureInfo.InvariantCulture, DateTimeStyles.None, out var parsed))
            return parsed.UtcDateTime;
        throw new ApiFailureException(400, "INVALID_ASSIGNMENT_DEADLINE", "Nhập hạn nộp hợp lệ có múi giờ.");
    }

    private static ApiFailureException Invalid(string message) => new(400, "INVALID_ASSIGNMENT_INPUT", message);

    public sealed record CreateAssignment(string? Type, string? Title, string? DueAt, string? ExamId, string?[]? ItemIds,
        GenerateExam? GeneratedExam);
    public sealed record GenerateExam(string? Level, int? VocabularyCount, int? GrammarReadingCount, int? ListeningCount);
    public sealed record DeadlineInput(string? DueAt);
}
