using System.Text.RegularExpressions;

namespace Komorebi.Application.Dictionary;

/// <summary>
/// Luật kiểm nội dung từng trường (chữ Nhật, kana, chữ tiếng Việt). Nhập tệp, tạo tay, sửa mục
/// và sửa nghĩa khi xử lý báo lỗi đều gọi Check, để một giá trị sai không lọt qua màn khác.
/// </summary>
public static class DictionaryFieldRules
{
    private const string Kana = "ぁ-ヿ";
    // Kana, chữ Hán, bộ thủ; D840–D88F là nửa đầu của chữ Hán hiếm như 𠮟 (một chữ gồm hai char).
    private const string Japanese = "[" + Kana + @"\u3400-\u9FFF\uF900-\uFAFF\u2E80-\u2FDF\uD840-\uD88F]";
    private const string VietnameseLetter = @"[A-Za-z\u00C0-\u024F\u1E00-\u1EFF]";

    private static readonly Dictionary<string, (Regex Pattern, string Message)> Rules = new()
    {
        ["text"] = (new(Japanese), "Mục từ phải có chữ Nhật (kana hoặc kanji)."),
        ["reading"] = (new($"^[{Kana}]+$"), "Cách đọc chỉ gồm chữ kana, ví dụ がっこう."),
        ["onyomi"] = (new($"^[{Kana}、. -]+$"), "Âm On chỉ gồm chữ kana, nhiều âm cách nhau bằng dấu 、."),
        ["kunyomi"] = (new($"^[{Kana}、. -]+$"), "Âm Kun chỉ gồm chữ kana, nhiều âm cách nhau bằng dấu 、."),
        ["radical"] = (new(Japanese), "Bộ thủ phải là chữ Hán, ví dụ 魚."),
        ["furigana"] = (new($@"^([^{{}}|\u3400-\u9FFF]|\{{[^{{}}|]+\|[{Kana}]+\}})+$"), "Furigana phải có dạng {学|がっ}{校|こう}."),
        ["han_viet"] = (new(VietnameseLetter), "Âm Hán-Việt phải có chữ, ví dụ Điêu."),
        ["part_of_speech"] = (new(@"\p{L}"), "Từ loại phải có chữ, ví dụ danh từ."),
        ["meaning_en"] = (new("[A-Za-z]"), "Nghĩa tiếng Anh phải có chữ."),
        // Dấu ; dùng để tách nhiều nghĩa, nên một nghĩa không được chứa nó.
        ["meaning_vi"] = (new($"^[^;]*{VietnameseLetter}[^;]*$"), "Mỗi nghĩa tiếng Việt phải có chữ và không chứa dấu ;."),
        ["example_meaning"] = (new(VietnameseLetter), "Nghĩa câu ví dụ phải có chữ."),
        ["sentence_ja"] = (new(Japanese), "Câu ví dụ phải có chữ Nhật."),
    };

    /// <summary>
    /// Bỏ khoảng trắng hai đầu và đưa về Unicode NFC, để chữ có dấu gõ bằng hai cách vẫn so sánh bằng nhau.
    /// U+FFFE không phải chữ và làm Normalize ném ngoại lệ, nên bỏ trước.
    /// </summary>
    public static string Clean(string value) => value.Trim().Replace("\uFFFE", "").Normalize();

    /// <returns>Câu báo lỗi, hoặc null nếu giá trị hợp lệ.</returns>
    public static string? Check(string field, string value)
    {
        // PostgreSQL không lưu được ký tự NUL; chặn ở đây để người dùng thấy lỗi dữ liệu thay vì lỗi máy chủ.
        if (value.Any(letter => char.IsControl(letter) && letter is not ('\n' or '\r' or '\t'))) return "Có ký tự điều khiển không hợp lệ.";
        return Rules.TryGetValue(field, out var rule) && !rule.Pattern.IsMatch(value) ? rule.Message : null;
    }

    /// <summary>Bỏ phần cách đọc của furigana: {学|がっ}{校|こう} → 学校.</summary>
    public static string WithoutReading(string furigana) => Regex.Replace(furigana, @"\{([^|]+)\|[^}]+\}", "$1");
}
