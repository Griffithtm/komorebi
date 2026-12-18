using System.Globalization;
using System.Net;
using System.Net.Mail;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Komorebi.Api.Common;
using Komorebi.Application.Accounts;
using Komorebi.Domain.Accounts;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Komorebi.Api.Accounts;

[ApiController]
[Route("api/v1")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class AccountController(
    IAccountStore store,
    IGoogleTokenVerifier googleVerifier,
    IAvatarStorage avatarStorage,
    IConfiguration config,
    IWebHostEnvironment environment,
    ILogger<AccountController> logger) : ControllerBase
{
    [EnableRateLimiting("Login")]
    [HttpPost("accounts")]
    [HttpPost("auth/register")]
    public async Task<IActionResult> Register(RegisterRequest body, CancellationToken ct)
    {
        var email = ValidateEmail(body.Email);
        var name = Name(body.FullName);
        RequireNewPassword(body.Password);
        if (!await store.RegisterAsync(email, name, body.Password!, ct))
            throw new ApiFailureException(409, "EMAIL_ALREADY_REGISTERED", "Email này đã được dùng.");

        var requireVerification = IsEmailVerificationRequired();
        if (requireVerification && TryGetOtpConfig(out var key, out var from))
            await IssueAndSendVerificationOtpAsync(email, key, from, ct);

        return StatusCode(StatusCodes.Status201Created, new
        {
            EmailVerificationRequired = requireVerification,
            Message = requireVerification
                ? "Kiểm tra email để lấy mã xác nhận 6 số."
                : "Tạo tài khoản thành công.",
        });
    }

    [EnableRateLimiting("PasswordReset")]
    [HttpPatch("accounts")]
    public async Task<IActionResult> VerifyEmail(VerifyEmailRequest body, CancellationToken ct)
    {
        var email = ValidateEmail(body.Email);
        if (!TryGetOtpConfig(out var key, out var from))
            throw new ApiFailureException(503, "EMAIL_VERIFICATION_UNAVAILABLE", "Dịch vụ xác minh email chưa khả dụng.");

        if (body.Resend == true)
        {
            await IssueAndSendVerificationOtpAsync(email, key, from, ct);
            return StatusCode(StatusCodes.Status202Accepted, new
            {
                Message = "Nếu tài khoản chưa xác minh, Komorebi đã gửi lại mã xác nhận 6 số.",
            });
        }

        if (body.Otp is not { Length: 6 } || body.Otp.Any(c => c is < '0' or > '9'))
            throw new ApiFailureException(400, "INVALID_VERIFICATION_CODE", "Mã xác nhận sai hoặc đã hết hạn.");

        if (!await store.VerifyEmailOtpAsync(email, HashVerifyOtp(key, email, body.Otp), ct))
            throw new ApiFailureException(400, "INVALID_VERIFICATION_CODE", "Mã xác nhận sai hoặc đã hết hạn.");

        return Ok(new { Verified = true });
    }

    [EnableRateLimiting("Login")]
    [HttpPost("auth/session")]
    public async Task<IActionResult> CreateSession(SessionRequest body, CancellationToken ct)
    {
        AuthResult result;
        if (!string.IsNullOrWhiteSpace(body.GoogleCredential))
        {
            var identity = await googleVerifier.VerifyAsync(body.GoogleCredential, ct);
            if (identity is null)
                throw new ApiFailureException(401, "INVALID_GOOGLE_CREDENTIAL", "Phiên xác thực Google không hợp lệ hoặc đã hết hạn.");
            result = await store.LoginWithGoogleAsync(identity, body.CancelDeletion, ct);
        }
        else
        {
            var normalized = body.Email?.Trim();
            result = IsEmail(normalized) && FitsBcrypt(body.Password)
                ? await store.LoginAsync(normalized!, body.Password!, body.CancelDeletion, ct, IsEmailVerificationRequired())
                : new AuthResult(AuthOutcome.InvalidCredentials);
        }

        return result.Outcome switch
        {
            AuthOutcome.Ok => await SignInAndReturnAsync(result.Account!),
            AuthOutcome.PendingDeletion => StatusCode(StatusCodes.Status409Conflict, new
            {
                ErrorCode = "ACCOUNT_PENDING_DELETION",
                Message = "Tài khoản đang trong thời gian chờ xóa 30 ngày. Xác nhận khôi phục để tiếp tục đăng nhập.",
                RequestId = HttpContext.TraceIdentifier,
                result.DeletionRequestedAt,
            }),
            AuthOutcome.EmailNotVerified => throw new ApiFailureException(403, "EMAIL_NOT_VERIFIED",
                "Kiểm tra email để xác nhận tài khoản bằng mã OTP 6 số trước khi đăng nhập."),
            AuthOutcome.StaffGoogleForbidden => throw new ApiFailureException(403, "GOOGLE_LOGIN_FORBIDDEN",
                "Tài khoản quản trị và kiểm duyệt chỉ đăng nhập bằng mật khẩu."),
            _ => throw new ApiFailureException(401, "INVALID_CREDENTIALS",
                "Email hoặc mật khẩu không đúng, hoặc tài khoản đang bị khóa tạm 15 phút (do sai quá 5 lần) hoặc đã bị vô hiệu hóa."),
        };
    }

    [HttpDelete("auth/session")]
    [HttpPost("auth/logout")]
    public async Task<IActionResult> DeleteSession()
    {
        await HttpContext.SignOutAsync();
        return NoContent();
    }

    [EnableRateLimiting("Login")]
    [HttpPost("auth/login")]
    public Task<IActionResult> LoginWithPassword(PasswordLoginRequest body, CancellationToken ct) =>
        CreateSession(new SessionRequest(body.Email, body.Password), ct);

    private async Task<IActionResult> SignInAndReturnAsync(Account account)
    {
        await AccountSession.SignInAsync(HttpContext, account);
        return Ok(PublicAccount(account));
    }

    [Authorize]
    [HttpGet("account/me")]
    public async Task<IActionResult> GetAccount([FromQuery] string? view, CancellationToken ct)
    {
        var mode = string.IsNullOrWhiteSpace(view) ? "BASIC" : view.Trim().ToUpperInvariant();
        if (mode == "BASIC")
            return Ok(PublicAccount(await store.FindAsync(AccountSession.UserId(User), ct) ?? throw MissingSession()));
        if (mode != "FULL")
            throw Invalid("Tham số view chỉ chấp nhận BASIC hoặc FULL.");
        if (!User.HasClaim("password_ready", "1"))
            throw new ApiFailureException(403, "PASSWORD_CHANGE_REQUIRED", "Bạn cần đổi mật khẩu lần đầu trước khi sử dụng hệ thống.");
        if (!User.IsInRole("LEARNER") && !User.IsInRole("TEACHER"))
            throw new ApiFailureException(403, "FORBIDDEN", "Tài khoản chưa có quyền xuất dữ liệu học.");

        var export = await store.ExportAsync(AccountSession.UserId(User), ct) ?? throw MissingSession();
        return Ok(new
        {
            export.ExportedAt,
            Account = PublicAccount(export.Account),
            Mastery = export.Mastery.Select(m => new
            {
                ItemId = m.ItemId.ToString(CultureInfo.InvariantCulture), m.MasteryLevel, m.DueOn, m.UpdatedAt,
            }),
            PracticeAttempts = export.PracticeAttempts.Select(p => new
            {
                PracticeAttemptId = p.PracticeAttemptId.ToString(CultureInfo.InvariantCulture),
                p.Activity, ItemId = p.ItemId.ToString(CultureInfo.InvariantCulture),
                GrammarVersionId = p.GrammarVersionId?.ToString(CultureInfo.InvariantCulture),
                p.IsPassed, p.StrokeErrorCount, p.UsedHint, p.XpAwarded, p.PracticedAt,
            }),
            ExamAttempts = export.ExamAttempts.Select(e => new
            {
                ExamAttemptId = e.ExamAttemptId.ToString(CultureInfo.InvariantCulture),
                ExamId = e.ExamId.ToString(CultureInfo.InvariantCulture),
                e.Mode, e.Status, e.StartedAt, e.FinishedAt, e.XpAwarded,
            }),
            Submissions = export.Submissions.Select(s => new
            {
                AssignmentId = s.AssignmentId.ToString(CultureInfo.InvariantCulture),
                ClassroomId = s.ClassroomId.ToString(CultureInfo.InvariantCulture),
                ExamAttemptId = s.ExamAttemptId?.ToString(CultureInfo.InvariantCulture),
                s.Status, s.StartedAt, s.SubmittedAt, s.TeacherComment, s.CommentedAt,
            }),
        });
    }

    private static readonly HashSet<string> AllowedPatchFields =
    [
        "full_name", "avatar_key", "current_password", "new_password",
        "current_level", "daily_goal", "show_furigana", "show_han_viet",
        "writing_grid", "show_stroke_hint", "sound_enabled",
    ];

    private static readonly HashSet<string> StudySettingFields =
    [
        "current_level", "daily_goal", "show_furigana", "show_han_viet",
        "writing_grid", "show_stroke_hint", "sound_enabled",
    ];

    [Authorize]
    [HttpPatch("account/me")]
    public async Task<IActionResult> Update([FromBody] JsonElement body, CancellationToken ct)
    {
        if (body.ValueKind != JsonValueKind.Object)
            throw Invalid("Dữ liệu cập nhật không hợp lệ.");

        var props = body.EnumerateObject().ToDictionary(p => p.Name, p => p.Value, StringComparer.Ordinal);
        if (props.Count == 0 || props.Keys.Any(k => !AllowedPatchFields.Contains(k)))
            throw Invalid("Dữ liệu cập nhật chứa trường không được phép hoặc rỗng.");

        var userId = AccountSession.UserId(User);
        Account? latest = null;

        var hasPasswordChange = props.ContainsKey("new_password") || props.ContainsKey("current_password");
        var hasOtherChanges = props.Keys.Any(k => k is not ("new_password" or "current_password"));
        if (hasOtherChanges && !User.HasClaim("password_ready", "1"))
            throw new ApiFailureException(403, "PASSWORD_CHANGE_REQUIRED", "Bạn cần đổi mật khẩu lần đầu trước khi cập nhật hồ sơ.");

        if (hasPasswordChange)
        {
            if (!props.TryGetValue("new_password", out var newPwEl) || newPwEl.ValueKind != JsonValueKind.String)
                throw Invalid("Cần cung cấp mật khẩu mới.");
            var newPassword = newPwEl.GetString();
            string? currentPassword = null;
            if (props.TryGetValue("current_password", out var curPwEl) && curPwEl.ValueKind != JsonValueKind.Null)
            {
                if (curPwEl.ValueKind != JsonValueKind.String)
                    throw Invalid("Kiểm tra mật khẩu hiện tại.");
                currentPassword = curPwEl.GetString();
            }

            latest = await UpdatePasswordAsync(userId, currentPassword, newPassword, ct);
        }

        if (props.TryGetValue("avatar_key", out var avatarEl))
        {
            if (avatarEl.ValueKind != JsonValueKind.Null)
                throw Invalid("Chỉ hỗ trợ truyền avatar_key = null để xóa ảnh đại diện.");
            var (updated, previousKey) = await store.SetAvatarAsync(userId, null, ct);
            latest = updated ?? throw MissingSession();
            if (!string.IsNullOrEmpty(previousKey))
                await avatarStorage.DeleteAsync(previousKey, ct);
        }

        var hasProfileFields = props.ContainsKey("full_name") || props.Keys.Any(StudySettingFields.Contains);
        if (hasProfileFields)
        {
            var hasStudyFields = props.Keys.Any(StudySettingFields.Contains);
            if (hasStudyFields && !User.IsInRole("LEARNER") && !User.IsInRole("TEACHER"))
                throw new ApiFailureException(403, "FORBIDDEN", "Tài khoản nhân sự không có cài đặt học tập.");

            var current = latest ?? await store.FindAsync(userId, ct) ?? throw MissingSession();
            var s = current.Settings;

            var fullName = props.TryGetValue("full_name", out var fn)
                ? Name(fn.ValueKind == JsonValueKind.String ? fn.GetString() : null)
                : s.FullName;
            var currentLevel = props.TryGetValue("current_level", out var cl)
                ? (cl.ValueKind == JsonValueKind.Null ? null : cl.ValueKind == JsonValueKind.String ? cl.GetString() : throw Invalid("Cấp độ không hợp lệ."))
                : s.CurrentLevel;
            var dailyGoal = props.TryGetValue("daily_goal", out var dg)
                ? (dg.ValueKind == JsonValueKind.Number && dg.TryGetInt32(out var g) ? g : throw Invalid("Mục tiêu ngày phải từ 1 đến 20."))
                : s.DailyGoal;
            var showFurigana = ReadBool(props, "show_furigana", s.ShowFurigana);
            var showHanViet = ReadBool(props, "show_han_viet", s.ShowHanViet);
            var writingGrid = props.TryGetValue("writing_grid", out var wg)
                ? (wg.ValueKind == JsonValueKind.String ? wg.GetString()! : throw Invalid("Kiểu lưới viết không hợp lệ."))
                : s.WritingGrid;
            var showStrokeHint = ReadBool(props, "show_stroke_hint", s.ShowStrokeHint);
            var soundEnabled = ReadBool(props, "sound_enabled", s.SoundEnabled);

            if (currentLevel is not (null or "INTRO" or "N5" or "N4") || dailyGoal is < 1 or > 20 ||
                writingGrid is not ("CROSS" or "PLAIN"))
                throw Invalid("Kiểm tra cấp độ, mục tiêu ngày từ 1 đến 20 và kiểu lưới viết.");

            latest = await store.UpdateAsync(userId, new AccountSettings(fullName, currentLevel, dailyGoal,
                showFurigana, showHanViet, writingGrid, showStrokeHint, soundEnabled), ct) ?? throw MissingSession();
        }

        return Ok(PublicAccount(latest!));
    }

    [Authorize]
    [HttpPost("account/password")]
    public async Task<IActionResult> ChangePassword(PasswordChangeRequest body, CancellationToken ct)
    {
        if (!FitsBcrypt(body.CurrentPassword))
            throw Invalid("Kiểm tra mật khẩu hiện tại.");
        var account = await UpdatePasswordAsync(AccountSession.UserId(User), body.CurrentPassword, body.NewPassword, ct);
        return Ok(PublicAccount(account));
    }

    private async Task<Account> UpdatePasswordAsync(long userId, string? currentPassword, string? newPassword, CancellationToken ct)
    {
        RequireNewPassword(newPassword);
        if (currentPassword is not null && !FitsBcrypt(currentPassword))
            throw Invalid("Kiểm tra mật khẩu hiện tại.");
        if (currentPassword == newPassword)
            throw Invalid("Chọn mật khẩu khác mật khẩu hiện tại.");
        var updated = await store.SetPasswordAsync(userId, currentPassword, newPassword!, ct)
            ?? throw Invalid("Mật khẩu hiện tại không đúng.");
        await AccountSession.SignInAsync(HttpContext, updated);
        return updated;
    }

    [Authorize(Policy = AccountSession.LearnerPolicy)]
    [HttpDelete("account/me")]
    public async Task<IActionResult> SoftDelete(CancellationToken ct)
    {
        var result = await store.SoftDeleteAsync(AccountSession.UserId(User), ct);
        if (result.Outcome == SoftDeleteOutcome.HasActiveClasses)
            throw new ApiFailureException(409, "TEACHER_HAS_ACTIVE_CLASSES",
                "Bạn cần lưu trữ hết các lớp đang hoạt động trước khi yêu cầu xóa tài khoản.");
        if (result.Outcome != SoftDeleteOutcome.Deleted || result.DeletionRequestedAt is null)
            throw new ApiFailureException(403, "FORBIDDEN", "Tài khoản không thể thực hiện yêu cầu xóa.");
        await HttpContext.SignOutAsync();
        return Ok(new { Status = "PENDING_DELETION", DeletionRequestedAt = result.DeletionRequestedAt.Value });
    }

    [Authorize(Policy = AccountSession.ActivePolicy)]
    [RequestSizeLimit(2_200_000)]
    [HttpPost("account/me/avatar")]
    public async Task<IActionResult> UploadAvatar(IFormFile? file, CancellationToken ct)
    {
        if (file is null || file.Length <= 0 || file.Length > AvatarFileValidator.MaxBytes)
            throw new ApiFailureException(400, "INVALID_AVATAR_FILE", "Ảnh đại diện phải là JPG hoặc PNG, tối đa 2 MB.");

        await using var buffer = new MemoryStream((int)file.Length);
        await file.CopyToAsync(buffer, ct);
        var validated = AvatarFileValidator.Validate(buffer.Length, buffer.GetBuffer().AsSpan(0, (int)Math.Min(buffer.Length, 8)));
        if (validated is null)
            throw new ApiFailureException(400, "INVALID_AVATAR_FILE", "Tệp tải lên không phải ảnh JPG/PNG hợp lệ.");

        buffer.Position = 0;
        var userId = AccountSession.UserId(User);
        var newKey = await avatarStorage.SaveAsync(userId, buffer, validated.Extension, ct);
        var (updated, previousKey) = await store.SetAvatarAsync(userId, newKey, ct);
        if (updated is null)
        {
            await avatarStorage.DeleteAsync(newKey, ct);
            throw MissingSession();
        }
        if (!string.IsNullOrEmpty(previousKey))
            await avatarStorage.DeleteAsync(previousKey, ct);
        return Ok(PublicAccount(updated));
    }

    private static bool ReadBool(Dictionary<string, JsonElement> props, string key, bool fallback) =>
        !props.TryGetValue(key, out var el) ? fallback :
        el.ValueKind is JsonValueKind.True or JsonValueKind.False ? el.GetBoolean() :
        throw Invalid($"Trường {key} phải là kiểu boolean.");

    private static readonly HashSet<string> NotificationEventTypes =
    [
        "APPLICATION_APPROVED", "APPLICATION_REJECTED", "TEACHER_SUSPENDED", "TEACHER_RESTORED",
        "CONTENT_TAKEN_DOWN", "CONTENT_RESTORED", "ASSIGNED_EXAM_TAKEN_DOWN", "REPORT_HANDLED",
        "ASSIGNMENT_CREATED", "ASSIGNMENT_DUE_SOON", "REMOVED_FROM_CLASS",
    ];

    [Authorize(Policy = AccountSession.ActivePolicy)]
    [HttpGet("notifications")]
    public async Task<IActionResult> Notifications(
        [FromQuery(Name = "unread_only")] bool unreadOnly = false,
        [FromQuery(Name = "event_type")] string? eventType = null,
        [FromQuery] int limit = 50,
        CancellationToken ct = default)
    {
        if (limit is < 0 or > 100)
            throw Invalid("Tham số limit phải nằm trong khoảng 0 đến 100.");
        string? normalizedType = null;
        if (!string.IsNullOrWhiteSpace(eventType))
        {
            normalizedType = eventType.Trim().ToUpperInvariant();
            if (!NotificationEventTypes.Contains(normalizedType))
                throw Invalid("Loại thông báo không hợp lệ.");
        }

        var list = await store.NotificationsAsync(AccountSession.UserId(User), unreadOnly, normalizedType, limit, ct);
        return Ok(new
        {
            Items = list.Items.Select(item => new
            {
                NotificationId = item.Id.ToString(CultureInfo.InvariantCulture), item.EventType,
                item.Message, item.LinkPath, item.CreatedAt, item.ReadAt,
            }),
            list.UnreadCount,
        });
    }

    [Authorize(Policy = AccountSession.ActivePolicy)]
    [HttpPatch("notifications")]
    public async Task<IActionResult> ReadNotifications(ReadNotificationsRequest body, CancellationToken ct)
    {
        var hasId = !string.IsNullOrWhiteSpace(body.NotificationId);
        var markAll = body.All == true;
        if (hasId == markAll)
            throw Invalid("Chỉ truyền notification_id hoặc all = true.");

        var userId = AccountSession.UserId(User);
        if (markAll)
        {
            var remaining = await store.ReadAllNotificationsAsync(userId, ct);
            return Ok(new { UnreadCount = remaining });
        }

        var unreadCount = await MarkNotificationReadAsync(body.NotificationId!, ct);
        return Ok(new { UnreadCount = unreadCount });
    }

    [Authorize(Policy = AccountSession.ActivePolicy)]
    [HttpPatch("notifications/{notificationId}/read")]
    public async Task<IActionResult> ReadNotification(string notificationId, CancellationToken ct)
    {
        await MarkNotificationReadAsync(notificationId, ct);
        return NoContent();
    }

    private async Task<int> MarkNotificationReadAsync(string notificationId, CancellationToken ct)
    {
        if (!long.TryParse(notificationId, NumberStyles.None, CultureInfo.InvariantCulture, out var id) || id <= 0)
            throw Invalid("Mã thông báo không hợp lệ.");
        return await store.ReadNotificationAsync(AccountSession.UserId(User), id, ct)
            ?? throw new ApiFailureException(404, "NOTIFICATION_NOT_FOUND", "Không tìm thấy thông báo.");
    }

    private static object PublicAccount(Account account) => new
    {
        UserId = account.UserId.ToString(CultureInfo.InvariantCulture), account.Email, account.Role,
        IsTeacher = account.Role == "TEACHER", HasPassword = account.PasswordHash is not null,
        HasGoogle = account.GoogleSub is not null,
        AvatarUrl = account.AvatarKey is null ? null : $"/avatars/{account.AvatarKey}",
        account.EmailVerified, account.MustChangePassword, account.Settings.FullName, account.Settings.CurrentLevel,
        account.Settings.DailyGoal, account.Settings.ShowFurigana, account.Settings.ShowHanViet,
        account.Settings.WritingGrid, account.Settings.ShowStrokeHint, account.Settings.SoundEnabled,
        account.LastLoginAt, account.CreatedAt,
    };

    private static ApiFailureException Invalid(string message) => new(400, "INVALID_ACCOUNT_INPUT", message);

    private static ApiFailureException MissingSession() =>
        new(401, "AUTHENTICATION_REQUIRED", "Vui lòng đăng nhập để tiếp tục.");

    private static string Name(string? value) => value?.Trim() is { Length: > 0 and <= 100 } name
        ? name : throw Invalid("Họ và tên phải dài từ 1 đến 100 ký tự.");

    internal static string ValidateEmail(string? value) => IsEmail(value?.Trim())
        ? value!.Trim() : throw Invalid("Email không hợp lệ.");

    private static bool IsEmail(string? value) =>
        value is { Length: > 0 and <= 254 } && MailAddress.TryCreate(value, out var parsed) &&
        parsed.Address == value && parsed.Host.IndexOf('.') is > 0 && !parsed.Host.EndsWith('.');

    private static bool FitsBcrypt(string? value) =>
        value is { Length: > 0 } && !value.Contains('\0') && Encoding.UTF8.GetByteCount(value) <= 72;

    internal static void RequireNewPassword(string? value)
    {
        if (!FitsBcrypt(value) || value!.Length < 8 || !value.Any(char.IsLetter) || !value.Any(char.IsDigit))
            throw Invalid("Mật khẩu cần tối thiểu 8 ký tự, có chữ và số, tối đa 72 byte UTF-8.");
    }

    private bool IsEmailVerificationRequired()
    {
        var explicitFlag = config["Accounts:RequireEmailVerification"];
        if (bool.TryParse(explicitFlag, out var required))
            return required;
        return TryGetOtpConfig(out _, out _);
    }

    private bool TryGetOtpConfig(out byte[] key, out MailAddress from)
    {
        var secret = config["PasswordReset:Pepper"];
        if (string.IsNullOrWhiteSpace(config["PasswordReset:SmtpHost"]) ||
            secret is null || Encoding.UTF8.GetByteCount(secret) < 32 ||
            !MailAddress.TryCreate(config["PasswordReset:From"], out var address))
        {
            key = [];
            from = null!;
            return false;
        }
        key = Encoding.UTF8.GetBytes(secret);
        from = address;
        return true;
    }

    private async Task IssueAndSendVerificationOtpAsync(string email, byte[] key, MailAddress from, CancellationToken ct)
    {
        var code = RandomNumberGenerator.GetInt32(1_000_000).ToString("D6", CultureInfo.InvariantCulture);
        var address = await store.IssueEmailVerificationOtpAsync(email, HashVerifyOtp(key, email, code), ct);
        if (address is null)
            return;
        try
        {
            using var message = new MailMessage(from, new MailAddress(address))
            {
                Subject = "Mã xác nhận tài khoản Komorebi",
                Body = $"Mã xác nhận email của bạn là {code}. Mã có hiệu lực trong 10 phút.",
            };
            using var smtp = new SmtpClient(config["PasswordReset:SmtpHost"]!, config.GetValue("PasswordReset:SmtpPort", 587))
            {
                EnableSsl = !environment.IsDevelopment() || config.GetValue("PasswordReset:SmtpTls", true),
            };
            var login = config["PasswordReset:SmtpUser"];
            if (!string.IsNullOrWhiteSpace(login))
                smtp.Credentials = new NetworkCredential(login, config["PasswordReset:SmtpPassword"]);
            await smtp.SendMailAsync(message, ct);
        }
        catch (SmtpException ex)
        {
            logger.LogWarning("Email verification OTP delivery failed with SMTP status {SmtpStatus}.", ex.StatusCode);
        }
    }

    private static string HashVerifyOtp(byte[] key, string email, string code) =>
        Convert.ToHexString(HMACSHA256.HashData(key, Encoding.UTF8.GetBytes("verify:" + email.ToLowerInvariant() + ":" + code)));

    public sealed record SessionRequest(string? Email, string? Password, string? GoogleCredential = null, bool CancelDeletion = false);
    public sealed record PasswordLoginRequest(string? Email, string? Password);
    public sealed record RegisterRequest(string? Email, string? FullName, string? Password);
    public sealed record VerifyEmailRequest(string? Email, string? Otp = null, bool? Resend = null);
    public sealed record PasswordChangeRequest(string? CurrentPassword, string? NewPassword);
    public sealed record ReadNotificationsRequest(string? NotificationId = null, bool? All = null);
}
