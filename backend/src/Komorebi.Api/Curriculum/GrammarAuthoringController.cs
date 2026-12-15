using System.Globalization;
using Komorebi.Api.Accounts;
using Komorebi.Api.Common;
using Komorebi.Application.Curriculum;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Komorebi.Api.Curriculum;

[ApiController]
[Authorize(Policy = AccountSession.ActivePolicy, Roles = "CONTENT_MANAGER")]
[Route("api/v1/content/grammar")]
[Produces("application/json")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class GrammarAuthoringController(
    IGrammarAuthoring authoring, ILogger<GrammarAuthoringController> logger) : ControllerBase
{
    [HttpGet]
    public Task<IActionResult> List(CancellationToken cancellationToken) => ExecuteAsync(async () =>
    {
        var level = ReadQuery("level");
        var status = ReadQuery("status");
        if (level is not (null or "N5" or "N4") ||
            status is not (null or "DRAFT" or "PUBLISHED" or "HIDDEN" or "ARCHIVED"))
            throw Invalid("Bộ lọc điểm ngữ pháp không hợp lệ.");
        return Ok(new GrammarAuthoringList(await authoring.ListAsync(level, status, cancellationToken)));
    });

    [HttpPost]
    public Task<IActionResult> CreatePoint(CreateGrammarPointRequest? request, CancellationToken cancellationToken) =>
        ExecuteAsync(async () =>
        {
            if (request is null)
                throw Invalid("Thiếu thông tin điểm ngữ pháp.");
            var pointCode = RequiredText(request.PointCode, 20, "Mã điểm ngữ pháp");
            var title = RequiredText(request.Title, 100, "Tiêu đề");
            if (request.Level is not ("N5" or "N4") || request.LessonNo is < 1)
                throw Invalid("Cấp độ hoặc số thứ tự bài không hợp lệ.");
            var initialVersion = ValidateVersion(request.InitialVersion);
            var result = await authoring.CreatePointAsync(
                new CreateGrammarPoint(pointCode, title, request.Level, request.LessonNo, initialVersion),
                AccountSession.UserId(User), cancellationToken);
            return CreatedAtRoute(nameof(GetPoint), new { grammar_id = result.Id }, result);
        });

    [HttpGet("{grammar_id}", Name = nameof(GetPoint))]
    public Task<IActionResult> GetPoint(
        [FromRoute(Name = "grammar_id")] string grammarId, CancellationToken cancellationToken) =>
        ExecuteAsync(async () =>
        {
            var result = await authoring.GetPointAsync(ReadId(grammarId), cancellationToken);
            return Ok(result ?? throw Missing());
        });

    [HttpPost("{grammar_id}/versions")]
    public Task<IActionResult> CreateVersion(
        [FromRoute(Name = "grammar_id")] string grammarId, GrammarVersionWriteRequest request,
        CancellationToken cancellationToken) => ExecuteAsync(async () =>
    {
        var itemId = ReadId(grammarId);
        var version = await authoring.CreateVersionDraftAsync(
            itemId, ValidateVersion(request), AccountSession.UserId(User), cancellationToken);
        if (version is null) throw Missing();
        return CreatedAtRoute(nameof(GetVersion),
            new { grammar_id = grammarId, version_no = version.VersionNo }, version);
    });

    [HttpGet("{grammar_id}/versions/{version_no}", Name = nameof(GetVersion))]
    public Task<IActionResult> GetVersion(
        [FromRoute(Name = "grammar_id")] string grammarId,
        [FromRoute(Name = "version_no")] string versionNo,
        CancellationToken cancellationToken) => ExecuteAsync(async () =>
    {
        var result = await authoring.GetVersionAsync(ReadId(grammarId), ReadVersionNo(versionNo), cancellationToken);
        return Ok(result ?? throw Missing());
    });

    [HttpPut("{grammar_id}/versions/{version_no}")]
    public Task<IActionResult> UpdateVersionDraft(
        [FromRoute(Name = "grammar_id")] string grammarId,
        [FromRoute(Name = "version_no")] string versionNo,
        GrammarVersionWriteRequest request, CancellationToken cancellationToken) => ExecuteAsync(async () =>
    {
        var result = await authoring.UpdateVersionDraftAsync(
            ReadId(grammarId), ReadVersionNo(versionNo), ValidateVersion(request), AccountSession.UserId(User), cancellationToken);
        return Ok(result ?? throw Missing());
    });

    [HttpDelete("{grammar_id}/versions/{version_no}")]
    public Task<IActionResult> DeleteVersionDraft(
        [FromRoute(Name = "grammar_id")] string grammarId,
        [FromRoute(Name = "version_no")] string versionNo,
        CancellationToken cancellationToken) => ExecuteAsync(async () =>
    {
        if (!await authoring.DeleteVersionDraftAsync(ReadId(grammarId), ReadVersionNo(versionNo), cancellationToken))
            throw Missing();
        return NoContent();
    });

    [HttpPost("{grammar_id}/versions/{version_no}/publish")]
    public Task<IActionResult> PublishVersion(
        [FromRoute(Name = "grammar_id")] string grammarId,
        [FromRoute(Name = "version_no")] string versionNo,
        CancellationToken cancellationToken) => ExecuteAsync(async () =>
    {
        var result = await authoring.PublishVersionAsync(ReadId(grammarId), ReadVersionNo(versionNo), cancellationToken);
        return Ok(result ?? throw Missing());
    });

    [HttpPost("{grammar_id}/versions/{version_no}/archive")]
    public Task<IActionResult> ArchiveVersion(
        [FromRoute(Name = "grammar_id")] string grammarId,
        [FromRoute(Name = "version_no")] string versionNo,
        CancellationToken cancellationToken) => ExecuteAsync(async () =>
    {
        var result = await authoring.ArchiveVersionAsync(ReadId(grammarId), ReadVersionNo(versionNo), cancellationToken);
        return Ok(result ?? throw Missing());
    });

    private async Task<IActionResult> ExecuteAsync(Func<Task<IActionResult>> operation)
    {
        try { return await operation(); }
        catch (GrammarAuthoringException error)
        {
            var status = error.Failure == GrammarAuthoringFailure.Missing
                ? StatusCodes.Status404NotFound
                : StatusCodes.Status409Conflict;
            var code = error.Failure == GrammarAuthoringFailure.Missing
                ? "AUTHORING_TARGET_NOT_FOUND"
                : "AUTHORING_CONFLICT";
            throw new ApiFailureException(status, code, error.Message);
        }
        catch (CurriculumUnavailableException error)
        {
            logger.LogWarning("Không thể soạn ngữ pháp ({ErrorType}). Request ID: {RequestId}",
                error.InnerException?.GetType().Name ?? "MissingConfiguration", HttpContext.TraceIdentifier);
            throw new ApiFailureException(503, "AUTHORING_UNAVAILABLE", "Dịch vụ soạn ngữ pháp tạm thời không khả dụng.");
        }
    }

    private string? ReadQuery(string name)
    {
        var values = Request.Query[name];
        if (values.Count > 1)
            throw Invalid("Mỗi bộ lọc chỉ gửi một lần.");
        return values.Count == 1 ? values[0] : null;
    }

    private static GrammarVersionWrite ValidateVersion(GrammarVersionWriteRequest? request)
    {
        if (request is null)
            throw Invalid("Thiếu nội dung phiên bản ngữ pháp.");
        var structure = RequiredText(request.Structure, 300, "Cấu trúc");
        var explanation = RequiredText(request.Explanation, int.MaxValue, "Giải thích");
        var inputExamples = request.Examples;
        var inputExercises = request.Exercises;
        if (request.Source is not ("SELF" or "AI_ASSISTED" or "REFERENCE") ||
            request.SourceNote?.Length > 300 || HasNull(request.SourceNote) ||
            (request.Source == "REFERENCE" && request.SourceNote is null) ||
            inputExamples is null || inputExercises is null ||
            inputExamples.Length > short.MaxValue || inputExercises.Length > short.MaxValue)
            throw Invalid("Nguồn hoặc danh sách nội dung phiên bản không hợp lệ.");

        var examples = new List<GrammarExampleWrite>(inputExamples.Length);
        foreach (var example in inputExamples)
        {
            if (example is null || example.Source is not ("SELF" or "AI_ASSISTED" or "TATOEBA") ||
                example.MeaningVi?.Length > 500 || example.SourceRef?.Length > 50 ||
                HasNull(example.MeaningVi) || HasNull(example.SourceRef) ||
                (example.Source == "TATOEBA" && example.SourceRef is null))
                throw Invalid("Câu ví dụ hoặc nguồn không hợp lệ.");
            examples.Add(new GrammarExampleWrite(
                RequiredText(example.SentenceJa, 500, "Câu ví dụ"), example.MeaningVi, example.Source, example.SourceRef));
        }

        var exercises = new List<GrammarExerciseWrite>(inputExercises.Length);
        foreach (var exercise in inputExercises)
        {
            var inputOptions = exercise?.Options;
            if (exercise is null || exercise.Type is not ("SINGLE_CHOICE" or "STAR_ORDER") ||
                inputOptions is null || inputOptions.Length != 4 ||
                inputOptions.Any(option => option is null || !ValidText(option.Content, 500)) ||
                inputOptions.Count(option => option.IsCorrect) != 1 ||
                HasNull(exercise.Explanation))
                throw Invalid("Bài tập phải có dạng hợp lệ và đúng bốn lựa chọn, trong đó có một đáp án đúng.");
            exercises.Add(new GrammarExerciseWrite(
                exercise.Type, RequiredText(exercise.Prompt, int.MaxValue, "Câu hỏi"), exercise.Explanation,
                inputOptions.Select(option => new GrammarOptionWrite(option.Content, option.IsCorrect)).ToArray()));
        }

        return new GrammarVersionWrite(structure, explanation, request.Source, request.SourceNote, examples, exercises);
    }

    private static string RequiredText(string? value, int maxLength, string label)
    {
        if (!ValidText(value, maxLength))
            throw Invalid($"{label} không hợp lệ.");
        return value!.Trim();
    }

    private static bool ValidText(string? value, int maxLength) =>
        value is not null && value.Length is > 0 && value.Length <= maxLength &&
        !string.IsNullOrWhiteSpace(value) && !HasNull(value);

    private static bool HasNull(string? value) => value?.Contains('\0') == true;

    private static long ReadId(string? value)
    {
        if (value is null || value.Length is < 1 or > 19 || value.StartsWith('0') ||
            value.Any(character => !char.IsAsciiDigit(character)) ||
            !long.TryParse(value, NumberStyles.None, CultureInfo.InvariantCulture, out var id))
            throw Invalid("Mã điểm ngữ pháp không hợp lệ.");
        return id;
    }

    private static short ReadVersionNo(string? value)
    {
        if (value is null || !short.TryParse(value, NumberStyles.None, CultureInfo.InvariantCulture, out var versionNo) ||
            versionNo < 1)
            throw Invalid("Số phiên bản ngữ pháp không hợp lệ.");
        return versionNo;
    }

    private static ApiFailureException Invalid(string message) => new(400, "INVALID_INPUT", message);

    private static GrammarAuthoringException Missing() =>
        new(GrammarAuthoringFailure.Missing, "Không tìm thấy điểm hoặc phiên bản ngữ pháp.");
}

/// <summary>List of grammar points matching the authoring filters.</summary>
public sealed record GrammarAuthoringList(IReadOnlyList<GrammarAuthoringPoint> Items);

/// <summary>Request to create a grammar point and its initial draft.</summary>
public sealed record CreateGrammarPointRequest
{
    public required string PointCode { get; init; }
    public required string Title { get; init; }
    public required string Level { get; init; }
    public required short LessonNo { get; init; }
    public required GrammarVersionWriteRequest InitialVersion { get; init; }
}

/// <summary>Grammar content submitted when creating or replacing a draft version.</summary>
public sealed record GrammarVersionWriteRequest
{
    public required string Structure { get; init; }
    public required string Explanation { get; init; }
    public required string Source { get; init; }
    public string? SourceNote { get; init; }
    public required GrammarExampleWriteRequest[] Examples { get; init; }
    public required GrammarExerciseWriteRequest[] Exercises { get; init; }
}

/// <summary>Example sentence submitted for a grammar version.</summary>
public sealed record GrammarExampleWriteRequest
{
    public required string SentenceJa { get; init; }
    public string? MeaningVi { get; init; }
    public required string Source { get; init; }
    public string? SourceRef { get; init; }
}

/// <summary>Grammar exercise submitted for a grammar version.</summary>
public sealed record GrammarExerciseWriteRequest
{
    public required string Type { get; init; }
    public required string Prompt { get; init; }
    public required string? Explanation { get; init; }
    public required GrammarOptionWriteRequest[] Options { get; init; }
}

/// <summary>Answer option submitted for a grammar exercise.</summary>
public sealed record GrammarOptionWriteRequest
{
    public required string Content { get; init; }
    public required bool IsCorrect { get; init; }
}
