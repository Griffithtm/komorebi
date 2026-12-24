using System.Globalization;
using Komorebi.Application.Dictionary;
using Npgsql;
using NpgsqlTypes;

namespace Komorebi.Infrastructure.Dictionary;

/// <summary>
/// Bước 2 của sửa mục từ (R-11 đến R-13, BR-20): ghi ngay, không qua duyệt, trong MỘT giao dịch.
/// Mỗi trường thật sự đổi ghi một dòng item_change nguồn MANUAL (giá trị trước, sau, người sửa, thời điểm).
/// Các dòng MANUAL này cũng là thứ nhập file tra để không ghi đè chỗ đã sửa tay (R-08).
/// </summary>
internal sealed partial class PostgresDictionaryStore : IDictionaryEditor
{
    // BR-19, BR-20: tạo tay dùng hàm tạo của nhập tệp và khóa unique chặn cả hai yêu cầu trùng cùng lúc.
    public Task<long> CreateItemAsync(DictionaryImportRow row, long staffId, CancellationToken cancellationToken) =>
        ReadAsync(async connection =>
        {
            await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
            if (await FindExistingAsync(connection, transaction, row, cancellationToken) is not null) throw new DictionaryItemExistsException();
            if (row.TopicId is { } topicId)
            {
                var level = await TopicLevelAsync(connection, transaction, topicId, cancellationToken) ?? throw new DictionaryTopicNotFoundException();
                if (level != row.Level) throw new DictionaryTopicLevelMismatchException($"Chủ đề thuộc {level}, mục thuộc {row.Level}.");
            }
            try
            {
                var id = await CreateAsync(connection, transaction, row, staffId, "MANUAL", cancellationToken);
                await transaction.CommitAsync(cancellationToken);
                return id;
            }
            catch (PostgresException exception) when (exception.SqlState == "23505" && exception.ConstraintName is "ux_study_item_char" or "ux_study_item_word")
            {
                throw new DictionaryItemExistsException();
            }
        }, cancellationToken);

    // BR-20: khóa mục theo thứ tự mã để xác nhận đồng thời không ghi thừa lịch sử.
    public Task<int?> VerifyItemsAsync(IReadOnlyList<long> itemIds, long staffId, CancellationToken cancellationToken) =>
        ReadAsync<int?>(async connection =>
        {
            await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
            var pending = new List<long>();
            var found = 0;
            await using (var command = Command(connection, """
                SELECT item_id, meaning_vi_verified FROM public.study_item
                WHERE item_id = ANY(@ids) AND item_type IN ('KANJI', 'WORD') ORDER BY item_id FOR UPDATE
                """))
            {
                command.Transaction = transaction;
                Parameter(command, "ids", NpgsqlDbType.Array | NpgsqlDbType.Bigint, itemIds.ToArray());
                await using var rows = await command.ExecuteReaderAsync(cancellationToken);
                while (await rows.ReadAsync(cancellationToken))
                {
                    found++;
                    if (!rows.GetBoolean(1)) pending.Add(rows.GetInt64(0));
                }
            }
            if (found != itemIds.Count) return null;
            if (pending.Count > 0)
            {
                await using var command = Command(connection, "UPDATE public.study_item SET meaning_vi_verified = true WHERE item_id = ANY(@ids)");
                command.Transaction = transaction;
                Parameter(command, "ids", NpgsqlDbType.Array | NpgsqlDbType.Bigint, pending.ToArray());
                await command.ExecuteNonQueryAsync(cancellationToken);
                foreach (var id in pending)
                    await LogChangesAsync(connection, transaction, id, [new Change("MEANING_VI_VERIFIED", "false", "true")], "MANUAL", staffId, cancellationToken);
            }
            await transaction.CommitAsync(cancellationToken);
            return pending.Count;
        }, cancellationToken);

    public Task<bool> UpdateAsync(long itemId, DictionaryItemEdit edit, long staffId, CancellationToken cancellationToken) =>
        ReadAsync(async connection =>
        {
            await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
            var item = await LoadItemAsync(connection, transaction, "item.item_id = @id",
                command => Parameter(command, "id", NpgsqlDbType.Bigint, itemId), cancellationToken);
            if (item is null) return false;
            await UpdateAsync(connection, transaction, item, edit, staffId, cancellationToken);
            await transaction.CommitAsync(cancellationToken);
            return true;
        }, cancellationToken);

    // BR-19, BR-20: PATCH và hoàn tác dùng duy nhất phần kiểm, cập nhật và ghi lịch sử này.
    private static async Task UpdateAsync(NpgsqlConnection connection, NpgsqlTransaction transaction, ExistingItem item,
        DictionaryItemEdit edit, long staffId, CancellationToken cancellationToken)
    {
        var itemId = item.Id;
        if (edit.FieldNotAllowedFor(item.Kind) is { } field)
            throw new InvalidDictionaryEditException($"Trường {field} không dùng cho {item.Kind}.");
        if (edit.Columns.GetValueOrDefault("furigana") is { } furigana && DictionaryFieldRules.WithoutReading(furigana) != item.Text)
            throw new InvalidDictionaryEditException($"Furigana phải ghép lại đúng thành {item.Text}.");
        var level = edit.Columns.GetValueOrDefault("level_code") ?? item.Level;
        var columns = edit.Columns.ToDictionary(pair => pair.Key, pair => pair.Value);
        // BR-19: bỏ chủ đề cấp cũ nếu người sửa chưa chọn chủ đề mới.
        if (level != item.Level && !columns.ContainsKey("topic_id") && item.Values["topic_id"] is not null)
            columns["topic_id"] = null;
        if (columns.GetValueOrDefault("topic_id") is { } topicId)
        {
            var topicLevel = await TopicLevelAsync(connection, transaction, long.Parse(topicId, CultureInfo.InvariantCulture), cancellationToken)
                ?? throw new DictionaryTopicNotFoundException();
            if (topicLevel != level)
                throw new DictionaryTopicLevelMismatchException($"Chủ đề thuộc {topicLevel}, mục thuộc {level}.");
        }

        // Chỉ ghi trường có giá trị mới khác giá trị đang có.
        var columnChanges = columns
            .Where(pair => pair.Value != (pair.Key == "level_code" ? item.Level : item.Values[pair.Key]))
            .ToDictionary(pair => pair.Key, pair => new Change(FieldName(pair.Key), pair.Key == "level_code" ? item.Level : item.Values[pair.Key], pair.Value));
        try
        {
            await UpdateColumnsAsync(connection, transaction, itemId, columnChanges, cancellationToken);
        }
        catch (PostgresException exception) when (exception.ConstraintName == "ux_study_item_word")
        {
            throw new DictionaryItemConflictException();   // đổi cách đọc trùng một từ khác cùng chữ
        }

        var changes = columnChanges.Values.ToList();

        if (edit.MeaningsVi is { } meanings && !meanings.SequenceEqual(item.Meanings))
        {
            await ReplaceMeaningsAsync(connection, transaction, itemId, meanings, cancellationToken);
            changes.Add(new Change("MEANING_VI", string.Join("; ", item.Meanings), string.Join("; ", meanings)));
        }

        if (edit.MeaningVerified is { } verified && verified != item.MeaningVerified)
        {
            await using var command = Command(connection, "UPDATE public.study_item SET meaning_vi_verified = @verified WHERE item_id = @id");
            command.Transaction = transaction;
            Parameter(command, "id", NpgsqlDbType.Bigint, itemId);
            Parameter(command, "verified", NpgsqlDbType.Boolean, verified);
            await command.ExecuteNonQueryAsync(cancellationToken);
            changes.Add(new Change("MEANING_VI_VERIFIED", item.MeaningVerified ? "true" : "false", verified ? "true" : "false"));
        }

        if (edit.Examples is { } examples)
        {
            var oldExamples = await ExamplesAsync(connection, itemId, cancellationToken);
            if (!examples.SequenceEqual(oldExamples))
            {
                await ReplaceExamplesAsync(connection, transaction, itemId, examples, cancellationToken);
                changes.Add(new Change("EXAMPLE", ExampleText(oldExamples), ExampleText(examples)));
            }
        }

        await LogChangesAsync(connection, transaction, itemId, changes, "MANUAL", staffId, cancellationToken);
    }

    // BR-20: giữ khóa mục từ lúc so giá trị đến lúc cập nhật để không ghi đè một thay đổi đồng thời.
    public Task<bool> RevertAsync(long itemId, long changeId, long staffId, CancellationToken cancellationToken) =>
        ReadAsync(async connection =>
        {
            await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
            // BR-20: đọc lại nghĩa ở câu lệnh sau khi đã lấy khóa để tránh snapshot cũ lúc chờ khóa.
            await using (var command = Command(connection, "SELECT item_id FROM public.study_item WHERE item_id = @id AND item_type IN ('KANJI', 'WORD') FOR UPDATE"))
            {
                command.Transaction = transaction;
                Parameter(command, "id", NpgsqlDbType.Bigint, itemId);
                if (await command.ExecuteScalarAsync(cancellationToken) is null) return false;
            }
            var item = await LoadItemAsync(connection, transaction, "item.item_id = @id",
                command => Parameter(command, "id", NpgsqlDbType.Bigint, itemId), cancellationToken);
            if (item is null) return false;
            string field;
            string? oldValue, newValue;
            await using (var command = Command(connection, """
                SELECT field_name, old_value, new_value FROM public.item_change
                WHERE item_id = @id AND item_change_id = @change
                """))
            {
                command.Transaction = transaction;
                Parameter(command, "id", NpgsqlDbType.Bigint, itemId);
                Parameter(command, "change", NpgsqlDbType.Bigint, changeId);
                await using var row = await command.ExecuteReaderAsync(cancellationToken);
                if (!await row.ReadAsync(cancellationToken)) return false;
                field = row.GetString(0);
                oldValue = OptionalText(row, 1);
                newValue = OptionalText(row, 2);
            }
            var edit = DictionaryItemEdit.FromChange(field, oldValue);
            var current = field switch
            {
                "MEANING_VI" => string.Join("; ", item.Meanings),
                "MEANING_VI_VERIFIED" => item.MeaningVerified ? "true" : "false",
                "LEVEL" => item.Level,
                _ => item.Values[field == "TOPIC" ? "topic_id" : field.ToLowerInvariant()],
            };
            if (current != newValue) throw new DictionaryChangeOutdatedException();
            await UpdateAsync(connection, transaction, item, edit, staffId, cancellationToken);
            await transaction.CommitAsync(cancellationToken);
            return true;
        }, cancellationToken);

    public Task<IReadOnlyList<DictionaryItemChange>?> ListChangesAsync(long itemId, CancellationToken cancellationToken, string? source = null, string? field = null) =>
        ReadAsync<IReadOnlyList<DictionaryItemChange>?>(async connection =>
        {
            // shortcut: chỉ trả 200 thay đổi mới nhất; thêm phân trang nếu một mục có lịch sử dài hơn.
            const string sql = """
                SELECT change.item_change_id, change.field_name, change.old_value, change.new_value, change.change_source,
                       coalesce(staff.full_name, 'Tài khoản đã xóa'), change.changed_at
                FROM public.study_item AS item
                LEFT JOIN public.item_change AS change ON change.item_id = item.item_id
                    AND (@source IS NULL OR change.change_source = @source)
                    AND (@field IS NULL OR change.field_name = @field)
                LEFT JOIN public.user_account AS staff ON staff.user_id = change.changed_by
                WHERE item.item_id = @id AND item.item_type IN ('KANJI', 'WORD')
                ORDER BY change.changed_at DESC, change.item_change_id DESC
                LIMIT 200
                """;
            await using var command = Command(connection, sql);
            Parameter(command, "id", NpgsqlDbType.Bigint, itemId);
            Parameter(command, "source", NpgsqlDbType.Text, source);
            Parameter(command, "field", NpgsqlDbType.Text, field);
            await using var rows = await command.ExecuteReaderAsync(cancellationToken);
            var changes = new List<DictionaryItemChange>();
            var itemExists = false;
            while (await rows.ReadAsync(cancellationToken))
            {
                itemExists = true;
                if (rows.IsDBNull(0)) continue;   // mục có nhưng chưa có lịch sử
                changes.Add(new DictionaryItemChange(Id(rows, 0), rows.GetString(1), OptionalText(rows, 2), OptionalText(rows, 3),
                    rows.GetString(4), rows.GetString(5), rows.GetDateTime(6)));
            }

            return itemExists ? changes : null;
        }, cancellationToken);

    private static async Task ReplaceExamplesAsync(NpgsqlConnection connection, NpgsqlTransaction transaction, long itemId,
        IReadOnlyList<DictionaryExample> examples, CancellationToken cancellationToken)
    {
        const string sql = """
            DELETE FROM public.example_sentence WHERE item_id = @id;
            INSERT INTO public.example_sentence (item_id, sort_order, sentence_ja, meaning_vi, source, source_ref)
            SELECT @id, example.position, example.sentence_ja, example.meaning_vi, example.source, example.source_ref
            FROM unnest(@sentences, @meanings, @sources, @refs) WITH ORDINALITY
                 AS example(sentence_ja, meaning_vi, source, source_ref, position);
            """;
        await using var command = Command(connection, sql);
        command.Transaction = transaction;
        Parameter(command, "id", NpgsqlDbType.Bigint, itemId);
        Parameter(command, "sentences", NpgsqlDbType.Array | NpgsqlDbType.Text, examples.Select(example => example.SentenceJa).ToArray());
        Parameter(command, "meanings", NpgsqlDbType.Array | NpgsqlDbType.Text, examples.Select(example => example.MeaningVi).ToArray());
        Parameter(command, "sources", NpgsqlDbType.Array | NpgsqlDbType.Text, examples.Select(example => example.Source).ToArray());
        Parameter(command, "refs", NpgsqlDbType.Array | NpgsqlDbType.Text, examples.Select(example => example.SourceRef).ToArray());
        await command.ExecuteNonQueryAsync(cancellationToken);
    }

    // Lịch sử lưu các câu ví dụ thành một đoạn chữ, mỗi câu một dòng gồm câu, nghĩa và nguồn,
    // để sửa riêng bản dịch hay nguồn cũng thấy được khác biệt trước và sau.
    private static string ExampleText(IEnumerable<DictionaryExample> examples) =>
        string.Join("\n", examples.Select(example => $"{example.SentenceJa} | {example.MeaningVi} | {example.Source} {example.SourceRef}".TrimEnd()));
}
