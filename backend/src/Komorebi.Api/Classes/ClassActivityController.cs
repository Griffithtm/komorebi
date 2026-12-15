using System.Globalization;
using Komorebi.Api.Accounts;
using Komorebi.Api.Common;
using Komorebi.Application.Classes;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;

namespace Komorebi.Api.Classes;

[ApiController]
[Route("api/v1")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class ClassActivityController(IClassActivityStore store, ILogger<ClassActivityController> logger) : ControllerBase
{
    [Authorize(Policy = AccountSession.LearnerPolicy)]
    [HttpGet("classes/teacher-applications/history")]
    public Task<IActionResult> ApplicationHistory(CancellationToken ct) =>
        Run(async () => Ok(new { Items = await store.ApplicationHistoryAsync(
            AccountSession.UserId(User), ct) }));

    [Authorize(Policy = AccountSession.LearnerPolicy)]
    [HttpGet("classes/teacher-applications/history/{application_id}")]
    public Task<IActionResult> ApplicationRecord([FromRoute(Name = "application_id")] string applicationId, CancellationToken ct) =>
        Run(async () => Ok(new { Items = await store.ApplicationRecordAsync(
            AccountSession.UserId(User), ReadId(applicationId), ct) }));

    [Authorize(Policy = AccountSession.TeacherPolicy)]
    [HttpGet("classes/teaching/public-profile")]
    public Task<IActionResult> PublicProfile(CancellationToken ct) =>
        Run(async () => Ok(new { Items = await store.PublicProfileAsync(
            AccountSession.UserId(User), ct) }));

    [Authorize(Policy = AccountSession.TeacherPolicy)]
    [HttpPatch("classes/teaching/visibility")]
    public Task<IActionResult> UpdateVisibility(UpdateVisibilityInput input, CancellationToken ct) =>
        Run(async () => Ok(new { Affected = await store.UpdateVisibilityAsync(
            AccountSession.UserId(User), input.IsExperiencePublic ?? throw Invalid(), input.IsCertificatePublic ?? throw Invalid(), input.IsContactPublic ?? throw Invalid(), ct) }));

    [Authorize(Policy = AccountSession.AdminPolicy)]
    [HttpGet("admin/teachers/{application_id}/impact")]
    public Task<IActionResult> SuspensionImpact([FromRoute(Name = "application_id")] string applicationId, CancellationToken ct) =>
        Run(async () => Ok(new { Items = await store.SuspensionImpactAsync(
            AccountSession.UserId(User), ReadId(applicationId), ct) }));

    [Authorize(Policy = AccountSession.TeacherPolicy)]
    [HttpGet("classes/{class_id}/archive-impact")]
    public Task<IActionResult> ArchiveImpact([FromRoute(Name = "class_id")] string classId, CancellationToken ct) =>
        Run(async () => Ok(new { Items = await store.ArchiveImpactAsync(
            AccountSession.UserId(User), ReadId(classId), ct) }));

    [Authorize(Policy = AccountSession.TeacherPolicy)]
    [HttpGet("classes/{class_id}/members/{learner_id}/results")]
    public Task<IActionResult> MemberResults([FromRoute(Name = "class_id")] string classId, [FromRoute(Name = "learner_id")] string learnerId, CancellationToken ct) =>
        Run(async () => Ok(new { Items = await store.MemberResultsAsync(
            AccountSession.UserId(User), ReadId(classId), ReadId(learnerId), ct) }));

    [Authorize(Policy = AccountSession.LearnerPolicy)]
    [HttpGet("classes/my/{class_id}/summary")]
    public Task<IActionResult> ClassSummary([FromRoute(Name = "class_id")] string classId, CancellationToken ct) =>
        Run(async () => Ok(new { Items = await store.ClassSummaryAsync(
            AccountSession.UserId(User), ReadId(classId), ct) }));

    [Authorize(Policy = AccountSession.TeacherPolicy)]
    [HttpGet("classes/teaching/comparison")]
    public Task<IActionResult> CompareClasses(CancellationToken ct) =>
        Run(async () => Ok(new { Items = await store.CompareClassesAsync(
            AccountSession.UserId(User), ct) }));

    [Authorize(Policy = AccountSession.TeacherPolicy)]
    [HttpGet("classes/{class_id}/reports/assignments")]
    public Task<IActionResult> AssignmentResults([FromRoute(Name = "class_id")] string classId, CancellationToken ct) =>
        Run(async () => Ok(new { Items = await store.AssignmentResultsAsync(
            AccountSession.UserId(User), ReadId(classId), ct) }));

    [Authorize(Policy = AccountSession.TeacherPolicy)]
    [HttpGet("classes/{class_id}/reports/follow-up")]
    public Task<IActionResult> FollowUp([FromRoute(Name = "class_id")] string classId, CancellationToken ct) =>
        Run(async () => Ok(new { Items = await store.FollowUpAsync(
            AccountSession.UserId(User), ReadId(classId), ct) }));

    [Authorize(Policy = AccountSession.TeacherPolicy)]
    [HttpGet("classes/{class_id}/reports/weeks")]
    public Task<IActionResult> WeeklyActivity([FromRoute(Name = "class_id")] string classId, CancellationToken ct) =>
        Run(async () => Ok(new { Items = await store.WeeklyActivityAsync(
            AccountSession.UserId(User), ReadId(classId), ct) }));

    [Authorize(Policy = AccountSession.TeacherPolicy)]
    [HttpGet("classes/{class_id}/reports/exams")]
    public Task<IActionResult> ExamBreakdown([FromRoute(Name = "class_id")] string classId, CancellationToken ct) =>
        Run(async () => Ok(new { Items = await store.ExamBreakdownAsync(
            AccountSession.UserId(User), ReadId(classId), ct) }));

    [Authorize(Policy = AccountSession.TeacherPolicy)]
    [HttpGet("classes/{class_id}/reports/feedback")]
    public Task<IActionResult> CommentLog([FromRoute(Name = "class_id")] string classId, CancellationToken ct) =>
        Run(async () => Ok(new { Items = await store.CommentLogAsync(
            AccountSession.UserId(User), ReadId(classId), ct) }));

    [Authorize(Policy = AccountSession.TeacherPolicy)]
    [HttpGet("classes/{class_id}/reports/unavailable-content")]
    public Task<IActionResult> ContentWarnings([FromRoute(Name = "class_id")] string classId, CancellationToken ct) =>
        Run(async () => Ok(new { Items = await store.ContentWarningsAsync(
            AccountSession.UserId(User), ReadId(classId), ct) }));

    [Authorize(Policy = AccountSession.TeacherPolicy)]
    [HttpGet("classes/{class_id}/assignments/{assignment_id}/reminders")]
    public Task<IActionResult> ReminderAudience([FromRoute(Name = "class_id")] string classId, [FromRoute(Name = "assignment_id")] string assignmentId, CancellationToken ct) =>
        Run(async () => Ok(new { Items = await store.ReminderAudienceAsync(
            AccountSession.UserId(User), ReadId(classId), ReadId(assignmentId), ct) }));

    [Authorize(Policy = AccountSession.TeacherPolicy)]
    [HttpPost("classes/{class_id}/assignments/{assignment_id}/reminders")]
    public Task<IActionResult> SendReminders([FromRoute(Name = "class_id")] string classId, [FromRoute(Name = "assignment_id")] string assignmentId, CancellationToken ct) =>
        Run(async () => Ok(new { Affected = await store.SendRemindersAsync(
            AccountSession.UserId(User), ReadId(classId), ReadId(assignmentId), ct) }));

    [Authorize(Policy = AccountSession.TeacherPolicy)]
    [HttpPatch("classes/{class_id}/assignments/{assignment_id}/feedback")]
    public Task<IActionResult> GroupFeedback([FromRoute(Name = "class_id")] string classId, [FromRoute(Name = "assignment_id")] string assignmentId, GroupFeedbackInput input, CancellationToken ct) =>
        Run(async () => Ok(new { Affected = await store.GroupFeedbackAsync(
            AccountSession.UserId(User), ReadId(classId), ReadId(assignmentId), ReadGroup(input.LearnerIds), ReadComment(input.Comment), ct) }));

    [Authorize(Policy = AccountSession.TeacherPolicy)]
    [HttpPatch("classes/{class_id}/deadlines")]
    public Task<IActionResult> ExtendDeadlines([FromRoute(Name = "class_id")] string classId, ExtendDeadlinesInput input, CancellationToken ct) =>
        Run(async () => Ok(new { Affected = await store.ExtendDeadlinesAsync(
            AccountSession.UserId(User), ReadId(classId), ReadGroup(input.AssignmentIds), AssignmentsController.ReadDeadline(input.DueAt), ct) }));

    [Authorize(Policy = AccountSession.LearnerPolicy)]
    [HttpGet("classes/my-assignments/calendar")]
    public Task<IActionResult> DeadlineCalendar(CancellationToken ct) =>
        Run(async () => Ok(new { Items = await store.DeadlineCalendarAsync(
            AccountSession.UserId(User), ct) }));

    [Authorize(Policy = AccountSession.LearnerPolicy)]
    [HttpGet("classes/my-assignments/feedback")]
    public Task<IActionResult> MyFeedback(CancellationToken ct) =>
        Run(async () => Ok(new { Items = await store.MyFeedbackAsync(
            AccountSession.UserId(User), ct) }));

    [Authorize(Policy = AccountSession.LearnerPolicy)]
    [HttpGet("classes/my-assignments/exam-results")]
    public Task<IActionResult> MyExamResults(CancellationToken ct) =>
        Run(async () => Ok(new { Items = await store.MyExamResultsAsync(
            AccountSession.UserId(User), ct) }));

    [Authorize(Policy = AccountSession.LearnerPolicy)]
    [HttpGet("classes/my-assignments/{assignment_id}/grammar")]
    public Task<IActionResult> GrammarChecklist([FromRoute(Name = "assignment_id")] string assignmentId, CancellationToken ct) =>
        Run(async () => Ok(new { Items = await store.GrammarChecklistAsync(
            AccountSession.UserId(User), ReadId(assignmentId), ct) }));

    [Authorize(Policy = AccountSession.LearnerPolicy)]
    [HttpGet("classes/my-assignments/{assignment_id}/receipt")]
    public Task<IActionResult> SubmissionReceipt([FromRoute(Name = "assignment_id")] string assignmentId, CancellationToken ct) =>
        Run(async () => Ok(new { Items = await store.SubmissionReceiptAsync(
            AccountSession.UserId(User), ReadId(assignmentId), ct) }));

    [Authorize(Policy = AccountSession.TeacherPolicy)]
    [HttpGet("classes/{class_id}/reports/members")]
    public Task<IActionResult> MemberOverview([FromRoute(Name = "class_id")] string classId, CancellationToken ct) =>
        Run(async () => Ok(new { Items = await store.MemberOverviewAsync(
            AccountSession.UserId(User), ReadId(classId), ct) }));

    private async Task<IActionResult> Run(Func<Task<IActionResult>> action)
    {
        try { return await action(); }
        catch (ClassroomFailure error) { throw new ApiFailureException(error.Status, error.Code, error.Message); }
        catch (Exception error) when (error is NpgsqlException or TimeoutException)
        {
            logger.LogWarning("Class activity request failed: {ErrorType}", error.GetType().Name);
            throw new ApiFailureException(503, "CLASS_ACTIVITY_UNAVAILABLE", "Chưa thể tải hoạt động lớp học.");
        }
    }

    private static long ReadId(string? value) => value is { Length: >= 1 and <= 19 } && value[0] != '0' &&
        long.TryParse(value, NumberStyles.None, CultureInfo.InvariantCulture, out var id) && id > 0 ? id : throw Invalid();

    private static long[] ReadGroup(string?[]? values)
    {
        if (values is not { Length: >= 1 and <= 50 }) throw Invalid();
        var ids = values.Select(ReadId).ToArray();
        if (ids.Distinct().Count() != ids.Length) throw Invalid();
        return ids;
    }

    private static string ReadComment(string? value)
    {
        var comment = value?.Trim();
        if (string.IsNullOrEmpty(comment) || value!.Length > 1000 ||
            value.Any(c => char.IsControl(c) && c is not ('\r' or '\n' or '\t'))) throw Invalid();
        return comment;
    }

    private static ApiFailureException Invalid() =>
        new(400, "INVALID_CLASS_ACTIVITY_INPUT", "Kiểm tra mã, nhóm đã chọn và nội dung gửi.");

    public sealed record UpdateVisibilityInput(bool? IsExperiencePublic, bool? IsCertificatePublic, bool? IsContactPublic);
    public sealed record GroupFeedbackInput(string?[]? LearnerIds, string? Comment);
    public sealed record ExtendDeadlinesInput(string?[]? AssignmentIds, string? DueAt);
}
