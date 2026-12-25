using System.Globalization;
using Komorebi.Api.Accounts;
using Komorebi.Api.Common;
using Komorebi.Application.Curriculum;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Komorebi.Api.Curriculum;

[ApiController]
[Authorize(Policy = AccountSession.ActivePolicy, Roles = "CONTENT_MANAGER")]
[Route("api/v1/content")]
[Produces("application/json")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class BankAuthoringController(IBankAuthoring authoring, ILogger<BankAuthoringController> logger) : ControllerBase
{
    [HttpGet("question-topics")]
    public Task<IActionResult> ListTopics(CancellationToken ct) => ExecuteAsync(async () =>
    {
        var level = ReadQuery("level");
        if (level is not (null or "N5" or "N4")) throw Invalid("Cấp chủ đề không hợp lệ.");
        return Ok(new { Items = await authoring.ListTopicsAsync(level, ct) });
    });

    [HttpPost("question-topics")]
    public Task<IActionResult> CreateTopic(QuestionTopicWriteRequest request, CancellationToken ct) => ExecuteAsync(async () =>
    {
        if (request is null || request.Level is not ("N5" or "N4")) throw Invalid("Cấp chủ đề không hợp lệ.");
        var result = await authoring.CreateTopicAsync(request.Level, TopicName(request.TopicName), ct);
        return StatusCode(201, result);
    });

    [HttpPut("question-topics/{topic_id}")]
    public Task<IActionResult> RenameTopic([FromRoute(Name = "topic_id")] string id, TopicNameRequest request, CancellationToken ct) => ExecuteAsync(async () =>
    {
        if (request is null) throw Invalid("Thiếu tên chủ đề.");
        var result = await authoring.RenameTopicAsync(ReadId(id, "Mã chủ đề"), TopicName(request.TopicName), ct);
        return result is null ? throw Missing("Chủ đề") : Ok(result);
    });

    private static string TopicName(string? name) => ValidText(name, 100)
        ? name!.Trim() : throw Invalid("Tên chủ đề phải có từ 1 đến 100 ký tự.");

    [HttpGet("questions")]
    public Task<IActionResult> ListQuestions(CancellationToken cancellationToken) => ExecuteAsync(async () =>
    {
        var level = ReadQuery("level"); var section = ReadQuery("section");
        var groupText = ReadQuery("question_group_id");
        var includeText = ReadQuery("include_hidden");
        if (level is not (null or "N5" or "N4") || section is not (null or "VOCABULARY" or "GRAMMAR_READING" or "LISTENING"))
            throw Invalid("Bộ lọc ngân hàng câu hỏi không hợp lệ.");
        long? groupId = null;
        if (groupText is not null)
        {
            groupId = ReadId(groupText, "Mã nhóm câu hỏi");
        }
        if (includeText is not null && !bool.TryParse(includeText, out _))
            throw Invalid("Giá trị include_hidden không hợp lệ.");
        var includeHidden = bool.TryParse(includeText, out var include) && include;
        long? topicId = ReadQuery("question_topic_id") is { } topic ? ReadId(topic, "Mã chủ đề") : null;
        return Ok(new QuestionList(await authoring.ListQuestionsAsync(level, section, groupId, includeHidden, cancellationToken, topicId)));
    });

    [HttpPost("questions")]
    public Task<IActionResult> CreateQuestion(BankQuestionWriteRequest request, CancellationToken cancellationToken) =>
        ExecuteAsync(async () =>
        {
            var command = ValidateQuestion(request);
            var result = await authoring.CreateQuestionAsync(command, AccountSession.UserId(User), cancellationToken);
            return CreatedAtRoute(nameof(GetQuestion), new { question_id = result.Id }, result);
        });

    [HttpGet("questions/{question_id}", Name = nameof(GetQuestion))]
    public Task<IActionResult> GetQuestion([FromRoute(Name = "question_id")] string questionId, CancellationToken cancellationToken) =>
        ExecuteAsync(async () => Ok(await authoring.GetQuestionAsync(ReadId(questionId, "Mã câu hỏi"), cancellationToken) ?? throw Missing("Câu hỏi")));

    [HttpPut("questions/{question_id}")]
    public Task<IActionResult> UpdateQuestion([FromRoute(Name = "question_id")] string questionId, BankQuestionWriteRequest request, CancellationToken cancellationToken) =>
        ExecuteAsync(async () => Ok(await authoring.UpdateQuestionAsync(ReadId(questionId, "Mã câu hỏi"), ValidateQuestion(request), cancellationToken) ?? throw Missing("Câu hỏi")));

    [HttpPost("questions/{question_id}/clone")]
    public Task<IActionResult> CloneQuestion([FromRoute(Name = "question_id")] string questionId, BankQuestionCloneRequest? request, CancellationToken cancellationToken) =>
        ExecuteAsync(async () =>
        {
            long? groupId = null;
            if (request?.QuestionGroupId is not null)
                groupId = ReadId(request.QuestionGroupId, "Mã nhóm câu hỏi");
            if ((groupId is null) != (request?.SortOrder is null) || request?.SortOrder is < 1)
                throw Invalid("sort_order bắt buộc khi gắn câu vào nhóm.");
            var result = await authoring.CloneQuestionAsync(ReadId(questionId, "Mã câu hỏi"), groupId, request?.SortOrder, AccountSession.UserId(User), cancellationToken);
            if (result is null) throw Missing("Câu hỏi");
            return CreatedAtRoute(nameof(GetQuestion), new { question_id = result.Id }, result);
        });

    [HttpGet("question-groups")]
    public Task<IActionResult> ListGroups(CancellationToken cancellationToken) => ExecuteAsync(async () =>
    {
        var level = ReadQuery("level"); var section = ReadQuery("section"); var includeText = ReadQuery("include_hidden");
        if (level is not (null or "N5" or "N4") || section is not (null or "VOCABULARY" or "GRAMMAR_READING" or "LISTENING"))
            throw Invalid("Bộ lọc nhóm câu hỏi không hợp lệ.");
        if (includeText is not null && !bool.TryParse(includeText, out _))
            throw Invalid("Giá trị include_hidden không hợp lệ.");
        var includeHidden = bool.TryParse(includeText, out var include) && include;
        return Ok(new GroupList(await authoring.ListGroupsAsync(level, section, includeHidden, cancellationToken)));
    });

    [HttpPost("question-groups")]
    public Task<IActionResult> CreateGroup(QuestionGroupWriteRequest request, CancellationToken cancellationToken) =>
        ExecuteAsync(async () =>
        {
            var command = ValidateGroup(request);
            var result = await authoring.CreateGroupAsync(command, AccountSession.UserId(User), cancellationToken);
            return CreatedAtRoute(nameof(GetGroup), new { group_id = result.Id }, result);
        });

    [HttpGet("question-groups/{group_id}", Name = nameof(GetGroup))]
    public Task<IActionResult> GetGroup([FromRoute(Name = "group_id")] string groupId, CancellationToken cancellationToken) =>
        ExecuteAsync(async () => Ok(await authoring.GetGroupAsync(ReadId(groupId, "Mã nhóm câu hỏi"), cancellationToken) ?? throw Missing("Nhóm câu hỏi")));

    [HttpPut("question-groups/{group_id}")]
    public Task<IActionResult> UpdateGroup([FromRoute(Name = "group_id")] string groupId, QuestionGroupWriteRequest request, CancellationToken cancellationToken) =>
        ExecuteAsync(async () => Ok(await authoring.UpdateGroupAsync(ReadId(groupId, "Mã nhóm câu hỏi"), ValidateGroup(request), cancellationToken) ?? throw Missing("Nhóm câu hỏi")));

    [HttpPost("question-groups/{group_id}/clone")]
    public Task<IActionResult> CloneGroup([FromRoute(Name = "group_id")] string groupId, CancellationToken cancellationToken) =>
        ExecuteAsync(async () =>
        {
            var result = await authoring.CloneGroupAsync(ReadId(groupId, "Mã nhóm câu hỏi"), AccountSession.UserId(User), cancellationToken);
            if (result is null) throw Missing("Nhóm câu hỏi");
            return CreatedAtRoute(nameof(GetGroup), new { group_id = result.Id }, result);
        });

    [HttpGet("exams")]
    public Task<IActionResult> ListExams(CancellationToken cancellationToken) => ExecuteAsync(async () =>
    {
        var level = ReadQuery("level"); var examType = ReadQuery("exam_type"); var status = ReadQuery("status");
        if (level is not (null or "N5" or "N4") || examType is not (null or "FULL" or "SHORT") ||
            status is not (null or "DRAFT" or "PUBLISHED" or "HIDDEN" or "ARCHIVED"))
            throw Invalid("Bộ lọc đề không hợp lệ.");
        return Ok(new ExamList(await authoring.ListExamsAsync(level, examType, status, cancellationToken)));
    });

    [HttpPost("exams")]
    public Task<IActionResult> CreateExam(ExamDraftWriteRequest request, CancellationToken cancellationToken) =>
        ExecuteAsync(async () =>
        {
            var command = ValidateExam(request);
            var result = await authoring.CreateExamAsync(command, AccountSession.UserId(User), cancellationToken);
            return CreatedAtRoute(nameof(GetExam), new { exam_id = result.Id }, result);
        });

    [HttpGet("exams/{exam_id}", Name = nameof(GetExam))]
    public Task<IActionResult> GetExam([FromRoute(Name = "exam_id")] string examId, CancellationToken cancellationToken) =>
        ExecuteAsync(async () => Ok(await authoring.GetExamAsync(ReadId(examId, "Mã đề"), cancellationToken) ?? throw Missing("Đề")));

    [HttpPut("exams/{exam_id}")]
    public Task<IActionResult> UpdateExam([FromRoute(Name = "exam_id")] string examId, ExamDraftWriteRequest request, CancellationToken cancellationToken) =>
        ExecuteAsync(async () =>
        {
            var command = ValidateExam(request);
            return Ok(await authoring.UpdateExamAsync(ReadId(examId, "Mã đề"), command, cancellationToken) ?? throw Missing("Đề"));
        });

    [HttpDelete("exams/{exam_id}")]
    public Task<IActionResult> DeleteExam([FromRoute(Name = "exam_id")] string examId, CancellationToken cancellationToken) =>
        ExecuteAsync(async () => { if (!await authoring.DeleteExamAsync(ReadId(examId, "Mã đề"), cancellationToken)) throw Missing("Đề"); return NoContent(); });

    [HttpPost("exams/{exam_id}/clone")]
    public Task<IActionResult> CloneExam([FromRoute(Name = "exam_id")] string examId, ExamCloneRequest? request, CancellationToken cancellationToken) =>
        ExecuteAsync(async () =>
        {
            if (request?.Title?.Length > 200) throw Invalid("Tiêu đề đề không hợp lệ.");
            var result = await authoring.CloneExamAsync(ReadId(examId, "Mã đề"), request?.Title, AccountSession.UserId(User), cancellationToken);
            if (result is null) throw Missing("Đề");
            return CreatedAtRoute(nameof(GetExam), new { exam_id = result.Exam.Id }, result);
        });

    [HttpPost("exams/{exam_id}/publish")]
    public Task<IActionResult> PublishExam([FromRoute(Name = "exam_id")] string examId, CancellationToken cancellationToken) =>
        ExecuteAsync(async () => Ok(await authoring.PublishExamAsync(ReadId(examId, "Mã đề"), cancellationToken) ?? throw Missing("Đề")));

    [HttpPost("exams/{exam_id}/archive")]
    public Task<IActionResult> ArchiveExam([FromRoute(Name = "exam_id")] string examId, CancellationToken cancellationToken) =>
        ExecuteAsync(async () => Ok(await authoring.ArchiveExamAsync(ReadId(examId, "Mã đề"), cancellationToken) ?? throw Missing("Đề")));

    private async Task<IActionResult> ExecuteAsync(Func<Task<IActionResult>> operation)
    {
        try { return await operation(); }
        catch (BankAuthoringException error)
        {
            var status = error.Failure == BankAuthoringFailure.Missing ? 404 : 409;
            var code = error.Failure == BankAuthoringFailure.Missing ? "AUTHORING_TARGET_NOT_FOUND" : "AUTHORING_CONFLICT";
            throw new ApiFailureException(status, code, error.Message);
        }
        catch (CurriculumUnavailableException error)
        {
            logger.LogWarning("Không thể soạn ngân hàng đề ({ErrorType}). Request ID: {RequestId}",
                error.InnerException?.GetType().Name ?? "MissingConfiguration", HttpContext.TraceIdentifier);
            throw new ApiFailureException(503, "AUTHORING_UNAVAILABLE", "Dịch vụ soạn ngân hàng đề tạm thời không khả dụng.");
        }
    }

    private string? ReadQuery(string name) { var values = Request.Query[name]; if (values.Count > 1) throw Invalid("Mỗi bộ lọc chỉ gửi một lần."); return values.Count == 1 ? values[0] : null; }
    private static BankAuthoringException Missing(string name) => new(BankAuthoringFailure.Missing, $"Không tìm thấy {name.ToLowerInvariant()}.");
    private static ApiFailureException Invalid(string message) => new(400, "INVALID_INPUT", message);
    private static BankAuthoringException Conflict(string message) => new(BankAuthoringFailure.Conflict, message);
    private static long ReadId(string? value, string label)
    {
        if (value is null || value.Length is < 1 or > 19 || value.StartsWith('0') || value.Any(c => !char.IsAsciiDigit(c)) ||
            !long.TryParse(value, NumberStyles.None, CultureInfo.InvariantCulture, out var id)) throw Invalid($"{label} không hợp lệ.");
        return id;
    }
    private static bool HasNull(string? value) => value?.Contains('\0') == true;
    private static bool ValidText(string? value, int max) => value is not null && value.Length > 0 && value.Length <= max && !string.IsNullOrWhiteSpace(value) && !HasNull(value);
    private static BankQuestionWrite ValidateQuestion(BankQuestionWriteRequest request)
    {
        if (request is null) throw Invalid("Thiếu câu hỏi.");
        var topicId = ReadId(request.QuestionTopicId, "Chủ đề câu hỏi");
        if (request.Level is not ("N5" or "N4") || request.Section is not ("VOCABULARY" or "GRAMMAR_READING" or "LISTENING") ||
            request.Type is not ("SINGLE_CHOICE" or "STAR_ORDER") || !ValidText(request.Prompt, int.MaxValue) ||
            request.Source is not ("SELF" or "AI_ASSISTED" or "REFERENCE") ||
            (request.Source == "REFERENCE" && string.IsNullOrWhiteSpace(request.SourceNote)) ||
            request.Options is null || request.Options.Length != 4 ||
            request.Options.Any(o => o is null || !ValidText(o.Content, 500)) ||
            request.Options.Count(o => o.IsCorrect) != 1 ||
            (request.QuestionGroupId is null) != (request.SortOrder is null) ||
            request.SortOrder is < 1 ||
            (request.Section == "LISTENING" && request.QuestionGroupId is null && string.IsNullOrWhiteSpace(request.AudioKey)))
            throw Invalid("Câu hỏi phải có cấp, phần, nguồn, đúng 4 lựa chọn và một đáp án đúng.");
        if (request.AudioKey?.Length > 300 || request.ImageKey?.Length > 300 || request.SourceNote?.Length > 300 ||
            HasNull(request.AudioKey) || HasNull(request.ImageKey) || HasNull(request.SourceNote) || HasNull(request.Explanation))
            throw Invalid("Trường âm thanh, hình ảnh, nguồn hoặc giải thích không hợp lệ.");
        long? groupId = request.QuestionGroupId is null ? null : ReadId(request.QuestionGroupId, "Mã nhóm câu hỏi");
        return new BankQuestionWrite(request.Level, request.Section, request.Type, request.Prompt.Trim(), groupId, request.SortOrder,
            request.AudioKey, request.ImageKey, request.Explanation, request.Source, request.SourceNote,
            request.Options.Select(o => new BankOptionWrite(o.Content.Trim(), o.IsCorrect)).ToArray(), topicId);
    }
    private static QuestionGroupWrite ValidateGroup(QuestionGroupWriteRequest request)
    {
        if (request is null || request.Level is not ("N5" or "N4") || request.Section is not ("VOCABULARY" or "GRAMMAR_READING" or "LISTENING") ||
            request.Source is not ("SELF" or "AI_ASSISTED" or "REFERENCE") ||
            (request.Source == "REFERENCE" && string.IsNullOrWhiteSpace(request.SourceNote)) ||
            string.IsNullOrWhiteSpace(request.Passage) && string.IsNullOrWhiteSpace(request.AudioKey) && string.IsNullOrWhiteSpace(request.ImageKey) ||
            request.AudioKey?.Length > 300 || request.ImageKey?.Length > 300 || request.SourceNote?.Length > 300 ||
            HasNull(request.Passage) || HasNull(request.AudioKey) || HasNull(request.ImageKey) || HasNull(request.SourceNote))
            throw Invalid("Nhóm câu hỏi không hợp lệ.");
        return new QuestionGroupWrite(request.Level, request.Section, request.Passage, request.AudioKey, request.ImageKey, request.Source, request.SourceNote);
    }
    private static ExamDraftWrite ValidateExam(ExamDraftWriteRequest request)
    {
        if (request is null || request.Title is not { Length: > 0 and <= 200 } || HasNull(request.Title) || string.IsNullOrWhiteSpace(request.Title) ||
            request.Level is not ("N5" or "N4") || request.ExamType is not ("FULL" or "SHORT") ||
            request.Sections is null || request.Sections.Length != 3)
            throw Invalid("Đề phải có tiêu đề, cấp, loại và đúng ba phần.");
        var codes = request.Sections.Select(s => s?.Code).Distinct().Count();
        if (codes != 3 || request.Sections.Any(s => s is null || s.Code is not ("VOCABULARY" or "GRAMMAR_READING" or "LISTENING") ||
            s.Minutes is < 1 or > 32767 || s.Items is null))
            throw Invalid("Ba phần đề phải là VOCABULARY, GRAMMAR_READING, LISTENING với thời gian dương.");
        var sections = request.Sections.Select(s => new ExamSectionWrite(s.Code, (short)s.Minutes,
            s.Items.Select(i => i switch
            {
                null => throw Invalid("Phần tử đề không hợp lệ."),
                { Kind: "QUESTION", QuestionId: not null, QuestionGroupId: null } => new ExamSelection("QUESTION", ReadId(i.QuestionId, "Mã câu hỏi").ToString(CultureInfo.InvariantCulture), null),
                { Kind: "QUESTION_GROUP", QuestionId: null, QuestionGroupId: not null } => new ExamSelection("QUESTION_GROUP", null, ReadId(i.QuestionGroupId, "Mã nhóm câu hỏi").ToString(CultureInfo.InvariantCulture)),
                _ => throw Invalid("Phần tử đề không hợp lệ.")
            }).ToArray())).ToArray();
        return new ExamDraftWrite(request.Title.Trim(), request.Level, request.ExamType, sections);
    }
}

public sealed record QuestionList(IReadOnlyList<BankQuestion> Items);
public sealed record GroupList(IReadOnlyList<QuestionGroup> Items);
public sealed record ExamList(IReadOnlyList<ExamDraft> Items);
public sealed record BankOptionWriteRequest { public required string Content { get; init; } public required bool IsCorrect { get; init; } }
public sealed record BankQuestionWriteRequest
{
    public required string Level { get; init; } public required string Section { get; init; } public required string Type { get; init; }
    public required string Prompt { get; init; } public string? QuestionTopicId { get; init; } public string? QuestionGroupId { get; init; } public short? SortOrder { get; init; }
    public string? AudioKey { get; init; } public string? ImageKey { get; init; } public string? Explanation { get; init; }
    public required string Source { get; init; } public string? SourceNote { get; init; }
    public required BankOptionWriteRequest[] Options { get; init; }
}
public sealed record BankQuestionCloneRequest { public string? QuestionGroupId { get; init; } public short? SortOrder { get; init; } }
public sealed record QuestionGroupWriteRequest
{
    public required string Level { get; init; } public required string Section { get; init; } public string? Passage { get; init; }
    public string? AudioKey { get; init; } public string? ImageKey { get; init; } public required string Source { get; init; } public string? SourceNote { get; init; }
}
public sealed record ExamSelectionRequest { public required string Kind { get; init; } public string? QuestionId { get; init; } public string? QuestionGroupId { get; init; } }
public sealed record ExamSectionWriteRequest { public required string Code { get; init; } public required short Minutes { get; init; } public required ExamSelectionRequest[] Items { get; init; } }
public sealed record ExamDraftWriteRequest { public required string Title { get; init; } public required string Level { get; init; } public required string ExamType { get; init; } public required ExamSectionWriteRequest[] Sections { get; init; } }
public sealed record ExamCloneRequest { public string? Title { get; init; } }

public sealed record QuestionTopicWriteRequest { public required string Level { get; init; } public required string TopicName { get; init; } }
public sealed record TopicNameRequest { public required string TopicName { get; init; } }
