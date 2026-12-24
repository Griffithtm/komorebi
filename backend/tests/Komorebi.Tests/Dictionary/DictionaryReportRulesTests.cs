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
    [InlineData("123")]
    [InlineData("học; đọc")]   // nghĩa sửa là một nghĩa, dấu ; sẽ bị tách thành hai ở màn biên tập
    public async Task CorrectedMeaningFollowsDictionaryRules(string meaning)
    {
        var handle = () => Controller("CONTENT_MANAGER", new FakeReports("KANJI")).Review("1", new HandleDictionaryReportRequest("RESOLVED", "ghi chú", meaning), default);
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

    // BR-21: tạo và sửa phải nhận cùng tập mô tả và cùng cách trim.
    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("x\u0001y")]
    public async Task CreateAndEditRejectTheSameInvalidDescriptions(string? description)
    {
        var controller = Controller("LEARNER", new FakeReports("WORD"));
        Assert.Equal(400, (await Assert.ThrowsAsync<ApiFailureException>(() => controller.Submit(new SubmitDictionaryReportRequest("1", null, null, description), default))).Status);
        Assert.Equal(400, (await Assert.ThrowsAsync<ApiFailureException>(() => controller.EditDescription("1", new EditDictionaryReportRequest(description), default))).Status);
    }

    // BR-21: hai biên độ dài dùng chung quy tắc ở ranh giới HTTP.
    [Theory]
    [InlineData(1, true)]
    [InlineData(1000, true)]
    [InlineData(1001, false)]
    public async Task CreateAndEditShareDescriptionLengthBounds(int length, bool valid)
    {
        var reports = new FakeReports("WORD");
        var controller = Controller("LEARNER", reports);
        var description = "  " + new string('a', length) + "  ";
        if (valid)
        {
            await controller.Submit(new SubmitDictionaryReportRequest("1", null, null, description), default);
            Assert.Equal(description.Trim(), reports.Description);
            await controller.EditDescription("1", new EditDictionaryReportRequest(description), default);
            Assert.Equal(description.Trim(), reports.Description);
            Assert.Equal((long?)7, reports.Owner);
            Assert.IsType<NoContentResult>(await controller.Withdraw("1", default));
        }
        else
        {
            Assert.Equal(400, (await Assert.ThrowsAsync<ApiFailureException>(() => controller.Submit(new SubmitDictionaryReportRequest("1", null, null, description), default))).Status);
            Assert.Equal(400, (await Assert.ThrowsAsync<ApiFailureException>(() => controller.EditDescription("1", new EditDictionaryReportRequest(description), default))).Status);
        }
    }

    // BR-21: người gửi không có ALL; giá trị lạ, rỗng hoặc lặp bị chặn trước store.
    [Theory]
    [InlineData("?status=ALL")]
    [InlineData("?status=BAD")]
    [InlineData("?status=")]
    [InlineData("?status=OPEN&status=RESOLVED")]
    public async Task MineRejectsInvalidStatus(string query)
    {
        var controller = Controller("LEARNER", new FakeReports("WORD"));
        controller.Request.QueryString = new QueryString(query);
        Assert.Equal(400, (await Assert.ThrowsAsync<ApiFailureException>(() => controller.Mine(default))).Status);
    }

    // BR-21: mã không hợp lệ bị chặn trước khi gọi store.
    [Theory]
    [InlineData("0")]
    [InlineData("01")]
    [InlineData("abc")]
    public async Task OwnReportActionsRejectInvalidIds(string id)
    {
        var controller = Controller("LEARNER", new FakeReports("WORD"));
        Assert.Equal(400, (await Assert.ThrowsAsync<ApiFailureException>(() => controller.EditDescription(id, new EditDictionaryReportRequest("sửa"), default))).Status);
        Assert.Equal(400, (await Assert.ThrowsAsync<ApiFailureException>(() => controller.Withdraw(id, default))).Status);
    }

    // BR-21: đủ metadata 401/403 và chính sách người học cho hai thao tác của người gửi.
    [Fact]
    public void OwnReportActionsRequireLearnerAccess()
    {
        foreach (var name in new[] { nameof(DictionaryReportsController.EditDescription), nameof(DictionaryReportsController.Withdraw) })
        {
            var action = typeof(DictionaryReportsController).GetMethod(name)!;
            var rules = action.GetCustomAttributes(typeof(Microsoft.AspNetCore.Authorization.AuthorizeAttribute), true)
                .Cast<Microsoft.AspNetCore.Authorization.AuthorizeAttribute>();
            Assert.Contains(rules, rule => rule.Policy == Komorebi.Api.Accounts.AccountSession.LearnerPolicy);
            var statuses = action.GetCustomAttributes(typeof(ProducesResponseTypeAttribute), true).Cast<ProducesResponseTypeAttribute>().Select(value => value.StatusCode);
            Assert.Contains(401, statuses);
            Assert.Contains(403, statuses);
            Assert.Contains(409, statuses);
        }
    }

    // BR-21: một mã nội dung tối đa và mọi giá trị lọc phải nằm trong hợp đồng.
    [Theory]
    [InlineData("?item_id=1&question_id=2")]
    [InlineData("?item_id=1&exam_id=2")]
    [InlineData("?question_id=1&exam_id=2")]
    [InlineData("?item_id=1&question_id=2&exam_id=3")]
    [InlineData("?item_id=0")]
    [InlineData("?question_id=abc")]
    [InlineData("?exam_id=01")]
    [InlineData("?item_id=9223372036854775808")]
    [InlineData("?item_id=")]
    [InlineData("?question_id=")]
    [InlineData("?exam_id=")]
    [InlineData("?item_id=1&item_id=2")]
    [InlineData("?kind=BAD")]
    [InlineData("?kind=")]
    [InlineData("?kind=WORD&kind=KANJI")]
    [InlineData("?status=BAD")]
    [InlineData("?status=")]
    [InlineData("?status=ALL&status=OPEN")]
    public async Task ReviewRejectsInvalidOrMultipleTargetFilters(string query)
    {
        var controller = Controller("CONTENT_MANAGER", new FakeReports("WORD"));
        controller.Request.QueryString = new QueryString(query);
        var failure = await Assert.ThrowsAsync<ApiFailureException>(() => controller.ReviewQueue(default));
        Assert.Equal((400, "INVALID_REPORT_REVIEW_INPUT"), (failure.Status, failure.ErrorCode));
    }

    // BR-21: ALL không thay đổi tập loại được phép; ba loại mã đi đúng cột SQL.
    [Theory]
    [InlineData("CONTENT_MANAGER", "WORD", "item_id")]
    [InlineData("ADMIN", "GRAMMAR", "item_id")]
    [InlineData("ADMIN", "QUESTION", "question_id")]
    [InlineData("ADMIN", "EXAM", "exam_id")]
    public async Task ReviewPassesFiltersWithoutExpandingRole(string role, string kind, string target)
    {
        var reports = new FakeReports(kind);
        var controller = Controller(role, reports);
        controller.Request.QueryString = new QueryString("?status=ALL&kind=" + kind + "&" + target + "=9007199254740993");
        await controller.ReviewQueue(default);
        var filter = reports.Filter!;
        Assert.Equal((kind, "ALL"), (filter.Kind, filter.Status));
        Assert.Equal(target == "item_id" ? 9007199254740993L : (long?)null, filter.ItemId);
        Assert.Equal(target == "question_id" ? 9007199254740993L : (long?)null, filter.QuestionId);
        Assert.Equal(target == "exam_id" ? 9007199254740993L : (long?)null, filter.ExamId);
        Assert.Equal(role == "ADMIN" ? new[] { "GRAMMAR", "QUESTION", "EXAM" } : new[] { "KANJI", "WORD" }, reports.Kinds);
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
        public DictionaryReportFilter? Filter { get; private set; }
        public IReadOnlyList<string>? Kinds { get; private set; }
        public string? CorrectedMeaning { get; private set; }
        public (long?, long?, long?) Target { get; private set; }

        private DictionaryReport Report() => new("1", "9", kind, "学", "Sai", "OPEN", DateTime.UtcNow, null);

        public Task<IReadOnlyList<DictionaryReport>> ListMineAsync(long reporterId, CancellationToken cancellationToken, string? status = null)
        {
            Status = status;
            Owner = reporterId;
            return Task.FromResult<IReadOnlyList<DictionaryReport>>([Report()]);
        }
        public string? Status { get; private set; }
        public long? Owner { get; private set; }
        public string? Description { get; private set; }
        public Task<DictionaryReport?> EditDescriptionAsync(long id, long reporterId, string description, CancellationToken cancellationToken)
        {
            Owner = reporterId;
            Description = description;
            return Task.FromResult<DictionaryReport?>(Report() with { Description = description });
        }
        public Task<bool> WithdrawAsync(long id, long reporterId, CancellationToken cancellationToken)
        {
            Owner = reporterId;
            return Task.FromResult(true);
        }

        public Task<DictionaryReport?> SubmitAsync(long reporterId, long? itemId, long? questionId, long? examId, string description,
            CancellationToken cancellationToken)
        {
            Target = (itemId, questionId, examId);
            Description = description;
            return Task.FromResult<DictionaryReport?>(Report());
        }

        public Task<IReadOnlyList<DictionaryReport>> ListForReviewAsync(IReadOnlyList<string> kinds, CancellationToken cancellationToken, DictionaryReportFilter? filter = null)
        {
            Kinds = kinds;
            Filter = filter;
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
