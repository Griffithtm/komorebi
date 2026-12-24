using System.Globalization;
using System.Text.Json;
using Komorebi.Api.Accounts;
using Komorebi.Api.Common;
using Komorebi.Application.Dictionary;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Komorebi.Api.Dictionary;

/// <summary>
/// Content Manager quản lý nội dung từ điển (spec 010, hợp đồng docs/api/bf03-content-admin.openapi.yaml).
/// Chưa đăng nhập → 401; đăng nhập nhưng không phải Content Manager → 403 (R-17).
/// </summary>
[ApiController]
[Authorize(Policy = AccountSession.ActivePolicy)]
[Authorize(Roles = "CONTENT_MANAGER")]
[Route("api/v1/dictionary/manage")]
[Produces("application/json")]
public sealed class DictionaryManageController(IDictionaryImport import, IDictionaryEditor editor, IPublicDictionaryReader reader,
    ILogger<DictionaryManageController> logger) : ControllerBase
{
    /// <summary>Nhập kanji và từ từ file CSV hoặc JSON (FR-206, R-07 đến R-10).</summary>
    [HttpPost("imports")]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(DictionaryImportFile.MaxBytes + 64 * 1024)]   // chừa chỗ cho phần đầu multipart
    [ProducesResponseType<DictionaryImportReport>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiError>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiError>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ApiError>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiError>(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> Import(IFormFile? file, [FromQuery] bool dry_run, CancellationToken cancellationToken)
    {
        if (file is null || file.Length == 0) throw InvalidFile("Chọn một file CSV hoặc JSON.");
        if (file.Length > DictionaryImportFile.MaxBytes) throw InvalidFile("File lớn hơn 2 MB.");

        DictionaryImportParse parsed;
        try
        {
            await using var stream = file.OpenReadStream();
            parsed = DictionaryImportFile.Parse(stream, file.FileName);
        }
        catch (InvalidImportFileException exception)
        {
            throw InvalidFile(exception.Message);
        }

        return await WithStore(async () => Ok(dry_run
            ? await import.DryRunAsync(parsed, AccountSession.UserId(User), cancellationToken)
            : await import.ImportAsync(parsed, AccountSession.UserId(User), cancellationToken)));
    }

    // BR-19: xem các lần nhập từ lịch sử thay đổi.
    [HttpGet("imports")]
    [ProducesResponseType<ApiError>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ApiError>(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> ImportHistory(CancellationToken cancellationToken) =>
        await WithStore(async () => Ok(new DictionaryImportSummaryList(await import.ListImportsAsync(cancellationToken))));

    // BR-19: mở chi tiết bằng thời điểm chính xác của lần nhập.
    [HttpGet("imports/changes")]
    [ProducesResponseType<ApiError>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ApiError>(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> ImportChanges([FromQuery] DateTimeOffset? at, CancellationToken cancellationToken)
    {
        if (at is null) throw InvalidEdit("at là bắt buộc.");
        return await WithStore(async () => Ok(new DictionaryImportChangeList(at.Value, await import.ListImportChangesAsync(at.Value, cancellationToken))));
    }

    // BR-19: tải CSV tương thích với tệp nhập.
    [HttpGet("exports")]
    [ProducesResponseType<ApiError>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ApiError>(StatusCodes.Status403Forbidden)]
    [Produces("text/csv")]
    public async Task<IActionResult> Export([FromQuery] string? level, [FromQuery] long? topic_id, CancellationToken cancellationToken)
    {
        var selectedLevel = Level(level);
        return await WithStore(async () =>
            File(System.Text.Encoding.UTF8.GetBytes(await import.ExportCsvAsync(selectedLevel, topic_id, cancellationToken)), "text/csv; charset=utf-8", "dictionary.csv"));
    }

    // BR-19, BR-20: tạo tay kiểm như tệp nhập, trả ngay mục mới để tiếp tục biên tập.
    [HttpPost("items")]
    [ProducesResponseType<DictionaryDetail>(StatusCodes.Status201Created)]
    [ProducesResponseType<ApiError>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiError>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ApiError>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiError>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ApiError>(StatusCodes.Status409Conflict)]
    [ProducesResponseType<ApiError>(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> CreateItem([FromBody] JsonElement body, CancellationToken cancellationToken) =>
        await WithStore(async () =>
        {
            var row = DictionaryImportFile.ParseNewItem(body);
            var id = await editor.CreateItemAsync(row, AccountSession.UserId(User), cancellationToken);
            return StatusCode(StatusCodes.Status201Created, await reader.GetAsync(id, null, cancellationToken));
        });

    // BR-20: xác nhận một nhóm hữu hạn và trả số mục thật sự thay đổi.
    [HttpPost("items/verify")]
    [ProducesResponseType<DictionaryVerificationResult>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiError>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiError>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ApiError>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiError>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ApiError>(StatusCodes.Status409Conflict)]
    [ProducesResponseType<ApiError>(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> VerifyItems([FromBody] VerifyItemsRequest? request, CancellationToken cancellationToken)
    {
        var ids = Ids(request?.ItemIds, "item_ids", 100);
        return await WithStore(async () => Ok(new DictionaryVerificationResult(
            await editor.VerifyItemsAsync(ids, AccountSession.UserId(User), cancellationToken) ?? throw ItemNotFound())));
    }

    /// <summary>Sửa một kanji hoặc từ, có hiệu lực ngay (FR-207, R-11, R-12). Trả mục sau khi sửa, cùng dạng GET /dictionary/items/{id}.</summary>
    [HttpPatch("items/{item_id}")]
    [Consumes("application/json")]
    [ProducesResponseType<DictionaryDetail>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiError>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiError>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ApiError>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiError>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ApiError>(StatusCodes.Status409Conflict)]
    [ProducesResponseType<ApiError>(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> Update([FromRoute(Name = "item_id")] string itemId, [FromBody] JsonElement body,
        CancellationToken cancellationToken)
    {
        if (!TryReadId(itemId, out var id)) throw ItemNotFound();
        DictionaryItemEdit edit;
        try
        {
            edit = DictionaryItemEdit.Parse(body);
        }
        catch (InvalidDictionaryEditException exception)
        {
            throw InvalidEdit(exception.Message);
        }

        return await WithStore(async () =>
        {
            if (!await editor.UpdateAsync(id, edit, AccountSession.UserId(User), cancellationToken)) throw ItemNotFound();
            return Ok(await reader.GetAsync(id, null, cancellationToken));
        });
    }

    // BR-20: hoàn tác chỉ nhận lịch sử của đúng mục và trả chi tiết sau khi lưu.
    [HttpPost("items/{item_id}/changes/{change_id}/revert")]
    [ProducesResponseType<DictionaryDetail>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiError>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiError>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ApiError>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiError>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ApiError>(StatusCodes.Status409Conflict)]
    [ProducesResponseType<ApiError>(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> Revert([FromRoute(Name = "item_id")] string itemId, [FromRoute(Name = "change_id")] string changeId,
        CancellationToken cancellationToken)
    {
        if (!TryReadId(itemId, out var id) || !TryReadId(changeId, out var change)) throw ItemNotFound();
        return await WithStore(async () =>
        {
            if (!await editor.RevertAsync(id, change, AccountSession.UserId(User), cancellationToken)) throw ItemNotFound();
            return Ok(await reader.GetAsync(id, null, cancellationToken));
        });
    }

    /// <summary>Lịch sử sửa một mục, mới nhất trước (R-13).</summary>
    [HttpGet("items/{item_id}/changes")]
    [ProducesResponseType<ApiError>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<DictionaryChangeList>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiError>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ApiError>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiError>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ApiError>(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> Changes([FromRoute(Name = "item_id")] string itemId, CancellationToken cancellationToken,
        [FromQuery] string? source = null, [FromQuery] string? field = null)
    {
        if (!TryReadId(itemId, out var id)) throw ItemNotFound();
        var sources = Request.Query["source"];
        var fields = Request.Query["field"];
        if (sources.Count > 1 || fields.Count > 1) throw InvalidEdit("Mỗi bộ lọc lịch sử chỉ nhận một giá trị.");
        if (sources.Count == 1) source = sources[0];
        if (fields.Count == 1) field = fields[0];
        if (source is not (null or "IMPORT" or "MANUAL") || (field is not null && !DictionaryItemEdit.ChangeFields.Contains(field)))
            throw InvalidEdit("Nguồn hoặc trường lịch sử không hợp lệ.");
        Response.Headers.CacheControl = "no-store";
        return await WithStore(async () =>
            Ok(new DictionaryChangeList(await editor.ListChangesAsync(id, cancellationToken, source, field) ?? throw ItemNotFound())));
    }

    /// <summary>Tạo chủ đề ở cuối thứ tự của cấp (FR-210, R-14).</summary>
    [HttpPost("topics")]
    [ProducesResponseType<DictionaryTopic>(StatusCodes.Status201Created)]
    [ProducesResponseType<ApiError>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiError>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ApiError>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiError>(StatusCodes.Status409Conflict)]
    [ProducesResponseType<ApiError>(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> CreateTopic([FromBody] CreateTopicRequest? request, CancellationToken cancellationToken)
    {
        var name = TopicName(request?.Name);
        var level = Level(request?.Level);
        return await WithStore(async () =>
        {
            var topicId = await editor.CreateTopicAsync(name, level, cancellationToken);
            return StatusCode(StatusCodes.Status201Created, await TopicAsync(topicId, cancellationToken));
        });
    }

    /// <summary>Đổi tên chủ đề (FR-210).</summary>
    [HttpPatch("topics/{topic_id}")]
    [ProducesResponseType<DictionaryTopic>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiError>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiError>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ApiError>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiError>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ApiError>(StatusCodes.Status409Conflict)]
    [ProducesResponseType<ApiError>(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> RenameTopic([FromRoute(Name = "topic_id")] string topicId, [FromBody] RenameTopicRequest? request,
        CancellationToken cancellationToken)
    {
        if (!TryReadId(topicId, out var id)) throw TopicNotFound();
        var name = TopicName(request?.Name);
        return await WithStore(async () =>
        {
            if (!await editor.RenameTopicAsync(id, name, cancellationToken)) throw TopicNotFound();
            return Ok(await TopicAsync(id, cancellationToken));
        });
    }

    /// <summary>Lưu thứ tự chủ đề của một cấp trong một giao dịch (FR-210, R-15).</summary>
    [HttpPut("topics/order")]
    [ProducesResponseType<DictionaryTopicList>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiError>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiError>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ApiError>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiError>(StatusCodes.Status409Conflict)]
    [ProducesResponseType<ApiError>(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> ReorderTopics([FromBody] ReorderTopicsRequest? request, CancellationToken cancellationToken)
    {
        var level = Level(request?.Level);
        var topicIds = Ids(request?.TopicIds, "topic_ids", 1000);
        return await WithStore(async () =>
        {
            if (!await editor.ReorderTopicsAsync(level, topicIds, cancellationToken))
                throw new ApiFailureException(409, "TOPIC_ORDER_MISMATCH", "Danh sách phải có đúng và đủ các chủ đề của cấp.");
            return Ok(new DictionaryTopicList(await reader.ListTopicsAsync(level, null, cancellationToken)));
        });
    }

    /// <summary>Gán nhiều kanji hoặc từ vào một chủ đề (FR-210, R-16). Có một mục sai thì không gán mục nào.</summary>
    [HttpPost("topics/{topic_id}/items")]
    [ProducesResponseType<DictionaryTopic>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiError>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiError>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ApiError>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiError>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ApiError>(StatusCodes.Status409Conflict)]
    [ProducesResponseType<ApiError>(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> AssignTopic([FromRoute(Name = "topic_id")] string topicId, [FromBody] AssignTopicRequest? request,
        CancellationToken cancellationToken)
    {
        if (!TryReadId(topicId, out var id)) throw TopicNotFound();
        var itemIds = Ids(request?.ItemIds, "item_ids", 200);
        return await WithStore(async () =>
        {
            if (!await editor.AssignTopicAsync(id, itemIds, AccountSession.UserId(User), cancellationToken)) throw ItemNotFound();
            return Ok(await TopicAsync(id, cancellationToken));
        });
    }

    // BR-19, BR-20: thống kê phục vụ kiểm nội dung theo cấp, chỉ Content Manager đọc được.
    [HttpGet("topics/stats")]
    [ProducesResponseType<DictionaryTopicStatsList>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiError>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiError>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ApiError>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiError>(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> TopicStats([FromQuery] string? level, CancellationToken cancellationToken)
    {
        var selectedLevel = Level(level);
        if (Request.Query["level"].Count > 1) throw InvalidEdit("Chỉ chọn một cấp.");
        Response.Headers.CacheControl = "no-store";
        return await WithStore(async () => Ok(new DictionaryTopicStatsList(await editor.TopicStatsAsync(selectedLevel, cancellationToken))));
    }

    // BR-19: chỉ xóa chủ đề rỗng, kiểm dưới khóa ở store.
    [HttpDelete("topics/{topic_id}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ApiError>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ApiError>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiError>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ApiError>(StatusCodes.Status409Conflict)]
    [ProducesResponseType<ApiError>(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> DeleteTopic([FromRoute(Name = "topic_id")] string topicId, CancellationToken cancellationToken)
    {
        if (!TryReadId(topicId, out var id)) throw TopicNotFound();
        return await WithStore(async () =>
        {
            if (!await editor.DeleteTopicAsync(id, cancellationToken)) throw TopicNotFound();
            return NoContent();
        });
    }

    // BR-20: mã mục không thuộc chủ đề được coi như không tìm thấy.
    [HttpDelete("topics/{topic_id}/items/{item_id}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ApiError>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ApiError>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiError>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ApiError>(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> RemoveTopicItem([FromRoute(Name = "topic_id")] string topicId,
        [FromRoute(Name = "item_id")] string itemId, CancellationToken cancellationToken)
    {
        if (!TryReadId(topicId, out var topic) || !TryReadId(itemId, out var item)) throw ItemNotFound();
        return await WithStore(async () =>
        {
            if (!await editor.RemoveTopicItemAsync(topic, item, AccountSession.UserId(User), cancellationToken)) throw ItemNotFound();
            return NoContent();
        });
    }


    // FR-807: tổng quan chỉ Content Manager đọc, không lưu cache số liệu biên tập.
    [HttpGet("dashboard")]
    [ProducesResponseType<DictionaryDashboard>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiError>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ApiError>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiError>(StatusCodes.Status503ServiceUnavailable)]
    public Task<IActionResult> Dashboard(CancellationToken cancellationToken)
    {
        Response.Headers.CacheControl = "no-store";
        return WithStore(async () => Ok(await editor.DashboardAsync(cancellationToken)));
    }

    // BR-20: danh tính lấy từ phiên, người gọi không chọn người sửa khác.
    [HttpGet("changes/mine")]
    [ProducesResponseType<DictionaryRecentChangeList>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiError>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ApiError>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiError>(StatusCodes.Status503ServiceUnavailable)]
    public Task<IActionResult> MyChanges(CancellationToken cancellationToken)
    {
        Response.Headers.CacheControl = "no-store";
        return WithStore(async () => Ok(new DictionaryRecentChangeList(await editor.MyChangesAsync(AccountSession.UserId(User), cancellationToken))));
    }

    // FR-807: chỉ đọc thông báo của chính mình, không đi qua API đánh dấu đã đọc.
    [HttpGet("taken-down")]
    [ProducesResponseType<DictionaryTakenDownList>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiError>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ApiError>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiError>(StatusCodes.Status503ServiceUnavailable)]
    public Task<IActionResult> TakenDown(CancellationToken cancellationToken)
    {
        Response.Headers.CacheControl = "no-store";
        return WithStore(async () => Ok(new DictionaryTakenDownList(await editor.TakenDownAsync(AccountSession.UserId(User), cancellationToken))));
    }

    // Trả chủ đề cùng dạng danh sách công khai GET /dictionary/topics (có item_count).
    private async Task<DictionaryTopic> TopicAsync(long topicId, CancellationToken cancellationToken)
    {
        var id = topicId.ToString(CultureInfo.InvariantCulture);
        return (await reader.ListTopicsAsync(null, null, cancellationToken)).FirstOrDefault(topic => topic.Id == id) ?? throw TopicNotFound();
    }

    private static string TopicName(string? value) =>
        DictionaryFieldRules.Clean(value ?? "") is { Length: >= 1 and <= 100 } name && name.Any(char.IsLetter) && !name.Any(char.IsControl)
            ? name : throw InvalidEdit("Tên chủ đề cần từ 1 đến 100 ký tự và phải có chữ.");

    private static string Level(string? value) =>
        value is "N5" or "N4" ? value : throw InvalidEdit("level chỉ nhận N5 hoặc N4.");

    private static long[] Ids(IReadOnlyList<string?>? values, string name, int max)
    {
        if (values is null || values.Count < 1 || values.Count > max) throw InvalidEdit($"{name} cần từ 1 đến {max} mã.");
        var ids = values.Select(value => TryReadId(value ?? "", out var id) ? id : throw InvalidEdit($"{name} có mã không hợp lệ.")).ToArray();
        return ids.Distinct().Count() == ids.Length ? ids : throw InvalidEdit($"{name} có mã trùng nhau.");
    }

    // Đổi lỗi từ tầng CSDL thành mã lỗi HTTP trong hợp đồng.
    private async Task<IActionResult> WithStore(Func<Task<IActionResult>> operation)
    {
        try
        {
            return await operation();
        }
        catch (InvalidDictionaryEditException exception)
        {
            throw InvalidEdit(exception.Message);
        }
        catch (DictionaryTopicNotEmptyException)
        {
            throw new ApiFailureException(409, "TOPIC_NOT_EMPTY", "Chủ đề vẫn còn mục. Gỡ các mục trước khi xóa.");
        }
        catch (DictionaryTopicExistsException)
        {
            throw new ApiFailureException(409, "TOPIC_EXISTS", "Cấp này đã có chủ đề cùng tên.");
        }
        catch (DictionaryTopicNotFoundException)
        {
            throw TopicNotFound();
        }
        catch (DictionaryTopicLevelMismatchException exception)
        {
            throw new ApiFailureException(409, "TOPIC_LEVEL_MISMATCH", exception.Message);
        }
        catch (DictionaryChangeOutdatedException)
        {
            throw new ApiFailureException(409, "CHANGE_OUTDATED", "Giá trị hiện tại đã khác lần thay đổi này. Tải lại lịch sử trước khi hoàn tác.");
        }
        catch (DictionaryRevertNotSupportedException)
        {
            throw new ApiFailureException(409, "REVERT_NOT_SUPPORTED", "Không thể hoàn tác câu ví dụ hoặc giá trị rỗng của trường bắt buộc.");
        }
        catch (DictionaryItemExistsException)
        {
            throw new ApiFailureException(409, "ITEM_EXISTS", "Đã có kanji hoặc từ cùng chữ và cách đọc này.");
        }
        catch (DictionaryItemConflictException)
        {
            throw new ApiFailureException(409, "DICTIONARY_ITEM_CONFLICT", "Đã có từ khác cùng chữ và cách đọc này.");
        }
        catch (DictionaryUnavailableException exception)
        {
            logger.LogWarning("Không đọc hoặc ghi được dữ liệu từ điển ({ErrorType}). Request ID: {RequestId}",
                exception.InnerException?.GetType().Name ?? "MissingConfiguration", HttpContext.TraceIdentifier);
            throw new ApiFailureException(503, "DICTIONARY_UNAVAILABLE", "Chưa đọc hoặc ghi được dữ liệu. Không có gì bị lưu dở, vui lòng thử lại.");
        }
    }

    private static bool TryReadId(string value, out long id) =>
        long.TryParse(value, NumberStyles.None, CultureInfo.InvariantCulture, out id) && id > 0 && !value.StartsWith('0');

    private static ApiFailureException InvalidFile(string message) => new(400, "INVALID_IMPORT_FILE", message);

    private static ApiFailureException InvalidEdit(string message) => new(400, "INVALID_DICTIONARY_EDIT", message);

    private static ApiFailureException ItemNotFound() => new(404, "DICTIONARY_ITEM_NOT_FOUND", "Không tìm thấy mục từ.");

    private static ApiFailureException TopicNotFound() => new(404, "TOPIC_NOT_FOUND", "Không có chủ đề này.");
}

public sealed record VerifyItemsRequest(IReadOnlyList<string?>? ItemIds);
public sealed record DictionaryVerificationResult(int Updated);
public sealed record DictionaryChangeList(IReadOnlyList<DictionaryItemChange> Items);
public sealed record DictionaryImportSummaryList(IReadOnlyList<DictionaryImportSummary> Items);
public sealed record DictionaryImportChangeList(DateTimeOffset ImportedAt, IReadOnlyList<DictionaryImportChange> Items);
public sealed record CreateTopicRequest(string? Name, string? Level);
public sealed record RenameTopicRequest(string? Name);
public sealed record ReorderTopicsRequest(string? Level, IReadOnlyList<string?>? TopicIds);
public sealed record DictionaryTopicStatsList(IReadOnlyList<DictionaryTopicStats> Items);
public sealed record AssignTopicRequest(IReadOnlyList<string?>? ItemIds);

public sealed record DictionaryRecentChangeList(IReadOnlyList<DictionaryRecentChange> Items);
public sealed record DictionaryTakenDownList(IReadOnlyList<DictionaryTakenDown> Items);
