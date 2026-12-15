using System.Globalization;
using Komorebi.Api.Accounts;
using Komorebi.Api.Common;
using Komorebi.Application.Curriculum;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Komorebi.Api.Curriculum;

[ApiController]
[Authorize(Policy = AccountSession.ActivePolicy, Roles = "ADMIN")]
[Route("api/v1/content-moderation")]
[Produces("application/json")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class ContentModerationController(IContentModeration moderation, ILogger<ContentModerationController> logger) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType<ModerationPage>(StatusCodes.Status200OK)]
    public Task<IActionResult> List(CancellationToken cancellationToken) =>
        ExecuteAsync(() =>
        {
            var state = ReadQuery("state") ?? "PENDING";
            var source = ReadQuery("source");
            var pageText = ReadQuery("page") ?? "1";
            if (state is not ("PENDING" or "REVIEWED" or "HIDDEN" or "ALL") || source is not (null or "AI_ASSISTED" or "OTHER")
                || !int.TryParse(pageText, NumberStyles.None, CultureInfo.InvariantCulture, out var page) || page is < 1 or > 10000)
                throw Invalid("Chọn bộ lọc và trang hợp lệ.");
            return moderation.ListAsync(state, source, page, cancellationToken);
        });

    [HttpGet("{kind}/{id}")]
    [ProducesResponseType<ModerationDetail>(StatusCodes.Status200OK)]
    public Task<IActionResult> Find(string kind, string id, CancellationToken cancellationToken) =>
        ExecuteAsync(async () => await moderation.GetAsync(ReadKind(kind), ReadId(id), cancellationToken)
            ?? throw new ApiFailureException(404, "MODERATION_TARGET_NOT_FOUND", "Không tìm thấy nội dung hậu kiểm."));

    [HttpPost("{kind}/{id}/{operation}")]
    [ProducesResponseType<ModerationEntry>(StatusCodes.Status200OK)]
    public Task<IActionResult> Change(string kind, string id, string operation, ModerationRequest request, CancellationToken cancellationToken) =>
        ExecuteAsync(async () =>
        {
            var target = ReadKind(kind);
            var moderationAction = operation switch
            {
                "review" => ModerationAction.Review,
                "hide" => ModerationAction.Hide,
                "restore" => ModerationAction.Restore,
                _ => throw Invalid("Thao tác hậu kiểm không hợp lệ."),
            };
            var reason = request.Reason?.Trim();
            if (reason?.Contains('\0') == true) throw Invalid("Lý do chứa ký tự không hợp lệ.");
            if (reason?.Length > 1000 || (moderationAction == ModerationAction.Hide && string.IsNullOrEmpty(reason)))
                throw Invalid("Nhập lý do gỡ từ 1 đến 1000 ký tự.");
            var entry = await moderation.ChangeAsync(target, ReadId(id), moderationAction, AccountSession.UserId(User),
                string.IsNullOrEmpty(reason) ? null : reason, cancellationToken);
            return entry ?? throw new ApiFailureException(404, "MODERATION_TARGET_NOT_FOUND", "Không tìm thấy nội dung hậu kiểm.");
        });

    [HttpGet("questions/{id}")]
    [ProducesResponseType<QuestionModerationDetail>(StatusCodes.Status200OK)]
    public Task<IActionResult> FindQuestion(string id, CancellationToken cancellationToken) =>
        ExecuteAsync(async () => await moderation.GetQuestionAsync(ReadId(id), cancellationToken)
            ?? throw new ApiFailureException(404, "MODERATION_TARGET_NOT_FOUND", "Không tìm thấy câu hỏi hậu kiểm."));

    [HttpPost("questions/{id}/hide")]
    [ProducesResponseType<ModeratedItemResult>(StatusCodes.Status200OK)]
    public Task<IActionResult> HideQuestion(string id, HideModerationRequest request, CancellationToken cancellationToken) =>
        ExecuteAsync(async () =>
        {
            ReadOrigin();
            var reason = ReadHideReason(request);
            var result = await moderation.ChangeQuestionAsync(ReadId(id), true, AccountSession.UserId(User), reason, cancellationToken);
            return result ?? throw new ApiFailureException(404, "MODERATION_TARGET_NOT_FOUND", "Không tìm thấy câu hỏi hậu kiểm.");
        });

    [HttpPost("questions/{id}/restore")]
    [ProducesResponseType<ModeratedItemResult>(StatusCodes.Status200OK)]
    public Task<IActionResult> RestoreQuestion(string id, CancellationToken cancellationToken) =>
        ExecuteAsync(async () =>
        {
            ReadOrigin();
            var result = await moderation.ChangeQuestionAsync(ReadId(id), false, AccountSession.UserId(User), null, cancellationToken);
            return result ?? throw new ApiFailureException(404, "MODERATION_TARGET_NOT_FOUND", "Không tìm thấy câu hỏi hậu kiểm.");
        });

    [HttpGet("question-groups/{id}")]
    [ProducesResponseType<QuestionGroupModerationDetail>(StatusCodes.Status200OK)]
    public Task<IActionResult> FindQuestionGroup(string id, CancellationToken cancellationToken) =>
        ExecuteAsync(async () => await moderation.GetQuestionGroupAsync(ReadId(id), cancellationToken)
            ?? throw new ApiFailureException(404, "MODERATION_TARGET_NOT_FOUND", "Không tìm thấy nhóm câu hỏi hậu kiểm."));

    [HttpPost("question-groups/{id}/hide")]
    [ProducesResponseType<ModeratedItemResult>(StatusCodes.Status200OK)]
    public Task<IActionResult> HideQuestionGroup(string id, HideModerationRequest request, CancellationToken cancellationToken) =>
        ExecuteAsync(async () =>
        {
            ReadOrigin();
            var reason = ReadHideReason(request);
            var result = await moderation.ChangeQuestionGroupAsync(ReadId(id), true, AccountSession.UserId(User), reason, cancellationToken);
            return result ?? throw new ApiFailureException(404, "MODERATION_TARGET_NOT_FOUND", "Không tìm thấy nhóm câu hỏi hậu kiểm.");
        });

    [HttpPost("question-groups/{id}/restore")]
    [ProducesResponseType<ModeratedItemResult>(StatusCodes.Status200OK)]
    public Task<IActionResult> RestoreQuestionGroup(string id, CancellationToken cancellationToken) =>
        ExecuteAsync(async () =>
        {
            ReadOrigin();
            var result = await moderation.ChangeQuestionGroupAsync(ReadId(id), false, AccountSession.UserId(User), null, cancellationToken);
            return result ?? throw new ApiFailureException(404, "MODERATION_TARGET_NOT_FOUND", "Không tìm thấy nhóm câu hỏi hậu kiểm.");
        });

    private static ModerationKind ReadKind(string kind) => kind switch
    {
        "exams" => ModerationKind.Exam,
        "grammar" => ModerationKind.Grammar,
        _ => throw Invalid("Loại nội dung không hợp lệ."),
    };

    private static long ReadId(string id)
    {
        if (id.Length is < 1 or > 19 || id.StartsWith('0') || id.Any(character => !char.IsAsciiDigit(character))
            || !long.TryParse(id, NumberStyles.None, CultureInfo.InvariantCulture, out var parsed))
            throw Invalid("Mã nội dung không hợp lệ.");
        return parsed;
    }

    private string? ReadQuery(string name)
    {
        var values = Request.Query[name];
        if (values.Count > 1) throw Invalid("Mỗi bộ lọc chỉ gửi một lần.");
        return values.Count == 1 ? values[0] : null;
    }

    private async Task<IActionResult> ExecuteAsync<T>(Func<Task<T>> action)
    {
        try { return Ok(await action()); }
        catch (ModerationConflictException error)
        {
            throw new ApiFailureException(409, "MODERATION_CONFLICT", error.Message);
        }
        catch (CurriculumUnavailableException error)
        {
            logger.LogWarning("Không thể hậu kiểm nội dung ({ErrorType}). Request ID: {RequestId}",
                error.InnerException?.GetType().Name ?? "MissingConfiguration", HttpContext.TraceIdentifier);
            throw new ApiFailureException(503, "MODERATION_UNAVAILABLE", "Dịch vụ hậu kiểm tạm thời không khả dụng.");
        }
    }

    private static ApiFailureException Invalid(string message) => new(400, "INVALID_MODERATION_REQUEST", message);

    private void ReadOrigin()
    {
        if (Request.Headers["X-Komorebi-Request"].Count != 1
            || Request.Headers["X-Komorebi-Request"][0] != "1")
            throw Invalid("Yêu cầu chưa có thông tin xác nhận nguồn gửi.");
    }

    private static string ReadHideReason(HideModerationRequest request)
    {
        var reason = request.Reason?.Trim();
        if (reason?.Contains('\0') == true || string.IsNullOrEmpty(reason) || reason.Length > 1000)
            throw Invalid("Nhập lý do gỡ từ 1 đến 1000 ký tự.");
        return reason;
    }
}

public sealed record ModerationRequest(string? Reason);
public sealed record HideModerationRequest(string? Reason);
