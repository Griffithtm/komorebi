using System.Globalization;
using System.Net.Mail;
using System.Text;
using System.Text.Json.Serialization;
using Komorebi.Api.Common;
using Komorebi.Application.Accounts;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Komorebi.Api.Accounts;

[ApiController]
[Route("api/v1")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class AccountController(IAccountStore store) : ControllerBase
{
    [HttpPost("auth/register")]
    public async Task<IActionResult> Register(RegisterRequest body, CancellationToken ct)
    {
        var email = ValidateEmail(body.Email);
        var name = Name(body.FullName);
        RequireNewPassword(body.Password);
        if (!await store.RegisterAsync(email, name, body.Password!, ct))
            throw new ApiFailureException(409, "EMAIL_ALREADY_REGISTERED", "Email này đã được dùng.");
        return StatusCode(StatusCodes.Status201Created, new { });
    }

    [HttpPost("auth/login")]
    public async Task<IActionResult> Login(LoginRequest body, CancellationToken ct)
    {
        var normalized = body.Email?.Trim();
        var account = IsEmail(normalized) && FitsBcrypt(body.Password)
            ? await store.LoginAsync(normalized!, body.Password!, ct)
            : null;
        if (account is null)
            throw new ApiFailureException(401, "INVALID_CREDENTIALS", "Email hoặc mật khẩu không đúng, hoặc tài khoản hiện không thể đăng nhập.");
        await AccountSession.SignInAsync(HttpContext, account);
        return Ok(PublicAccount(account));
    }

    [HttpPost("auth/logout")]
    public async Task<IActionResult> Logout()
    {
        await HttpContext.SignOutAsync();
        return NoContent();
    }

    [Authorize]
    [HttpGet("account/me")]
    public async Task<IActionResult> GetAccount(CancellationToken ct) => Ok(PublicAccount(
        await store.FindAsync(AccountSession.UserId(User), ct) ?? throw MissingSession()));

    [Authorize(Policy = AccountSession.ActivePolicy)]
    [HttpPatch("account/me")]
    public async Task<IActionResult> Update(SettingsRequest body, CancellationToken ct)
    {
        var name = Name(body.FullName);
        if (body.CurrentLevel is not (null or "INTRO" or "N5" or "N4") || body.DailyGoal is < 1 or > 20 ||
            body.WritingGrid is not ("CROSS" or "PLAIN"))
            throw Invalid("Kiểm tra cấp độ, mục tiêu ngày từ 1 đến 20 và kiểu lưới viết.");
        var result = await store.UpdateAsync(AccountSession.UserId(User), new AccountSettings(name, body.CurrentLevel,
            body.DailyGoal, body.ShowFurigana, body.ShowHanViet, body.WritingGrid, body.ShowStrokeHint, body.SoundEnabled), ct);
        return Ok(PublicAccount(result ?? throw MissingSession()));
    }

    [Authorize]
    [HttpPost("account/password")]
    public async Task<IActionResult> ChangePassword(PasswordRequest body, CancellationToken ct)
    {
        if (!FitsBcrypt(body.CurrentPassword))
            throw Invalid("Kiểm tra mật khẩu hiện tại.");
        RequireNewPassword(body.NewPassword);
        if (body.CurrentPassword == body.NewPassword)
            throw Invalid("Chọn mật khẩu khác mật khẩu hiện tại.");
        var result = await store.ChangePasswordAsync(AccountSession.UserId(User), body.CurrentPassword!, body.NewPassword!, ct);
        if (result is null)
            throw Invalid("Mật khẩu hiện tại không đúng.");
        await AccountSession.SignInAsync(HttpContext, result);
        return Ok(PublicAccount(result));
    }

    [Authorize(Policy = AccountSession.ActivePolicy)]
    [HttpGet("notifications")]
    public async Task<IActionResult> Notifications(CancellationToken ct)
    {
        var list = await store.NotificationsAsync(AccountSession.UserId(User), ct);
        return Ok(list.Select(item => new
        {
            NotificationId = item.Id.ToString(CultureInfo.InvariantCulture), item.EventType,
            item.Message, item.LinkPath, item.CreatedAt, item.ReadAt,
        }));
    }

    [Authorize(Policy = AccountSession.ActivePolicy)]
    [HttpPatch("notifications/{notificationId}/read")]
    public async Task<IActionResult> ReadNotification(string notificationId, CancellationToken ct)
    {
        if (!long.TryParse(notificationId, NumberStyles.None, CultureInfo.InvariantCulture, out var id) || id <= 0)
            throw Invalid("Mã thông báo không hợp lệ.");
        if (!await store.ReadNotificationAsync(AccountSession.UserId(User), id, ct))
            throw new ApiFailureException(404, "NOTIFICATION_NOT_FOUND", "Không tìm thấy thông báo.");
        return NoContent();
    }

    private static object PublicAccount(Account account) => new
    {
        UserId = account.UserId.ToString(CultureInfo.InvariantCulture), account.Email, account.Role,
        account.EmailVerified, account.MustChangePassword, account.Settings.FullName, account.Settings.CurrentLevel,
        account.Settings.DailyGoal, account.Settings.ShowFurigana, account.Settings.ShowHanViet,
        account.Settings.WritingGrid, account.Settings.ShowStrokeHint, account.Settings.SoundEnabled,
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

    public sealed record LoginRequest(string? Email, string? Password);
    public sealed record RegisterRequest(string? Email, string? FullName, string? Password);
    public sealed record PasswordRequest(string? CurrentPassword, string? NewPassword);
    public sealed record SettingsRequest(
        [property: JsonRequired] string? FullName, [property: JsonRequired] string? CurrentLevel,
        [property: JsonRequired] int DailyGoal, [property: JsonRequired] bool ShowFurigana,
        [property: JsonRequired] bool ShowHanViet, [property: JsonRequired] string? WritingGrid,
        [property: JsonRequired] bool ShowStrokeHint, [property: JsonRequired] bool SoundEnabled);
}
