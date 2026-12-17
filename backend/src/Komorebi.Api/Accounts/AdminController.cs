using System.Globalization;
using System.Text;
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

    [HttpPost("accounts/import")]
    [RequestSizeLimit(1_048_576)]
    public async Task<IActionResult> ImportContentManagers(
        IFormFile? file,
        [FromQuery(Name = "dry_run")] bool dryRun = false,
        CancellationToken ct = default)
    {
        if (file is null || file.Length == 0)
            throw Invalid("Vui lòng chọn tệp CSV cần nhập.");
        if (file.Length > 1_048_576)
            throw Invalid("Tệp CSV không được vượt quá 1 MB.");
        if (!Path.GetExtension(file.FileName).Equals(".csv", StringComparison.OrdinalIgnoreCase))
            throw Invalid("Chỉ hỗ trợ tệp định dạng .csv (xuất từ Excel).");

        var rows = new List<(int Row, BulkContentManagerInput Input)>();
        var previewRows = new List<(int Row, string FullName, string Email, string? SkipReason, List<string> RowErrors)>();
        var errors = new List<object>();
        var seenEmails = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        using var reader = new StreamReader(file.OpenReadStream(), Encoding.UTF8, detectEncodingFromByteOrderMarks: true);
        var headerLine = await reader.ReadLineAsync(ct);
        if (headerLine is null)
            throw Invalid("Tệp CSV rỗng.");

        var headers = ParseCsvLine(headerLine.TrimStart('\uFEFF'))
            .Select(h => h.Trim().ToLowerInvariant()).ToArray();
        if (headers.Length < 3 || headers[0] != "full_name" || headers[1] != "email" || headers[2] != "temporary_password")
            throw Invalid("Dòng tiêu đề CSV phải là: full_name,email,temporary_password");

        var lineNo = 1;
        while (await reader.ReadLineAsync(ct) is { } line)
        {
            lineNo++;
            if (string.IsNullOrWhiteSpace(line))
                continue;
            if (previewRows.Count >= 100)
                throw Invalid("Mỗi lần chỉ nhập tối đa 100 tài khoản biên tập viên.");

            var cols = ParseCsvLine(line);
            if (cols.Count < 3)
            {
                const string msg = "Thiếu cột dữ liệu (cần đủ 3 cột: full_name, email, temporary_password).";
                errors.Add(new { Row = lineNo, Field = "row", Message = msg });
                previewRows.Add((lineNo, cols.ElementAtOrDefault(0)?.Trim() ?? "", cols.ElementAtOrDefault(1)?.Trim() ?? "", null, [msg]));
                continue;
            }

            var fullName = cols[0].Trim();
            var rawEmail = cols[1].Trim();
            var tempPassword = cols[2];
            var rowErrors = new List<string>();
            string? skipReason = null;

            if (fullName is not { Length: > 0 and <= 100 })
            {
                const string msg = "Họ và tên phải dài từ 1 đến 100 ký tự.";
                errors.Add(new { Row = lineNo, Field = "full_name", Message = msg });
                rowErrors.Add(msg);
            }

            string? email = null;
            try { email = AccountController.ValidateEmail(rawEmail); }
            catch (ApiFailureException ex)
            {
                errors.Add(new { Row = lineNo, Field = "email", Message = ex.Message });
                rowErrors.Add(ex.Message);
            }

            if (email is not null && !seenEmails.Add(email))
                skipReason = "Email bị trùng trong tệp CSV — sẽ bỏ qua.";

            try { AccountController.RequireNewPassword(tempPassword); }
            catch (ApiFailureException ex)
            {
                errors.Add(new { Row = lineNo, Field = "temporary_password", Message = ex.Message });
                rowErrors.Add(ex.Message);
            }

            previewRows.Add((lineNo, fullName, email ?? rawEmail, skipReason, rowErrors));
            if (rowErrors.Count == 0 && skipReason is null && email is not null)
                rows.Add((lineNo, new BulkContentManagerInput(fullName, email, tempPassword)));
        }

        if (previewRows.Count == 0)
            throw Invalid("Tệp CSV không có dòng dữ liệu nào.");

        if (dryRun)
        {
            var existing = await store.FindExistingEmailsAsync(seenEmails.ToArray(), ct);
            var existingSet = existing.ToHashSet(StringComparer.OrdinalIgnoreCase);

            var inspected = previewRows.Select(r =>
            {
                if (r.RowErrors.Count > 0)
                    return new { r.Row, r.FullName, r.Email, Status = "ERROR", Error = (string?)string.Join(" ", r.RowErrors) };
                if (r.SkipReason is not null)
                    return new { r.Row, r.FullName, r.Email, Status = "SKIPPED", Error = (string?)r.SkipReason };
                if (!string.IsNullOrEmpty(r.Email) && existingSet.Contains(r.Email))
                    return new { r.Row, r.FullName, r.Email, Status = "SKIPPED", Error = (string?)"Email đã có trong hệ thống — sẽ bỏ qua." };
                return new { r.Row, r.FullName, r.Email, Status = "VALID", Error = (string?)null };
            }).ToArray();

            var validCount = inspected.Count(r => r.Status == "VALID");
            var skippedCount = inspected.Count(r => r.Status == "SKIPPED");
            var errorCount = inspected.Count(r => r.Status == "ERROR");
            return Ok(new
            {
                TotalRows = inspected.Length,
                ValidCount = validCount,
                SkippedCount = skippedCount,
                ErrorCount = errorCount,
                CanImport = validCount > 0,
                Rows = inspected,
            });
        }

        if (rows.Count == 0)
        {
            return BadRequest(new
            {
                ErrorCode = "INVALID_IMPORT_FILE",
                Message = "Không có dòng hợp lệ nào để tạo tài khoản.",
                RequestId = HttpContext.TraceIdentifier,
                Errors = errors,
            });
        }

        var result = await store.BulkCreateContentManagersAsync(
            AccountSession.UserId(User), rows.Select(r => r.Input).ToArray(), ct);
        var inFileSkippedCount = previewRows.Count(r => r.RowErrors.Count == 0 && r.SkipReason is not null);
        var errorRowCount = previewRows.Count(r => r.RowErrors.Count > 0);

        var statusCode = result.Created.Count > 0 ? StatusCodes.Status201Created : StatusCodes.Status200OK;
        return StatusCode(statusCode, new
        {
            CreatedCount = result.Created.Count,
            SkippedCount = result.DuplicateEmails.Count + inFileSkippedCount,
            ErrorCount = errorRowCount,
            SkippedEmails = result.DuplicateEmails,
            Items = result.Created.Select(ToDto),
        });
    }

    private static List<string> ParseCsvLine(string line)
    {
        var result = new List<string>();
        var current = new StringBuilder();
        var inQuotes = false;
        for (var i = 0; i < line.Length; i++)
        {
            var ch = line[i];
            if (inQuotes)
            {
                if (ch == '"' && i + 1 < line.Length && line[i + 1] == '"') { current.Append('"'); i++; }
                else if (ch == '"') inQuotes = false;
                else current.Append(ch);
            }
            else if (ch == '"') inQuotes = true;
            else if (ch == ',') { result.Add(current.ToString()); current.Clear(); }
            else current.Append(ch);
        }
        result.Add(current.ToString());
        return result;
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
