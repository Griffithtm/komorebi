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

    [Authorize(Roles = "ADMIN", Policy = AccountSession.ActivePolicy)]
    [HttpGet("admin/teacher-applications")]
    public Task<IActionResult> Pending(CancellationToken cancellationToken) => WithStore(async () =>
        Ok(new { Items = await applications.ListPendingAsync(cancellationToken) }));

    [Authorize(Roles = "ADMIN", Policy = AccountSession.ActivePolicy)]
    [HttpGet("admin/teacher-applications/{id}")]
    public Task<IActionResult> Detail(string id, CancellationToken cancellationToken) => WithStore(async () =>
        Ok(await applications.FindForReviewAsync(ReadId(id), cancellationToken)
            ?? throw new ApiFailureException(404, "APPLICATION_NOT_FOUND", "Không tìm thấy đơn giáo viên.")));

    [Authorize(Roles = "ADMIN", Policy = AccountSession.ActivePolicy)]
    [HttpPost("admin/teacher-applications/{id}/decision")]
    public Task<IActionResult> Decide(string id, DecisionInput input, CancellationToken cancellationToken) => WithStore(async () =>
    {
        if (input.Decision is not ("APPROVED" or "REJECTED"))
            throw Invalid("Chọn duyệt hoặc từ chối đơn.");
        var approve = input.Decision == "APPROVED";
        var reason = approve ? ReadOptionalText(input.Reason, 1000, "Lý do") : ReadText(input.Reason, 1000, "Lý do từ chối");
        return Ok(await applications.DecideAsync(AccountSession.UserId(User), ReadId(id), approve, reason, cancellationToken));
    });

    [Authorize(Roles = "ADMIN", Policy = AccountSession.ActivePolicy)]
    [HttpGet("admin/teachers")]
    public Task<IActionResult> Teachers(CancellationToken cancellationToken) => WithStore(async () =>
        Ok(new { Items = await applications.ListTeachersAsync(cancellationToken) }));

    [Authorize(Roles = "ADMIN", Policy = AccountSession.ActivePolicy)]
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

    public sealed record DecisionInput(string? Decision, string? Reason);
    public sealed record StatusInput(string? Action, string? Reason);
}
