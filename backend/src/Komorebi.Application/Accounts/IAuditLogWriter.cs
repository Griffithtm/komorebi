using System.Data.Common;

namespace Komorebi.Application.Accounts;

public enum AuditTargetKind
{
    User,
    Application,
    Exam,
    GrammarVersion,
    Question,
    QuestionGroup,
}

public sealed record AuditLogEntry(
    long ActorId,
    string Action,
    AuditTargetKind TargetKind,
    long TargetId,
    string? Reason = null);

public interface IAuditLogWriter
{
    Task WriteAsync(AuditLogEntry entry, CancellationToken ct);
    Task WriteAsync(DbConnection connection, DbTransaction? transaction, AuditLogEntry entry, CancellationToken ct);
}
