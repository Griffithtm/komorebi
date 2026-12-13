using System.Globalization;
using System.Text.Json.Serialization;
using Komorebi.Api.Accounts;
using Komorebi.Api.Common;
using Komorebi.Application.Classes;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;

namespace Komorebi.Api.Classes;

[ApiController]
[Authorize(Policy = AccountSession.TeacherPolicy)]
[Route("api/v1/classes/{class_id}/assignments/{assignment_id}/gradebook")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class GradebookController(IGradebookStore gradebook, ILogger<GradebookController> logger) : ControllerBase
{
    [HttpGet]
    public Task<IActionResult> Read([FromRoute(Name = "class_id")] string classId,
        [FromRoute(Name = "assignment_id")] string assignmentId, CancellationToken ct) => Run(async () =>
        Ok(await gradebook.ReadAsync(AccountSession.UserId(User), ReadId(classId), ReadId(assignmentId), ct)));

    [HttpPatch("{learner_id}")]
    public Task<IActionResult> SaveComment([FromRoute(Name = "class_id")] string classId,
        [FromRoute(Name = "assignment_id")] string assignmentId, [FromRoute(Name = "learner_id")] string learnerId,
        CommentInput input, CancellationToken ct) => Run(async () =>
    {
        var comment = input.Comment?.Trim();
        if (comment is not null && (comment.Length is 0 or > 1000 ||
                                      comment.Any(c => char.IsControl(c) && c is not ('\r' or '\n' or '\t'))))
            throw Invalid("Nhận xét phải từ 1 đến 1000 ký tự hợp lệ.");
        return Ok(await gradebook.SaveCommentAsync(AccountSession.UserId(User), ReadId(classId), ReadId(assignmentId),
            ReadId(learnerId), comment, ct));
    });

    private async Task<IActionResult> Run(Func<Task<IActionResult>> action)
    {
        try { return await action(); }
        catch (ClassroomFailure error) { throw new ApiFailureException(error.Status, error.Code, error.Message); }
        catch (Exception error) when (error is NpgsqlException or TimeoutException)
        {
            logger.LogWarning("Gradebook query failed: {ErrorType}", error.GetType().Name);
            throw new ApiFailureException(503, "GRADEBOOK_UNAVAILABLE", "Bảng điểm tạm thời không khả dụng.");
        }
    }

    private static long ReadId(string id) => id.Length is >= 1 and <= 19 && id[0] != '0' &&
        long.TryParse(id, NumberStyles.None, CultureInfo.InvariantCulture, out var value) && value > 0
            ? value : throw Invalid("Mã lớp, bài giao hoặc học viên không hợp lệ.");

    private static ApiFailureException Invalid(string message) => new(400, "INVALID_GRADEBOOK_INPUT", message);

    public sealed record CommentInput([property: JsonRequired] string? Comment);
}
