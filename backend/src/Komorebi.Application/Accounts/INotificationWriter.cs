using System.Data.Common;

namespace Komorebi.Application.Accounts;

public sealed record NotificationDraft(
    long RecipientId,
    string EventType,
    string Message,
    string? LinkPath = null);

public interface INotificationWriter
{
    Task WriteAsync(NotificationDraft draft, CancellationToken ct);
    Task WriteAsync(DbConnection connection, DbTransaction? transaction, NotificationDraft draft, CancellationToken ct);
}
