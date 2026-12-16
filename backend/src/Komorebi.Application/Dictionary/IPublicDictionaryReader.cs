namespace Komorebi.Application.Dictionary;

/// <summary>
/// Đọc từ điển công khai. learnerId là người học đang đăng nhập: có thì kèm mức thuộc mỗi mục (0 nếu chưa có dòng
/// mastery) và % thuộc mỗi chủ đề (R-02 đến R-04); null với Guest và nhân viên thì hai giá trị này là null.
/// </summary>
public interface IPublicDictionaryReader
{
    // BR-18: trả đủ N5/N4 và chỉ tính tiến độ của người xem.
    Task<IReadOnlyList<DictionaryLevelProgress>> ProgressAsync(long learnerId, CancellationToken cancellationToken);
    Task<DictionaryPage> SearchAsync(DictionaryFilter filter, CancellationToken cancellationToken);
    Task<DictionaryDetail?> GetAsync(long id, long? learnerId, CancellationToken cancellationToken);
    Task<IReadOnlyList<DictionaryTopic>> ListTopicsAsync(string? level, long? learnerId, CancellationToken cancellationToken);
}

public sealed record DictionaryFilter(string? Query, string? Kind, string? Level, long? TopicId, int Limit, int Offset, long? LearnerId, bool? Verified = null, string? ExampleSource = null, bool WithoutTopic = false, string? Radical = null, int? StrokeCount = null, string? Mastery = null, bool Due = false);
public sealed record DictionaryLevelProgress(string Level, int ItemCount, int MasteredCount, int Percent);
public sealed record DictionaryPage(IReadOnlyList<DictionaryItem> Items, bool HasMore);
public sealed record DictionaryItem(string Id, string Kind, string Text, string Level, string? Reading,
    string? MeaningVi, bool MeaningViVerified, int? MasteryLevel);
public sealed record DictionaryDetail(DictionaryItem Item, IReadOnlyList<string> MeaningsVi, string? MeaningEn,
    DictionaryTopicSummary? Topic, string? Onyomi, string? Kunyomi, string? HanViet, string? Radical,
    short? StrokeCount, string? StrokeSvgKey, string? Furigana, string? PartOfSpeech, string? AudioKey,
    IReadOnlyList<DictionaryExample> Examples, IReadOnlyList<DictionaryItem> RelatedWords, IReadOnlyList<DictionaryKanjiPart> KanjiParts);
public sealed record DictionaryKanjiPart(string Id, string Text, string? MeaningVi, string Level);
public sealed record DictionaryTopicSummary(string Id, string Name);
public sealed record DictionaryTopic(string Id, string Name, string Level, short SortOrder, int ItemCount, int? MasteredPercent);
public sealed record DictionaryExample(string SentenceJa, string? MeaningVi, string Source, string? SourceRef);

public sealed class DictionaryUnavailableException(Exception? inner = null) : Exception("Dictionary catalog unavailable.", inner);
