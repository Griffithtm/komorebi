using Komorebi.Application.Curriculum;
using Komorebi.Application.Dictionary;
using Komorebi.Infrastructure.Dictionary;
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
        var topic = await bank.CreateTopicAsync("N5", "Chủ đề FULL", default);
        var topicId = long.Parse(topic.Id);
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
                    "SELF", null, [new("A", true), new("B", false), new("C", false), new("D", false)], topicId), actor, default);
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

public sealed class ReportedCurriculumPostgresTests(PracticeDatabase db) : IClassFixture<PracticeDatabase>
{
    [LocalPostgresFact]
    public async Task Reported_curriculum_remains_visible_until_admin_moderates()
    {
        var learner = await db.Learner();
        var admin = await db.Learner();
        await db.Execute("UPDATE user_account SET google_sub=NULL, password_hash=@hash, account_type='ADMIN' WHERE user_id=@id",
            ("hash", BCrypt.Net.BCrypt.HashPassword("Test1234!")), ("id", admin));
        var (item, version) = await db.Grammar(admin);
        var question = (long)(await db.Scalar("SELECT question_id FROM question WHERE grammar_version_id=@version ORDER BY sort_order LIMIT 1", ("version", version)))!;
        using var scope = db.Services.CreateScope();
        var bank = scope.ServiceProvider.GetRequiredService<IBankAuthoring>();
        var topic = await bank.CreateTopicAsync("N5", "Chủ đề báo lỗi", default);
        var topicId = long.Parse(topic.Id);
        var moderation = scope.ServiceProvider.GetRequiredService<IContentModeration>();
        await using var dictionary = new ServiceCollection().AddDictionary(db.ConnectionString).BuildServiceProvider();
        var reports = dictionary.GetRequiredService<IDictionaryReports>();
        var sections = new List<ExamSectionWrite>();
        foreach (var code in new[] { "VOCABULARY", "GRAMMAR_READING", "LISTENING" })
        {
            var items = new List<ExamSelection>();
            for (var i = 0; i < 5; i++)
            {
                var q = await bank.CreateQuestionAsync(new BankQuestionWrite("N5", code, "SINGLE_CHOICE", $"Câu {i + 1}",
                    null, null, code == "LISTENING" ? "audio.mp3" : null, null, null, "SELF", null,
                    [new("A", true), new("B", false), new("C", false), new("D", false)], topicId), admin, default);
                items.Add(new("QUESTION", q.Id, null));
            }
            sections.Add(new(code, 10, items));
        }
        var draft = await bank.CreateExamAsync(new("Đề báo lỗi", "N5", "SHORT", sections), admin, default);
        var listed = await bank.ListQuestionsAsync("N5", null, null, false, default);
        Assert.Equal(15, listed.Count);
        var first = listed.Single(q => q.Id == sections[0].Items[0].QuestionId);
        Assert.Equal(new short[] { 1, 2, 3, 4 }, first.Options.Select(o => o.OptionNo));
        Assert.True(first.Options[0].IsCorrect);
        Assert.Equal(first.Options.ToArray(), (await bank.GetQuestionAsync(long.Parse(first.Id), default))!.Options.ToArray());
        var examId = long.Parse(draft.Id);
        var listedExam = Assert.Single(await bank.ListExamsAsync("N5", "SHORT", null, default));
        Assert.Equal(draft.Id, listedExam.Id);
        Assert.Equal(sections.SelectMany(s => s.Items).Select(i => i.QuestionId),
            listedExam.Sections.SelectMany(s => s.Items).Select(i => i.QuestionId));
        Assert.Null(await reports.SubmitAsync(learner, null, null, examId, "Chưa công bố", default));
        await bank.PublishExamAsync(examId, default);
        Assert.Equal("GRAMMAR", (await reports.SubmitAsync(learner, item, null, null, "Sai giải thích", default))?.ItemKind);
        Assert.Equal("QUESTION", (await reports.SubmitAsync(learner, null, question, null, "Sai đáp án", default))?.ItemKind);
        var examReport = await reports.SubmitAsync(learner, null, null, examId, "Sai đề", default);
        Assert.Equal("EXAM", examReport?.ItemKind);
        await Assert.ThrowsAsync<DictionaryReportAlreadyOpenException>(() => reports.SubmitAsync(learner, null, null, examId, "Trùng", default));
        Assert.Equal("PUBLISHED", (await bank.GetExamAsync(examId, default))?.Status);
        Assert.Equal(3, (await reports.ListForReviewAsync(["GRAMMAR", "QUESTION", "EXAM"], default)).Count);
        var bankQuestion = long.Parse(sections[0].Items[0].QuestionId!);
        Assert.True((await moderation.ChangeQuestionAsync(bankQuestion, true, admin, "Sai đáp án", default))?.Hidden);
        Assert.Equal("HIDDEN", (await moderation.ChangeAsync(ModerationKind.Grammar, version, ModerationAction.Hide, admin, "Sai ngữ pháp", default))?.Status);
        Assert.Equal("HIDDEN", (await moderation.ChangeAsync(ModerationKind.Exam, examId, ModerationAction.Hide, admin, "Sai đề", default))?.Status);
        Assert.Equal("PUBLISHED", (await moderation.ChangeAsync(ModerationKind.Exam, examId, ModerationAction.Restore, admin, null, default))?.Status);
        Assert.Equal("RESOLVED", (await reports.HandleAsync(long.Parse(examReport!.Id), ["GRAMMAR", "QUESTION", "EXAM"],
            admin, "RESOLVED", "Đã kiểm tra", null, default))?.Status);
        Assert.Equal(1L, (long)(await db.Scalar("SELECT count(*) FROM notification WHERE recipient_id=@id AND event_type='REPORT_HANDLED'", ("id", learner)))!);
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
    public async Task Topics_match_question_level_and_survive_cloning()
    {
        using var scope = db.Services.CreateScope();
        var bank = scope.ServiceProvider.GetRequiredService<IBankAuthoring>();
        var actor = await db.Learner();
        var n5 = await bank.CreateTopicAsync("N5", "Gia đình", default);
        var n4 = await bank.CreateTopicAsync("N4", "Công việc", default);
        var write = new BankQuestionWrite("N5", "VOCABULARY", "SINGLE_CHOICE", "家族",
            null, null, null, null, null, "SELF", null,
            [new("A", true), new("B", false), new("C", false), new("D", false)], long.Parse(n5.Id));
        await Assert.ThrowsAsync<BankAuthoringException>(() => bank.CreateQuestionAsync(write with { QuestionTopicId = long.Parse(n4.Id) }, actor, default));
        var question = await bank.CreateQuestionAsync(write, actor, default);
        var clone = await bank.CloneQuestionAsync(long.Parse(question.Id), null, null, actor, default);
        Assert.Equal(n5.Id, clone!.QuestionTopicId);
        Assert.Equal(2, (await bank.ListQuestionsAsync(null, null, null, false, default, long.Parse(n5.Id))).Count);
        Assert.Empty(await bank.ListQuestionsAsync(null, null, null, false, default, long.Parse(n4.Id)));
        var duplicate = await Assert.ThrowsAsync<BankAuthoringException>(() => bank.CreateTopicAsync("N5", " gia đình ", default));
        Assert.Contains("Tên chủ đề", duplicate.Message);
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
