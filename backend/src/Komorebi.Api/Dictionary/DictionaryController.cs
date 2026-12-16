using System.Globalization;
using System.Text;
using Komorebi.Api.Accounts;
using Komorebi.Api.Practice;
using Komorebi.Application.Dictionary;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Komorebi.Api.Dictionary;

[ApiController]
[AllowAnonymous]
[Route("api/v1/dictionary")]
[Produces("application/json")]
public sealed class DictionaryController(IPublicDictionaryReader reader, ILogger<DictionaryController> logger) : ControllerBase
{
    [HttpGet("items")]
    [ProducesResponseType<ApiError>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<DictionaryPage>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiError>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiError>(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> Search(CancellationToken cancellationToken)
    {
        // BR-18: Guest không được gửi bộ lọc cá nhân, kể cả giá trị sai hoặc rỗng.
        if ((Request.Query.ContainsKey("mastery") || Request.Query.ContainsKey("due")) && User.Identity?.IsAuthenticated != true)
            return Unauthorized(Error("AUTHENTICATION_REQUIRED", "Đăng nhập để lọc trạng thái thuộc hoặc mục đến hạn."));
        if (!ReadSingle("q", out var query) || query?.Length > 100 || query?.Any(char.IsControl) == true ||
            !ReadSingle("kind", out var kind) || kind is not (null or "KANJI" or "WORD") ||
            !ReadLevel(out var level) || !ReadSingle("topic_id", out var topicId) ||
            !ReadSingle("without_topic", out var withoutTopic) || withoutTopic is not (null or "true" or "false") ||
            !ReadSingle("verified", out var verified) || verified is not (null or "true" or "false") ||
            !ReadSingle("example_source", out var exampleSource) || exampleSource is not (null or "TATOEBA" or "SELF" or "AI_ASSISTED") ||
            !ReadSingle("radical", out var radical) || radical is { Length: < 1 or > 10 } || radical?.Any(char.IsControl) == true || string.IsNullOrWhiteSpace(radical) && radical is not null ||
            !ReadSingle("stroke_count", out var strokes) || strokes is not null && (!int.TryParse(strokes, NumberStyles.None, CultureInfo.InvariantCulture, out var count) || count is < 1 or > 30) ||
            !ReadSingle("due", out var due) || due is not (null or "true") ||
            !ReadSingle("mastery", out var mastery) || mastery is not (null or "NEW" or "LEARNING" or "MASTERED") ||
            !ReadNumber("limit", 30, 1, 100, out var limit) || !ReadNumber("offset", 0, 0, int.MaxValue, out var offset))
            return InvalidFilter();

        long? topic = null;
        if (topicId is not null)
        {
            if (!ReadId(topicId, out var id)) return InvalidFilter();
            topic = id;
        }

        var search = string.IsNullOrWhiteSpace(query) ? null : query.Trim().Normalize(NormalizationForm.FormKC);
        return await ReadAsync(async () => Ok(await reader.SearchAsync(new DictionaryFilter(search, kind, level,
            topic, limit, offset, LearnerId(), verified is null ? null : verified == "true", exampleSource, withoutTopic == "true", radical, strokes is null ? null : int.Parse(strokes, CultureInfo.InvariantCulture), mastery, due == "true"), cancellationToken)));
    }

    [HttpGet("items/{item_id}")]
    [ProducesResponseType<DictionaryDetail>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiError>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiError>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ApiError>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ApiError>(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> Get([FromRoute(Name = "item_id")] string itemId, CancellationToken cancellationToken)
    {
        if (!ReadId(itemId, out var id)) return InvalidFilter();
        return await ReadAsync(async () =>
        {
            var detail = await reader.GetAsync(id, LearnerId(), cancellationToken);
            if (detail is null) return NotFound(Error("DICTIONARY_ITEM_NOT_FOUND", "Không tìm thấy mục từ."));
            // BR-11: Guest chỉ xem chi tiết kana và kanji; chi tiết từ vựng cần đăng nhập.
            if (detail.Item.Kind == "WORD" && User.Identity?.IsAuthenticated != true)
                return Unauthorized(Error("AUTHENTICATION_REQUIRED", "Đăng nhập để xem chi tiết từ vựng."));
            return Ok(detail);
        });
    }

    [HttpGet("topics")]
    [ProducesResponseType<DictionaryTopicList>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiError>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiError>(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> ListTopics(CancellationToken cancellationToken)
    {
        if (!ReadLevel(out var level)) return InvalidFilter();
        return await ReadAsync(async () =>
        {
            var topics = await reader.ListTopicsAsync(level, LearnerId(), cancellationToken);
            // Gợi ý học tiếp: chủ đề đầu tiên theo thứ tự (N5 trước N4) còn chưa thuộc hết; bỏ qua chủ đề rỗng.
            var suggested = topics.FirstOrDefault(topic => topic.ItemCount > 0 && topic.MasteredPercent < 100);
            return Ok(new DictionaryTopicList(topics, suggested?.Id));
        });
    }

    // BR-18: chỉ trả tiến độ của người đang đăng nhập; AllowAnonymous trên controller nên kiểm tại action.
    [HttpGet("progress")]
    [ProducesResponseType<DictionaryProgressList>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiError>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ApiError>(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> Progress(CancellationToken cancellationToken)
    {
        if (User.Identity?.IsAuthenticated != true)
            return Unauthorized(Error("AUTHENTICATION_REQUIRED", "Đăng nhập để xem tiến độ."));
        Response.Headers.CacheControl = "no-store";
        return await ReadAsync(async () => Ok(new DictionaryProgressList(await reader.ProgressAsync(AccountSession.UserId(User), cancellationToken))));
    }

    // Người học đang đăng nhập (cùng vai trò với chính sách LearnerAccess); Guest và nhân viên không có mức thuộc.
    private long? LearnerId() =>
        User.IsInRole("LEARNER") || User.IsInRole("TEACHER") ? AccountSession.UserId(User) : null;

    private bool ReadSingle(string name, out string? value)
    {
        var values = Request.Query[name];
        value = values.Count == 1 ? values[0] : null;
        return values.Count <= 1;
    }

    private bool ReadLevel(out string? level) => ReadSingle("level", out level) && level is null or "N5" or "N4";

    private bool ReadNumber(string name, int defaultValue, int min, int max, out int number)
    {
        number = defaultValue;
        return ReadSingle(name, out var value) && (value is null ||
            (int.TryParse(value, NumberStyles.None, CultureInfo.InvariantCulture, out number) && number >= min && number <= max));
    }

    private static bool ReadId(string value, out long id) =>
        long.TryParse(value, NumberStyles.None, CultureInfo.InvariantCulture, out id) && id > 0 && !value.StartsWith('0');

    private BadRequestObjectResult InvalidFilter() => BadRequest(Error("INVALID_DICTIONARY_FILTER", "Mã mục từ hoặc bộ lọc không hợp lệ."));

    private ApiError Error(string code, string message) => new(code, message, HttpContext.TraceIdentifier);

    private async Task<IActionResult> ReadAsync(Func<Task<IActionResult>> operation)
    {
        try
        {
            return await operation();
        }
        catch (DictionaryUnavailableException exception)
        {
            logger.LogWarning("Không đọc được từ điển ({ErrorType}). Request ID: {RequestId}",
                exception.InnerException?.GetType().Name ?? "MissingConfiguration", HttpContext.TraceIdentifier);
            return StatusCode(StatusCodes.Status503ServiceUnavailable,
                Error("DICTIONARY_UNAVAILABLE", "Chưa thể tải dữ liệu từ điển. Vui lòng thử lại sau."));
        }
    }
}

public sealed record DictionaryProgressList(IReadOnlyList<DictionaryLevelProgress> Items);
public sealed record DictionaryTopicList(IReadOnlyList<DictionaryTopic> Items, string? SuggestedTopicId = null);
