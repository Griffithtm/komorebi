using Komorebi.Application.Curriculum;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace Komorebi.Tests;

public sealed class FullExamPostgresTests(PracticeDatabase db) : IClassFixture<PracticeDatabase>
{
    [LocalPostgresFact]
    public async Task Full_exam_requires_exact_counts_and_times_before_publish()
    {
        using var scope = db.Services.CreateScope();
        var bank = scope.ServiceProvider.GetRequiredService<IBankAuthoring>();
        var actor = await db.Learner();
        var sections = new List<ExamSectionWrite>();
        foreach (var code in new[] { "VOCABULARY", "GRAMMAR_READING", "LISTENING" })
        {
            var (count, minutes) = FullExamStructure.Section("N5", code);
            var items = new List<ExamSelection>();
            for (var i = 0; i < count; i++)
            {
                var question = await bank.CreateQuestionAsync(new BankQuestionWrite("N5", code, "SINGLE_CHOICE",
                    $"Câu {i + 1}", null, null, code == "LISTENING" ? "audio.mp3" : null, null, null,
                    "SELF", null, [new("A", true), new("B", false), new("C", false), new("D", false)]), actor, default);
                items.Add(new("QUESTION", question.Id, null));
            }
            sections.Add(new(code, (short)minutes, items));
        }
        var valid = new ExamDraftWrite("FULL N5", "N5", "FULL", sections);
        var invalid = sections.ToArray();
        invalid[0] = invalid[0] with { Items = invalid[0].Items.Skip(1).ToArray() };
        var draft = await bank.CreateExamAsync(valid with { Sections = invalid }, actor, default);
        var id = long.Parse(draft.Id);
        await Assert.ThrowsAsync<BankAuthoringException>(() => bank.PublishExamAsync(id, default));
        await bank.UpdateExamAsync(id, valid with { Level = "N4", Sections = sections.Select(s => s with { Items = [] }).ToArray() }, default);
        invalid = sections.ToArray();
        invalid[0] = invalid[0] with { Minutes = 19 };
        await bank.UpdateExamAsync(id, valid with { Sections = invalid }, default);
        await Assert.ThrowsAsync<BankAuthoringException>(() => bank.PublishExamAsync(id, default));
        await bank.UpdateExamAsync(id, valid, default);
        Assert.Equal("PUBLISHED", (await bank.PublishExamAsync(id, default))?.Status);
        Assert.Equal("DRAFT", (await bank.CloneExamAsync(id, null, actor, default))?.Exam.Status);
        Assert.Equal("ARCHIVED", (await bank.ArchiveExamAsync(id, default))?.Status);
    }

}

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
