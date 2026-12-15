using System.Globalization;
using Komorebi.Api.Common;
using Komorebi.Application.Accounts;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Komorebi.Api.Accounts;

[ApiController]
[Authorize(Policy = AccountSession.AdminPolicy)]
[Route("api/v1/admin")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class AdminController(IAdminStore store) : ControllerBase
{
    [HttpGet("dashboard")]
    public async Task<IActionResult> Dashboard([FromQuery] int days = 7, CancellationToken ct = default)
    {
        if (days is not (7 or 30))
            throw Invalid("Tham số days chỉ chấp nhận 7 hoặc 30.");
        var data = await store.GetDashboardAsync(days, ct);
        return Ok(new
        {
            data.Accounts,
            data.PendingTeacherApplications,
            data.UnreviewedContent,
            data.OpenContentReports,
            DailyActiveLearners = data.DailyActiveLearners.Select(d => new { Date = d.Date.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture), d.ActiveLearners }),
        });
    }

    [HttpGet("accounts")]
    public async Task<IActionResult> ListAccounts(
        [FromQuery] string? q = null,
        [FromQuery(Name = "account_type")] string? accountType = null,
        [FromQuery] string? status = null,
        [FromQuery(Name = "locked_only")] bool lockedOnly = false,
        [FromQuery] int page = 1,
        [FromQuery(Name = "page_size")] int pageSize = 20,
        CancellationToken ct = default)
    {
        string? normalizedType = null;
        if (!string.IsNullOrWhiteSpace(accountType))
        {
            normalizedType = accountType.Trim().ToUpperInvariant();
            if (normalizedType is not ("LEARNER" or "CONTENT_MANAGER" or "ADMIN"))
                throw Invalid("Loại tài khoản không hợp lệ.");
        }

        string? normalizedStatus = null;
        if (!string.IsNullOrWhiteSpace(status))
        {
            normalizedStatus = status.Trim().ToUpperInvariant();
            if (normalizedStatus is not ("ACTIVE" or "INACTIVE" or "PENDING_DELETION" or "DELETED"))
                throw Invalid("Trạng thái tài khoản không hợp lệ.");
        }

        var result = await store.ListAccountsAsync(q, normalizedType, normalizedStatus, lockedOnly, page, pageSize, ct);
        return Ok(new
        {
            Items = result.Items.Select(ToDto),
            result.Total,
            result.Page,
            result.PageSize,
        });
    }

    [HttpPost("accounts")]
    public async Task<IActionResult> CreateStaffAccount(CreateStaffRequest body, CancellationToken ct)
    {
        var fullName = body.FullName?.Trim();
        if (fullName is not { Length: > 0 and <= 100 })
            throw Invalid("Họ và tên phải dài từ 1 đến 100 ký tự.");
        var email = AccountController.ValidateEmail(body.Email);
        var accountType = body.AccountType?.Trim().ToUpperInvariant();
        if (accountType is not ("CONTENT_MANAGER" or "ADMIN"))
            throw Invalid("Chỉ được tạo tài khoản CONTENT_MANAGER hoặc ADMIN.");
        AccountController.RequireNewPassword(body.TemporaryPassword);

        var created = await store.CreateStaffAccountAsync(AccountSession.UserId(User), fullName, email,
            accountType, body.TemporaryPassword!, ct);
        if (created is null)
            throw new ApiFailureException(409, "EMAIL_ALREADY_REGISTERED", "Email này đã được dùng.");
        return StatusCode(StatusCodes.Status201Created, ToDto(created));
    }

    [HttpPatch("accounts/{id}")]
    public async Task<IActionResult> UpdateAccount(string id, PatchAccountRequest body, CancellationToken ct)
    {
        if (!long.TryParse(id, NumberStyles.None, CultureInfo.InvariantCulture, out var targetId) || targetId <= 0)
            throw Invalid("Mã tài khoản không hợp lệ.");

        var normalizedStatus = body.Status?.Trim().ToUpperInvariant();
        if (normalizedStatus is not (null or "ACTIVE" or "INACTIVE"))
            throw Invalid("Trạng thái cập nhật chỉ chấp nhận ACTIVE hoặc INACTIVE.");

        var unlock = body.Unlock == true;
        if (normalizedStatus is null && !unlock)
            throw Invalid("Cần truyền status (ACTIVE/INACTIVE) hoặc unlock = true.");

        var reason = body.Reason?.Trim();
        if (reason is { Length: > 1000 })
            throw Invalid("Lý do tối đa 1000 ký tự.");
        if (normalizedStatus == "INACTIVE" && string.IsNullOrWhiteSpace(reason))
            throw Invalid("Bắt buộc nhập lý do khi vô hiệu hóa tài khoản.");

        var result = await store.UpdateAccountAsync(AccountSession.UserId(User), targetId, normalizedStatus, unlock, reason, ct);
        return result.Outcome switch
        {
            AdminPatchOutcome.Ok => Ok(ToDto(result.Account!)),
            AdminPatchOutcome.NotFound => throw new ApiFailureException(404, "ACCOUNT_NOT_FOUND", "Không tìm thấy tài khoản."),
            AdminPatchOutcome.LastActiveAdmin => throw new ApiFailureException(409, "LAST_ACTIVE_ADMIN",
                "Không thể vô hiệu hóa chính mình hoặc quản trị viên đang hoạt động cuối cùng."),
            _ => throw Invalid("Trạng thái hiện tại không cho phép chuyển đổi này."),
        };
    }

    private static readonly HashSet<string> AuditActions =
    [
        "CREATE_ACCOUNT", "DEACTIVATE", "REACTIVATE", "UNLOCK", "APPROVE", "REJECT",
        "SUSPEND", "RESTORE", "PUBLISH", "MARK_REVIEWED", "TAKE_DOWN", "ARCHIVE",
    ];

    [HttpGet("audit-logs")]
    public async Task<IActionResult> ListAuditLogs(
        [FromQuery] string? actor = null,
        [FromQuery] string? action = null,
        [FromQuery(Name = "target_user_id")] string? targetUserId = null,
        [FromQuery] DateOnly? from = null,
        [FromQuery] DateOnly? to = null,
        [FromQuery] int page = 1,
        [FromQuery(Name = "page_size")] int pageSize = 10,
        CancellationToken ct = default)
    {
        string? normalizedAction = null;
        if (!string.IsNullOrWhiteSpace(action))
        {
            normalizedAction = action.Trim().ToUpperInvariant();
            if (!AuditActions.Contains(normalizedAction))
                throw Invalid("Mã hành động nhật ký không hợp lệ.");
        }

        long? parsedTargetUserId = null;
        if (!string.IsNullOrWhiteSpace(targetUserId))
        {
            if (!long.TryParse(targetUserId, NumberStyles.None, CultureInfo.InvariantCulture, out var uid) || uid <= 0)
                throw Invalid("Mã tài khoản mục tiêu không hợp lệ.");
            parsedTargetUserId = uid;
        }

        if (from.HasValue && to.HasValue && from.Value > to.Value)
            throw Invalid("Ngày bắt đầu không được lớn hơn ngày kết thúc.");

        var result = await store.ListAuditLogsAsync(actor, normalizedAction, parsedTargetUserId, from, to, page, pageSize, ct);
        return Ok(new
        {
            Items = result.Items.Select(item => new
            {
                AuditLogId = item.AuditLogId.ToString(CultureInfo.InvariantCulture),
                ActorId = item.ActorId.ToString(CultureInfo.InvariantCulture),
                item.ActorName, item.ActorEmail, item.Action, item.TargetType,
                TargetId = item.TargetId.ToString(CultureInfo.InvariantCulture),
                item.TargetLabel, item.Reason, item.CreatedAt,
            }),
            result.Total,
            result.Page,
            result.PageSize,
        });
    }

    private static object ToDto(AdminAccountItem a) => new
    {
        UserId = a.UserId.ToString(CultureInfo.InvariantCulture),
        a.FullName, a.Email, a.AccountType, a.Status, a.EmailVerified, a.MustChangePassword,
        a.FailedLoginCount, a.LockedUntil, a.DeletionRequestedAt, a.LastLoginAt, a.CreatedAt,
        a.TeacherApplicationStatus,
    };

    private static ApiFailureException Invalid(string message) => new(400, "INVALID_ACCOUNT_INPUT", message);

    public sealed record CreateStaffRequest(string? FullName, string? Email, string? AccountType, string? TemporaryPassword);
    public sealed record PatchAccountRequest(string? Status = null, bool? Unlock = null, string? Reason = null);
}
