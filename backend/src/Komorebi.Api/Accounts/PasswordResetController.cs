using System.Globalization;
using System.Net;
using System.Net.Mail;
using System.Security.Cryptography;
using System.Text;
using Komorebi.Api.Common;
using Komorebi.Application.Accounts;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Komorebi.Api.Accounts;

[ApiController]
[Route("api/v1/auth/password-reset")]
[EnableRateLimiting("PasswordReset")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class PasswordResetController(
    IConfiguration config, IWebHostEnvironment environment, IServiceProvider services, ILogger<PasswordResetController> logger) : ControllerBase
{
    private const string ConfirmationRequested = "Nếu email đã đăng ký, Komorebi sẽ gửi mã xác nhận.";
    private const string InvalidCode = "Mã xác nhận sai hoặc hết hạn. Hãy thử lại hoặc yêu cầu mã mới.";

    [HttpPost]
    [HttpPost("request")]
    public async Task<IActionResult> RequestCode(ResetRequest body, CancellationToken ct)
    {
        var email = AccountController.ValidateEmail(body.Email);
        var store = RequireStore(out var key, out var from);
        var code = RandomNumberGenerator.GetInt32(1_000_000).ToString("D6", CultureInfo.InvariantCulture);
        var address = await store.IssueCodeAsync(email, Hash(key, email, code), ct);
        if (address is not null)
        {
            try
            {
                using var message = new MailMessage(from, new MailAddress(address))
                {
                    Subject = "Mã đặt lại mật khẩu Komorebi",
                    Body = $"Mã xác nhận của bạn là {code}. Mã có hiệu lực trong 10 phút.",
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
                logger.LogWarning("Password reset email delivery failed with SMTP status {SmtpStatus}.", ex.StatusCode);
            }
        }

        return StatusCode(202, new { Message = ConfirmationRequested });
    }

    [HttpPatch]
    [HttpPost("confirm")]
    public async Task<IActionResult> Confirm(ConfirmRequest body, CancellationToken ct)
    {
        var email = AccountController.ValidateEmail(body.Email);
        AccountController.RequireNewPassword(body.NewPassword);
        if (body.Otp is not { Length: 6 } || body.Otp.Any(character => character is < '0' or > '9'))
            throw new ApiFailureException(400, "INVALID_RESET_CODE", InvalidCode);

        var store = RequireStore(out var key, out _);
        if (!await store.ResetPasswordAsync(email, Hash(key, email, body.Otp), body.NewPassword!, ct))
            throw new ApiFailureException(400, "INVALID_RESET_CODE", InvalidCode);
        return NoContent();
    }

    private IPasswordResetStore RequireStore(out byte[] key, out MailAddress from)
    {
        var store = services.GetService<IPasswordResetStore>();
        var secret = config["PasswordReset:Pepper"];
        if (store is null || string.IsNullOrWhiteSpace(config["PasswordReset:SmtpHost"]) ||
            secret is null || Encoding.UTF8.GetByteCount(secret) < 32 ||
            !MailAddress.TryCreate(config["PasswordReset:From"], out var address))
            throw new ApiFailureException(503, "PASSWORD_RESET_UNAVAILABLE", "Dịch vụ gửi mã chưa khả dụng.");
        key = Encoding.UTF8.GetBytes(secret);
        from = address;
        return store;
    }

    private static string Hash(byte[] key, string email, string code) =>
        Convert.ToHexString(HMACSHA256.HashData(key, Encoding.UTF8.GetBytes(email.ToLowerInvariant() + ":" + code)));

    public sealed record ResetRequest(string? Email);
    public sealed record ConfirmRequest(string? Email, string? Otp, string? NewPassword);
}
