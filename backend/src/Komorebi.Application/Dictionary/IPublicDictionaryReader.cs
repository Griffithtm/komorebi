namespace Komorebi.Application.Dictionary;

public interface IPublicDictionaryReader
{
    Task<DictionaryPage> SearchAsync(DictionaryFilter filter, CancellationToken cancellationToken);
    Task<DictionaryDetail?> GetAsync(long id, CancellationToken cancellationToken);
    Task<IReadOnlyList<DictionaryTopic>> ListTopicsAsync(string? level, CancellationToken cancellationToken);
}

public sealed record DictionaryFilter(string? Query, string? Kind, string? Level, long? TopicId, int Limit, int Offset);
public sealed record DictionaryPage(IReadOnlyList<DictionaryItem> Items, bool HasMore);
public sealed record DictionaryItem(string Id, string Kind, string Text, string Level, string? Reading,
    string? MeaningVi, bool MeaningViVerified);
public sealed record DictionaryDetail(DictionaryItem Item, IReadOnlyList<string> MeaningsVi, string? MeaningEn,
    DictionaryTopicSummary? Topic, string? Onyomi, string? Kunyomi, string? HanViet, string? Radical,
    short? StrokeCount, string? StrokeSvgKey, string? Furigana, string? PartOfSpeech, string? AudioKey,
    IReadOnlyList<DictionaryExample> Examples, IReadOnlyList<DictionaryItem> RelatedWords);
public sealed record DictionaryTopicSummary(string Id, string Name);
public sealed record DictionaryTopic(string Id, string Name, string Level, short SortOrder, int ItemCount);
public sealed record DictionaryExample(string SentenceJa, string? MeaningVi, string Source, string? SourceRef);

public sealed class DictionaryUnavailableException(Exception? inner = null) : Exception("Dictionary catalog unavailable.", inner);
