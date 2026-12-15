using Komorebi.Application.Curriculum;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace Komorebi.Tests;

public sealed class CurriculumPostgresTests(PracticeDatabase db) : IClassFixture<PracticeDatabase>
{
    [LocalPostgresFact]
    public async Task Authoring_lists_open_without_filters()
    {
        using var scope = db.Services.CreateScope();
        var bank = scope.ServiceProvider.GetRequiredService<IBankAuthoring>();
        Assert.Empty(await bank.ListQuestionsAsync(null, null, null, false, default));
        Assert.Empty(await bank.ListGroupsAsync(null, null, false, default));
        Assert.Empty(await bank.ListExamsAsync(null, null, null, default));
    }

    [LocalPostgresFact]
    public async Task Grammar_moderation_preserves_question_explanations()
    {
        var (_, version) = await db.Grammar(await db.Learner());
        await db.Execute("UPDATE question SET explanation='Grammar note' WHERE grammar_version_id=@version AND sort_order=1",
            ("version", version));
        using var scope = db.Services.CreateScope();
        var moderation = scope.ServiceProvider.GetRequiredService<IContentModeration>();
        var detail = await moderation.GetAsync(ModerationKind.Grammar, version, default);
        Assert.NotNull(detail);
        Assert.Equal("Grammar note", detail.Questions[0].Explanation);
        Assert.Null(detail.Questions[1].Explanation);
    }
}
