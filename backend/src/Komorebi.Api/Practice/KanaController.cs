using System.Globalization;
using Komorebi.Application.Practice;
using Komorebi.Domain.Practice;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Komorebi.Api.Practice;

[ApiController]
[AllowAnonymous]
[Route("api/v1/kana")]
[Produces("application/json")]
public sealed class KanaController(IPublicKanaReader reader, ILogger<KanaController> logger) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType<KanaListResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiError>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiError>(StatusCodes.Status503ServiceUnavailable)]
    public async Task<ActionResult<KanaListResponse>> List(CancellationToken cancellationToken)
    {
        var script = Request.Query["script"];
        var group = Request.Query["group"];
        var filter = script.Count == 1 && group.Count == 1 ? KanaFilter.Create(script[0], group[0]) : null;
        if (filter is null)
            return BadRequest(new ApiError("INVALID_KANA_FILTER", "Chọn một bảng chữ và một nhóm âm Kana hợp lệ.", HttpContext.TraceIdentifier));

        try
        {
            var entries = await reader.ListAsync(filter, cancellationToken);
            return Ok(new KanaListResponse(entries.Select(entry => new KanaItemResponse(
                entry.Id.ToString(CultureInfo.InvariantCulture), entry.Glyph, entry.Script, entry.Group,
                entry.Romaji, entry.RowNo, entry.ColNo, entry.StrokeSvgKey, entry.AudioKey)).ToArray()));
        }
        catch (KanaUnavailableException exception)
        {
            logger.LogWarning("Không đọc được bảng Kana ({ErrorType}). Request ID: {RequestId}",
                exception.InnerException?.GetType().Name ?? "MissingConfiguration", HttpContext.TraceIdentifier);
            return StatusCode(StatusCodes.Status503ServiceUnavailable,
                new ApiError("KANA_UNAVAILABLE", "Chưa thể tải bảng Kana. Vui lòng thử lại sau.", HttpContext.TraceIdentifier));
        }
    }
}

public sealed record KanaListResponse(IReadOnlyList<KanaItemResponse> Items);
public sealed record KanaItemResponse(
    string Id, string Glyph, string Script, string Group, string Romaji,
    short RowNo, short ColNo, string? StrokeSvgKey, string? AudioKey);
public sealed record ApiError(string ErrorCode, string Message, string RequestId);
