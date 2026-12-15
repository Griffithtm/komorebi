using System.Security.Claims;
using System.Text.Json;
using Komorebi.Api.Accounts;
using Komorebi.Application.Accounts;
using Komorebi.Infrastructure.Accounts;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using Xunit;

namespace Komorebi.Tests.Accounts;

public sealed class AccountSessionTests
{
    private static readonly AccountSettings SampleSettings = new("Test User", "N5", 10, true, true, "cross", true, true);

    private static ServiceProvider BuildServices()
    {
        var services = new ServiceCollection();
        services.AddLogging();
        services.ConfigureHttpJsonOptions(o => o.SerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower);
        services.AddAccountSession(connectionString: null, development: true);
        return services.BuildServiceProvider();
    }

    private static ClaimsPrincipal Principal(string role, bool passwordReady)
    {
        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, "1"),
            new(ClaimTypes.Role, role),
        };
        if (passwordReady)
            claims.Add(new Claim("password_ready", "1"));
        return new ClaimsPrincipal(new ClaimsIdentity(claims, CookieAuthenticationDefaults.AuthenticationScheme));
    }

    [Theory]
    [InlineData("ADMIN", true, true)]
    [InlineData("ADMIN", false, false)]
    [InlineData("LEARNER", true, false)]
    [InlineData("TEACHER", true, false)]
    [InlineData("CONTENT_MANAGER", true, false)]
    public async Task AdminPolicyAllowsOnlyPasswordReadyAdmin(string role, bool passwordReady, bool expected)
    {
        await using var sp = BuildServices();
        var authz = sp.GetRequiredService<IAuthorizationService>();
        var result = await authz.AuthorizeAsync(Principal(role, passwordReady), AccountSession.AdminPolicy);
        Assert.Equal(expected, result.Succeeded);
    }

    [Fact]
    public async Task AccessDeniedHandlerWrites403ForbiddenJson()
    {
        await using var sp = BuildServices();
        var options = sp.GetRequiredService<IOptionsMonitor<CookieAuthenticationOptions>>()
            .Get(CookieAuthenticationDefaults.AuthenticationScheme);

        var http = new DefaultHttpContext { RequestServices = sp };
        http.Response.Body = new MemoryStream();
        var scheme = new AuthenticationScheme(CookieAuthenticationDefaults.AuthenticationScheme, null, typeof(CookieAuthenticationHandler));
        var ctx = new RedirectContext<CookieAuthenticationOptions>(http, scheme, options, new AuthenticationProperties(), "/denied");

        await options.Events.OnRedirectToAccessDenied(ctx);

        Assert.Equal(403, http.Response.StatusCode);
        http.Response.Body.Position = 0;
        using var doc = await JsonDocument.ParseAsync(http.Response.Body);
        Assert.Equal("FORBIDDEN", doc.RootElement.GetProperty("error_code").GetString());
    }

    [Fact]
    public void StampSupportsGoogleAccountsAndRotatesWhenPasswordAdded()
    {
        var googleA = new Account(1, "a@test.com", "LEARNER", true, false, "ACTIVE", null, SampleSettings, "sub-a");
        var googleB = googleA with { GoogleSub = "sub-b" };
        var withPassword = googleA with { PasswordHash = "$2a$11$abcdefghijklmnopqrstuuABCDEFGHIJKLMNOPQRSTUVWXYZ01234" };
        var empty = googleA with { GoogleSub = null };

        Assert.NotEqual(AccountSession.Stamp(empty), AccountSession.Stamp(googleA));
        Assert.NotEqual(AccountSession.Stamp(googleA), AccountSession.Stamp(googleB));
        Assert.NotEqual(AccountSession.Stamp(googleA), AccountSession.Stamp(withPassword));
    }

    [Fact]
    public async Task WritersRegisterInDiAndThrowUnavailableWithoutDataSource()
    {
        await using var sp = BuildServices();
        using var scope = sp.CreateScope();
        var audit = scope.ServiceProvider.GetRequiredService<IAuditLogWriter>();
        var notif = scope.ServiceProvider.GetRequiredService<INotificationWriter>();

        Assert.IsType<PostgresAuditLogWriter>(audit);
        Assert.IsType<PostgresNotificationWriter>(notif);

        await Assert.ThrowsAsync<AccountStoreUnavailableException>(() =>
            audit.WriteAsync(new AuditLogEntry(1, "CREATE_ACCOUNT", AuditTargetKind.User, 2), CancellationToken.None));
        await Assert.ThrowsAsync<AccountStoreUnavailableException>(() =>
            notif.WriteAsync(new NotificationDraft(2, "APPLICATION_APPROVED", "ok"), CancellationToken.None));
    }
}
