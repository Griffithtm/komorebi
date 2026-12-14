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

    private static DictionaryController Controller(ClaimsPrincipal user, string kind = "KANJI") =>
        new(new FakeReader(kind), NullLogger<DictionaryController>.Instance)
        {
            ControllerContext = new ControllerContext { HttpContext = new DefaultHttpContext { User = user } },
        };

    private sealed class FakeReader(string kind) : IPublicDictionaryReader
    {
        public Task<DictionaryPage> SearchAsync(DictionaryFilter filter, CancellationToken cancellationToken) =>
            throw new NotSupportedException();

        public Task<DictionaryDetail?> GetAsync(long id, long? learnerId, CancellationToken cancellationToken) =>
            Task.FromResult<DictionaryDetail?>(new DictionaryDetail(
                new DictionaryItem("1", kind, "学", "N5", null, "học", false, learnerId is null ? null : 0),
                ["học"], null, null, null, null, null, null, null, null, null, null, null, [], []));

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
