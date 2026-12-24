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
    [ProducesResponseType<ApiError>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<DictionaryReportList>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiError>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ApiError>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiError>(StatusCodes.Status503ServiceUnavailable)]
    public Task<IActionResult> Mine(CancellationToken cancellationToken)
    {
        var status = ReadReportStatus();
        Response.Headers.CacheControl = "no-store";
        return WithStore(async () => Ok(new DictionaryReportList(
            await reports.ListMineAsync(AccountSession.UserId(User), cancellationToken, status))));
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
        // Gửi đúng một trong ba mã: item_id (kanji, từ, điểm ngữ pháp), question_id hoặc exam_id.
        string?[] targets = [request?.ItemId, request?.QuestionId, request?.ExamId];
        var description = ReportDescription(request?.Description);
        if (targets.Count(target => target is not null) != 1 || !TryReadId(targets.Single(target => target is not null), out _))
            throw new ApiFailureException(400, "INVALID_REPORT_INPUT",
                "Chọn đúng một nội dung cần báo lỗi và nhập mô tả lỗi từ 1 đến 1000 ký tự.");

        return WithStore(async () =>
        {
            var report = await reports.SubmitAsync(AccountSession.UserId(User), OptionalId(request!.ItemId),
                OptionalId(request.QuestionId), OptionalId(request.ExamId), description!, cancellationToken);
            return report is null
                ? throw new ApiFailureException(404, "REPORT_TARGET_NOT_FOUND", "Không tìm thấy nội dung cần báo lỗi.")
                : StatusCode(StatusCodes.Status201Created, report);
        });
    }

    // BR-21: kiểm cùng luật mô tả như tạo, chủ sở hữu và trạng thái được khóa tại store.
    [HttpPatch("{report_id}")]
    [Authorize(Policy = AccountSession.LearnerPolicy)]
    [Consumes("application/json")]
    [ProducesResponseType<DictionaryReport>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiError>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiError>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ApiError>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiError>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ApiError>(StatusCodes.Status409Conflict)]
    [ProducesResponseType(StatusCodes.Status415UnsupportedMediaType)]
    [ProducesResponseType<ApiError>(StatusCodes.Status503ServiceUnavailable)]
    public Task<IActionResult> EditDescription([FromRoute(Name = "report_id")] string reportId,
        [FromBody] EditDictionaryReportRequest? request, CancellationToken cancellationToken)
    {
        if (!TryReadId(reportId, out var id)) throw InvalidReport();
        var description = ReportDescription(request?.Description);
        return WithStore(async () => Ok(await reports.EditDescriptionAsync(id, AccountSession.UserId(User), description, cancellationToken) ?? throw ReportNotFound()));
    }

    // BR-21: xóa báo lỗi đang mở của người gửi, không dùng đường xử lý của biên tập viên.
    [HttpDelete("{report_id}")]
    [Authorize(Policy = AccountSession.LearnerPolicy)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ApiError>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiError>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ApiError>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiError>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ApiError>(StatusCodes.Status409Conflict)]
    [ProducesResponseType<ApiError>(StatusCodes.Status503ServiceUnavailable)]
    public Task<IActionResult> Withdraw([FromRoute(Name = "report_id")] string reportId, CancellationToken cancellationToken)
    {
        if (!TryReadId(reportId, out var id)) throw InvalidReport();
        return WithStore(async () => {
            if (!await reports.WithdrawAsync(id, AccountSession.UserId(User), cancellationToken)) throw ReportNotFound();
            return NoContent();
        });
    }

    [HttpGet("review")]
    [Authorize(Roles = "CONTENT_MANAGER,ADMIN")]
    [ProducesResponseType<DictionaryReportList>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiError>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ApiError>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiError>(StatusCodes.Status503ServiceUnavailable)]
    public Task<IActionResult> ReviewQueue(CancellationToken cancellationToken)
    {
        var kind = ReadReviewValue("kind");
        if (kind is not (null or "KANJI" or "WORD" or "GRAMMAR" or "QUESTION" or "EXAM")) throw InvalidReviewFilter();
        var status = ReadReportStatus(true)!;
        string?[] targets = [ReadReviewValue("item_id"), ReadReviewValue("question_id"), ReadReviewValue("exam_id")];
        if (targets.Count(value => value is not null) > 1 || targets.Any(value => value is not null && !TryReadId(value, out _))) throw InvalidReviewFilter();
        var filter = new DictionaryReportFilter(kind, status, OptionalId(targets[0]), OptionalId(targets[1]), OptionalId(targets[2]));
        Response.Headers.CacheControl = "no-store";
        return WithStore(async () => Ok(new DictionaryReportList(await reports.ListForReviewAsync(HandledKinds(), cancellationToken, filter))));
    }

    [HttpGet("review/{report_id}")]
    [Authorize(Roles = "CONTENT_MANAGER,ADMIN")]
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
        return WithStore(async () =>
        {
            var report = await reports.GetForReviewAsync(id, cancellationToken) ?? throw ReportNotFound();
            return HandledKinds().Contains(report.ItemKind) ? Ok(report) : throw new DictionaryReportOtherRoleException();
        });
    }

    [HttpPatch("review/{report_id}")]
    [Authorize(Roles = "CONTENT_MANAGER,ADMIN")]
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
        var correctedMeaning = string.IsNullOrWhiteSpace(request?.CorrectedMeaningVi) ? null : DictionaryFieldRules.Clean(request.CorrectedMeaningVi);
        // Nghĩa sửa là tùy chọn, chỉ dùng khi RESOLVED một kanji hoặc từ (việc của Content Manager).
        if (!TryReadId(reportId, out var id) || status is not ("RESOLVED" or "DISMISSED") || !IsValidText(note, 1000) ||
            (correctedMeaning is not null && (status != "RESOLVED" || User.IsInRole("ADMIN") || !IsValidText(correctedMeaning, 200))))
            throw InvalidReview();
        if (correctedMeaning is not null && DictionaryFieldRules.Check("meaning_vi", correctedMeaning) is { } error)
            throw new ApiFailureException(400, "INVALID_REPORT_REVIEW_INPUT", error);

        return WithStore(async () => Ok(await reports.HandleAsync(id, HandledKinds(), AccountSession.UserId(User), status, note!,
            correctedMeaning, cancellationToken) ?? throw ReportNotFound()));
    }

    // BR-21: tạo và sửa dùng một đường trim, giới hạn và kiểm ký tự điều khiển.
    private static string ReportDescription(string? value)
    {
        var description = value?.Trim();
        return IsValidText(description, 1000) ? description! : throw InvalidReport();
    }

    // BR-21: không gửi status giữ hành vi xem mọi báo lỗi của mình.
    private string? ReadReportStatus(bool review = false)
    {
        var values = Request.Query["status"];
        if (values.Count == 0) return review ? "OPEN" : null;
        if (values.Count != 1 || values[0] is not ("OPEN" or "RESOLVED" or "DISMISSED") && !(review && values[0] == "ALL"))
            throw review ? InvalidReviewFilter() : InvalidReport();
        return values[0];
    }

    // BR-21: bộ lọc chỉ xuất hiện một lần, không cho rỗng để tránh bỏ qua ý định người gọi.
    private string? ReadReviewValue(string name)
    {
        var values = Request.Query[name];
        if (values.Count == 0) return null;
        if (values.Count != 1 || string.IsNullOrEmpty(values[0])) throw InvalidReviewFilter();
        return values[0];
    }

    // BR-21: hợp đồng hàng chờ dùng mã lỗi kiểm đầu vào xử lý báo lỗi.
    private static ApiFailureException InvalidReviewFilter() => new(400, "INVALID_REPORT_REVIEW_INPUT", "Bộ lọc không hợp lệ. Chỉ chọn tối đa một mã nội dung.");

    // BR-21: mã lỗi chung của dữ liệu người gửi báo lỗi.
    private static ApiFailureException InvalidReport() => new(400, "INVALID_REPORT_INPUT", "Mã, bộ lọc hoặc mô tả báo lỗi không hợp lệ; mô tả cần từ 1 đến 1000 ký tự.");

    // R-06: Content Manager xử lý kanji và từ; Admin xử lý điểm ngữ pháp, câu hỏi và đề.
    private string[] HandledKinds() => User.IsInRole("ADMIN") ? ["GRAMMAR", "QUESTION", "EXAM"] : ["KANJI", "WORD"];

    private static long? OptionalId(string? value) => TryReadId(value, out var id) ? id : null;

    private static bool TryReadId(string? value, out long id) =>
        long.TryParse(value, NumberStyles.None, CultureInfo.InvariantCulture, out id) && id > 0 && !value!.StartsWith('0');

    private static bool IsValidText(string? value, int maxLength) =>
        !string.IsNullOrWhiteSpace(value) && value.Length <= maxLength &&
        !value.Any(letter => char.IsControl(letter) && letter is not ('\n' or '\r' or '\t'));

    private static ApiFailureException InvalidReview() => new(400, "INVALID_REPORT_REVIEW_INPUT",
        "Chọn kết quả và nhập ghi chú. Nghĩa tiếng Việt mới chỉ điền khi xác nhận sửa kanji hoặc từ.");

    private static ApiFailureException ReportNotFound() => new(404, "DICTIONARY_REPORT_NOT_FOUND", "Không tìm thấy báo lỗi.");

    private async Task<IActionResult> WithStore(Func<Task<IActionResult>> operation)
    {
        try
        {
            return await operation();
        }
        catch (DictionaryReportAlreadyOpenException)
        {
            throw new ApiFailureException(409, "DICTIONARY_REPORT_ALREADY_OPEN", "Bạn đã có báo lỗi đang chờ xử lý cho nội dung này.");
        }
        catch (DictionaryReportAlreadyHandledException)
        {
            throw new ApiFailureException(409, "DICTIONARY_REPORT_ALREADY_HANDLED", "Báo lỗi đã được xử lý.");
        }
        catch (DictionaryReportOtherRoleException)
        {
            throw new ApiFailureException(403, "REPORT_HANDLED_BY_OTHER_ROLE",
                "Content Manager xử lý báo lỗi kanji và từ; Admin xử lý báo lỗi ngữ pháp, câu hỏi và đề.");
        }
        catch (DictionaryReportMeaningConflictException)
        {
            throw new ApiFailureException(409, "DICTIONARY_REPORT_MEANING_CONFLICT", "Nghĩa này đã có trong mục từ. Hãy nhập một nghĩa sửa khác.");
        }
        catch (DictionaryUnavailableException exception)
        {
            logger.LogWarning("Không đọc hoặc ghi được báo lỗi nội dung ({ErrorType}). Request ID: {RequestId}",
                exception.InnerException?.GetType().Name ?? "MissingConfiguration", HttpContext.TraceIdentifier);
            throw new ApiFailureException(503, "DICTIONARY_REPORT_UNAVAILABLE", "Dữ liệu báo lỗi tạm thời không khả dụng.");
        }
    }
}

public sealed record DictionaryReportList(IReadOnlyList<DictionaryReport> Items);
public sealed record EditDictionaryReportRequest(string? Description);
public sealed record SubmitDictionaryReportRequest(string? ItemId, string? QuestionId, string? ExamId, string? Description);
public sealed record HandleDictionaryReportRequest(string? Status, string? HandlerNote, string? CorrectedMeaningVi);
