namespace Komorebi.Application.Curriculum;

public interface IPublishedCurriculumReader
{
    Task<IReadOnlyList<PublishedExam>> ListExamsAsync(string? level, string? examType, CancellationToken cancellationToken);
    Task<IReadOnlyList<PublishedGrammarPoint>> ListGrammarAsync(long learnerId, string? level, string? status,
        CancellationToken cancellationToken);
    Task<PublishedGrammarDetail?> GetGrammarAsync(long id, CancellationToken cancellationToken);
}

public sealed record PublishedExam(
    string Id, string Title, string Level, string ExamType, bool Reviewed, IReadOnlyList<ExamSection> Sections);

public sealed record ExamSection(string Code, short Minutes, long QuestionCount);

public sealed record PublishedGrammarPoint(string Id, string PointCode, string Title, string Level, short LessonNo, bool Reviewed);

public sealed record PublishedGrammarDetail(
    string Id, string PointCode, string Title, string Level, short LessonNo, bool Reviewed,
    short VersionNo, string Structure, string Explanation, string Source, string? SourceNote,
    IReadOnlyList<GrammarExample> Examples);

public sealed record GrammarExample(string Id, string SentenceJa, string? MeaningVi, string Source, string? SourceRef);

public sealed class CurriculumUnavailableException(Exception? innerException = null)
    : Exception("Published curriculum is temporarily unavailable.", innerException);
