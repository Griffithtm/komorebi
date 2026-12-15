using System.Reflection;
using Komorebi.Api.Common;
using Komorebi.Api.Curriculum;
using Komorebi.Application.Curriculum;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;

namespace Komorebi.Tests;

public sealed class BankAuthoringControllerTests
{
    [Fact]
    public void BankAuthoringRequiresActiveContentManagerRole()
    {
        var authorize = typeof(BankAuthoringController).GetCustomAttribute<AuthorizeAttribute>();
        Assert.NotNull(authorize);
        Assert.Equal("ActiveAccount", authorize!.Policy);
        Assert.Equal("CONTENT_MANAGER", authorize.Roles);
    }

    [Theory]
    [InlineData(3)]
    [InlineData(5)]
    public async Task QuestionRequiresExactlyFourOptions(int count)
    {
        var fake = new FakeBankAuthoring();
        var controller = Create(fake);
        var options = Enumerable.Range(1, count).Select(n => new BankOptionWriteRequest { Content=n.ToString(), IsCorrect=n==1 }).ToArray();
        var request = new BankQuestionWriteRequest { Level="N5",Section="VOCABULARY",Type="SINGLE_CHOICE",Prompt="問題",Source="SELF",Options=options };
        var error=await Assert.ThrowsAsync<ApiFailureException>(()=>controller.CreateQuestion(request,CancellationToken.None));
        Assert.Equal(400,error.Status);Assert.Equal("INVALID_INPUT",error.ErrorCode);Assert.Equal(0,fake.QuestionCreateCalls);
    }

    [Fact]
    public async Task QuestionSortOrderMustBePositive()
    {
        var fake = new FakeBankAuthoring();
        var controller = Create(fake);
        var request = new BankQuestionWriteRequest
        {
            Level="N5", Section="VOCABULARY", Type="SINGLE_CHOICE", Prompt="問題",
            QuestionGroupId="1", SortOrder=0, Source="SELF",
            Options=Enumerable.Range(1, 4).Select(n => new BankOptionWriteRequest { Content=n.ToString(), IsCorrect=n==1 }).ToArray(),
        };

        var error = await Assert.ThrowsAsync<ApiFailureException>(() => controller.CreateQuestion(request, CancellationToken.None));

        Assert.Equal(400, error.Status);
        Assert.Equal("INVALID_INPUT", error.ErrorCode);
        Assert.Equal(0, fake.QuestionCreateCalls);
    }

    [Fact]
    public async Task ClonedQuestionSortOrderMustBePositive()
    {
        var fake = new FakeBankAuthoring();
        var controller = Create(fake);

        var error = await Assert.ThrowsAsync<ApiFailureException>(
            () => controller.CloneQuestion("1", new BankQuestionCloneRequest { QuestionGroupId="2", SortOrder=0 }, CancellationToken.None));

        Assert.Equal(400, error.Status);
        Assert.Equal("INVALID_INPUT", error.ErrorCode);
        Assert.Equal(0, fake.QuestionCloneCalls);
    }

    [Fact]
    public async Task ExamRequiresThreeDistinctSections()
    {
        var fake=new FakeBankAuthoring();var controller=Create(fake);
        var request=new ExamDraftWriteRequest{Title="Đề ngắn",Level="N5",ExamType="SHORT",Sections=[
            new(){Code="VOCABULARY",Minutes=20,Items=[]},
            new(){Code="VOCABULARY",Minutes=20,Items=[]},
            new(){Code="LISTENING",Minutes=20,Items=[]}]};
        var error=await Assert.ThrowsAsync<ApiFailureException>(()=>controller.CreateExam(request,CancellationToken.None));
        Assert.Equal(400,error.Status);Assert.Equal("INVALID_INPUT",error.ErrorCode);Assert.Equal(0,fake.ExamCreateCalls);
    }

    [Fact]
    public async Task FullExamIsRejectedUntilAppendixCountsAreApproved()
    {
        var fake = new FakeBankAuthoring();
        var controller = Create(fake);
        var request = new ExamDraftWriteRequest
        {
            Title = "Đề đầy đủ",
            Level = "N5",
            ExamType = "FULL",
            Sections =
            [
                new() { Code = "VOCABULARY", Minutes = 20, Items = [] },
                new() { Code = "GRAMMAR_READING", Minutes = 20, Items = [] },
                new() { Code = "LISTENING", Minutes = 20, Items = [] },
            ],
        };

        var error = await Assert.ThrowsAsync<ApiFailureException>(
            () => controller.CreateExam(request, CancellationToken.None));

        Assert.Equal(409, error.Status);
        Assert.Equal("AUTHORING_CONFLICT", error.ErrorCode);
        Assert.Equal(0, fake.ExamCreateCalls);
    }

    [Fact]
    public async Task StorageFailureUsesAuthoringUnavailableCode()
    {
        var fake=new FakeBankAuthoring{Unavailable=true};var controller=Create(fake);
        var error=await Assert.ThrowsAsync<ApiFailureException>(()=>controller.ListQuestions(CancellationToken.None));
        Assert.Equal(503,error.Status);Assert.Equal("AUTHORING_UNAVAILABLE",error.ErrorCode);
    }

    private static BankAuthoringController Create(FakeBankAuthoring fake)=>new(fake,NullLogger<BankAuthoringController>.Instance){ControllerContext=new ControllerContext{HttpContext=new DefaultHttpContext()}};

    private sealed class FakeBankAuthoring:IBankAuthoring
    {
        public int QuestionCreateCalls;
        public int QuestionCloneCalls;
        public int ExamCreateCalls;
        public bool Unavailable;
        private Task<T> Check<T>()=>Unavailable?Task.FromException<T>(new CurriculumUnavailableException()):Task.FromResult(default(T)!);
        public Task<IReadOnlyList<BankQuestion>> ListQuestionsAsync(string? level,string? section,long? groupId,bool includeHidden,CancellationToken ct)=>Check<IReadOnlyList<BankQuestion>>();
        public Task<BankQuestion> CreateQuestionAsync(BankQuestionWrite c,long actorId,CancellationToken ct){QuestionCreateCalls++;return Check<BankQuestion>();}
        public Task<BankQuestion?> GetQuestionAsync(long id,CancellationToken ct)=>Check<BankQuestion?>();
        public Task<BankQuestion?> UpdateQuestionAsync(long id,BankQuestionWrite c,CancellationToken ct)=>Check<BankQuestion?>();
        public Task<BankQuestion?> CloneQuestionAsync(long id,long? groupId,short? sort,long actorId,CancellationToken ct){QuestionCloneCalls++;return Check<BankQuestion?>();}
        public Task<IReadOnlyList<QuestionGroup>> ListGroupsAsync(string? level,string? section,bool includeHidden,CancellationToken ct)=>Check<IReadOnlyList<QuestionGroup>>();
        public Task<QuestionGroup> CreateGroupAsync(QuestionGroupWrite c,long actorId,CancellationToken ct)=>Check<QuestionGroup>();
        public Task<QuestionGroup?> GetGroupAsync(long id,CancellationToken ct)=>Check<QuestionGroup?>();
        public Task<QuestionGroup?> UpdateGroupAsync(long id,QuestionGroupWrite c,CancellationToken ct)=>Check<QuestionGroup?>();
        public Task<QuestionGroup?> CloneGroupAsync(long id,long actorId,CancellationToken ct)=>Check<QuestionGroup?>();
        public Task<IReadOnlyList<ExamDraft>> ListExamsAsync(string? level,string? examType,string? status,CancellationToken ct)=>Check<IReadOnlyList<ExamDraft>>();
        public Task<ExamDraft> CreateExamAsync(ExamDraftWrite c,long actorId,CancellationToken ct){ExamCreateCalls++;return Check<ExamDraft>();}
        public Task<ExamDraft?> GetExamAsync(long id,CancellationToken ct)=>Check<ExamDraft?>();
        public Task<ExamDraft?> UpdateExamAsync(long id,ExamDraftWrite c,CancellationToken ct)=>Check<ExamDraft?>();
        public Task<bool> DeleteExamAsync(long id,CancellationToken ct)=>Check<bool>();
        public Task<ExamClone?> CloneExamAsync(long id,string? title,long actorId,CancellationToken ct)=>Check<ExamClone?>();
        public Task<ExamDraft?> PublishExamAsync(long id,CancellationToken ct)=>Check<ExamDraft?>();
        public Task<ExamDraft?> ArchiveExamAsync(long id,CancellationToken ct)=>Check<ExamDraft?>();
    }
}
