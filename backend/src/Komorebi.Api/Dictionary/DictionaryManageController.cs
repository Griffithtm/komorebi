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
    public async Task<IActionResult> Import(IFormFile? file, CancellationToken cancellationToken)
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

        return await WithStore(async () => Ok(await import.ImportAsync(parsed, AccountSession.UserId(User), cancellationToken)));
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
            return Ok(await reader.GetAsync(id, cancellationToken));
        });
    }

    /// <summary>Lịch sử sửa một mục, mới nhất trước (R-13).</summary>
    [HttpGet("items/{item_id}/changes")]
    [ProducesResponseType<DictionaryChangeList>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiError>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ApiError>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiError>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ApiError>(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> Changes([FromRoute(Name = "item_id")] string itemId, CancellationToken cancellationToken)
    {
        if (!TryReadId(itemId, out var id)) throw ItemNotFound();
        Response.Headers.CacheControl = "no-store";
        return await WithStore(async () =>
            Ok(new DictionaryChangeList(await editor.ListChangesAsync(id, cancellationToken) ?? throw ItemNotFound())));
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
        catch (DictionaryTopicNotFoundException)
        {
            throw new ApiFailureException(404, "TOPIC_NOT_FOUND", "Không có chủ đề này.");
        }
        catch (DictionaryTopicLevelMismatchException exception)
        {
            throw new ApiFailureException(409, "TOPIC_LEVEL_MISMATCH", exception.Message);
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
}

public sealed record DictionaryChangeList(IReadOnlyList<DictionaryItemChange> Items);