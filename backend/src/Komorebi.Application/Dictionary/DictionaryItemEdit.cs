using System.Globalization;
using System.Text.Json;

namespace Komorebi.Application.Dictionary;

/// <summary>
/// Bước 1 của sửa mục từ (R-11, R-12): đọc và kiểm phần thân PATCH. Chưa đụng CSDL.
/// Chỉ trường có trong thân mới được sửa; gửi null để xóa giá trị của trường được phép rỗng.
/// </summary>
/// <param name="Columns">Cột study_item cần đổi (khóa = tên cột, giá trị dạng chữ, null = xóa). Gồm cả topic_id.</param>
/// <param name="MeaningsVi">Danh sách nghĩa mới, nghĩa đầu là nghĩa chính; null = không đổi.</param>
/// <param name="MeaningVerified">Xác nhận hoặc bỏ xác nhận nghĩa; null = không đổi.</param>
/// <param name="Examples">Danh sách câu ví dụ mới (chỉ WORD); null = không đổi.</param>
public sealed record DictionaryItemEdit(IReadOnlyDictionary<string, string?> Columns, IReadOnlyList<string>? MeaningsVi,
    bool? MeaningVerified, IReadOnlyList<DictionaryExample>? Examples)
{
    public static readonly string[] ChangeFields = ["MEANING_VI", "MEANING_EN", "MEANING_VI_VERIFIED", "ONYOMI", "KUNYOMI", "HAN_VIET", "READING", "FURIGANA", "LEVEL", "TOPIC", "STROKE_COUNT", "RADICAL", "PART_OF_SPEECH", "EXAMPLE"];

    // BR-20: dựng PATCH từ lịch sử để hoàn tác vẫn qua nguyên bộ kiểm hợp lệ của sửa mục.
    public static DictionaryItemEdit FromChange(string field, string? oldValue)
    {
        if (field == "EXAMPLE" || ((field is "MEANING_VI" or "LEVEL" or "READING") && string.IsNullOrWhiteSpace(oldValue)))
            throw new DictionaryRevertNotSupportedException();
        if (!ChangeFields.Contains(field)) throw Invalid("Trường lịch sử không hợp lệ.");
        var key = field switch { "MEANING_VI" => "meanings_vi", "LEVEL" => "level", "TOPIC" => "topic_id", _ => field.ToLowerInvariant() };
        object? value = field switch
        {
            "MEANING_VI" => oldValue!.Split(';', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries),
            "MEANING_VI_VERIFIED" => bool.TryParse(oldValue, out var verified) ? verified : throw Invalid("Giá trị xác nhận cũ không hợp lệ."),
            "STROKE_COUNT" => int.TryParse(oldValue, NumberStyles.None, CultureInfo.InvariantCulture, out var strokes) ? strokes : throw Invalid("Số nét cũ không hợp lệ."),
            _ => oldValue,
        };
        if (value is string[] { Length: 0 }) throw new DictionaryRevertNotSupportedException();
        return Parse(JsonSerializer.SerializeToElement(new Dictionary<string, object?> { [key] = value }));
    }

    // Trường chữ được phép rỗng và độ dài tối đa (= độ dài cột trong CSDL).
    private static readonly Dictionary<string, int> TextFields = new()
    {
        ["meaning_en"] = 300, ["han_viet"] = 100, ["onyomi"] = 100, ["kunyomi"] = 100,
        ["radical"] = 10, ["furigana"] = 200, ["part_of_speech"] = 50,
    };

    private static readonly string[] KanjiOnlyFields = ["stroke_count", "onyomi", "kunyomi", "han_viet", "radical"];
    private static readonly string[] WordOnlyFields = ["reading", "furigana", "part_of_speech", "examples"];

    public static DictionaryItemEdit Parse(JsonElement body)
    {
        if (body.ValueKind != JsonValueKind.Object || !body.EnumerateObject().Any())
            throw Invalid("Gửi ít nhất một trường cần sửa.");

        var columns = new Dictionary<string, string?>();
        IReadOnlyList<string>? meanings = null;
        bool? verified = null;
        IReadOnlyList<DictionaryExample>? examples = null;
        foreach (var field in body.EnumerateObject())
        {
            var value = field.Value;
            switch (field.Name)
            {
                case "meanings_vi":
                    meanings = ReadMeanings(value);
                    break;
                case "meaning_vi_verified":
                    verified = value.ValueKind is JsonValueKind.True or JsonValueKind.False
                        ? value.GetBoolean()
                        : throw Invalid("meaning_vi_verified phải là true hoặc false.");
                    break;
                case "stroke_count":
                    columns["stroke_count"] = value.ValueKind == JsonValueKind.Number && value.TryGetInt16(out var strokes) && strokes is >= 1 and <= 30
                        ? strokes.ToString(CultureInfo.InvariantCulture)
                        : throw Invalid("stroke_count phải là số từ 1 đến 30.");
                    break;
                case "reading":   // khóa nhận diện của từ nên không được rỗng
                    columns["reading"] = Text(value, "reading", 40) ?? throw Invalid("reading không được rỗng.");
                    break;
                case "level":
                    columns["level_code"] = value.ValueKind == JsonValueKind.String && value.GetString() is "N5" or "N4"
                        ? value.GetString() : throw Invalid("level chỉ nhận N5 hoặc N4.");
                    break;
                case "topic_id":
                    columns["topic_id"] = value.ValueKind == JsonValueKind.Null ? null : Id(value);
                    break;
                case "examples":
                    examples = ReadExamples(value);
                    break;
                default:
                    if (!TextFields.TryGetValue(field.Name, out var maxLength)) throw Invalid($"Không sửa được trường {field.Name}.");
                    columns[field.Name] = Text(value, field.Name, maxLength);
                    break;
            }
        }

        return new DictionaryItemEdit(columns, meanings, verified, examples);
    }

    /// <summary>Trường đầu tiên không thuộc loại mục (ví dụ onyomi khi sửa WORD), hoặc null nếu hợp lệ.</summary>
    public string? FieldNotAllowedFor(string kind)
    {
        var fields = Examples is null ? Columns.Keys : Columns.Keys.Append("examples");
        return fields.FirstOrDefault((kind == "KANJI" ? WordOnlyFields : KanjiOnlyFields).Contains);
    }

    private static string? Text(JsonElement value, string name, int maxLength)
    {
        if (value.ValueKind == JsonValueKind.Null) return null;
        if (value.ValueKind != JsonValueKind.String) throw Invalid($"{name} phải là chữ.");
        var text = DictionaryFieldRules.Clean(value.GetString()!);
        if (text.Length > maxLength) throw Invalid($"{name} dài quá {maxLength} ký tự.");
        if (text == "") return null;
        return DictionaryFieldRules.Check(name, text) is { } error ? throw Invalid(error) : text;
    }

    private static string Id(JsonElement value) =>
        value.ValueKind == JsonValueKind.String && long.TryParse(value.GetString(), NumberStyles.None, CultureInfo.InvariantCulture, out var id) && id > 0
            ? id.ToString(CultureInfo.InvariantCulture)
            : throw Invalid("topic_id phải là mã chủ đề dạng chuỗi số.");

    private static IReadOnlyList<string> ReadMeanings(JsonElement value)
    {
        if (value.ValueKind != JsonValueKind.Array) throw Invalid("meanings_vi phải là danh sách.");
        var meanings = value.EnumerateArray().Select(meaning => Text(meaning, "Nghĩa", 200) ?? throw Invalid("Nghĩa không được rỗng.")).ToList();
        if (meanings.Count is < 1 or > 10) throw Invalid("Cần từ 1 đến 10 nghĩa.");
        if (meanings.Distinct().Count() != meanings.Count) throw Invalid("Các nghĩa không được trùng nhau.");
        if (meanings.Select(meaning => DictionaryFieldRules.Check("meaning_vi", meaning)).FirstOrDefault(error => error is not null) is { } invalid) throw Invalid(invalid);
        return meanings;
    }

    private static IReadOnlyList<DictionaryExample> ReadExamples(JsonElement value)
    {
        if (value.ValueKind != JsonValueKind.Array || value.GetArrayLength() > 10) throw Invalid("examples phải là danh sách tối đa 10 câu.");
        return value.EnumerateArray().Select(example =>
        {
            if (example.ValueKind != JsonValueKind.Object) throw Invalid("Mỗi câu ví dụ phải là một object.");
            string? Field(string name, int maxLength, string? rule = null) => example.TryGetProperty(name, out var property) ? Text(property, rule ?? name, maxLength) : null;

            var sentence = Field("sentence_ja", 500) ?? throw Invalid("Câu ví dụ phải có câu tiếng Nhật.");
            var source = Field("source", 20);
            var sourceRef = Field("source_ref", 50);
            if (source is not ("TATOEBA" or "SELF" or "AI_ASSISTED")) throw Invalid("source chỉ nhận TATOEBA, SELF hoặc AI_ASSISTED.");
            if (source == "TATOEBA" && sourceRef is null) throw Invalid("Câu lấy từ Tatoeba cần source_ref để ghi nguồn.");
            return new DictionaryExample(sentence, Field("meaning_vi", 500, "example_meaning"), source, sourceRef);
        }).ToList();
    }

    private static InvalidDictionaryEditException Invalid(string message) => new(message);
}

public sealed record DictionaryItemChange(string Id, string FieldName, string? OldValue, string? NewValue, string Source,
    string ChangedBy, DateTime ChangedAt);

public sealed class InvalidDictionaryEditException(string message) : Exception(message);

public sealed record DictionaryTopicStats(string Id, string Name, string Level, short SortOrder,
    int ItemCount, int KanjiCount, int WordCount, int UnverifiedCount);
public sealed class DictionaryTopicNotEmptyException : Exception;

public sealed class DictionaryTopicNotFoundException : Exception;

public sealed class DictionaryTopicExistsException : Exception;

public sealed class DictionaryTopicLevelMismatchException(string message) : Exception(message);

public sealed class DictionaryItemConflictException : Exception;

public sealed class DictionaryItemExistsException : Exception;
public sealed class DictionaryChangeOutdatedException : Exception;
public sealed class DictionaryRevertNotSupportedException : Exception;

/// <summary>Bước 2 của sửa mục từ: ghi vào CSDL và đọc lịch sử sửa.</summary>
public interface IDictionaryEditor
{
    // FR-807: tổng hợp theo nhóm trong một truy vấn, không đọc từng mục.
    Task<DictionaryDashboard> DashboardAsync(CancellationToken cancellationToken);
    // BR-20: chỉ hai mươi thay đổi gần nhất của chính người biên tập.
    Task<IReadOnlyList<DictionaryRecentChange>> MyChangesAsync(long staffId, CancellationToken cancellationToken);
    // FR-807: chỉ đọc thông báo của chính mình, không đổi trạng thái đọc thuộc BF-01.
    Task<IReadOnlyList<DictionaryTakenDown>> TakenDownAsync(long staffId, CancellationToken cancellationToken);

    // BR-19, BR-20: dùng bộ kiểm nhập và ghi từng trường tạo tay nguồn MANUAL.
    Task<long> CreateItemAsync(DictionaryImportRow row, long staffId, CancellationToken cancellationToken);

    // BR-20: null nếu có mã không phải kanji/từ; chỉ đếm những mục vừa được xác nhận.
    Task<int?> VerifyItemsAsync(IReadOnlyList<long> itemIds, long staffId, CancellationToken cancellationToken);

    /// <returns>false nếu không có kanji hoặc từ mang mã này.</returns>
    Task<bool> UpdateAsync(long itemId, DictionaryItemEdit edit, long staffId, CancellationToken cancellationToken);

    /// <returns>Lịch sử mới nhất trước; null nếu không có kanji hoặc từ mang mã này.</returns>
    Task<IReadOnlyList<DictionaryItemChange>?> ListChangesAsync(long itemId, CancellationToken cancellationToken, string? source = null, string? field = null);

    // BR-20: kiểm giá trị dưới khóa rồi dùng cùng đường cập nhật; false khi lịch sử không thuộc mục.
    Task<bool> RevertAsync(long itemId, long changeId, long staffId, CancellationToken cancellationToken);

    /// <summary>Tạo chủ đề ở cuối thứ tự của cấp (R-14).</summary>
    /// <returns>Mã chủ đề mới.</returns>
    Task<long> CreateTopicAsync(string name, string level, CancellationToken cancellationToken);

    /// <returns>false nếu không có chủ đề này.</returns>
    Task<bool> RenameTopicAsync(long topicId, string name, CancellationToken cancellationToken);

    /// <summary>Lưu thứ tự mới cho cả cấp trong một giao dịch (R-15).</summary>
    /// <returns>false nếu danh sách không đúng và đủ các chủ đề của cấp.</returns>
    Task<bool> ReorderTopicsAsync(string level, IReadOnlyList<long> topicIds, CancellationToken cancellationToken);

    // BR-19: thống kê một lần cho cả cấp, kể cả chủ đề rỗng.
    Task<IReadOnlyList<DictionaryTopicStats>> TopicStatsAsync(string level, CancellationToken cancellationToken);

    // BR-19: chỉ xóa chủ đề rỗng và giữ thứ tự liền trong cấp.
    Task<bool> DeleteTopicAsync(long topicId, CancellationToken cancellationToken);

    // BR-20: gỡ đúng chủ đề và ghi lịch sử MANUAL; false nếu không thuộc chủ đề.
    Task<bool> RemoveTopicItemAsync(long topicId, long itemId, long staffId, CancellationToken cancellationToken);

    /// <summary>Gán nhiều mục vào một chủ đề (R-16): có một mục sai thì không gán mục nào.</summary>
    /// <returns>false nếu có mã không phải kanji hoặc từ.</returns>
    Task<bool> AssignTopicAsync(long topicId, IReadOnlyList<long> itemIds, long staffId, CancellationToken cancellationToken);
}
