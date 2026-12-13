using System.Globalization;
using Komorebi.Api.Accounts;
using Komorebi.Api.Common;
using Komorebi.Application.Dictionary;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Komorebi.Api.Dictionary;

[ApiController]
[Authorize(Policy = AccountSession.ActivePolicy)]
[Route("api/v1/dictionary/reports")]
[Produces("application/json")]
public sealed class DictionaryReportsController(IDictionaryReports reports, ILogger<DictionaryReportsController> logger) : ControllerBase
{
    [HttpGet]
    [Authorize(Policy = AccountSession.LearnerPolicy)]
    [ProducesResponseType<DictionaryReportList>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiError>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ApiError>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiError>(StatusCodes.Status503ServiceUnavailable)]
    public Task<IActionResult> Mine(CancellationToken cancellationToken)
    {
        Response.Headers.CacheControl = "no-store";
        return WithStore(async () => Ok(new DictionaryReportList(
            await reports.ListMineAsync(AccountSession.UserId(User), cancellationToken))));
    }

    [HttpPost]
    [Authorize(Policy = AccountSession.LearnerPolicy)]
    [Consumes("application/json")]
    [ProducesResponseType<DictionaryReport>(StatusCodes.Status201Created)]
    [ProducesResponseType<ApiError>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiError>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ApiError>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiError>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ApiError>(StatusCodes.Status409Conflict)]
    [ProducesResponseType(StatusCodes.Status415UnsupportedMediaType)]
    [ProducesResponseType<ApiError>(StatusCodes.Status503ServiceUnavailable)]
    public Task<IActionResult> Submit([FromBody] SubmitDictionaryReportRequest? request, CancellationToken cancellationToken)
    {
        var value = request?.ItemId;
        var description = request?.Description?.Trim();
        if (!TryReadId(value, out var itemId) || !IsValidText(description, 1000))
            throw new ApiFailureException(400, "INVALID_REPORT_INPUT", "Chọn mục từ và nhập mô tả lỗi từ 1 đến 1000 ký tự.");

        return WithStore(async () =>
        {
            var report = await reports.SubmitAsync(AccountSession.UserId(User), itemId, description!, cancellationToken);
            return report is null
                ? throw new ApiFailureException(404, "DICTIONARY_ITEM_NOT_FOUND", "Không tìm thấy mục từ.")
                : StatusCode(StatusCodes.Status201Created, report);
        });
    }

    [HttpGet("review")]
    [Authorize(Roles = "CONTENT_MANAGER")]
    [ProducesResponseType<DictionaryReportList>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiError>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ApiError>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiError>(StatusCodes.Status503ServiceUnavailable)]
    public Task<IActionResult> ReviewQueue(CancellationToken cancellationToken)
    {
        Response.Headers.CacheControl = "no-store";
        return WithStore(async () => Ok(new DictionaryReportList(await reports.ListOpenAsync(cancellationToken))));
    }

    [HttpGet("review/{report_id}")]
    [Authorize(Roles = "CONTENT_MANAGER")]
    [ProducesResponseType<DictionaryReport>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiError>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiError>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ApiError>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiError>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ApiError>(StatusCodes.Status503ServiceUnavailable)]
    public Task<IActionResult> ReviewDetail([FromRoute(Name = "report_id")] string reportId, CancellationToken cancellationToken)
    {
        Response.Headers.CacheControl = "no-store";
        if (!TryReadId(reportId, out var id)) throw InvalidReview();
        return WithStore(async () => Ok(await reports.GetForReviewAsync(id, cancellationToken) ?? throw ReportNotFound()));
    }

    [HttpPatch("review/{report_id}")]
    [Authorize(Roles = "CONTENT_MANAGER")]
    [Consumes("application/json")]
    [ProducesResponseType<DictionaryReport>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiError>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiError>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ApiError>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiError>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ApiError>(StatusCodes.Status409Conflict)]
    [ProducesResponseType(StatusCodes.Status415UnsupportedMediaType)]
    [ProducesResponseType<ApiError>(StatusCodes.Status503ServiceUnavailable)]
    public Task<IActionResult> Review([FromRoute(Name = "report_id")] string reportId,
        [FromBody] HandleDictionaryReportRequest? request, CancellationToken cancellationToken)
    {
        var status = request?.Status;
        var note = request?.HandlerNote?.Trim();
        var correctedMeaning = request?.CorrectedMeaningVi?.Trim();
        if (!TryReadId(reportId, out var id) || status is not ("RESOLVED" or "DISMISSED") || !IsValidText(note, 1000) ||
            (status == "RESOLVED" ? !IsValidText(correctedMeaning, 200) : correctedMeaning is not null))
            throw InvalidReview();

        return WithStore(async () => Ok(await reports.HandleAsync(id, AccountSession.UserId(User), status, note!, correctedMeaning,
            cancellationToken) ?? throw ReportNotFound()));
    }

    private static bool TryReadId(string? value, out long id) =>
        long.TryParse(value, NumberStyles.None, CultureInfo.InvariantCulture, out id) && id > 0 && !value!.StartsWith('0');

    private static bool IsValidText(string? value, int maxLength) =>
        !string.IsNullOrWhiteSpace(value) && value.Length <= maxLength &&
        !value.Any(letter => char.IsControl(letter) && letter is not ('\n' or '\r' or '\t'));

    private static ApiFailureException InvalidReview() => new(400, "INVALID_REPORT_REVIEW_INPUT",
        "Chọn kết quả, nhập ghi chú và điền nghĩa tiếng Việt mới khi xác nhận sửa.");

    private static ApiFailureException ReportNotFound() => new(404, "DICTIONARY_REPORT_NOT_FOUND", "Không tìm thấy báo lỗi mục từ.");

    private async Task<IActionResult> WithStore(Func<Task<IActionResult>> operation)
    {
        try
        {
            return await operation();
        }
        catch (DictionaryReportAlreadyOpenException)
        {
            throw new ApiFailureException(409, "DICTIONARY_REPORT_ALREADY_OPEN", "Bạn đã có báo lỗi đang chờ xử lý cho mục từ này.");
        }
        catch (DictionaryReportAlreadyHandledException)
        {
            throw new ApiFailureException(409, "DICTIONARY_REPORT_ALREADY_HANDLED", "Báo lỗi đã được xử lý.");
        }
        catch (DictionaryReportMeaningConflictException)
        {
            throw new ApiFailureException(409, "DICTIONARY_REPORT_MEANING_CONFLICT", "Nghĩa này đã có trong mục từ. Hãy nhập một nghĩa sửa khác.");
        }
        catch (DictionaryUnavailableException exception)
        {
            logger.LogWarning("Không đọc hoặc ghi được báo lỗi từ điển ({ErrorType}). Request ID: {RequestId}",
                exception.InnerException?.GetType().Name ?? "MissingConfiguration", HttpContext.TraceIdentifier);
            throw new ApiFailureException(503, "DICTIONARY_REPORT_UNAVAILABLE", "Dữ liệu báo lỗi tạm thời không khả dụng.");
        }
    }
}

public sealed record DictionaryReportList(IReadOnlyList<DictionaryReport> Items);
public sealed record SubmitDictionaryReportRequest(string? ItemId, string? Description);
public sealed record HandleDictionaryReportRequest(string? Status, string? HandlerNote, string? CorrectedMeaningVi);
