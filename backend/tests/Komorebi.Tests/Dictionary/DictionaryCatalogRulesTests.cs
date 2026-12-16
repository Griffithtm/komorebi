using System.Security.Claims;
using Komorebi.Api.Dictionary;
using Komorebi.Application.Dictionary;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;

namespace Komorebi.Tests.Dictionary;

// Hai luật nằm ở DictionaryController (không ở CSDL): Guest không xem chi tiết từ vựng (BR-11, R-03),
// và chủ đề gợi ý là chủ đề đầu tiên có mục và chưa thuộc hết (R-04). Dữ liệu lấy từ một bộ đọc giả.
public sealed class DictionaryCatalogRulesTests
{
    private static readonly ClaimsPrincipal Guest = new(new ClaimsIdentity());
    private static readonly ClaimsPrincipal Learner = new(new ClaimsIdentity(
        [new Claim(ClaimTypes.NameIdentifier, "7"), new Claim(ClaimTypes.Role, "LEARNER")], "test"));

    [Theory]
    [InlineData("KANJI", false, 200)]
    [InlineData("WORD", false, 401)]   // Guest mở chi tiết từ vựng
    [InlineData("WORD", true, 200)]
    public async Task OnlySignedInUsersSeeWordDetail(string kind, bool signedIn, int status)
    {
        var result = await Controller(signedIn ? Learner : Guest, kind).Get("1", default);
        Assert.Equal(status, Assert.IsAssignableFrom<ObjectResult>(result).StatusCode ?? 200);
    }

    [Fact]
    public async Task SuggestsFirstUnfinishedTopicForLearnerOnly()
    {
        DictionaryTopicList Topics(IActionResult result) => Assert.IsType<DictionaryTopicList>(Assert.IsType<OkObjectResult>(result).Value);

        // Bộ đọc giả: chủ đề 1 rỗng, 2 đã thuộc hết, 3 thuộc 40%, 4 chưa học.
        Assert.Equal("3", Topics(await Controller(Learner).ListTopics(default)).SuggestedTopicId);
        Assert.Null(Topics(await Controller(Guest).ListTopics(default)).SuggestedTopicId);
    }

    // BR-20: bộ lọc sai phải bị chặn trước khi truy vấn CSDL.
    [Theory]
    [InlineData("?without_topic=unknown")]
    [InlineData("?without_topic=")]
    [InlineData("?without_topic=1")]
    [InlineData("?without_topic=True")]
    [InlineData("?without_topic=true&without_topic=false")]
    [InlineData("?verified=unknown")]
    [InlineData("?verified=")]
    [InlineData("?verified=1")]
    [InlineData("?verified=true&verified=false")]
    [InlineData("?example_source=UNKNOWN")]
    [InlineData("?example_source=")]
    [InlineData("?example_source=AI_ASSISTED&example_source=SELF")]
    public async Task RejectsUnknownOrRepeatedEditorialFilters(string query)
    {
        var controller = Controller(Guest);
        controller.Request.QueryString = new QueryString(query);
        Assert.Equal(400, Assert.IsType<BadRequestObjectResult>(await controller.Search(default)).StatusCode);
    }

    // BR-20: phân biệt false với bộ lọc không gửi và chuyển đúng nguồn ví dụ xuống store.
    [Theory]
    [InlineData("false", false)]
    [InlineData("true", true)]
    public async Task PassesEditorialFiltersToReader(string value, bool expected)
    {
        var reader = new FakeReader("WORD");
        var controller = new DictionaryController(reader, NullLogger<DictionaryController>.Instance) {
            ControllerContext = new ControllerContext { HttpContext = new DefaultHttpContext() }
        };
        controller.Request.QueryString = new QueryString("?verified=" + value + "&without_topic=" + value + "&example_source=AI_ASSISTED&kind=WORD&level=N4");
        Assert.IsType<OkObjectResult>(await controller.Search(default));
        Assert.Equal(expected, reader.LastFilter!.Verified);
        Assert.Equal(expected, reader.LastFilter.WithoutTopic);
        Assert.Equal("AI_ASSISTED", reader.LastFilter.ExampleSource);
        Assert.Equal(("WORD", "N4"), (reader.LastFilter.Kind, reader.LastFilter.Level));
    }

    // BR-18: Guest bị chặn trước truy vấn, kể cả tham số không hợp lệ.
    [Theory]
    [InlineData("?due=true")]
    [InlineData("?due=false")]
    [InlineData("?due=")]
    [InlineData("?due=BAD")]
    [InlineData("?mastery=NEW")]
    [InlineData("?mastery=")]
    [InlineData("?mastery=BAD")]
    public async Task GuestCannotFilterMastery(string query)
    {
        var controller = Controller(Guest);
        controller.Request.QueryString = new QueryString(query);
        Assert.IsType<UnauthorizedObjectResult>(await controller.Search(default));
    }

    // BR-12, BR-18: các biên và giá trị enum được kiểm trước khi vào CSDL.
    [Theory]
    [InlineData("?due=false")]
    [InlineData("?due=1")]
    [InlineData("?due=True")]
    [InlineData("?due=")]
    [InlineData("?due=true&due=true")]
    [InlineData("?stroke_count=0")]
    [InlineData("?stroke_count=31")]
    [InlineData("?stroke_count=1.5")]
    [InlineData("?stroke_count=")]
    [InlineData("?stroke_count=1&stroke_count=2")]
    [InlineData("?radical=")]
    [InlineData("?radical=12345678901")]
    [InlineData("?radical=%0A")]
    [InlineData("?radical=日&radical=月")]
    [InlineData("?mastery=BAD")]
    [InlineData("?mastery=")]
    [InlineData("?mastery=NEW&mastery=LEARNING")]
    public async Task RejectsInvalidLearningFilters(string query)
    {
        var controller = Controller(Learner);
        controller.Request.QueryString = new QueryString(query);
        Assert.IsType<BadRequestObjectResult>(await controller.Search(default));
    }

    // BR-12, BR-18: chuyển đúng giá trị hai đầu khoảng số nét và bộ thủ nguyên vẹn.
    [Theory]
    [InlineData(1, "NEW")]
    [InlineData(30, "MASTERED")]
    public async Task PassesLearningFiltersToReader(int strokes, string mastery)
    {
        var reader = new FakeReader("KANJI");
        var controller = new DictionaryController(reader, NullLogger<DictionaryController>.Instance) {
            ControllerContext = new ControllerContext { HttpContext = new DefaultHttpContext { User = Learner } }
        };
        controller.Request.QueryString = new QueryString("?radical=木&stroke_count=" + strokes + "&mastery=" + mastery + "&due=true");
        Assert.IsType<OkObjectResult>(await controller.Search(default));
        Assert.True(reader.LastFilter!.Due);
        Assert.Equal(("木", (int?)strokes, mastery, (long?)7), (reader.LastFilter!.Radical, reader.LastFilter.StrokeCount, reader.LastFilter.Mastery, reader.LastFilter.LearnerId));
    }

    // BR-18: tiến độ là dữ liệu cá nhân, không truy vấn trước khi Guest đăng nhập.
    [Fact]
    public async Task GuestCannotReadProgress()
    {
        Assert.IsType<UnauthorizedObjectResult>(await Controller(Guest).Progress(default));
        var reader = new FakeReader("WORD");
        var controller = new DictionaryController(reader, NullLogger<DictionaryController>.Instance) {
            ControllerContext = new ControllerContext { HttpContext = new DefaultHttpContext { User = Learner } }
        };
        var result = Assert.IsType<DictionaryProgressList>(Assert.IsType<OkObjectResult>(await controller.Progress(default)).Value);
        Assert.Equal((long?)7, reader.LastProgressLearnerId);
        Assert.Equal(new[] { "N5", "N4" }, result.Items.Select(item => item.Level));
        Assert.All(result.Items, item => Assert.Equal((0, 0, 0), (item.ItemCount, item.MasteredCount, item.Percent)));
    }

    private static DictionaryController Controller(ClaimsPrincipal user, string kind = "KANJI") =>
        new(new FakeReader(kind), NullLogger<DictionaryController>.Instance)
        {
            ControllerContext = new ControllerContext { HttpContext = new DefaultHttpContext { User = user } },
        };

    private sealed class FakeReader(string kind) : IPublicDictionaryReader
    {
        public long? LastProgressLearnerId { get; private set; }
        public Task<IReadOnlyList<DictionaryLevelProgress>> ProgressAsync(long learnerId, CancellationToken cancellationToken)
        {
            LastProgressLearnerId = learnerId;
            return Task.FromResult<IReadOnlyList<DictionaryLevelProgress>>([new DictionaryLevelProgress("N5", 0, 0, 0), new DictionaryLevelProgress("N4", 0, 0, 0)]);
        }
        public DictionaryFilter? LastFilter { get; private set; }

        public Task<DictionaryPage> SearchAsync(DictionaryFilter filter, CancellationToken cancellationToken)
        {
            LastFilter = filter;
            return Task.FromResult(new DictionaryPage([], false));
        }

        public Task<DictionaryDetail?> GetAsync(long id, long? learnerId, CancellationToken cancellationToken) =>
            Task.FromResult<DictionaryDetail?>(new DictionaryDetail(
                new DictionaryItem("1", kind, "学", "N5", null, "học", false, learnerId is null ? null : 0),
                ["học"], null, null, null, null, null, null, null, null, null, null, null, [], [], []));

        public Task<IReadOnlyList<DictionaryTopic>> ListTopicsAsync(string? level, long? learnerId, CancellationToken cancellationToken)
        {
            int? Percent(int value) => learnerId is null ? null : value;   // Guest không có % như CSDL thật
            return Task.FromResult<IReadOnlyList<DictionaryTopic>>(
            [
                new("1", "Rỗng", "N5", 1, 0, Percent(0)),
                new("2", "Đã thuộc", "N5", 2, 3, Percent(100)),
                new("3", "Đang học", "N5", 3, 5, Percent(40)),
                new("4", "Chưa học", "N4", 1, 4, Percent(0)),
            ]);
        }
    }
}
