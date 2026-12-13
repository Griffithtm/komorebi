using System.Globalization;
using Komorebi.Api.Accounts;
using Komorebi.Api.Practice;
using Komorebi.Application.Curriculum;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Komorebi.Api.Curriculum;

[ApiController]
[Authorize(Policy = "LearnerAccess")]
[Route("api/v1")]
[Produces("application/json")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class CurriculumController(IPublishedCurriculumReader reader, ILogger<CurriculumController> logger)
    : ControllerBase
{
    [HttpGet("exams")]
    [ProducesResponseType<CurriculumList<PublishedExam>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiError>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiError>(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> ListExams(CancellationToken cancellationToken)
    {
        if (!ReadFilter("level", "N5", "N4", out var level) ||
            !ReadFilter("exam_type", "FULL", "SHORT", out var examType))
            return BadRequest(Error("INVALID_EXAM_FILTER", "Chọn cấp độ hoặc loại đề hợp lệ."));

        try
        {
            var items = await reader.ListExamsAsync(level, examType, cancellationToken);
            return Ok(new CurriculumList<PublishedExam>(items));
        }
        catch (CurriculumUnavailableException exception)
        {
            return Unavailable(exception);
        }
    }

    [HttpGet("grammar")]
    [ProducesResponseType<CurriculumList<PublishedGrammarPoint>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiError>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiError>(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> ListGrammar(CancellationToken cancellationToken)
    {
        if (!ReadFilter("level", "N5", "N4", out var level) ||
            !ReadFilter("status", "DUE", "MASTERED", out var status))
            return BadRequest(Error("INVALID_GRAMMAR_FILTER", "Chọn cấp độ hoặc trạng thái ôn tập hợp lệ."));

        try
        {
            var items = await reader.ListGrammarAsync(AccountSession.UserId(User), level, status, cancellationToken);
            return Ok(new CurriculumList<PublishedGrammarPoint>(items));
        }
        catch (CurriculumUnavailableException exception)
        {
            return Unavailable(exception);
        }
    }

    [HttpGet("grammar/{id}")]
    [ProducesResponseType<PublishedGrammarDetail>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiError>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiError>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ApiError>(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> GetGrammar(string id, CancellationToken cancellationToken)
    {
        if (id.Length is < 1 or > 19 || id.StartsWith('0') || id.Any(character => !char.IsAsciiDigit(character)) ||
            !long.TryParse(id, NumberStyles.None, CultureInfo.InvariantCulture, out var itemId))
            return BadRequest(Error("INVALID_GRAMMAR_ID", "Mã điểm ngữ pháp không hợp lệ."));

        try
        {
            var detail = await reader.GetGrammarAsync(itemId, cancellationToken);
            return detail is null
                ? NotFound(Error("GRAMMAR_NOT_FOUND", "Không tìm thấy điểm ngữ pháp đang đăng."))
                : Ok(detail);
        }
        catch (CurriculumUnavailableException exception)
        {
            return Unavailable(exception);
        }
    }

    private bool ReadFilter(string name, string first, string second, out string? value)
    {
        var values = Request.Query[name];
        value = values.Count == 1 ? values[0] : null;
        return values.Count == 0 || value == first || value == second;
    }

    private ApiError Error(string code, string message) => new(code, message, HttpContext.TraceIdentifier);

    private IActionResult Unavailable(CurriculumUnavailableException exception)
    {
        logger.LogWarning("Không đọc được nội dung đã đăng ({ErrorType}). Request ID: {RequestId}",
            exception.InnerException?.GetType().Name ?? "MissingConfiguration", HttpContext.TraceIdentifier);
        return StatusCode(StatusCodes.Status503ServiceUnavailable,
            Error("CURRICULUM_UNAVAILABLE", "Chưa thể tải nội dung. Vui lòng thử lại sau."));
    }
}

public sealed record CurriculumList<T>(IReadOnlyList<T> Items);
