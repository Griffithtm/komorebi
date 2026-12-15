using System.Globalization;
using Komorebi.Application.Dictionary;
using NpgsqlTypes;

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
            // Câu đầu khóa các chủ đề của cấp: hai người tạo cùng lúc thì người sau chờ, rồi lấy số thứ tự sau người trước.
            // shortcut: cấp chưa có chủ đề nào thì không có dòng để khóa; hai người tạo chủ đề đầu tiên cùng lúc thì một người nhận 503.
            const string sql = """
                SELECT 1 FROM public.topic WHERE level_code = @level FOR UPDATE;
                INSERT INTO public.topic (level_code, topic_name, sort_order)
                SELECT @level, @name, coalesce(max(sort_order), 0) + 1 FROM public.topic WHERE level_code = @level
                RETURNING topic_id;
                """;
            await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
            await using var command = Command(connection, sql);
            command.Transaction = transaction;
            Parameter(command, "level", NpgsqlDbType.Text, level);
            Parameter(command, "name", NpgsqlDbType.Text, name);
            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            await reader.NextResultAsync(cancellationToken);   // bỏ qua kết quả của câu khóa
            await reader.ReadAsync(cancellationToken);
            var topicId = reader.GetInt64(0);
            await reader.CloseAsync();
            await transaction.CommitAsync(cancellationToken);
            return topicId;
        }, cancellationToken);

    public Task<bool> RenameTopicAsync(long topicId, string name, CancellationToken cancellationToken) =>
        ReadAsync(async connection =>
        {
            await using var command = Command(connection, "UPDATE public.topic SET topic_name = @name WHERE topic_id = @id");
            Parameter(command, "id", NpgsqlDbType.Bigint, topicId);
            Parameter(command, "name", NpgsqlDbType.Text, name);
            return await command.ExecuteNonQueryAsync(cancellationToken) == 1;
        }, cancellationToken);

    public Task<bool> ReorderTopicsAsync(string level, IReadOnlyList<long> topicIds, CancellationToken cancellationToken) =>
        ReadAsync(async connection =>
        {
            await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
            await using (var check = Command(connection, "SELECT topic_id FROM public.topic WHERE level_code = @level FOR UPDATE"))
            {
                check.Transaction = transaction;
                Parameter(check, "level", NpgsqlDbType.Text, level);
                var current = new HashSet<long>();
                await using (var rows = await check.ExecuteReaderAsync(cancellationToken))
                    while (await rows.ReadAsync(cancellationToken)) current.Add(rows.GetInt64(0));
                if (!current.SetEquals(topicIds) || current.Count != topicIds.Count) return false;
            }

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
            await transaction.CommitAsync(cancellationToken);
            return true;
        }, cancellationToken);

    public Task<bool> AssignTopicAsync(long topicId, IReadOnlyList<long> itemIds, long staffId, CancellationToken cancellationToken) =>
        ReadAsync(async connection =>
        {
            await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
            var topicLevel = await TopicLevelAsync(connection, transaction, topicId, cancellationToken)
                ?? throw new DictionaryTopicNotFoundException();
            var newValue = topicId.ToString(CultureInfo.InvariantCulture);

            // shortcut: mỗi mục 3 câu SQL, tối đa 200 mục một lần; đủ cho màn quản lý chủ đề, gộp thành một câu nếu thấy chậm.
            foreach (var itemId in itemIds)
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
}
