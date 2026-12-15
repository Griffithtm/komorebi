using System.Data.Common;
using Komorebi.Application.Accounts;
using Npgsql;
using NpgsqlTypes;

namespace Komorebi.Infrastructure.Accounts;

public sealed class PostgresNotificationWriter(NpgsqlDataSource? dataSource) : INotificationWriter
{
    public async Task WriteAsync(NotificationDraft draft, CancellationToken ct)
    {
        if (dataSource is null)
            throw new AccountStoreUnavailableException();
        await using var db = await dataSource.OpenConnectionAsync(ct);
        await WriteAsync(db, null, draft, ct);
    }

    public async Task WriteAsync(DbConnection connection, DbTransaction? transaction, NotificationDraft draft, CancellationToken ct)
    {
        await using var cmd = new NpgsqlCommand("""
            INSERT INTO public.notification(recipient_id, event_type, message, link_path)
            VALUES (@recipient, @event, @message, @link)
            """, (NpgsqlConnection)connection, (NpgsqlTransaction?)transaction);
        cmd.Parameters.AddWithValue("recipient", draft.RecipientId);
        cmd.Parameters.AddWithValue("event", draft.EventType);
        cmd.Parameters.AddWithValue("message", draft.Message);
        cmd.Parameters.AddWithValue("link", NpgsqlDbType.Varchar, (object?)draft.LinkPath ?? DBNull.Value);
        await cmd.ExecuteNonQueryAsync(ct);
    }
}
