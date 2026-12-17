using System.Globalization;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Komorebi.Api.Common;
using Komorebi.Application.Accounts;
using Komorebi.Infrastructure.Accounts;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Npgsql;

namespace Komorebi.Api.Accounts;

internal static class AccountSession
{
    private const string CredentialStamp = "credential_stamp";
    public const string ActivePolicy = "ActiveAccount";
    public const string LearnerPolicy = "LearnerAccess";
    public const string TeacherPolicy = "TeacherAccess";
    public const string AdminPolicy = "AdminAccess";

    internal static void AddAccountSession(this IServiceCollection services, string? connectionString, bool development)
    {
        if (!string.IsNullOrWhiteSpace(connectionString))
            services.AddSingleton(_ => NpgsqlDataSource.Create(connectionString));
        services.AddScoped<IAccountStore>(sp => new PostgresAccountStore(sp.GetService<NpgsqlDataSource>()));
        services.AddScoped<IAuditLogWriter>(sp => new PostgresAuditLogWriter(sp.GetService<NpgsqlDataSource>()));
        services.AddScoped<INotificationWriter>(sp => new PostgresNotificationWriter(sp.GetService<NpgsqlDataSource>()));
        services.AddScoped<IAdminStore>(sp => new PostgresAdminStore(
            sp.GetService<NpgsqlDataSource>(), sp.GetRequiredService<IAuditLogWriter>()));
        services.AddSingleton<IGoogleTokenVerifier>(sp =>
            new GoogleTokenVerifier(sp.GetService<IConfiguration>()?["GoogleAuth:ClientId"]));
        services.AddSingleton<IAvatarStorage>(sp =>
            new LocalAvatarStorage(AvatarRoot(sp.GetService<IConfiguration>())));
        services.AddHostedService(sp => new AccountPurgeJob(
            sp.GetService<NpgsqlDataSource>(),
            sp.GetRequiredService<IAvatarStorage>(),
            sp.GetRequiredService<ILogger<AccountPurgeJob>>()));
        services.AddHostedService(sp => new AuditLogPurgeJob(
            sp.GetService<IConfiguration>()?.GetConnectionString("KomorebiAdmin"),
            sp.GetRequiredService<ILogger<AuditLogPurgeJob>>()));

        services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme).AddCookie(options =>
        {
            options.Cookie.Name = "komorebi_session";
            options.Cookie.HttpOnly = true;
            options.Cookie.SameSite = SameSiteMode.Strict;
            options.Cookie.SecurePolicy = development ? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always;
            options.ExpireTimeSpan = TimeSpan.FromMinutes(15);
            options.SlidingExpiration = false;
            options.Events.OnRedirectToLogin = ctx => ApiError.WriteAsync(ctx.HttpContext, 401,
                "AUTHENTICATION_REQUIRED", "Vui lòng đăng nhập để tiếp tục.");
            options.Events.OnRedirectToAccessDenied = ctx =>
                ctx.HttpContext.User.Identity?.IsAuthenticated == true &&
                !ctx.HttpContext.User.HasClaim("password_ready", "1")
                    ? ApiError.WriteAsync(ctx.HttpContext, 403, "PASSWORD_CHANGE_REQUIRED",
                        "Bạn cần đổi mật khẩu lần đầu trước khi sử dụng hệ thống.")
                    : ApiError.WriteAsync(ctx.HttpContext, 403, "FORBIDDEN",
                        "Tài khoản chưa có quyền thực hiện thao tác này.");
            options.Events.OnValidatePrincipal = async ctx =>
            {
                var id = ctx.Principal?.FindFirstValue(ClaimTypes.NameIdentifier);
                if (!long.TryParse(id, NumberStyles.None, CultureInfo.InvariantCulture, out var accountId))
                {
                    ctx.RejectPrincipal();
                    return;
                }

                var store = ctx.HttpContext.RequestServices.GetRequiredService<IAccountStore>();
                var account = await store.FindAsync(accountId, ctx.HttpContext.RequestAborted);
                if (account is not { Status: "ACTIVE" } ||
                    !string.Equals(Stamp(account), ctx.Principal?.FindFirstValue(CredentialStamp), StringComparison.Ordinal))
                {
                    ctx.RejectPrincipal();
                    return;
                }
                ctx.ReplacePrincipal(Principal(account));
            };
        });
        services.AddAuthorization(options =>
        {
            options.AddPolicy(ActivePolicy, policy => policy.RequireAuthenticatedUser().RequireClaim("password_ready"));
            options.AddPolicy(LearnerPolicy, policy => policy.RequireAuthenticatedUser()
                .RequireClaim("password_ready").RequireRole("LEARNER", "TEACHER"));
            options.AddPolicy(TeacherPolicy, policy => policy.RequireAuthenticatedUser()
                .RequireClaim("password_ready").RequireRole("TEACHER"));
            options.AddPolicy(AdminPolicy, policy => policy.RequireAuthenticatedUser()
                .RequireClaim("password_ready").RequireRole("ADMIN"));
        });
    }

    internal static Task SignInAsync(HttpContext context, Account account) =>
        context.SignInAsync(CookieAuthenticationDefaults.AuthenticationScheme, Principal(account));

    internal static long UserId(ClaimsPrincipal principal) =>
        long.Parse(principal.FindFirstValue(ClaimTypes.NameIdentifier)!, CultureInfo.InvariantCulture);

    private static ClaimsPrincipal Principal(Account account)
    {
        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, account.UserId.ToString(CultureInfo.InvariantCulture)),
            new(ClaimTypes.Role, account.Role),
            new(CredentialStamp, Stamp(account)),
        };
        if (!account.MustChangePassword)
            claims.Add(new Claim("password_ready", "1"));
        return new ClaimsPrincipal(new ClaimsIdentity(claims, CookieAuthenticationDefaults.AuthenticationScheme));
    }

    internal static string AvatarRoot(IConfiguration? config)
    {
        var root = config?["Storage:AvatarRoot"];
        return string.IsNullOrWhiteSpace(root)
            ? Path.Combine(Path.GetTempPath(), "komorebi-avatars")
            : root;
    }

    internal static string Stamp(Account account) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(account.PasswordHash ?? account.GoogleSub ?? "")));
}
