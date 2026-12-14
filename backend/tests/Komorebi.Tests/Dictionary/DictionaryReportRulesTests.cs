using System.Security.Claims;
using Komorebi.Api.Common;
using Komorebi.Api.Dictionary;
using Komorebi.Application.Dictionary;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;

namespace Komorebi.Tests.Dictionary;

// Luật ở DictionaryReportsController (R-05, R-06): gửi đúng một nội dung; Content Manager xử lý kanji và từ,
// Admin xử lý ngữ pháp, câu hỏi, đề; nghĩa sửa là tùy chọn và chỉ dùng khi Content Manager chọn RESOLVED.
public sealed class DictionaryReportRulesTests
{
    [Theory]
    [InlineData("CONTENT_MANAGER", "KANJI", true)]
    [InlineData("CONTENT_MANAGER", "QUESTION", false)]
    [InlineData("ADMIN", "QUESTION", true)]
    [InlineData("ADMIN", "WORD", false)]
    public async Task EachRoleOpensOnlyItsOwnReports(string role, string kind, bool allowed)
    {
        var review = () => Controller(role, new FakeReports(kind)).ReviewDetail("1", default);
        if (allowed) Assert.IsType<OkObjectResult>(await review());
        else Assert.Equal(403, (await Assert.ThrowsAsync<ApiFailureException>(review)).Status);
    }

    [Fact]
    public async Task QueueAndHandlingUseTheKindsOfTheRole()
    {
        var reports = new FakeReports("EXAM");
        await Controller("ADMIN", reports).ReviewQueue(default);
        Assert.Equal(["GRAMMAR", "QUESTION", "EXAM"], reports.Kinds);

        await Controller("CONTENT_MANAGER", reports).Review("1", new HandleDictionaryReportRequest("RESOLVED", "Đã sửa cách đọc", "  "), default);
        Assert.Equal(["KANJI", "WORD"], reports.Kinds);
        Assert.Null(reports.CorrectedMeaning);   // RESOLVED không cần nghĩa sửa; chuỗi trắng coi như không gửi
    }

    [Theory]
    [InlineData("ADMIN", "RESOLVED", "nghĩa mới")]            // Admin không sửa nghĩa
    [InlineData("CONTENT_MANAGER", "DISMISSED", "nghĩa mới")] // bác bỏ thì không sửa gì
    public async Task CorrectedMeaningOnlyWhenContentManagerResolves(string role, string status, string meaning)
    {
        var handle = () => Controller(role, new FakeReports("KANJI")).Review("1", new HandleDictionaryReportRequest(status, "ghi chú", meaning), default);
        Assert.Equal("INVALID_REPORT_REVIEW_INPUT", (await Assert.ThrowsAsync<ApiFailureException>(handle)).ErrorCode);
    }

    [Theory]
    [InlineData(null, null, null)]   // không chọn nội dung nào
    [InlineData("1", "2", null)]     // chọn hai nội dung
    [InlineData(null, "abc", null)]  // mã không hợp lệ
    public async Task SubmitNeedsExactlyOneValidTarget(string? itemId, string? questionId, string? examId)
    {
        var submit = () => Controller("LEARNER", new FakeReports("KANJI"))
            .Submit(new SubmitDictionaryReportRequest(itemId, questionId, examId, "Sai đáp án"), default);
        Assert.Equal("INVALID_REPORT_INPUT", (await Assert.ThrowsAsync<ApiFailureException>(submit)).ErrorCode);
    }

    [Fact]
    public async Task SubmitSendsTheChosenTargetToTheStore()
    {
        var reports = new FakeReports("QUESTION");
        await Controller("LEARNER", reports).Submit(new SubmitDictionaryReportRequest(null, "5", null, "Sai đáp án"), default);
        Assert.Equal((null, 5L, null), reports.Target);
    }

    private static DictionaryReportsController Controller(string role, IDictionaryReports reports) =>
        new(reports, NullLogger<DictionaryReportsController>.Instance)
        {
            ControllerContext = new ControllerContext
            {
                HttpContext = new DefaultHttpContext
                {
                    User = new ClaimsPrincipal(new ClaimsIdentity(
                        [new Claim(ClaimTypes.NameIdentifier, "7"), new Claim(ClaimTypes.Role, role)], "test")),
                },
            },
        };

    // Bộ lưu giả: mọi báo lỗi có loại nội dung `kind`, và ghi lại tham số của lần gọi cuối để test kiểm.
    private sealed class FakeReports(string kind) : IDictionaryReports
    {
        public IReadOnlyList<string>? Kinds { get; private set; }
        public string? CorrectedMeaning { get; private set; }
        public (long?, long?, long?) Target { get; private set; }

        private DictionaryReport Report() => new("1", "9", kind, "学", "Sai", "OPEN", DateTime.UtcNow, null);

        public Task<IReadOnlyList<DictionaryReport>> ListMineAsync(long reporterId, CancellationToken cancellationToken) =>
            throw new NotSupportedException();

        public Task<DictionaryReport?> SubmitAsync(long reporterId, long? itemId, long? questionId, long? examId, string description,
            CancellationToken cancellationToken)
        {
            Target = (itemId, questionId, examId);
            return Task.FromResult<DictionaryReport?>(Report());
        }

        public Task<IReadOnlyList<DictionaryReport>> ListOpenAsync(IReadOnlyList<string> kinds, CancellationToken cancellationToken)
        {
            Kinds = kinds;
            return Task.FromResult<IReadOnlyList<DictionaryReport>>([Report()]);
        }

        public Task<DictionaryReport?> GetForReviewAsync(long id, CancellationToken cancellationToken) =>
            Task.FromResult<DictionaryReport?>(Report());

        public Task<DictionaryReport?> HandleAsync(long id, IReadOnlyList<string> kinds, long staffId, string status, string note,
            string? correctedMeaning, CancellationToken cancellationToken)
        {
            (Kinds, CorrectedMeaning) = (kinds, correctedMeaning);
            return Task.FromResult<DictionaryReport?>(Report() with { Status = status, HandlerNote = note });
        }
    }
}
