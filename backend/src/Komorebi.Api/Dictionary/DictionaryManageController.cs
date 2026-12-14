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
public sealed class DictionaryManageController(IDictionaryImport import, ILogger<DictionaryManageController> logger) : ControllerBase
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

        try
        {
            return Ok(await import.ImportAsync(parsed, AccountSession.UserId(User), cancellationToken));
        }
        catch (DictionaryUnavailableException exception)
        {
            logger.LogWarning("Không ghi được dữ liệu nhập ({ErrorType}). Request ID: {RequestId}",
                exception.InnerException?.GetType().Name ?? "MissingConfiguration", HttpContext.TraceIdentifier);
            throw new ApiFailureException(503, "DICTIONARY_UNAVAILABLE", "Chưa ghi được dữ liệu. Không dòng nào được lưu, vui lòng thử lại.");
        }
    }

    private static ApiFailureException InvalidFile(string message) => new(400, "INVALID_IMPORT_FILE", message);
}
