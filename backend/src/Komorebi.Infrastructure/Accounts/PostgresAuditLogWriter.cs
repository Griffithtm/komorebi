using System.Data.Common;
using Komorebi.Application.Accounts;
using Npgsql;
using NpgsqlTypes;

namespace Komorebi.Infrastructure.Accounts;

public sealed class PostgresAuditLogWriter(NpgsqlDataSource? dataSource) : IAuditLogWriter
{
    public async Task WriteAsync(AuditLogEntry entry, CancellationToken ct)
    {
        if (dataSource is null)
            throw new AccountStoreUnavailableException();
        await using var db = await dataSource.OpenConnectionAsync(ct);
        await WriteAsync(db, null, entry, ct);
    }

    public async Task WriteAsync(DbConnection connection, DbTransaction? transaction, AuditLogEntry entry, CancellationToken ct)
    {
        var column = TargetColumn(entry.TargetKind);
        await using var cmd = new NpgsqlCommand(
            $"INSERT INTO public.audit_log(actor_id, action, {column}, reason) VALUES (@actor, @action, @target, @reason)",
            (NpgsqlConnection)connection, (NpgsqlTransaction?)transaction);
        cmd.Parameters.AddWithValue("actor", entry.ActorId);
        cmd.Parameters.AddWithValue("action", entry.Action);
        cmd.Parameters.AddWithValue("target", entry.TargetId);
        cmd.Parameters.AddWithValue("reason", NpgsqlDbType.Varchar, (object?)entry.Reason ?? DBNull.Value);
        await cmd.ExecuteNonQueryAsync(ct);
    }

    internal static string TargetColumn(AuditTargetKind kind) => kind switch
    {
        AuditTargetKind.User => "target_user_id",
        AuditTargetKind.Application => "target_application_id",
        AuditTargetKind.Exam => "target_exam_id",
        AuditTargetKind.GrammarVersion => "target_grammar_version_id",
        AuditTargetKind.Question => "target_question_id",
        AuditTargetKind.QuestionGroup => "target_question_group_id",
        _ => throw new ArgumentOutOfRangeException(nameof(kind), kind, null),
    };
}
