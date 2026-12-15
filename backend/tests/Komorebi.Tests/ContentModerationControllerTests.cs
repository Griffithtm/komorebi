using System.Reflection;
using System.Security.Claims;
using Komorebi.Api.Common;
using Komorebi.Api.Curriculum;
using Komorebi.Application.Curriculum;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;

namespace Komorebi.Tests;

public sealed class ContentModerationControllerTests
{
    [Fact]
    public void ModerationRequiresActiveAdminRole()
    {
        var authorize = typeof(ContentModerationController).GetCustomAttribute<AuthorizeAttribute>();

        Assert.NotNull(authorize);
        Assert.Equal("ActiveAccount", authorize!.Policy);
        Assert.Equal("ADMIN", authorize.Roles);
    }

    [Fact]
    public async Task HideQuestionRequiresReasonAndOrigin()
    {
        var moderation = new FakeContentModeration();
        var controller = CreateController(moderation);
        controller.HttpContext.Request.Headers["X-Komorebi-Request"] = "1";

        var error = await Assert.ThrowsAsync<ApiFailureException>(
            () => controller.HideQuestion("1", new HideModerationRequest("  "), CancellationToken.None));

        Assert.Equal(400, error.Status);
        Assert.Equal("INVALID_MODERATION_REQUEST", error.ErrorCode);
        Assert.Equal(0, moderation.ChangeQuestionCalls);
    }

    [Fact]
    public async Task HideQuestionReturnsAffectedExamsWithoutChangingThem()
    {
        var moderation = new FakeContentModeration
        {
            QuestionChangeResult = new ModeratedItemResult(
                "QUESTION", "1", true, "Sai nội dung",
                [new AffectedExam("7", "Đề 7", "N5", "SHORT", "PUBLISHED")]),
        };
        var controller = CreateController(moderation);
        controller.HttpContext.Request.Headers["X-Komorebi-Request"] = "1";

        var result = await controller.HideQuestion(
            "1", new HideModerationRequest("  Sai nội dung  "), CancellationToken.None);

        var response = Assert.IsType<OkObjectResult>(result);
        var item = Assert.IsType<ModeratedItemResult>(response.Value);
        Assert.True(item.Hidden);
        Assert.Equal("PUBLISHED", item.AffectedExams[0].Status);
        Assert.Equal("Sai nội dung", moderation.ChangeQuestionReason);
    }

    [Fact]
    public async Task GrammarExerciseQuestionIsNotExposedForIndependentModeration()
    {
        var moderation = new FakeContentModeration { QuestionDetail = null };
        var controller = CreateController(moderation);

        var error = await Assert.ThrowsAsync<ApiFailureException>(
            () => controller.FindQuestion("1", CancellationToken.None));

        Assert.Equal(404, error.Status);
        Assert.Equal("MODERATION_TARGET_NOT_FOUND", error.ErrorCode);
    }

    [Fact]
    public async Task StorageFailureUsesModerationUnavailableCode()
    {
        var moderation = new FakeContentModeration { ListFailure = new CurriculumUnavailableException() };
        var controller = CreateController(moderation);

        var error = await Assert.ThrowsAsync<ApiFailureException>(
            () => controller.List(CancellationToken.None));

        Assert.Equal(503, error.Status);
        Assert.Equal("MODERATION_UNAVAILABLE", error.ErrorCode);
    }

    private static ContentModerationController CreateController(FakeContentModeration moderation)
    {
        var context = new DefaultHttpContext();
        context.User = new ClaimsPrincipal(new ClaimsIdentity(
            [new Claim(ClaimTypes.NameIdentifier, "1")], "test"));
        return new ContentModerationController(moderation, NullLogger<ContentModerationController>.Instance)
        {
            ControllerContext = new ControllerContext { HttpContext = context },
        };
    }

    private sealed class FakeContentModeration : IContentModeration
    {
        public Exception? ListFailure { get; init; }
        public QuestionModerationDetail? QuestionDetail { get; init; }
        public ModeratedItemResult? QuestionChangeResult { get; init; }
        public int ChangeQuestionCalls { get; private set; }
        public string? ChangeQuestionReason { get; private set; }

        public Task<ModerationPage> ListAsync(
            string state, string? source, int page, CancellationToken cancellationToken)
        {
            if (ListFailure is not null)
                return Task.FromException<ModerationPage>(ListFailure);
            return Task.FromResult(new ModerationPage([], page, false));
        }

        public Task<ModerationDetail?> GetAsync(
            ModerationKind kind, long id, CancellationToken cancellationToken) =>
            Task.FromResult<ModerationDetail?>(null);

        public Task<ModerationEntry?> ChangeAsync(
            ModerationKind kind, long id, ModerationAction action, long actor, string? reason, CancellationToken cancellationToken) =>
            Task.FromResult<ModerationEntry?>(null);

        public Task<QuestionModerationDetail?> GetQuestionAsync(
            long id, CancellationToken cancellationToken) =>
            Task.FromResult(QuestionDetail);

        public Task<QuestionGroupModerationDetail?> GetQuestionGroupAsync(
            long id, CancellationToken cancellationToken) =>
            Task.FromResult<QuestionGroupModerationDetail?>(null);

        public Task<ModeratedItemResult?> ChangeQuestionAsync(
            long id, bool hide, long actor, string? reason, CancellationToken cancellationToken)
        {
            ChangeQuestionCalls++;
            ChangeQuestionReason = reason;
            return Task.FromResult(QuestionChangeResult);
        }

        public Task<ModeratedItemResult?> ChangeQuestionGroupAsync(
            long id, bool hide, long actor, string? reason, CancellationToken cancellationToken) =>
            Task.FromResult<ModeratedItemResult?>(null);
    }
}
