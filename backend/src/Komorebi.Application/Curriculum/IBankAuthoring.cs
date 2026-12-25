namespace Komorebi.Application.Curriculum;

public interface IBankAuthoring
{
    Task<IReadOnlyList<BankQuestion>> ListQuestionsAsync(string? level, string? section, long? groupId, bool includeHidden, CancellationToken cancellationToken, long? topicId = null);
    Task<IReadOnlyList<QuestionTopic>> ListTopicsAsync(string? level, CancellationToken cancellationToken);
    Task<QuestionTopic> CreateTopicAsync(string level, string name, CancellationToken cancellationToken);
    Task<QuestionTopic?> RenameTopicAsync(long id, string name, CancellationToken cancellationToken);
    Task<BankQuestion> CreateQuestionAsync(BankQuestionWrite command, long actorId, CancellationToken cancellationToken);
    Task<BankQuestion?> GetQuestionAsync(long questionId, CancellationToken cancellationToken);
    Task<BankQuestion?> UpdateQuestionAsync(long questionId, BankQuestionWrite command, CancellationToken cancellationToken);
    Task<BankQuestion?> CloneQuestionAsync(long questionId, long? groupId, short? sortOrder, long actorId, CancellationToken cancellationToken);

    Task<IReadOnlyList<QuestionGroup>> ListGroupsAsync(string? level, string? section, bool includeHidden, CancellationToken cancellationToken);
    Task<QuestionGroup> CreateGroupAsync(QuestionGroupWrite command, long actorId, CancellationToken cancellationToken);
    Task<QuestionGroup?> GetGroupAsync(long groupId, CancellationToken cancellationToken);
    Task<QuestionGroup?> UpdateGroupAsync(long groupId, QuestionGroupWrite command, CancellationToken cancellationToken);
    Task<QuestionGroup?> CloneGroupAsync(long groupId, long actorId, CancellationToken cancellationToken);

    Task<IReadOnlyList<ExamDraft>> ListExamsAsync(string? level, string? examType, string? status, CancellationToken cancellationToken);
    Task<ExamDraft> CreateExamAsync(ExamDraftWrite command, long actorId, CancellationToken cancellationToken);
    Task<ExamDraft?> GetExamAsync(long examId, CancellationToken cancellationToken);
    Task<ExamDraft?> UpdateExamAsync(long examId, ExamDraftWrite command, CancellationToken cancellationToken);
    Task<bool> DeleteExamAsync(long examId, CancellationToken cancellationToken);
    Task<ExamClone?> CloneExamAsync(long examId, string? title, long actorId, CancellationToken cancellationToken);
    Task<ExamDraft?> PublishExamAsync(long examId, CancellationToken cancellationToken);
    Task<ExamDraft?> ArchiveExamAsync(long examId, CancellationToken cancellationToken);
}

public enum BankAuthoringFailure { Missing, Conflict }

public sealed class BankAuthoringException(BankAuthoringFailure failure, string message) : Exception(message)
{
    public BankAuthoringFailure Failure { get; } = failure;
}

public sealed record BankOptionWrite(string Content, bool IsCorrect);
public sealed record BankQuestionWrite(
    string Level, string Section, string Type, string Prompt, long? QuestionGroupId, short? SortOrder,
    string? AudioKey, string? ImageKey, string? Explanation, string Source, string? SourceNote,
    IReadOnlyList<BankOptionWrite> Options, long? QuestionTopicId = null);

public sealed record BankOption(short OptionNo, string Content, bool IsCorrect);
public sealed record BankQuestion(
    string Id, string Level, string Section, string Type, string Prompt, long? QuestionGroupId, short? SortOrder,
    string? AudioKey, string? ImageKey, string? Explanation, string Source, string? SourceNote,
    IReadOnlyList<BankOption> Options, bool TakenDown, bool Locked, string? ClonedFromId, string? QuestionTopicId = null);

public sealed record QuestionGroupWrite(
    string Level, string Section, string? Passage, string? AudioKey, string? ImageKey, string Source, string? SourceNote);
public sealed record QuestionGroup(
    string Id, string Level, string Section, string? Passage, string? AudioKey, string? ImageKey,
    string Source, string? SourceNote, bool TakenDown, bool Locked, string? ClonedFromId,
    IReadOnlyList<BankQuestion> Questions);

public sealed record ExamSelection(string Kind, string? QuestionId, string? QuestionGroupId);
public sealed record ExamSectionWrite(string Code, short Minutes, IReadOnlyList<ExamSelection> Items);
public sealed record ExamDraftWrite(string Title, string Level, string ExamType, IReadOnlyList<ExamSectionWrite> Sections);
public sealed record ExamDraft(
    string Id, string Title, string Level, string ExamType, IReadOnlyList<ExamSectionWrite> Sections,
    string Status, string? ClonedFromId, DateTimeOffset? PublishedAt, DateTimeOffset? ReviewedAt);
public sealed record ExamExcludedItem(string Kind, string Id);
public sealed record ExamClone(ExamDraft Exam, IReadOnlyList<ExamExcludedItem> ExcludedItems);

public static class FullExamStructure
{
    public static (int Count, int Minutes) Section(string level, string code) => (level, code) switch
    {
        ("N5", "VOCABULARY") => (21, 20),
        ("N5", "GRAMMAR_READING") => (22, 40),
        ("N5", "LISTENING") => (24, 30),
        ("N4", "VOCABULARY") => (28, 25),
        ("N4", "GRAMMAR_READING") => (29, 55),
        ("N4", "LISTENING") => (28, 35),
        _ => throw new ArgumentOutOfRangeException(nameof(code))
    };
}

public sealed record QuestionTopic(string Id, string Level, string TopicName);
