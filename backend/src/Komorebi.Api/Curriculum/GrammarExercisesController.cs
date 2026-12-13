using System.Globalization;
using Komorebi.Api.Accounts;
using Komorebi.Api.Common;
using Komorebi.Application.Curriculum;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Komorebi.Api.Curriculum;

[ApiController]
[Authorize(Policy = AccountSession.LearnerPolicy)]
[Route("api/v1/grammar/{id}/exercises")]
[Produces("application/json")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class GrammarExercisesController(IGrammarExercises exercises, ILogger<GrammarExercisesController> logger) : ControllerBase
{
    [HttpGet]
    public Task<IActionResult> Get(string id, CancellationToken cancellationToken) => ExecuteAsync(async () =>
    {
        var result = await exercises.GetAsync(ReadId(id), cancellationToken);
        return result ?? throw new ApiFailureException(404, "GRAMMAR_NOT_FOUND", "Không tìm thấy điểm ngữ pháp đang đăng.");
    });

    [HttpPost("submit")]
    public Task<IActionResult> Submit(string id, SubmitGrammarExercisesRequest request, CancellationToken cancellationToken) =>
        ExecuteAsync(() =>
        {
            if (request.ClientAttemptId is not Guid attempt || attempt == Guid.Empty ||
                request.VersionNo is not short version || version < 1 || request.Answers is null || request.Answers.Length < 2)
                throw new ApiFailureException(400, "INVALID_GRAMMAR_ATTEMPT", "Mã lượt, phiên bản hoặc câu trả lời không hợp lệ.");

            var answers = new Dictionary<long, short>();
            foreach (var answer in request.Answers)
            {
                if (answer?.OptionNo is not short option || option is < 1 or > 4 ||
                    !answers.TryAdd(ReadId(answer.QuestionId), option))
                    throw new ApiFailureException(400, "INVALID_GRAMMAR_ANSWERS", "Mỗi câu phải có đúng một lựa chọn hợp lệ.");
            }

            return exercises.SubmitAsync(AccountSession.UserId(User), ReadId(id), version, attempt, answers, cancellationToken);
        });

    private async Task<IActionResult> ExecuteAsync<T>(Func<Task<T>> operation)
    {
        try { return Ok(await operation()); }
        catch (GrammarExerciseException error)
        {
            var status = error.Failure switch
            {
                GrammarExerciseFailure.Missing => StatusCodes.Status404NotFound,
                GrammarExerciseFailure.Conflict => StatusCodes.Status409Conflict,
                _ => StatusCodes.Status400BadRequest,
            };
            throw new ApiFailureException(status, error.Code, error.Message);
        }
        catch (CurriculumUnavailableException error)
        {
            logger.LogWarning("Không thể tải bài tập ngữ pháp ({ErrorType}). Request ID: {RequestId}",
                error.InnerException?.GetType().Name ?? "MissingConfiguration", HttpContext.TraceIdentifier);
            throw new ApiFailureException(503, "GRAMMAR_EXERCISES_UNAVAILABLE", "Chưa thể lưu hoặc tải bài tập. Vui lòng thử lại.");
        }
    }

    private static long ReadId(string? value)
    {
        if (value is null || value.Length is < 1 or > 19 || value.StartsWith('0') ||
            value.Any(character => !char.IsAsciiDigit(character)) ||
            !long.TryParse(value, NumberStyles.None, CultureInfo.InvariantCulture, out var id))
            throw new ApiFailureException(400, "INVALID_GRAMMAR_ID", "Mã điểm ngữ pháp hoặc câu hỏi không hợp lệ.");
        return id;
    }
}

public sealed record SubmitGrammarExercisesRequest(Guid? ClientAttemptId, short? VersionNo, GrammarExerciseAnswerInput?[]? Answers);
public sealed record GrammarExerciseAnswerInput(string? QuestionId, short? OptionNo);
