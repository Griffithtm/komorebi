using System.Globalization;
using Komorebi.Application.Dictionary;
using Npgsql;
using NpgsqlTypes;

namespace Komorebi.Infrastructure.Dictionary;

/// <summary>
/// Bước 2 của nhập file (R-07 đến R-10, BR-19): ghi các dòng hợp lệ vào CSDL trong MỘT giao dịch.
/// Mỗi dòng: tìm mục đã có → kiểm chủ đề → tạo mới hoặc cập nhật → ghi lịch sử item_change nguồn IMPORT.
/// Không đụng bảng mastery nên nhập lại không xóa tiến độ người học.
/// </summary>
internal sealed partial class PostgresDictionaryStore : IDictionaryImport
{
    // Kiểu dữ liệu của các cột study_item mà nhập file và màn biên tập được đổi (khớp OptionalColumns trong
    // DictionaryImportFile, cộng reading, level_code và topic_id). Tên cột lấy từ danh sách cố định này nên ghép vào SQL an toàn.
    private static readonly Dictionary<string, string> ColumnTypes = new()
    {
        ["stroke_count"] = "smallint", ["onyomi"] = "text", ["kunyomi"] = "text", ["han_viet"] = "text",
        ["radical"] = "text", ["furigana"] = "text", ["part_of_speech"] = "text", ["meaning_en"] = "text",
        ["reading"] = "text", ["level_code"] = "text", ["topic_id"] = "bigint",
    };

    public Task<DictionaryImportReport> ImportAsync(DictionaryImportParse file, long staffId, CancellationToken cancellationToken) => ImportInternalAsync(file, staffId, false, cancellationToken);

    // BR-19: dùng đúng đường nhập rồi rollback để kiểm tệp mà không lưu.
    public Task<DictionaryImportReport> DryRunAsync(DictionaryImportParse file, long staffId, CancellationToken cancellationToken) => ImportInternalAsync(file, staffId, true, cancellationToken);

    // BR-19, BR-20: giữ chung luật nhập thật và kiểm thử trong một giao dịch.
    private Task<DictionaryImportReport> ImportInternalAsync(DictionaryImportParse file, long staffId, bool dryRun, CancellationToken cancellationToken) =>
        ReadAsync(async connection =>
        {
            await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
            var failed = file.Errors.ToList();
            int created = 0, updated = 0, protectedFields = 0;
            var writtenIds = new List<long>();   // mục được tạo hoặc khớp, để đếm mục chưa có chủ đề
            var newKanji = new List<string>();

            foreach (var row in file.Rows)
            {
                var existing = await FindExistingAsync(connection, transaction, row, cancellationToken);
                var level = existing?.Level == "N5" ? "N5" : row.Level;   // BR-19: mục có ở cả N5 và N4 thì giữ N5

                if (row.TopicId is { } topicId)
                {
                    var topicLevel = await TopicLevelAsync(connection, transaction, topicId, cancellationToken);
                    if (topicLevel is null) { failed.Add(new(row.Row, "TOPIC_NOT_FOUND", "Không có chủ đề này.")); continue; }
                    if (topicLevel != level) { failed.Add(new(row.Row, "TOPIC_LEVEL_MISMATCH", $"Chủ đề thuộc {topicLevel}, mục thuộc {level}.")); continue; }
                }

                if (existing is null)
                {
                    if (!DictionaryImportFile.HasRequiredNewItemFields(row))
                    {
                        failed.Add(new(row.Row, "MISSING_FIELD", "Mục mới cần meaning_vi, và stroke_count nếu là KANJI."));
                        continue;
                    }

                    writtenIds.Add(await CreateAsync(connection, transaction, row, staffId, "IMPORT", cancellationToken));
                    created++;
                    if (row.Kind == "KANJI") newKanji.Add(row.Text);
                }
                else
                {
                    writtenIds.Add(existing.Id);
                    var (changedFields, skippedFields) = await UpdateAsync(connection, transaction, existing, level, row, staffId, cancellationToken);
                    if (changedFields > 0) updated++;
                    protectedFields += skippedFields;
                }
            }

            var withoutTopic = await CountWithoutTopicAsync(connection, transaction, writtenIds, cancellationToken);
            if (dryRun) await transaction.RollbackAsync(cancellationToken);
            else await transaction.CommitAsync(cancellationToken);
            return new DictionaryImportReport(file.TotalRows, created, updated, protectedFields, withoutTopic, newKanji,
                failed.OrderBy(error => error.Row).ToList());
        }, cancellationToken);

    // BR-19: gom lịch sử IMPORT theo giao dịch và người nhập.
    public Task<IReadOnlyList<DictionaryImportSummary>> ListImportsAsync(CancellationToken cancellationToken) =>
        ReadAsync(async connection =>
        {
            const string sql = """
                SELECT change.changed_at, COALESCE(account.full_name, ''), COUNT(DISTINCT change.item_id)::int, COUNT(*)::int
                FROM public.item_change AS change
                JOIN public.user_account AS account ON account.user_id = change.changed_by
                WHERE change.change_source = 'IMPORT'
                GROUP BY change.changed_at, change.changed_by, account.full_name
                ORDER BY change.changed_at DESC
                LIMIT 20
                """;
            await using var command = Command(connection, sql);
            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            var result = new List<DictionaryImportSummary>();
            while (await reader.ReadAsync(cancellationToken))
                result.Add(new(reader.GetFieldValue<DateTimeOffset>(0), reader.GetString(1), reader.GetInt32(2), reader.GetInt32(3)));
            return (IReadOnlyList<DictionaryImportSummary>)result;
        }, cancellationToken);

    // BR-19: dùng thời điểm gốc để lấy đúng các trường của lần nhập.
    public Task<IReadOnlyList<DictionaryImportChange>> ListImportChangesAsync(DateTimeOffset importedAt, CancellationToken cancellationToken) =>
        ReadAsync(async connection =>
        {
            const string sql = """
                SELECT change.item_id::text, item.item_text, change.field_name, change.old_value, change.new_value
                FROM public.item_change AS change JOIN public.study_item AS item ON item.item_id = change.item_id
                WHERE change.change_source = 'IMPORT' AND change.changed_at = @at
                ORDER BY change.item_id, change.item_change_id
                """;
            await using var command = Command(connection, sql);
            Parameter(command, "at", NpgsqlDbType.TimestampTz, importedAt);
            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            var result = new List<DictionaryImportChange>();
            while (await reader.ReadAsync(cancellationToken))
                result.Add(new(reader.GetString(0), reader.GetString(1), reader.GetString(2), OptionalText(reader, 3), OptionalText(reader, 4)));
            return (IReadOnlyList<DictionaryImportChange>)result;
        }, cancellationToken);

    // BR-19: chỉ xuất kanji và từ, giữ cột tương thích với tệp nhập.
    public Task<string> ExportCsvAsync(string level, long? topicId, CancellationToken cancellationToken) =>
        ReadAsync(async connection =>
        {
            const string header = "kind,text,level,meaning_vi,reading,stroke_count,topic_id,onyomi,kunyomi,han_viet,radical,furigana,part_of_speech,meaning_en";
            const string sql = """
                SELECT item.item_type, item.item_text, item.level_code,
                       COALESCE((SELECT string_agg(meaning.meaning_vi, ';' ORDER BY meaning.sort_order) FROM public.item_meaning meaning WHERE meaning.item_id = item.item_id), ''),
                       COALESCE(item.reading, ''), COALESCE(item.stroke_count::text, ''), COALESCE(item.topic_id::text, ''),
                       COALESCE(item.onyomi, ''), COALESCE(item.kunyomi, ''), COALESCE(item.han_viet, ''), COALESCE(item.radical, ''),
                       COALESCE(item.furigana, ''), COALESCE(item.part_of_speech, ''), COALESCE(item.meaning_en, '')
                FROM public.study_item item
                WHERE item.item_type IN ('KANJI', 'WORD') AND item.level_code = @level
                  AND (@topic_id IS NULL OR item.topic_id = @topic_id)
                ORDER BY item.item_id
                """;
            await using var command = Command(connection, sql);
            Parameter(command, "level", NpgsqlDbType.Text, level);
            Parameter(command, "topic_id", NpgsqlDbType.Bigint, topicId);
            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            var lines = new List<string> { header };
            while (await reader.ReadAsync(cancellationToken))
                lines.Add(string.Join(',', Enumerable.Range(0, 14).Select(index => Csv(reader.GetValue(index)?.ToString() ?? ""))));
            return string.Join("\r\n", lines) + "\r\n";
        }, cancellationToken);

    // BR-19: bao ô CSV để giữ dấu phẩy, xuống dòng và ngoặc kép khi nhập lại.
    private static string Csv(string value) => $"\"{value.Replace("\"", "\"\"")}\"";

    private static async Task<long> CreateAsync(NpgsqlConnection connection, NpgsqlTransaction transaction, DictionaryImportRow row,
        long staffId, string source, CancellationToken cancellationToken)
    {
        // Kanji mới: khóa file nét theo mã Unicode, giống dữ liệu kana (学 → kanjivg/05b66.svg).
        var strokeKey = row.Kind == "KANJI" ? $"kanjivg/{char.ConvertToUtf32(row.Text, 0):x5}.svg" : null;
        var columns = row.Optional.Keys.Select(column => $", {column}");
        var values = row.Optional.Keys.Select(column => $", @{column}::{ColumnTypes[column]}");
        var sql = $"""
            INSERT INTO public.study_item (item_type, item_text, level_code, reading, topic_id, stroke_svg_key{string.Concat(columns)})
            VALUES (@kind, @text, @level, @reading, @topic_id, @stroke_key{string.Concat(values)})
            RETURNING item_id
            """;
        await using var command = Command(connection, sql);
        command.Transaction = transaction;
        Parameter(command, "kind", NpgsqlDbType.Text, row.Kind);
        Parameter(command, "text", NpgsqlDbType.Text, row.Text);
        Parameter(command, "level", NpgsqlDbType.Text, row.Level);
        Parameter(command, "reading", NpgsqlDbType.Text, row.Reading);
        Parameter(command, "topic_id", NpgsqlDbType.Bigint, row.TopicId);
        Parameter(command, "stroke_key", NpgsqlDbType.Text, strokeKey);
        foreach (var (column, value) in row.Optional) Parameter(command, column, NpgsqlDbType.Text, value);
        var itemId = (long)(await command.ExecuteScalarAsync(cancellationToken))!;

        await ReplaceMeaningsAsync(connection, transaction, itemId, row.MeaningsVi, cancellationToken);

        // BR-19, BR-20: tạo mới ghi từng trường có giá trị; nguồn do bước nhập hoặc tạo tay quyết định.
        var changes = row.Optional.Select(pair => new Change(FieldName(pair.Key), null, pair.Value)).ToList();
        changes.Add(new Change("MEANING_VI", null, string.Join("; ", row.MeaningsVi)));
        changes.Add(new Change("LEVEL", null, row.Level));
        if (row.Reading is not null) changes.Add(new Change("READING", null, row.Reading));
        if (row.TopicId is { } topicId) changes.Add(new Change("TOPIC", null, topicId.ToString(CultureInfo.InvariantCulture)));
        await LogChangesAsync(connection, transaction, itemId, changes, source, staffId, cancellationToken);
        return itemId;
    }

    private static async Task<int> CountWithoutTopicAsync(NpgsqlConnection connection, NpgsqlTransaction transaction,
        List<long> itemIds, CancellationToken cancellationToken)
    {
        await using var command = Command(connection, "SELECT count(*)::int FROM public.study_item WHERE item_id = ANY(@ids) AND topic_id IS NULL");
        command.Transaction = transaction;
        Parameter(command, "ids", NpgsqlDbType.Array | NpgsqlDbType.Bigint, itemIds.ToArray());
        return (int)(await command.ExecuteScalarAsync(cancellationToken))!;
    }

    /// <returns>Số trường đã đổi và số trường bỏ qua vì Content Manager đã sửa tay hoặc đã xác nhận nghĩa.</returns>
    private static async Task<(int Changed, int Protected)> UpdateAsync(NpgsqlConnection connection, NpgsqlTransaction transaction,
        ExistingItem existing, string level, DictionaryImportRow row, long staffId, CancellationToken cancellationToken)
    {
        var columnChanges = new Dictionary<string, Change>();   // khóa = tên cột trong study_item
        var protectedCount = 0;

        void Consider(string column, string? newValue)
        {
            var oldValue = existing.Values[column];
            if (newValue is null || newValue == oldValue) return;
            if (existing.ManualFields.Contains(FieldName(column))) { protectedCount++; return; }
            columnChanges[column] = new Change(FieldName(column), oldValue, newValue);
        }

        foreach (var (column, value) in row.Optional) Consider(column, value);
        Consider("topic_id", row.TopicId?.ToString(CultureInfo.InvariantCulture));
        if (level != existing.Level)
        {
            // Đổi N4 → N5: chủ đề cũ thuộc N4 không còn hợp lệ (khóa ngoại chủ đề–cấp), nên bỏ chủ đề nếu không đổi sang chủ đề mới.
            columnChanges["level_code"] = new Change("LEVEL", existing.Level, level);
            if (!columnChanges.ContainsKey("topic_id") && existing.Values["topic_id"] is { } oldTopic)
                columnChanges["topic_id"] = new Change("TOPIC", oldTopic, null);
        }

        await UpdateColumnsAsync(connection, transaction, existing.Id, columnChanges, cancellationToken);
        var changes = columnChanges.Values.ToList();
        if (row.MeaningsVi.Count > 0 && !row.MeaningsVi.SequenceEqual(existing.Meanings))
        {
            if (existing.MeaningVerified || existing.ManualFields.Contains("MEANING_VI")) protectedCount++;
            else
            {
                await ReplaceMeaningsAsync(connection, transaction, existing.Id, row.MeaningsVi, cancellationToken);
                changes.Add(new Change("MEANING_VI", string.Join("; ", existing.Meanings), string.Join("; ", row.MeaningsVi)));
            }
        }

        await LogChangesAsync(connection, transaction, existing.Id, changes, "IMPORT", staffId, cancellationToken);
        return (changes.Count, protectedCount);
    }

    // Khớp mục đã có: kanji theo chữ; từ theo chữ và cách đọc.
    private static Task<ExistingItem?> FindExistingAsync(NpgsqlConnection connection, NpgsqlTransaction transaction,
        DictionaryImportRow row, CancellationToken cancellationToken) =>
        LoadItemAsync(connection, transaction,
            "item.item_type = @kind AND item.item_text = @text AND (@kind = 'KANJI' OR item.reading = @reading)", command =>
            {
                Parameter(command, "kind", NpgsqlDbType.Text, row.Kind);
                Parameter(command, "text", NpgsqlDbType.Text, row.Text);
                Parameter(command, "reading", NpgsqlDbType.Text, row.Reading);
            }, cancellationToken);

    /// <summary>Đọc và khóa (FOR UPDATE) một kanji hoặc từ cùng giá trị hiện tại của mọi cột sửa được, để so sánh trước khi ghi.</summary>
    private static async Task<ExistingItem?> LoadItemAsync(NpgsqlConnection connection, NpgsqlTransaction transaction,
        string condition, Action<NpgsqlCommand> addParameters, CancellationToken cancellationToken)
    {
        var valueColumns = ColumnTypes.Keys.Where(column => column != "level_code").ToArray();
        var sql = $"""
            SELECT item.item_id, item.item_type, item.level_code, item.meaning_vi_verified,
                   ARRAY(SELECT meaning.meaning_vi FROM public.item_meaning AS meaning
                         WHERE meaning.item_id = item.item_id ORDER BY meaning.sort_order),
                   ARRAY(SELECT DISTINCT change.field_name FROM public.item_change AS change
                         WHERE change.item_id = item.item_id AND change.change_source = 'MANUAL'),
                   item.item_text,
                   {string.Join(", ", valueColumns.Select(column => $"item.{column}::text"))}
            FROM public.study_item AS item
            WHERE item.item_type IN ('KANJI', 'WORD') AND {condition}
            FOR UPDATE
            """;
        await using var command = Command(connection, sql);
        command.Transaction = transaction;
        addParameters(command);
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        if (!await reader.ReadAsync(cancellationToken)) return null;

        var values = valueColumns.Select((column, index) => (column, value: OptionalText(reader, 7 + index)))
            .ToDictionary(pair => pair.column, pair => pair.value);
        return new ExistingItem(reader.GetInt64(0), reader.GetString(1), reader.GetString(2), reader.GetBoolean(3),
            reader.GetFieldValue<string[]>(4), reader.GetFieldValue<string[]>(5).ToHashSet(), reader.GetString(6), values);
    }

    /// <summary>Ghi các cột đã đổi của study_item trong một câu UPDATE (khóa = tên cột).</summary>
    private static async Task UpdateColumnsAsync(NpgsqlConnection connection, NpgsqlTransaction transaction, long itemId,
        IReadOnlyDictionary<string, Change> changes, CancellationToken cancellationToken)
    {
        if (changes.Count == 0) return;
        var assignments = changes.Keys.Select(column => $"{column} = @{column}::{ColumnTypes[column]}");
        await using var command = Command(connection, $"UPDATE public.study_item SET {string.Join(", ", assignments)} WHERE item_id = @id");
        command.Transaction = transaction;
        Parameter(command, "id", NpgsqlDbType.Bigint, itemId);
        foreach (var (column, change) in changes) Parameter(command, column, NpgsqlDbType.Text, change.NewValue);
        await command.ExecuteNonQueryAsync(cancellationToken);
    }

    private static async Task<string?> TopicLevelAsync(NpgsqlConnection connection, NpgsqlTransaction transaction, long topicId,
        CancellationToken cancellationToken)
    {
        await using var command = Command(connection, "SELECT level_code FROM public.topic WHERE topic_id = @id");
        command.Transaction = transaction;
        Parameter(command, "id", NpgsqlDbType.Bigint, topicId);
        return (string?)await command.ExecuteScalarAsync(cancellationToken);
    }

    // Thay toàn bộ nghĩa tiếng Việt; nghĩa đầu là nghĩa chính. Không đổi cờ "đã xác nhận": nhập file chỉ thay nghĩa
    // khi cờ đang là chưa kiểm (câu hỏi mở 2), còn màn biên tập đổi cờ bằng trường riêng meaning_vi_verified.
    private static async Task ReplaceMeaningsAsync(NpgsqlConnection connection, NpgsqlTransaction transaction, long itemId,
        IReadOnlyList<string> meanings, CancellationToken cancellationToken)
    {
        const string sql = """
            DELETE FROM public.item_meaning WHERE item_id = @id;
            INSERT INTO public.item_meaning (item_id, sort_order, meaning_vi)
            SELECT @id, meaning.position, meaning.text FROM unnest(@meanings) WITH ORDINALITY AS meaning(text, position);
            """;
        await using var command = Command(connection, sql);
        command.Transaction = transaction;
        Parameter(command, "id", NpgsqlDbType.Bigint, itemId);
        Parameter(command, "meanings", NpgsqlDbType.Array | NpgsqlDbType.Text, meanings.ToArray());
        await command.ExecuteNonQueryAsync(cancellationToken);
    }

    private static async Task LogChangesAsync(NpgsqlConnection connection, NpgsqlTransaction transaction, long itemId,
        IReadOnlyList<Change> changes, string source, long staffId, CancellationToken cancellationToken)
    {
        if (changes.Count == 0) return;
        const string sql = """
            INSERT INTO public.item_change (item_id, field_name, old_value, new_value, change_source, changed_by)
            SELECT @id, change.field_name, change.old_value, change.new_value, @source, @staff_id
            FROM unnest(@fields, @old_values, @new_values) AS change(field_name, old_value, new_value)
            """;
        await using var command = Command(connection, sql);
        command.Transaction = transaction;
        Parameter(command, "id", NpgsqlDbType.Bigint, itemId);
        Parameter(command, "staff_id", NpgsqlDbType.Bigint, staffId);
        Parameter(command, "source", NpgsqlDbType.Text, source);
        Parameter(command, "fields", NpgsqlDbType.Array | NpgsqlDbType.Text, changes.Select(change => change.Field).ToArray());
        Parameter(command, "old_values", NpgsqlDbType.Array | NpgsqlDbType.Text, changes.Select(change => change.OldValue).ToArray());
        Parameter(command, "new_values", NpgsqlDbType.Array | NpgsqlDbType.Text, changes.Select(change => change.NewValue).ToArray());
        await command.ExecuteNonQueryAsync(cancellationToken);
    }

    // Tên cột study_item → tên trường trong item_change (CHECK ck_item_change_field).
    private static string FieldName(string column) => column switch
    {
        "level_code" => "LEVEL",
        "topic_id" => "TOPIC",
        _ => column.ToUpperInvariant(),
    };

    private sealed record Change(string Field, string? OldValue, string? NewValue);

    private sealed record ExistingItem(long Id, string Kind, string Level, bool MeaningVerified, string[] Meanings,
        HashSet<string> ManualFields, string Text, Dictionary<string, string?> Values);
}
