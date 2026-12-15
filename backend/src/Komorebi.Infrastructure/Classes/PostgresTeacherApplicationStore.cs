using Komorebi.Application.Classes;
using Npgsql;
using NpgsqlTypes;

namespace Komorebi.Infrastructure.Classes;

internal sealed class PostgresTeacherApplicationStore(string? connectionString) : ITeacherApplicationStore
{
    private const string ApplicationQuery = """
        SELECT a.application_id::text, u.full_name, a.status, a.submitted_at, a.decided_at, a.decision_reason,
               (SELECT p.decision_reason FROM public.teacher_application p
                WHERE p.applicant_id = a.applicant_id AND p.status = 'REJECTED' AND p.application_id < a.application_id
                ORDER BY p.application_id DESC LIMIT 1),
               a.experience, a.certificate, a.specialty, a.region, a.contact_channel,
               a.is_experience_public, a.is_certificate_public, a.is_contact_public
        FROM public.teacher_application a JOIN public.user_account u ON u.user_id = a.applicant_id
        WHERE u.status = 'ACTIVE' AND u.account_type = 'LEARNER'
        """;

    public async Task<TeacherApplication?> FindOwnAsync(long learnerId, CancellationToken cancellationToken)
    {
        await using var connection = await OpenAsync(cancellationToken);
        return await ReadAsync(connection, null, " AND a.applicant_id = @id ORDER BY a.application_id DESC LIMIT 1",
            learnerId, cancellationToken);
    }

    public async Task<TeacherApplication?> FindForReviewAsync(long applicationId, CancellationToken cancellationToken)
    {
        await using var connection = await OpenAsync(cancellationToken);
        return await ReadAsync(connection, null, " AND a.application_id = @id", applicationId, cancellationToken);
    }

    public async Task<IReadOnlyList<PendingTeacherApplication>> ListPendingAsync(CancellationToken cancellationToken)
    {
        await using var connection = await OpenAsync(cancellationToken);
        await using var command = new NpgsqlCommand("""
            SELECT a.application_id::text, u.full_name, a.submitted_at
            FROM public.teacher_application a JOIN public.user_account u ON u.user_id = a.applicant_id
            WHERE a.status = 'PENDING' AND u.status = 'ACTIVE' AND u.account_type = 'LEARNER'
            ORDER BY a.submitted_at, a.application_id
            """, connection);
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        var items = new List<PendingTeacherApplication>();
        while (await reader.ReadAsync(cancellationToken))
            items.Add(new PendingTeacherApplication(reader.GetString(0), reader.GetString(1), reader.GetDateTime(2)));
        return items;
    }

    public async Task<TeacherApplicationList> ListForAdminAsync(string? status, string? query, CancellationToken cancellationToken)
    {
        var statusFilter = string.IsNullOrWhiteSpace(status) || status == "ALL" ? null : status;
        var q = string.IsNullOrWhiteSpace(query) ? null : query.Trim();

        await using var connection = await OpenAsync(cancellationToken);

        int pendingCount;
        await using (var countCmd = new NpgsqlCommand("""
            SELECT count(*)::int
            FROM public.teacher_application a JOIN public.user_account u ON u.user_id = a.applicant_id
            WHERE a.status = 'PENDING' AND u.status = 'ACTIVE' AND u.account_type = 'LEARNER'
            """, connection))
        {
            pendingCount = (int)(await countCmd.ExecuteScalarAsync(cancellationToken))!;
        }

        await using var cmd = new NpgsqlCommand("""
            SELECT a.application_id::text, COALESCE(u.full_name, 'Đã xóa'), a.status, a.submitted_at, a.decided_at, a.decision_reason,
                   (SELECT p.decision_reason FROM public.teacher_application p
                    WHERE p.applicant_id = a.applicant_id AND p.status = 'REJECTED' AND p.application_id < a.application_id
                    ORDER BY p.application_id DESC LIMIT 1),
                   a.experience, a.certificate, a.specialty, a.region, a.contact_channel,
                   a.is_experience_public, a.is_certificate_public, a.is_contact_public
            FROM public.teacher_application a JOIN public.user_account u ON u.user_id = a.applicant_id
            WHERE u.account_type = 'LEARNER'
              AND (@status IS NULL OR a.status = @status)
              AND (@q IS NULL
                   OR public.f_unaccent(lower(COALESCE(u.full_name, ''))) LIKE '%' || public.f_unaccent(lower(@q)) || '%'
                   OR public.f_unaccent(lower(a.specialty)) LIKE '%' || public.f_unaccent(lower(@q)) || '%'
                   OR public.f_unaccent(lower(a.region)) LIKE '%' || public.f_unaccent(lower(@q)) || '%')
            ORDER BY a.submitted_at DESC, a.application_id DESC
            """, connection);
        cmd.Parameters.AddWithValue("status", NpgsqlDbType.Varchar, (object?)statusFilter ?? DBNull.Value);
        cmd.Parameters.AddWithValue("q", NpgsqlDbType.Varchar, (object?)q ?? DBNull.Value);

        var items = new List<TeacherApplication>();
        await using var reader = await cmd.ExecuteReaderAsync(cancellationToken);
        while (await reader.ReadAsync(cancellationToken))
            items.Add(new TeacherApplication(reader.GetString(0), reader.GetString(1), reader.GetString(2),
                reader.GetDateTime(3), reader.IsDBNull(4) ? null : reader.GetDateTime(4), Text(reader, 5), Text(reader, 6),
                reader.GetString(7), Text(reader, 8), reader.GetString(9), reader.GetString(10), reader.GetString(11),
                reader.GetBoolean(12), reader.GetBoolean(13), reader.GetBoolean(14)));
        return new TeacherApplicationList(items, pendingCount);
    }

    public async Task<TeacherApplication> SubmitAsync(long learnerId, TeacherApplicationDetails input,
        CancellationToken cancellationToken)
    {
        await using var connection = await OpenAsync(cancellationToken);
        await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
        await RequireActiveAccountAsync(connection, transaction, learnerId, "LEARNER", cancellationToken);

        // BR-28: database unique index is the last line of defense for concurrent submissions.
        // BR-29: persist an explicit visibility decision for each optional public field.
        await using var insert = new NpgsqlCommand("""
            INSERT INTO public.teacher_application (applicant_id, experience, certificate, specialty, region,
                contact_channel, is_experience_public, is_certificate_public, is_contact_public)
            VALUES (@account, @experience, @certificate, @specialty, @region, @contact,
                @is_experience_public, @is_certificate_public, @is_contact_public)
            ON CONFLICT (applicant_id) WHERE status IN ('PENDING', 'APPROVED', 'SUSPENDED') DO NOTHING
            RETURNING application_id
            """, connection, transaction);
        insert.Parameters.AddWithValue("account", learnerId);
        insert.Parameters.AddWithValue("experience", input.Experience);
        AddOptionalText(insert, "certificate", input.Certificate);
        insert.Parameters.AddWithValue("specialty", input.Specialty);
        insert.Parameters.AddWithValue("region", input.Region);
        insert.Parameters.AddWithValue("contact", input.ContactChannel);
        insert.Parameters.AddWithValue("is_experience_public", input.IsExperiencePublic);
        insert.Parameters.AddWithValue("is_certificate_public", input.IsCertificatePublic);
        insert.Parameters.AddWithValue("is_contact_public", input.IsContactPublic);
        if (await insert.ExecuteScalarAsync(cancellationToken) is not long id)
            throw new ClassroomFailure(409, "APPLICATION_ALREADY_EXISTS", "Bạn đã có đơn đang chờ, đã duyệt hoặc bị tạm ngưng.");

        return await ReadAndCommitAsync(connection, transaction, id, cancellationToken);
    }

    public async Task<TeacherApplication> WithdrawAsync(long learnerId, long applicationId,
        CancellationToken cancellationToken)
    {
        await using var connection = await OpenAsync(cancellationToken);
        await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
        await RequireActiveAccountAsync(connection, transaction, learnerId, "LEARNER", cancellationToken);
        await RequirePendingAsync(connection, transaction, learnerId, applicationId, cancellationToken);
        await using var withdraw = new NpgsqlCommand("""
            UPDATE public.teacher_application SET status = 'WITHDRAWN' WHERE application_id = @id
            """, connection, transaction);
        withdraw.Parameters.AddWithValue("id", applicationId);
        await withdraw.ExecuteNonQueryAsync(cancellationToken);
        return await ReadAndCommitAsync(connection, transaction, applicationId, cancellationToken);
    }

    public async Task<TeacherApplication> DecideAsync(long adminId, long applicationId, bool approve, string? reason,
        CancellationToken cancellationToken)
    {
        await using var connection = await OpenAsync(cancellationToken);
        await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
        // Administrators lock their own account first; all mutations lock the applicant before the application.
        await RequireActiveAccountAsync(connection, transaction, adminId, "ADMIN", cancellationToken);
        await using var findApplicant = new NpgsqlCommand("""
            SELECT applicant_id FROM public.teacher_application WHERE application_id = @id
            """, connection, transaction);
        findApplicant.Parameters.AddWithValue("id", applicationId);
        if (await findApplicant.ExecuteScalarAsync(cancellationToken) is not long applicantId) throw NotFound();
        if (!await LockActiveAccountAsync(connection, transaction, applicantId, "LEARNER", cancellationToken))
            throw new ClassroomFailure(409, "APPLICANT_NOT_ACTIVE", "Tài khoản người nộp đơn hiện không hoạt động.");
        await RequirePendingAsync(connection, transaction, applicantId, applicationId, cancellationToken);

        // BR-28, BR-34, FR-809: the decision, append-only audit and applicant notification succeed together.
        await using var decision = new NpgsqlCommand("""
            UPDATE public.teacher_application SET status = @status, decided_by = @admin, decided_at = now(),
                decision_reason = @decision_reason WHERE application_id = @id;
            INSERT INTO public.audit_log(actor_id, action, target_application_id, reason)
            VALUES (@admin, @action, @id, @audit_reason);
            INSERT INTO public.notification(recipient_id, event_type, message, link_path)
            VALUES (@applicant, @event, @message, '/learner/classes/application');
            """, connection, transaction);
        decision.Parameters.AddWithValue("status", approve ? "APPROVED" : "REJECTED");
        decision.Parameters.AddWithValue("admin", adminId);
        decision.Parameters.AddWithValue("id", applicationId);
        AddOptionalText(decision, "decision_reason", approve ? null : reason);
        decision.Parameters.AddWithValue("action", approve ? "APPROVE" : "REJECT");
        decision.Parameters.AddWithValue("audit_reason", reason ?? "Đơn đáp ứng điều kiện giáo viên.");
        decision.Parameters.AddWithValue("applicant", applicantId);
        decision.Parameters.AddWithValue("event", approve ? "APPLICATION_APPROVED" : "APPLICATION_REJECTED");
        decision.Parameters.AddWithValue("message", approve ? "Đơn giáo viên của bạn đã được duyệt."
            : "Đơn giáo viên của bạn đã bị từ chối. Mở đơn để xem lý do.");
        await decision.ExecuteNonQueryAsync(cancellationToken);
        return await ReadAndCommitAsync(connection, transaction, applicationId, cancellationToken);
    }

    private static async Task RequireActiveAccountAsync(NpgsqlConnection connection, NpgsqlTransaction transaction,
        long id, string role, CancellationToken cancellationToken)
    {
        if (!await LockActiveAccountAsync(connection, transaction, id, role, cancellationToken))
            throw new ClassroomFailure(403, "FORBIDDEN", "Tài khoản không được phép thực hiện thao tác này.");
    }

    private static async Task<bool> LockActiveAccountAsync(NpgsqlConnection connection, NpgsqlTransaction transaction,
        long id, string role, CancellationToken cancellationToken)
    {
        await using var command = new NpgsqlCommand("""
            SELECT 1 FROM public.user_account
            WHERE user_id = @id AND account_type = @role AND status = 'ACTIVE' AND NOT must_change_password
            FOR UPDATE
            """, connection, transaction);
        command.Parameters.AddWithValue("id", id);
        command.Parameters.AddWithValue("role", role);
        return await command.ExecuteScalarAsync(cancellationToken) is not null;
    }

    private static async Task RequirePendingAsync(NpgsqlConnection connection, NpgsqlTransaction transaction,
        long applicantId, long applicationId, CancellationToken cancellationToken)
    {
        await using var command = new NpgsqlCommand("""
            SELECT status FROM public.teacher_application WHERE application_id = @id AND applicant_id = @account
            FOR UPDATE
            """, connection, transaction);
        command.Parameters.AddWithValue("id", applicationId);
        command.Parameters.AddWithValue("account", applicantId);
        var status = await command.ExecuteScalarAsync(cancellationToken) as string ?? throw NotFound();
        if (status != "PENDING")
            throw new ClassroomFailure(409, "APPLICATION_NOT_PENDING", "Đơn này không còn chờ xét duyệt.");
    }

    private static async Task<TeacherApplication> ReadAndCommitAsync(NpgsqlConnection connection,
        NpgsqlTransaction transaction, long id, CancellationToken cancellationToken)
    {
        var result = await ReadAsync(connection, transaction, " AND a.application_id = @id", id, cancellationToken)
            ?? throw NotFound();
        await transaction.CommitAsync(cancellationToken);
        return result;
    }

    private static async Task<TeacherApplication?> ReadAsync(NpgsqlConnection connection, NpgsqlTransaction? transaction,
        string filter, long id, CancellationToken cancellationToken)
    {
        await using var command = new NpgsqlCommand(ApplicationQuery + filter, connection, transaction);
        command.Parameters.AddWithValue("id", id);
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        if (!await reader.ReadAsync(cancellationToken)) return null;
        return new TeacherApplication(reader.GetString(0), reader.GetString(1), reader.GetString(2),
            reader.GetDateTime(3), reader.IsDBNull(4) ? null : reader.GetDateTime(4), Text(reader, 5), Text(reader, 6),
            reader.GetString(7), Text(reader, 8), reader.GetString(9), reader.GetString(10), reader.GetString(11),
            reader.GetBoolean(12), reader.GetBoolean(13), reader.GetBoolean(14));
    }

    private async Task<NpgsqlConnection> OpenAsync(CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(connectionString))
            throw new ClassroomFailure(503, "APPLICATIONS_UNAVAILABLE", "Hệ thống xét đơn tạm thời không khả dụng.");
        var connection = new NpgsqlConnection(connectionString);
        try
        {
            await connection.OpenAsync(cancellationToken);
            return connection;
        }
        catch
        {
            await connection.DisposeAsync();
            throw;
        }
    }

    private static void AddOptionalText(NpgsqlCommand command, string name, string? value) =>
        command.Parameters.AddWithValue(name, NpgsqlDbType.Varchar, (object?)value ?? DBNull.Value);

    private static string? Text(NpgsqlDataReader reader, int index) => reader.IsDBNull(index) ? null : reader.GetString(index);

    private static ClassroomFailure NotFound() => new(404, "APPLICATION_NOT_FOUND", "Không tìm thấy đơn giáo viên.");
}
