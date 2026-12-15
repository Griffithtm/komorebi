using System.Globalization;
using Komorebi.Api.Accounts;
using Komorebi.Api.Common;
using Komorebi.Application.Classes;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;

namespace Komorebi.Api.Classes;

[ApiController]
[Route("api/v1")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class TeacherApplicationsController(ITeacherApplicationStore applications,
    ILogger<TeacherApplicationsController> logger) : ControllerBase
{
    [Authorize(Policy = AccountSession.LearnerPolicy)]
    [HttpGet("classes/teacher-applications/me")]
    public Task<IActionResult> Own(CancellationToken cancellationToken) => WithStore(async () =>
        Ok(new { Application = await applications.FindOwnAsync(AccountSession.UserId(User), cancellationToken) }));

    [Authorize(Policy = AccountSession.LearnerPolicy)]
    [HttpPost("classes/teacher-applications")]
    public Task<IActionResult> Submit(ApplicationInput input, CancellationToken cancellationToken) => WithStore(async () =>
    {
        if (input.IsExperiencePublic is not bool experiencePublic || input.IsCertificatePublic is not bool certificatePublic ||
            input.IsContactPublic is not bool contactPublic)
            throw Invalid("Chọn thông tin bạn muốn công khai trong hồ sơ giáo viên.");

        var details = new TeacherApplicationDetails(
            ReadText(input.Experience, 2000, "Kinh nghiệm"), ReadOptionalText(input.Certificate, 200, "Chứng chỉ"),
            ReadText(input.Specialty, 200, "Chuyên môn"), ReadText(input.Region, 100, "Khu vực"),
            ReadText(input.ContactChannel, 300, "Kênh liên hệ"), experiencePublic, certificatePublic, contactPublic);
        var submitted = await applications.SubmitAsync(AccountSession.UserId(User), details, cancellationToken);
        return StatusCode(StatusCodes.Status201Created, submitted);
    });

    [Authorize(Policy = AccountSession.LearnerPolicy)]
    [HttpPost("classes/teacher-applications/{id}/withdraw")]
    public Task<IActionResult> Withdraw(string id, CancellationToken cancellationToken) => WithStore(async () =>
        Ok(await applications.WithdrawAsync(AccountSession.UserId(User), ReadId(id), cancellationToken)));

    private static readonly HashSet<string> AllowedStatuses =
        ["PENDING", "APPROVED", "REJECTED", "WITHDRAWN", "SUSPENDED", "ALL"];

    [Authorize(Policy = AccountSession.AdminPolicy)]
    [HttpGet("admin/teacher-applications")]
    public Task<IActionResult> ListForAdmin(
        [FromQuery] string? status = "PENDING",
        [FromQuery] string? q = null,
        CancellationToken cancellationToken = default) => WithStore(async () =>
    {
        var normalized = string.IsNullOrWhiteSpace(status) ? "PENDING" : status.Trim().ToUpperInvariant();
        if (!AllowedStatuses.Contains(normalized))
            throw Invalid("Trạng thái đơn giáo viên không hợp lệ.");
        var result = await applications.ListForAdminAsync(normalized, ReadOptionalText(q, 100, "Từ khóa"), cancellationToken);
        return Ok(new { result.Items, result.PendingCount });
    });

    [Authorize(Policy = AccountSession.AdminPolicy)]
    [HttpGet("admin/teacher-applications/{id}")]
    public Task<IActionResult> Detail(string id, CancellationToken cancellationToken) => WithStore(async () =>
        Ok(await applications.FindForReviewAsync(ReadId(id), cancellationToken)
            ?? throw new ApiFailureException(404, "APPLICATION_NOT_FOUND", "Không tìm thấy đơn giáo viên.")));

    [Authorize(Policy = AccountSession.AdminPolicy)]
    [HttpPatch("admin/teacher-applications/{id}")]
    public Task<IActionResult> Review(string id, ReviewInput input, CancellationToken cancellationToken) =>
        ReviewDecision(id, input.Status, input.Reason, cancellationToken);

    [Authorize(Policy = AccountSession.AdminPolicy)]
    [HttpPost("admin/teacher-applications/{id}/decision")]
    public Task<IActionResult> Decide(string id, DecisionInput input, CancellationToken cancellationToken) =>
        ReviewDecision(id, input.Decision, input.Reason, cancellationToken);

    private Task<IActionResult> ReviewDecision(string id, string? status, string? inputReason,
        CancellationToken cancellationToken) => WithStore(async () =>
    {
        var nextStatus = status?.Trim().ToUpperInvariant();
        if (nextStatus is not ("APPROVED" or "REJECTED"))
            throw Invalid("Chọn duyệt (APPROVED) hoặc từ chối (REJECTED) đơn.");
        var approve = nextStatus == "APPROVED";
        var reason = approve ? ReadOptionalText(inputReason, 1000, "Lý do") : ReadText(inputReason, 1000, "Lý do từ chối");
        return Ok(await applications.DecideAsync(AccountSession.UserId(User), ReadId(id), approve, reason, cancellationToken));
    });

    [Authorize(Policy = AccountSession.AdminPolicy)]
    [HttpGet("admin/teachers")]
    public Task<IActionResult> Teachers(CancellationToken cancellationToken) => WithStore(async () =>
        Ok(new { Items = await applications.ListTeachersAsync(cancellationToken) }));

    [Authorize(Policy = AccountSession.AdminPolicy)]
    [HttpPost("admin/teacher-applications/{id}/status")]
    public Task<IActionResult> ChangeStatus(string id, StatusInput input, CancellationToken cancellationToken) => WithStore(async () =>
    {
        if (input.Action is not ("SUSPEND" or "RESTORE"))
            throw Invalid("Chọn tạm ngưng hoặc khôi phục giáo viên.");
        var suspend = input.Action == "SUSPEND";
        var reason = suspend ? ReadText(input.Reason, 1000, "Lý do tạm ngưng") : ReadOptionalText(input.Reason, 1000, "Lý do");
        return Ok(await applications.ChangeTeacherStatusAsync(AccountSession.UserId(User), ReadId(id), suspend, reason, cancellationToken));
    });

    private async Task<IActionResult> WithStore(Func<Task<IActionResult>> action)
    {
        try { return await action(); }
        catch (ClassroomFailure error) { throw new ApiFailureException(error.Status, error.Code, error.Message); }
        catch (Exception error) when (error is NpgsqlException or TimeoutException)
        {
            logger.LogWarning("Teacher application query failed: {ErrorType}", error.GetType().Name);
            throw new ApiFailureException(503, "APPLICATIONS_UNAVAILABLE", "Hệ thống xét đơn tạm thời không khả dụng.");
        }
    }

    private static long ReadId(string id) => id.Length is >= 1 and <= 19 && id[0] != '0' &&
        long.TryParse(id, NumberStyles.None, CultureInfo.InvariantCulture, out var value) && value > 0
            ? value : throw Invalid("Mã đơn giáo viên không hợp lệ.");

    private static string ReadText(string? text, int limit, string name) => ReadOptionalText(text, limit, name)
        ?? throw Invalid($"{name} là thông tin bắt buộc.");

    private static string? ReadOptionalText(string? text, int limit, string name)
    {
        if (text?.Length > limit || text?.Any(c => char.IsControl(c) && c is not ('\n' or '\r' or '\t')) == true)
            throw Invalid($"{name} không hợp lệ. Nhập tối đa {limit} ký tự.");
        return string.IsNullOrWhiteSpace(text) ? null : text.Trim();
    }

    private static ApiFailureException Invalid(string message) => new(400, "INVALID_TEACHER_APPLICATION", message);

    public sealed record ApplicationInput(string? Experience, string? Certificate, string? Specialty, string? Region,
        string? ContactChannel, bool? IsExperiencePublic, bool? IsCertificatePublic, bool? IsContactPublic);

    public sealed record ReviewInput(string? Status, string? Reason);
    public sealed record DecisionInput(string? Decision, string? Reason);
    public sealed record StatusInput(string? Action, string? Reason);
}
