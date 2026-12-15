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

public sealed class GrammarAuthoringControllerTests
{
    [Fact]
    public async Task InvalidStatusIsRejectedBeforeListing()
    {
        var authoring = new FakeGrammarAuthoring();
        var controller = CreateController(authoring);
        controller.HttpContext.Request.QueryString = new QueryString("?status=UNKNOWN");

        var error = await Assert.ThrowsAsync<ApiFailureException>(() => controller.List(CancellationToken.None));

        Assert.Equal(400, error.Status);
        Assert.Equal("INVALID_INPUT", error.ErrorCode);
        Assert.Equal(0, authoring.ListCalls);
    }

    [Fact]
    public async Task MissingGrammarPointUsesAuthoringNotFoundCode()
    {
        var controller = CreateController(new FakeGrammarAuthoring());

        var error = await Assert.ThrowsAsync<ApiFailureException>(() => controller.GetPoint("1", CancellationToken.None));

        Assert.Equal(404, error.Status);
        Assert.Equal("AUTHORING_TARGET_NOT_FOUND", error.ErrorCode);
    }

    [Fact]
    public async Task InvalidLifecycleTransitionUsesAuthoringConflictCode()
    {
        var authoring = new FakeGrammarAuthoring
        {
            ArchiveFailure = new GrammarAuthoringException(
                GrammarAuthoringFailure.Conflict, "Trạng thái phiên bản không hợp lệ."),
        };
        var controller = CreateController(authoring);

        var error = await Assert.ThrowsAsync<ApiFailureException>(
            () => controller.ArchiveVersion("1", "1", CancellationToken.None));

        Assert.Equal(409, error.Status);
        Assert.Equal("AUTHORING_CONFLICT", error.ErrorCode);
    }

    [Fact]
    public async Task UpdatingGrammarExercisesPassesTheCurrentAuthorAsCreator()
    {
        var authoring = new FakeGrammarAuthoring();
        var controller = CreateController(authoring);
        controller.HttpContext.User = new ClaimsPrincipal(new ClaimsIdentity(
            [new Claim(ClaimTypes.NameIdentifier, "42")], "test"));
        var request = new GrammarVersionWriteRequest
        {
            Structure = "A は B です",
            Explanation = "説明",
            Source = "SELF",
            Examples = [new() { SentenceJa = "これは本です。", Source = "SELF" }],
            Exercises =
            [
                new() { Type = "SINGLE_CHOICE", Prompt = "問題", Explanation = null, Options = ValidOptions() },
                new() { Type = "SINGLE_CHOICE", Prompt = "問題二", Explanation = null, Options = ValidOptions() },
            ],
        };

        await Assert.ThrowsAsync<ApiFailureException>(
            () => controller.UpdateVersionDraft("1", "1", request, CancellationToken.None));

        Assert.Equal(42, authoring.UpdateActorId);
    }

    [Fact]
    public async Task StorageFailureUsesAuthoringUnavailableCode()
    {
        var authoring = new FakeGrammarAuthoring { ListFailure = new CurriculumUnavailableException() };
        var controller = CreateController(authoring);

        var error = await Assert.ThrowsAsync<ApiFailureException>(() => controller.List(CancellationToken.None));

        Assert.Equal(503, error.Status);
        Assert.Equal("AUTHORING_UNAVAILABLE", error.ErrorCode);
    }

    [Theory]
    [InlineData(3, 1)]
    [InlineData(4, 0)]
    [InlineData(4, 2)]
    public async Task ExerciseRequiresExactlyFourOptionsAndOneCorrectAnswer(int optionCount, int correctCount)
    {
        var authoring = new FakeGrammarAuthoring();
        var controller = CreateController(authoring);
        var options = Enumerable.Range(0, optionCount)
            .Select(index => new GrammarOptionWriteRequest
            {
                Content = (index + 1).ToString(),
                IsCorrect = index < correctCount,
            })
            .ToArray();
        var request = new CreateGrammarPointRequest
        {
            PointCode = "N5-G01",
            Title = "～は～です",
            Level = "N5",
            LessonNo = 1,
            InitialVersion = new GrammarVersionWriteRequest
            {
                Structure = "A は B です",
                Explanation = "説明",
                Source = "SELF",
                Examples = [],
                Exercises =
                [
                    new GrammarExerciseWriteRequest
                    {
                        Type = "SINGLE_CHOICE",
                        Prompt = "問題",
                        Explanation = null,
                        Options = options,
                    },
                ],
            },
        };

        var error = await Assert.ThrowsAsync<ApiFailureException>(
            () => controller.CreatePoint(request, CancellationToken.None));

        Assert.Equal(400, error.Status);
        Assert.Equal("INVALID_INPUT", error.ErrorCode);
        Assert.Equal(0, authoring.CreatePointCalls);
    }

    [Fact]
    public void AuthoringRequiresActiveContentManagerRole()
    {
        var authorize = typeof(GrammarAuthoringController).GetCustomAttribute<AuthorizeAttribute>();

        Assert.NotNull(authorize);
        Assert.Equal("ActiveAccount", authorize!.Policy);
        Assert.Equal("CONTENT_MANAGER", authorize.Roles);
    }

    private static GrammarAuthoringController CreateController(FakeGrammarAuthoring authoring)
    {
        var controller = new GrammarAuthoringController(authoring, NullLogger<GrammarAuthoringController>.Instance)
        {
            ControllerContext = new ControllerContext { HttpContext = new DefaultHttpContext() },
        };
        return controller;
    }

    private static GrammarOptionWriteRequest[] ValidOptions() =>
    [
        new() { Content = "1", IsCorrect = true },
        new() { Content = "2", IsCorrect = false },
        new() { Content = "3", IsCorrect = false },
        new() { Content = "4", IsCorrect = false },
    ];

    private sealed class FakeGrammarAuthoring : IGrammarAuthoring
    {
        public int ListCalls { get; private set; }
        public int CreatePointCalls { get; private set; }
        public long? UpdateActorId { get; private set; }
        public Exception? ListFailure { get; init; }
        public Exception? ArchiveFailure { get; init; }

        public Task<IReadOnlyList<GrammarAuthoringPoint>> ListAsync(
            string? level, string? status, CancellationToken cancellationToken)
        {
            ListCalls++;
            if (ListFailure is not null)
                return Task.FromException<IReadOnlyList<GrammarAuthoringPoint>>(ListFailure);
            return Task.FromResult<IReadOnlyList<GrammarAuthoringPoint>>([]);
        }

        public Task<GrammarAuthoringPointDetail> CreatePointAsync(
            CreateGrammarPoint command, long actorId, CancellationToken cancellationToken)
        {
            CreatePointCalls++;
            throw new NotImplementedException();
        }

        public Task<GrammarAuthoringPointDetail?> GetPointAsync(long itemId, CancellationToken cancellationToken) =>
            Task.FromResult<GrammarAuthoringPointDetail?>(null);

        public Task<GrammarAuthoringVersion?> CreateVersionDraftAsync(
            long itemId, GrammarVersionWrite command, long actorId, CancellationToken cancellationToken) =>
            throw new NotImplementedException();

        public Task<GrammarAuthoringVersion?> GetVersionAsync(
            long itemId, short versionNo, CancellationToken cancellationToken) =>
            throw new NotImplementedException();

        public Task<GrammarAuthoringVersion?> UpdateVersionDraftAsync(
            long itemId, short versionNo, GrammarVersionWrite command, long actorId, CancellationToken cancellationToken)
        {
            UpdateActorId = actorId;
            return Task.FromResult<GrammarAuthoringVersion?>(null);
        }

        public Task<bool> DeleteVersionDraftAsync(long itemId, short versionNo, CancellationToken cancellationToken) =>
            throw new NotImplementedException();

        public Task<GrammarAuthoringVersion?> PublishVersionAsync(
            long itemId, short versionNo, CancellationToken cancellationToken) =>
            throw new NotImplementedException();

        public Task<GrammarAuthoringVersion?> ArchiveVersionAsync(
            long itemId, short versionNo, CancellationToken cancellationToken) =>
            ArchiveFailure is null
                ? Task.FromResult<GrammarAuthoringVersion?>(null)
                : Task.FromException<GrammarAuthoringVersion?>(ArchiveFailure);
    }
}
