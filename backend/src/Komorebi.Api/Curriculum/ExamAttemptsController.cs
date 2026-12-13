using System.Globalization;
using Komorebi.Api.Accounts;
using Komorebi.Api.Common;
using Komorebi.Application.Curriculum;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Komorebi.Api.Curriculum;

[ApiController]
[Authorize(Policy = AccountSession.LearnerPolicy)]
[Route("api/v1/exam-attempts")]
[Produces("application/json")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class ExamAttemptsController(IExamAttempts attempts, ILogger<ExamAttemptsController> logger) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType<CurriculumList<ExamAttemptSummary>>(StatusCodes.Status200OK)]
    public Task<IActionResult> List(CancellationToken cancellationToken) =>
        ExecuteAsync(async () => new CurriculumList<ExamAttemptSummary>(await attempts.ListAsync(LearnerId, cancellationToken)));

    [HttpPost]
    [ProducesResponseType<ExamAttemptState>(StatusCodes.Status200OK)]
    public Task<IActionResult> Start(StartExamRequest request, CancellationToken cancellationToken) =>
        ExecuteAsync(() =>
        {
            if (request.Mode is not ("PRACTICE" or "MOCK")) throw Invalid("Chọn chế độ làm đề hợp lệ.");
            return attempts.StartAsync(LearnerId, ReadId(request.ExamId), request.Mode, cancellationToken);
        });

    [HttpGet("{id}")]
    [ProducesResponseType<ExamAttemptState>(StatusCodes.Status200OK)]
    public Task<IActionResult> Find(string id, CancellationToken cancellationToken) =>
        ExecuteAsync(() => attempts.FindAsync(LearnerId, ReadId(id), cancellationToken));

    [HttpPut("{id}/answers/{questionId}")]
    [ProducesResponseType<ExamAttemptState>(StatusCodes.Status200OK)]
    public Task<IActionResult> Save(string id, string questionId, SaveExamAnswerRequest request, CancellationToken cancellationToken) =>
        ExecuteAsync(() =>
        {
            if (request.OptionNo is < 1 or > 4) throw Invalid("Chọn một đáp án hợp lệ.");
            return attempts.SaveAsync(LearnerId, ReadId(id), ReadId(questionId), request.OptionNo, cancellationToken);
        });

    [HttpPost("{id}/submit")]
    [ProducesResponseType<ExamAttemptState>(StatusCodes.Status200OK)]
    public Task<IActionResult> Submit(string id, SubmitExamRequest request, CancellationToken cancellationToken) =>
        ExecuteAsync(() =>
        {
            if (request.Section is not ("PRACTICE" or "VOCABULARY" or "GRAMMAR_READING" or "LISTENING"))
                throw Invalid("Chọn phần cần nộp.");
            return attempts.SubmitAsync(LearnerId, ReadId(id), request.Section, cancellationToken);
        });

    [HttpPost("{id}/abandon")]
    [ProducesResponseType<ExamAttemptState>(StatusCodes.Status200OK)]
    public Task<IActionResult> Abandon(string id, CancellationToken cancellationToken) =>
        ExecuteAsync(() => attempts.AbandonAsync(LearnerId, ReadId(id), cancellationToken));

    private long LearnerId => AccountSession.UserId(User);

    private async Task<IActionResult> ExecuteAsync<T>(Func<Task<T>> operation)
    {
        try
        {
            return Ok(await operation());
        }
        catch (ExamAttemptException error)
        {
            var status = error.Kind switch
            {
                AttemptErrorKind.NotFound => StatusCodes.Status404NotFound,
                AttemptErrorKind.Conflict => StatusCodes.Status409Conflict,
                _ => StatusCodes.Status400BadRequest,
            };
            return StatusCode(status, new ApiError(error.Code, error.Message, HttpContext.TraceIdentifier));
        }
        catch (CurriculumUnavailableException error)
        {
            logger.LogWarning("Không truy cập được lượt làm đề ({ErrorType}). Request ID: {RequestId}",
                error.InnerException?.GetType().Name ?? "MissingConfiguration", HttpContext.TraceIdentifier);
            return StatusCode(StatusCodes.Status503ServiceUnavailable,
                new ApiError("EXAM_ATTEMPT_UNAVAILABLE", "Chưa thể xử lý lượt làm đề. Vui lòng thử lại sau.", HttpContext.TraceIdentifier));
        }
    }

    private static long ReadId(string? id)
    {
        if (id is null || id.Length is < 1 or > 19 || id.StartsWith('0') || id.Any(character => !char.IsAsciiDigit(character)) ||
            !long.TryParse(id, NumberStyles.None, CultureInfo.InvariantCulture, out var value))
            throw Invalid("Mã dữ liệu không hợp lệ.");
        return value;
    }

    private static ExamAttemptException Invalid(string message) =>
        new(AttemptErrorKind.InvalidInput, "INVALID_EXAM_ATTEMPT_INPUT", message);
}

public sealed record StartExamRequest(string? ExamId, string? Mode);
public sealed record SaveExamAnswerRequest(short OptionNo);
public sealed record SubmitExamRequest(string? Section);
