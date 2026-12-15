using System.Text.Json;
using System.Threading.RateLimiting;
using Komorebi.Api.Accounts;
using Komorebi.Api.Common;
using Komorebi.Application.Accounts;
using Komorebi.Application.Practice;
using Komorebi.Infrastructure.Practice;
using Komorebi.Infrastructure.Classes;
using Komorebi.Infrastructure.Curriculum;
using Komorebi.Infrastructure.Dictionary;
using Komorebi.Infrastructure.Accounts;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Extensions.FileProviders;
using Npgsql;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers().AddJsonOptions(options =>
    options.JsonSerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower);
builder.Services.ConfigureHttpJsonOptions(options =>
    options.SerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower);
builder.Services.Configure<ApiBehaviorOptions>(options => options.InvalidModelStateResponseFactory = context =>
    new BadRequestObjectResult(new ApiError("INVALID_INPUT", "Dữ liệu yêu cầu không hợp lệ.",
        context.HttpContext.TraceIdentifier)));
var connectionString = builder.Configuration.GetConnectionString("Komorebi");
builder.Services.AddPublicKana(connectionString);
builder.Services.AddAccountSession(connectionString, builder.Environment.IsDevelopment());
builder.Services.AddRateLimiter(options =>
{
    options.OnRejected = (context, _) =>
    {
        var path = context.HttpContext.Request.Path;
        var isLogin = path.StartsWithSegments("/api/v1/auth/session") || path.StartsWithSegments("/api/v1/auth/login");
        return new ValueTask(ApiError.WriteAsync(context.HttpContext, 429,
            isLogin ? "RATE_LIMITED" : "PASSWORD_RESET_RATE_LIMITED",
            "Đã gửi quá nhiều yêu cầu. Hãy thử lại sau một phút."));
    };
    options.AddPolicy("PasswordReset", context => RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString() ?? "", _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = 20,
            Window = TimeSpan.FromMinutes(1),
        }));
    options.AddPolicy("Login", context => RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString() ?? "", _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = 30,
            Window = TimeSpan.FromMinutes(1),
        }));
});
if (!string.IsNullOrWhiteSpace(connectionString))
{
    builder.Services.AddScoped<IPasswordResetStore, PostgresPasswordResetStore>();
    builder.Services.AddScoped<IStudyProgress, PostgresStudyProgress>();
    builder.Services.AddScoped<IKanaQuizStore, PostgresKanaQuizStore>();
    builder.Services.AddScoped<IWritingStore, PostgresWritingStore>();
}
builder.Services.AddClasses(connectionString);
builder.Services.AddCurriculum(connectionString);
builder.Services.AddDictionary(connectionString);

var app = builder.Build();

if (!app.Environment.IsDevelopment())
    app.UseHttpsRedirection();
app.UseExceptionHandler(error => error.Run(context =>
    context.Features.Get<IExceptionHandlerFeature>()?.Error switch
    {
        ApiFailureException failure => ApiError.WriteAsync(context, failure.Status, failure.ErrorCode, failure.Message),
        NpgsqlException { IsTransient: true } or AccountStoreUnavailableException => ApiError.WriteAsync(context, 503,
            "DATABASE_UNAVAILABLE", "Dịch vụ dữ liệu tạm thời không khả dụng."),
        _ => ApiError.WriteAsync(context, 500, "INTERNAL_ERROR", "Không thể xử lý yêu cầu lúc này."),
    }));
app.Use(async (context, next) =>
{
    var request = context.Request;
    if (request.Path.StartsWithSegments("/api/v1") &&
        !HttpMethods.IsGet(request.Method) && !HttpMethods.IsHead(request.Method) && !HttpMethods.IsOptions(request.Method) &&
        (request.Headers["X-Komorebi-Request"] != "1" || request.Headers["Sec-Fetch-Site"] == "cross-site"))
    {
        await ApiError.WriteAsync(context, 400, "INVALID_REQUEST_ORIGIN", "Yêu cầu chưa có thông tin xác nhận nguồn gửi.");
        return;
    }
    await next(context);
});
var avatarRoot = Path.GetFullPath(AccountSession.AvatarRoot(app.Configuration));
Directory.CreateDirectory(avatarRoot);
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new PhysicalFileProvider(avatarRoot),
    RequestPath = "/avatars",
});
app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();
app.MapControllers();

app.Run();

public partial class Program;
