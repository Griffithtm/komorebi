using System.Globalization;
using Komorebi.Application.Dictionary;
using NpgsqlTypes;
using Npgsql;

namespace Komorebi.Infrastructure.Dictionary;

/// <summary>
/// Quản lý chủ đề (R-14 đến R-16). Thứ tự chủ đề trong một cấp là cột sort_order, có ràng buộc
/// uq_topic_sort (không hai chủ đề cùng cấp trùng số thứ tự) nên đổi thứ tự phải làm hai bước.
/// </summary>
internal sealed partial class PostgresDictionaryStore
{
    public Task<long> CreateTopicAsync(string name, string level, CancellationToken cancellationToken) =>
        ReadAsync(async connection =>
        {
            // BR-19: khóa thứ tự trước khi lấy max, kể cả cấp chưa có chủ đề.
            const string sql = """
                INSERT INTO public.topic (level_code, topic_name, sort_order)
                SELECT @level, @name, coalesce(max(sort_order), 0) + 1 FROM public.topic WHERE level_code = @level
                RETURNING topic_id;
                """;
            await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
            await LockTopicOrderAsync(connection, transaction, cancellationToken);
            await RejectDuplicateTopicNameAsync(connection, transaction, level, name, 0, cancellationToken);
            await using var command = Command(connection, sql);
            command.Transaction = transaction;
            Parameter(command, "level", NpgsqlDbType.Text, level);
            Parameter(command, "name", NpgsqlDbType.Text, name);
            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            await reader.ReadAsync(cancellationToken);
            var topicId = reader.GetInt64(0);
            await reader.CloseAsync();
            await transaction.CommitAsync(cancellationToken);
            return topicId;
        }, cancellationToken);

    public Task<bool> RenameTopicAsync(long topicId, string name, CancellationToken cancellationToken) =>
        ReadAsync(async connection =>
        {
            await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
            await LockTopicOrderAsync(connection, transaction, cancellationToken);
            if (await TopicLevelAsync(connection, transaction, topicId, cancellationToken) is not { } level) return false;
            await RejectDuplicateTopicNameAsync(connection, transaction, level, name, topicId, cancellationToken);
            await using var command = Command(connection, "UPDATE public.topic SET topic_name = @name WHERE topic_id = @id");
            command.Transaction = transaction;
            Parameter(command, "id", NpgsqlDbType.Bigint, topicId);
            Parameter(command, "name", NpgsqlDbType.Text, name);
            await command.ExecuteNonQueryAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
            return true;
        }, cancellationToken);

    // Hai chủ đề cùng cấp không được trùng tên (không phân biệt hoa thường). Gọi sau LockTopicOrderAsync
    // nên hai yêu cầu cùng lúc cũng không tạo được hai tên giống nhau. exceptId là chủ đề đang đổi tên.
    private static async Task RejectDuplicateTopicNameAsync(NpgsqlConnection connection, NpgsqlTransaction transaction, string level,
        string name, long exceptId, CancellationToken cancellationToken)
    {
        await using var command = Command(connection,
            "SELECT 1 FROM public.topic WHERE level_code = @level AND lower(topic_name) = lower(@name) AND topic_id <> @id LIMIT 1");
        command.Transaction = transaction;
        Parameter(command, "level", NpgsqlDbType.Text, level);
        Parameter(command, "name", NpgsqlDbType.Text, name);
        Parameter(command, "id", NpgsqlDbType.Bigint, exceptId);
        if (await command.ExecuteScalarAsync(cancellationToken) is not null) throw new DictionaryTopicExistsException();
    }

    public Task<bool> ReorderTopicsAsync(string level, IReadOnlyList<long> topicIds, CancellationToken cancellationToken) =>
        ReadAsync(async connection =>
        {
            await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
            await LockTopicOrderAsync(connection, transaction, cancellationToken);
            await using (var check = Command(connection, "SELECT topic_id FROM public.topic WHERE level_code = @level FOR UPDATE"))
            {
                check.Transaction = transaction;
                Parameter(check, "level", NpgsqlDbType.Text, level);
                var current = new HashSet<long>();
                await using (var rows = await check.ExecuteReaderAsync(cancellationToken))
                    while (await rows.ReadAsync(cancellationToken)) current.Add(rows.GetInt64(0));
                if (!current.SetEquals(topicIds) || current.Count != topicIds.Count) return false;
            }

            await WriteTopicOrderAsync(connection, transaction, level, topicIds, cancellationToken);
            await transaction.CommitAsync(cancellationToken);
            return true;
        }, cancellationToken);

    public Task<bool> AssignTopicAsync(long topicId, IReadOnlyList<long> itemIds, long staffId, CancellationToken cancellationToken) =>
        ReadAsync(async connection =>
        {
            await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
            // BR-19: giữ chủ đề tồn tại trong lúc gán; xóa phải chờ giao dịch này xong rồi đếm lại.
            string topicLevel;
            await using (var topic = Command(connection, "SELECT level_code FROM public.topic WHERE topic_id = @id FOR KEY SHARE"))
            {
                topic.Transaction = transaction;
                Parameter(topic, "id", NpgsqlDbType.Bigint, topicId);
                topicLevel = await topic.ExecuteScalarAsync(cancellationToken) as string ?? throw new DictionaryTopicNotFoundException();
            }
            var newValue = topicId.ToString(CultureInfo.InvariantCulture);

            // shortcut: mỗi mục 3 câu SQL, tối đa 200 mục một lần; đủ cho màn quản lý chủ đề, gộp thành một câu nếu thấy chậm.
            foreach (var itemId in itemIds.Order())
            {
                var item = await LoadItemAsync(connection, transaction, "item.item_id = @id",
                    command => Parameter(command, "id", NpgsqlDbType.Bigint, itemId), cancellationToken);
                if (item is null) return false;   // giao dịch chưa commit nên các mục trước đó không bị gán
                if (item.Level != topicLevel)
                    throw new DictionaryTopicLevelMismatchException($"Mục {itemId} thuộc {item.Level}, chủ đề thuộc {topicLevel}.");
                if (item.Values["topic_id"] == newValue) continue;

                var changes = new Dictionary<string, Change> { ["topic_id"] = new("TOPIC", item.Values["topic_id"], newValue) };
                await UpdateColumnsAsync(connection, transaction, itemId, changes, cancellationToken);
                await LogChangesAsync(connection, transaction, itemId, [.. changes.Values], "MANUAL", staffId, cancellationToken);
            }

            await transaction.CommitAsync(cancellationToken);
            return true;
        }, cancellationToken);

    // BR-19: tạo, sắp và xóa dùng cùng khóa bảng nhỏ; khóa FK của gán mục vẫn hoạt động.
    private static async Task LockTopicOrderAsync(NpgsqlConnection connection, NpgsqlTransaction transaction, CancellationToken cancellationToken)
    {
        await using var command = Command(connection, "LOCK TABLE public.topic IN SHARE ROW EXCLUSIVE MODE");
        command.Transaction = transaction;
        await command.ExecuteNonQueryAsync(cancellationToken);
    }

    // BR-19: dùng cùng hai bước cho sắp xếp và xóa vì uq_topic_sort không deferrable.
    private static async Task WriteTopicOrderAsync(NpgsqlConnection connection, NpgsqlTransaction transaction, string level,
        IReadOnlyList<long> topicIds, CancellationToken cancellationToken)
    {
        // Bước 1 đẩy mọi chủ đề lên trên số lớn nhất hiện có (max + vị trí mới), bước 2 hạ về 1, 2, 3...
        // Không bước nào làm hai chủ đề trùng số giữa chừng, nên không vướng uq_topic_sort.
        const string sql = """
            UPDATE public.topic AS topic
            SET sort_order = (SELECT max(sort_order) FROM public.topic WHERE level_code = @level) + new_order.position
            FROM unnest(@ids) WITH ORDINALITY AS new_order(id, position)
            WHERE topic.topic_id = new_order.id;
            UPDATE public.topic AS topic SET sort_order = new_order.position
            FROM unnest(@ids) WITH ORDINALITY AS new_order(id, position)
            WHERE topic.topic_id = new_order.id;
            """;
        await using var command = Command(connection, sql);
        command.Transaction = transaction;
        Parameter(command, "level", NpgsqlDbType.Text, level);
        Parameter(command, "ids", NpgsqlDbType.Array | NpgsqlDbType.Bigint, topicIds.ToArray());
        await command.ExecuteNonQueryAsync(cancellationToken);
    }

    // BR-19: khóa chủ đề rồi đếm và xóa trong cùng giao dịch, không xóa nhầm chủ đề vừa được gán mục.
    public Task<bool> DeleteTopicAsync(long topicId, CancellationToken cancellationToken) => ReadAsync(async connection =>
    {
        await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
        await LockTopicOrderAsync(connection, transaction, cancellationToken);
        string level;
        await using (var find = Command(connection, "SELECT level_code FROM public.topic WHERE topic_id = @id FOR UPDATE"))
        {
            find.Transaction = transaction;
            Parameter(find, "id", NpgsqlDbType.Bigint, topicId);
            if (await find.ExecuteScalarAsync(cancellationToken) is not string value) return false;
            level = value;
        }
        await using (var count = Command(connection, "SELECT count(*) FROM public.study_item WHERE topic_id = @id"))
        {
            count.Transaction = transaction;
            Parameter(count, "id", NpgsqlDbType.Bigint, topicId);
            if ((long)(await count.ExecuteScalarAsync(cancellationToken))! > 0) throw new DictionaryTopicNotEmptyException();
        }
        await using (var delete = Command(connection, "DELETE FROM public.topic WHERE topic_id = @id"))
        {
            delete.Transaction = transaction;
            Parameter(delete, "id", NpgsqlDbType.Bigint, topicId);
            await delete.ExecuteNonQueryAsync(cancellationToken);
        }
        var remaining = new List<long>();
        await using (var list = Command(connection, "SELECT topic_id FROM public.topic WHERE level_code = @level ORDER BY sort_order"))
        {
            list.Transaction = transaction;
            Parameter(list, "level", NpgsqlDbType.Text, level);
            await using var rows = await list.ExecuteReaderAsync(cancellationToken);
            while (await rows.ReadAsync(cancellationToken)) remaining.Add(rows.GetInt64(0));
        }
        await WriteTopicOrderAsync(connection, transaction, level, remaining, cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return true;
    }, cancellationToken);

    // BR-20: khóa mục để kiểm chủ đề hiện tại rồi dùng đường cập nhật và lịch sử có sẵn.
    public Task<bool> RemoveTopicItemAsync(long topicId, long itemId, long staffId, CancellationToken cancellationToken) => ReadAsync(async connection =>
    {
        await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
        var item = await LoadItemAsync(connection, transaction, "item.item_id = @id",
            command => Parameter(command, "id", NpgsqlDbType.Bigint, itemId), cancellationToken);
        if (item is null || item.Values["topic_id"] != topicId.ToString(CultureInfo.InvariantCulture)) return false;
        var changes = new Dictionary<string, Change> { ["topic_id"] = new("TOPIC", item.Values["topic_id"], null) };
        await UpdateColumnsAsync(connection, transaction, itemId, changes, cancellationToken);
        await LogChangesAsync(connection, transaction, itemId, [.. changes.Values], "MANUAL", staffId, cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return true;
    }, cancellationToken);

    // BR-19, BR-20: GROUP BY cả cấp trong một truy vấn, chủ đề rỗng có các số đếm bằng 0.
    public Task<IReadOnlyList<DictionaryTopicStats>> TopicStatsAsync(string level, CancellationToken cancellationToken) =>
        ReadAsync<IReadOnlyList<DictionaryTopicStats>>(async connection =>
        {
            const string sql = """
                SELECT topic.topic_id, topic.topic_name, topic.level_code, topic.sort_order,
                       count(item.item_id)::integer,
                       count(item.item_id) FILTER (WHERE item.item_type = 'KANJI')::integer,
                       count(item.item_id) FILTER (WHERE item.item_type = 'WORD')::integer,
                       count(item.item_id) FILTER (WHERE NOT item.meaning_vi_verified)::integer
                FROM public.topic AS topic
                LEFT JOIN public.study_item AS item ON item.topic_id = topic.topic_id AND item.item_type IN ('KANJI', 'WORD')
                WHERE topic.level_code = @level
                GROUP BY topic.topic_id
                ORDER BY topic.sort_order
                """;
            await using var command = Command(connection, sql);
            Parameter(command, "level", NpgsqlDbType.Text, level);
            await using var rows = await command.ExecuteReaderAsync(cancellationToken);
            var result = new List<DictionaryTopicStats>();
            while (await rows.ReadAsync(cancellationToken))
                result.Add(new(Id(rows, 0), rows.GetString(1), rows.GetString(2), rows.GetInt16(3),
                    rows.GetInt32(4), rows.GetInt32(5), rows.GetInt32(6), rows.GetInt32(7)));
            return result;
        }, cancellationToken);
}
