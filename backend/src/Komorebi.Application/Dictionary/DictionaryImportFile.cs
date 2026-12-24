using System.Globalization;
using System.Text;
using System.Text.Json;

namespace Komorebi.Application.Dictionary;

/// <summary>
/// Bước 1 của nhập file (R-07): đọc CSV hoặc JSON rồi kiểm từng dòng. Chưa đụng CSDL.
/// Dòng hợp lệ đi tiếp vào CSDL; dòng lỗi nằm trong báo cáo.
/// </summary>
public static class DictionaryImportFile
{
    public const int MaxBytes = 2 * 1024 * 1024;
    public const int MaxRows = 2000;

    private static readonly string[] AllColumns =
    [
        "kind", "text", "level", "meaning_vi", "reading", "stroke_count", "topic_id",
        "onyomi", "kunyomi", "han_viet", "radical", "furigana", "part_of_speech", "meaning_en",
    ];

    private static readonly string[] KanjiOnlyColumns = ["stroke_count", "onyomi", "kunyomi", "han_viet", "radical"];
    private static readonly string[] WordOnlyColumns = ["reading", "furigana", "part_of_speech"];

    // Độ dài tối đa = độ dài cột trong CSDL (db/migration/V001__init.sql).
    private static readonly Dictionary<string, int> MaxLengths = new()
    {
        ["text"] = 100, ["reading"] = 40, ["onyomi"] = 100, ["kunyomi"] = 100, ["han_viet"] = 100,
        ["radical"] = 10, ["furigana"] = 200, ["part_of_speech"] = 50, ["meaning_en"] = 300,
    };

    // Các cột tùy chọn được ghi thẳng vào cột cùng tên của study_item.
    // Thêm cột ở đây thì thêm cả kiểu của nó vào ColumnTypes trong PostgresDictionaryStore.Import.cs.
    private static readonly string[] OptionalColumns =
        ["stroke_count", "onyomi", "kunyomi", "han_viet", "radical", "furigana", "part_of_speech", "meaning_en"];

    public static DictionaryImportParse Parse(Stream file, string fileName)
    {
        var records = Path.GetExtension(fileName).ToLowerInvariant() switch
        {
            ".csv" => ReadCsv(file),
            ".json" => ReadJson(file),
            ".xlsx" or ".xls" => throw new InvalidImportFileException("Chưa đọc được file Excel. Trong Excel chọn Save As → CSV UTF-8 rồi nhập file .csv."),
            _ => throw new InvalidImportFileException("Chỉ nhận file .csv hoặc .json."),
        };
        if (records.Count == 0) throw new InvalidImportFileException("File không có dòng dữ liệu.");
        if (records.Count > MaxRows) throw new InvalidImportFileException($"File có quá {MaxRows} dòng.");

        var rows = new List<DictionaryImportRow>();
        var errors = new List<DictionaryImportError>();
        var firstRows = new Dictionary<string, int>();   // khóa của mục → dòng đầu tiên có mục đó
        foreach (var (rowNumber, record) in records)
        {
            DictionaryImportRow? row = null;
            var error = record is not null
                ? CheckRow(rowNumber, record, out row)
                : new DictionaryImportError(rowNumber, "MISSING_FIELD", "Số cột của dòng khác dòng tiêu đề.");
            if (error is null)
            {
                var key = $"{row!.Kind}|{row.Text}|{row.Reading}";
                if (!firstRows.TryAdd(key, rowNumber))
                    error = new DictionaryImportError(rowNumber, "DUPLICATE_IN_FILE", $"{row.Text} trùng với dòng {firstRows[key]}. Chỉ dòng {firstRows[key]} được dùng.");
            }

            if (error is null) rows.Add(row!);
            else errors.Add(error);
        }

        return new DictionaryImportParse(records.Count, rows, errors);
    }

    // BR-19: tạo tay dùng nguyên bộ kiểm dòng nhập, nhưng bắt buộc đủ trường của mục mới.
    public static DictionaryImportRow ParseNewItem(JsonElement body)
    {
        if (body.ValueKind != JsonValueKind.Object) throw new InvalidDictionaryEditException("Gửi một mục kanji hoặc từ.");
        try
        {
            using var stream = new MemoryStream(Encoding.UTF8.GetBytes("[" + body.GetRawText() + "]"));
            var parsed = Parse(stream, "item.json");
            if (parsed.Errors.FirstOrDefault() is { } error) throw new InvalidDictionaryEditException(error.Message);
            var row = parsed.Rows[0];
            if (!HasRequiredNewItemFields(row)) throw new InvalidDictionaryEditException("Mục mới cần meaning_vi, và stroke_count nếu là KANJI.");
            return row;
        }
        catch (InvalidImportFileException exception)
        {
            throw new InvalidDictionaryEditException(exception.Message);
        }
    }

    // BR-19: mục mới cần nghĩa và số nét của kanji ở cả nhập tệp lẫn tạo tay.
    public static bool HasRequiredNewItemFields(DictionaryImportRow row) =>
        row.MeaningsVi.Count > 0 && (row.Kind != "KANJI" || row.Optional.ContainsKey("stroke_count"));

    private static DictionaryImportError? CheckRow(int rowNumber, IReadOnlyDictionary<string, string> record,
        out DictionaryImportRow? row)
    {
        string? Get(string column) =>
            record.TryGetValue(column, out var value) && !string.IsNullOrWhiteSpace(value) ? DictionaryFieldRules.Clean(value) : null;

        var kind = Get("kind")?.ToUpperInvariant();
        var text = Get("text");
        var level = Get("level")?.ToUpperInvariant();
        var reading = Get("reading");
        if (kind is null || text is null || level is null)
            return Error(rowNumber, "MISSING_FIELD", "Thiếu kind, text hoặc level.", out row);
        if (kind is not ("KANJI" or "WORD"))
            return Error(rowNumber, "INVALID_KIND", "kind chỉ nhận KANJI hoặc WORD.", out row);
        if (level is not ("N5" or "N4"))
            return Error(rowNumber, "INVALID_LEVEL", "Cấp chỉ nhận N5 hoặc N4.", out row);
        if (kind == "KANJI" && !IsSingleKanji(text))
            return Error(rowNumber, "INVALID_KIND", "KANJI phải là đúng một chữ Hán.", out row);

        var wrongColumn = (kind == "KANJI" ? WordOnlyColumns : KanjiOnlyColumns).FirstOrDefault(column => Get(column) is not null);
        if (wrongColumn is not null)
            return Error(rowNumber, "FIELD_NOT_ALLOWED", $"Cột {wrongColumn} không dùng cho {kind}.", out row);
        if (kind == "WORD" && reading is null)
            return Error(rowNumber, "MISSING_FIELD", "Từ (WORD) phải có reading.", out row);

        var tooLong = MaxLengths.Keys.FirstOrDefault(column => Get(column)?.Length > MaxLengths[column]);
        var meanings = (Get("meaning_vi") ?? "")
            .Split(';', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries)
            .Distinct().ToArray();
        if (meanings.Any(meaning => meaning.Length > 200)) tooLong = "meaning_vi";
        if (tooLong is not null)
            return Error(rowNumber, "TEXT_TOO_LONG", $"Cột {tooLong} dài quá {MaxLengths.GetValueOrDefault(tooLong, 200)} ký tự.", out row);

        if (meanings.Length > 10) return Error(rowNumber, "INVALID_TEXT", "Tối đa 10 nghĩa.", out row);
        var invalid = MaxLengths.Keys.Where(column => Get(column) is not null).Select(column => DictionaryFieldRules.Check(column, Get(column)!))
            .Concat(meanings.Select(meaning => DictionaryFieldRules.Check("meaning_vi", meaning)))
            .FirstOrDefault(message => message is not null);
        if (invalid is not null) return Error(rowNumber, "INVALID_TEXT", invalid, out row);
        if (Get("furigana") is { } furigana && DictionaryFieldRules.WithoutReading(furigana) != text)
            return Error(rowNumber, "INVALID_TEXT", $"Furigana phải ghép lại đúng thành {text}.", out row);

        var optional = OptionalColumns.Where(column => Get(column) is not null).ToDictionary(column => column, column => Get(column)!);
        if (optional.TryGetValue("stroke_count", out var strokes))
        {
            if (!short.TryParse(strokes, NumberStyles.None, CultureInfo.InvariantCulture, out var count) || count is < 1 or > 30)
                return Error(rowNumber, "INVALID_NUMBER", "stroke_count phải là số từ 1 đến 30.", out row);
            optional["stroke_count"] = count.ToString(CultureInfo.InvariantCulture);   // "08" → "8" để so với CSDL
        }

        long? topicId = null;
        if (Get("topic_id") is { } topic)
        {
            if (!long.TryParse(topic, NumberStyles.None, CultureInfo.InvariantCulture, out var id) || id <= 0)
                return Error(rowNumber, "INVALID_NUMBER", "topic_id phải là số nguyên dương.", out row);
            topicId = id;
        }

        row = new DictionaryImportRow(rowNumber, kind, text, level, reading, topicId, meanings, optional);
        return null;
    }

    // Đúng một chữ trong các khối chữ Hán của Unicode, nên emoji, chữ Hàn, chữ Latin toàn khổ đều bị chặn.
    private static bool IsSingleKanji(string text) =>
        text.EnumerateRunes().ToArray() is [{ Value: (>= 0x3400 and <= 0x4DBF) or (>= 0x4E00 and <= 0x9FFF) or (>= 0xF900 and <= 0xFAFF) or (>= 0x20000 and <= 0x3FFFF) }];

    private static DictionaryImportError Error(int rowNumber, string code, string message, out DictionaryImportRow? row)
    {
        row = null;
        return new DictionaryImportError(rowNumber, code, message);
    }

    // Mỗi phần tử là số dòng như Excel hiện (dòng tiêu đề là 1, dòng trống vẫn tính) và dữ liệu của dòng;
    // dữ liệu null = dòng có số cột khác dòng tiêu đề.
    private static List<(int Row, IReadOnlyDictionary<string, string>? Record)> ReadCsv(Stream file)
    {
        string content;
        try
        {
            using var reader = new StreamReader(file, new UTF8Encoding(false, throwOnInvalidBytes: true));
            content = reader.ReadToEnd();
        }
        catch (DecoderFallbackException)
        {
            throw new InvalidImportFileException("File CSV phải lưu dạng UTF-8.");
        }

        var lines = SplitCsv(content).Select((cells, index) => (Row: index + 1, Cells: cells))
            .Where(line => line.Cells.Any(cell => cell.Trim() != "")).ToList();
        if (lines.Count == 0) return [];

        var header = lines[0].Cells.Select(cell => cell.Trim().ToLowerInvariant()).ToArray();
        CheckColumns(header);
        if (!new[] { "kind", "text", "level" }.All(header.Contains))
            throw new InvalidImportFileException("Dòng tiêu đề phải có cột kind, text, level.");

        return lines.Skip(1)
            .Select(line => (line.Row, line.Cells.Count == header.Length
                ? (IReadOnlyDictionary<string, string>?)header.Zip(line.Cells).ToDictionary(pair => pair.First, pair => pair.Second)
                : null))
            .ToList();
    }

    // Tách CSV theo RFC 4180: dấu phẩy ngăn cột; ô trong ngoặc kép được chứa dấu phẩy, xuống dòng và "" (= một dấu ").
    private static List<List<string>> SplitCsv(string content)
    {
        var lines = new List<List<string>>();
        var line = new List<string>();
        var cell = new StringBuilder();
        var inQuotes = false;
        for (var i = 0; i < content.Length; i++)
        {
            var letter = content[i];
            if (inQuotes)
            {
                if (letter == '"' && i + 1 < content.Length && content[i + 1] == '"') { cell.Append('"'); i++; }
                else if (letter == '"') inQuotes = false;
                else cell.Append(letter);
            }
            else if (letter == '"') inQuotes = true;
            else if (letter == ',') { line.Add(cell.ToString()); cell.Clear(); }
            else if (letter == '\n') { line.Add(cell.ToString()); cell.Clear(); lines.Add(line); line = []; }
            else if (letter != '\r') cell.Append(letter);
        }

        if (cell.Length > 0 || line.Count > 0) { line.Add(cell.ToString()); lines.Add(line); }
        return lines;
    }

    // JSON không có dòng tiêu đề: số dòng là thứ tự phần tử trong mảng, tính từ 1.
    private static List<(int Row, IReadOnlyDictionary<string, string>? Record)> ReadJson(Stream file)
    {
        try
        {
            using var document = JsonDocument.Parse(file);
            if (document.RootElement.ValueKind != JsonValueKind.Array)
                throw new InvalidImportFileException("File JSON phải là một mảng object.");

            var records = new List<(int Row, IReadOnlyDictionary<string, string>? Record)>();
            foreach (var item in document.RootElement.EnumerateArray())
            {
                if (item.ValueKind != JsonValueKind.Object)
                    throw new InvalidImportFileException("Mỗi phần tử của mảng JSON phải là một object.");
                var record = item.EnumerateObject().ToDictionary(property => property.Name.ToLowerInvariant(), property =>
                    property.Value.ValueKind switch
                    {
                        JsonValueKind.String => property.Value.GetString()!,
                        JsonValueKind.Number => property.Value.GetRawText(),
                        JsonValueKind.Null => "",
                        _ => throw new InvalidImportFileException($"Giá trị của {property.Name} phải là chữ hoặc số."),
                    });
                CheckColumns(record.Keys);
                records.Add((records.Count + 1, record));
            }

            return records;
        }
        catch (Exception exception) when (exception is JsonException or ArgumentException or InvalidOperationException)
        {
            throw new InvalidImportFileException("File JSON không đúng cú pháp, có cột lặp hoặc có ký tự hỏng.");
        }
    }

    private static void CheckColumns(IEnumerable<string> columns)
    {
        var list = columns.ToList();
        var unknown = list.FirstOrDefault(column => !AllColumns.Contains(column));
        if (unknown is not null) throw new InvalidImportFileException($"Không có cột tên \"{unknown}\".");
        if (list.Distinct().Count() != list.Count) throw new InvalidImportFileException("File có cột bị lặp.");
    }
}

/// <summary>Một dòng hợp lệ. Optional chứa các cột tùy chọn có giá trị (khóa = tên cột trong CSDL).</summary>
public sealed record DictionaryImportRow(int Row, string Kind, string Text, string Level, string? Reading, long? TopicId,
    IReadOnlyList<string> MeaningsVi, IReadOnlyDictionary<string, string> Optional);

public sealed record DictionaryImportError(int Row, string ErrorCode, string Message);

public sealed record DictionaryImportParse(int TotalRows, IReadOnlyList<DictionaryImportRow> Rows,
    IReadOnlyList<DictionaryImportError> Errors);

/// <param name="WithoutTopic">Số mục trong tệp vẫn chưa có chủ đề sau khi nhập (BR-19: Content Manager gán tiếp ở màn Chủ đề).</param>
/// <param name="NewKanji">Kanji vừa tạo; cần file nét trên máy chứa media (câu hỏi mở 1).</param>
public sealed record DictionaryImportReport(int TotalRows, int Created, int Updated, int ProtectedFields, int WithoutTopic,
    IReadOnlyList<string> NewKanji, IReadOnlyList<DictionaryImportError> Failed);

public sealed class InvalidImportFileException(string message) : Exception(message);

/// <summary>Bước 2 của nhập file: ghi các dòng hợp lệ vào CSDL trong một giao dịch.</summary>
public interface IDictionaryImport
{
    Task<DictionaryImportReport> ImportAsync(DictionaryImportParse file, long staffId, CancellationToken cancellationToken);
    Task<DictionaryImportReport> DryRunAsync(DictionaryImportParse file, long staffId, CancellationToken cancellationToken);
    Task<IReadOnlyList<DictionaryImportSummary>> ListImportsAsync(CancellationToken cancellationToken);
    Task<IReadOnlyList<DictionaryImportChange>> ListImportChangesAsync(DateTimeOffset importedAt, CancellationToken cancellationToken);
    Task<string> ExportCsvAsync(string level, long? topicId, CancellationToken cancellationToken);
}

public sealed record DictionaryImportSummary(DateTimeOffset ImportedAt, string ImportedBy, int ItemCount, int FieldCount);
public sealed record DictionaryImportChange(string ItemId, string ItemText, string FieldName, string? OldValue, string? NewValue);
