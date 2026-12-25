using System.Data.Common;
using Komorebi.Application.Accounts;
using Npgsql;
using NpgsqlTypes;
using Password = BCrypt.Net.BCrypt;

namespace Komorebi.Infrastructure.Accounts;

public sealed class PostgresAdminStore(NpgsqlDataSource? dataSource, IAuditLogWriter auditLogWriter) : IAdminStore
{
    private const string AccountSelect = """
        SELECT a.user_id, a.full_name, a.email, a.account_type, a.status, a.email_verified,
               a.must_change_password, a.failed_login_count, a.locked_until,
               a.deletion_requested_at, a.last_login_at, a.created_at, ta.status
        FROM public.user_account a
        LEFT JOIN LATERAL (
            SELECT status FROM public.teacher_application
            WHERE applicant_id = a.user_id
            ORDER BY submitted_at DESC, application_id DESC
            LIMIT 1
        ) ta ON true
        """;

    public async Task<AdminDashboard> GetDashboardAsync(int days, CancellationToken ct)
    {
        await using var db = await ConnectAsync(ct);

        var byRole = new Dictionary<string, int>(StringComparer.Ordinal)
        {
            ["LEARNER"] = 0, ["CONTENT_MANAGER"] = 0, ["ADMIN"] = 0,
        };
        var byStatus = new Dictionary<string, int>(StringComparer.Ordinal)
        {
            ["ACTIVE"] = 0, ["INACTIVE"] = 0, ["PENDING_DELETION"] = 0, ["DELETED"] = 0,
        };
        var total = 0;

        await using (var cmd = new NpgsqlCommand(
            "SELECT account_type, status, count(*)::int FROM public.user_account GROUP BY account_type, status", db))
        await using (var r = await cmd.ExecuteReaderAsync(ct))
        {
            while (await r.ReadAsync(ct))
            {
                var role = r.GetString(0);
                var status = r.GetString(1);
                var count = r.GetInt32(2);
                total += count;
                byRole[role] = byRole.GetValueOrDefault(role) + count;
                byStatus[status] = byStatus.GetValueOrDefault(status) + count;
            }
        }

        int pendingApps, unreviewedExams, unreviewedGrammar, openReports;
        await using (var cmd = new NpgsqlCommand("""
            SELECT
                (SELECT count(*)::int FROM public.teacher_application WHERE status = 'PENDING'),
                (SELECT count(*)::int FROM public.exam WHERE status = 'PUBLISHED' AND reviewed_at IS NULL),
                (SELECT count(*)::int FROM public.grammar_version WHERE status = 'PUBLISHED' AND reviewed_at IS NULL),
                (SELECT count(*)::int FROM public.content_report WHERE status = 'OPEN')
            """, db))
        await using (var r = await cmd.ExecuteReaderAsync(ct))
        {
            await r.ReadAsync(ct);
            pendingApps = r.GetInt32(0);
            unreviewedExams = r.GetInt32(1);
            unreviewedGrammar = r.GetInt32(2);
            openReports = r.GetInt32(3);
        }

        var dau = new List<DailyActivePoint>(days);
        await using (var cmd = new NpgsqlCommand("""
            WITH dates AS (
                SELECT generate_series(
                    public.vn_date(now()) - (@days - 1),
                    public.vn_date(now()),
                    interval '1 day'
                )::date AS d
            ),
            activity AS (
                SELECT learner_id, public.vn_date(practiced_at) AS d FROM public.practice_attempt
                WHERE public.vn_date(practiced_at) >= public.vn_date(now()) - (@days - 1)
                UNION
                SELECT learner_id, public.vn_date(started_at) AS d FROM public.exam_attempt
                WHERE public.vn_date(started_at) >= public.vn_date(now()) - (@days - 1)
            )
            SELECT dates.d, count(DISTINCT activity.learner_id)::int
            FROM dates
            LEFT JOIN activity ON activity.d = dates.d
            GROUP BY dates.d
            ORDER BY dates.d ASC
            """, db))
        {
            cmd.Parameters.AddWithValue("days", days);
            await using var r = await cmd.ExecuteReaderAsync(ct);
            while (await r.ReadAsync(ct))
                dau.Add(new DailyActivePoint(r.GetFieldValue<DateOnly>(0), r.GetInt32(1)));
        }

        return new AdminDashboard(
            new AccountMetrics(total, byRole, byStatus),
            pendingApps,
            new UnreviewedContent(unreviewedExams, unreviewedGrammar),
            openReports,
            dau);
    }

    public async Task<AdminAccountPage> ListAccountsAsync(string? query, string? accountType, string? status,
        bool lockedOnly, int page, int pageSize, CancellationToken ct)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 50);
        var q = string.IsNullOrWhiteSpace(query) ? null : query.Trim();

        const string where = """
            WHERE (@q IS NULL OR public.f_unaccent(lower(COALESCE(a.full_name, ''))) LIKE '%' || public.f_unaccent(lower(@q)) || '%'
                              OR lower(COALESCE(a.email, '')) LIKE '%' || lower(@q) || '%')
              AND (@type IS NULL OR a.account_type = @type)
              AND ((@status IS NULL AND a.status <> 'DELETED') OR a.status = @status)
              AND (NOT @lockedOnly OR a.locked_until > now())
            """;

        await using var db = await ConnectAsync(ct);

        int total;
        await using (var countCmd = new NpgsqlCommand("SELECT count(*)::int FROM public.user_account a " + where, db))
        {
            AddFilterParameters(countCmd, q, accountType, status, lockedOnly);
            total = (int)(await countCmd.ExecuteScalarAsync(ct))!;
        }

        var items = new List<AdminAccountItem>();
        await using (var listCmd = new NpgsqlCommand(
            AccountSelect + " " + where + " ORDER BY a.created_at DESC, a.user_id DESC LIMIT @limit OFFSET @offset", db))
        {
            AddFilterParameters(listCmd, q, accountType, status, lockedOnly);
            listCmd.Parameters.AddWithValue("limit", pageSize);
            listCmd.Parameters.AddWithValue("offset", (page - 1) * pageSize);
            await using var r = await listCmd.ExecuteReaderAsync(ct);
            while (await r.ReadAsync(ct))
                items.Add(ReadAccount(r));
        }

        return new AdminAccountPage(items, total, page, pageSize);
    }

    public async Task<AdminAccountItem?> CreateStaffAccountAsync(long actorId, string fullName, string email,
        string accountType, string temporaryPassword, CancellationToken ct)
    {
        var hash = Password.HashPassword(temporaryPassword, 11);
        await using var db = await ConnectAsync(ct);
        await using var tx = await db.BeginTransactionAsync(ct);

        long? userId;
        await using (var cmd = new NpgsqlCommand("""
            INSERT INTO public.user_account(account_type, email, full_name, password_hash, email_verified, must_change_password)
            VALUES (@type, @email, @name, @hash, true, true)
            ON CONFLICT (lower(email)) DO NOTHING
            RETURNING user_id
            """, db, tx))
        {
            cmd.Parameters.AddWithValue("type", accountType);
            cmd.Parameters.AddWithValue("email", email);
            cmd.Parameters.AddWithValue("name", fullName);
            cmd.Parameters.AddWithValue("hash", hash);
            userId = await cmd.ExecuteScalarAsync(ct) as long?;
        }

        if (userId is null)
            return null;

        await auditLogWriter.WriteAsync(db, tx,
            new AuditLogEntry(actorId, "CREATE_ACCOUNT", AuditTargetKind.User, userId.Value), ct);

        var created = await FindByIdAsync(userId.Value, db, tx, ct);
        await tx.CommitAsync(ct);
        return created;
    }

    public async Task<IReadOnlyList<string>> FindExistingEmailsAsync(IReadOnlyList<string> emails, CancellationToken ct)
    {
        if (emails.Count == 0)
            return [];

        var lowered = emails.Select(e => e.ToLowerInvariant()).Distinct(StringComparer.Ordinal).ToArray();
        await using var db = await ConnectAsync(ct);
        var existing = new List<string>();
        await using var cmd = new NpgsqlCommand(
            "SELECT lower(email) FROM public.user_account WHERE lower(email) = ANY(@emails)", db);
        cmd.Parameters.AddWithValue("emails", lowered);
        await using var reader = await cmd.ExecuteReaderAsync(ct);
        while (await reader.ReadAsync(ct))
            existing.Add(reader.GetString(0));
        return existing;
    }

    public async Task<BulkImportResult> BulkCreateContentManagersAsync(long actorId,
        IReadOnlyList<BulkContentManagerInput> items, CancellationToken ct)
    {
        if (items.Count == 0)
            return new BulkImportResult([], []);

        var allLowered = items.Select(i => i.Email.ToLowerInvariant()).ToArray();

        await using var db = await ConnectAsync(ct);
        await using var tx = await db.BeginTransactionAsync(ct);

        var existingSet = new HashSet<string>(StringComparer.Ordinal);
        await using (var dupCmd = new NpgsqlCommand("""
            SELECT lower(email) FROM public.user_account WHERE lower(email) = ANY(@emails)
            """, db, tx))
        {
            dupCmd.Parameters.AddWithValue("emails", allLowered);
            await using var reader = await dupCmd.ExecuteReaderAsync(ct);
            while (await reader.ReadAsync(ct))
                existingSet.Add(reader.GetString(0));
        }

        var skipped = new List<string>(existingSet);
        var toCreate = items
            .Where(i => !existingSet.Contains(i.Email.ToLowerInvariant()))
            .Select(i => (i.FullName, i.Email, Hash: Password.HashPassword(i.TemporaryPassword, 11)))
            .ToArray();

        if (toCreate.Length == 0)
            return new BulkImportResult([], skipped);

        var emails = toCreate.Select(i => i.Email).ToArray();
        var names = toCreate.Select(i => i.FullName).ToArray();
        var hashes = toCreate.Select(i => i.Hash).ToArray();

        var created = new List<AdminAccountItem>(toCreate.Length);
        await using (var insertCmd = new NpgsqlCommand("""
            INSERT INTO public.user_account(account_type, email, full_name, password_hash, email_verified, must_change_password)
            SELECT 'CONTENT_MANAGER', e, n, h, true, true
            FROM unnest(@emails, @names, @hashes) AS t(e, n, h)
            ON CONFLICT (lower(email)) DO NOTHING
            RETURNING user_id, full_name, email, account_type, status, email_verified,
                      must_change_password, failed_login_count, locked_until,
                      deletion_requested_at, last_login_at, created_at, NULL::text
            """, db, tx))
        {
            insertCmd.Parameters.AddWithValue("emails", emails);
            insertCmd.Parameters.AddWithValue("names", names);
            insertCmd.Parameters.AddWithValue("hashes", hashes);
            await using var reader = await insertCmd.ExecuteReaderAsync(ct);
            while (await reader.ReadAsync(ct))
                created.Add(ReadAccount(reader));
        }

        if (created.Count != toCreate.Length)
        {
            var inserted = created
                .Where(c => c.Email is not null)
                .Select(c => c.Email!.ToLowerInvariant())
                .ToHashSet(StringComparer.Ordinal);
            foreach (var item in toCreate)
            {
                var lower = item.Email.ToLowerInvariant();
                if (!inserted.Contains(lower))
                    skipped.Add(lower);
            }
        }

        if (created.Count > 0)
        {
            var createdIds = created.Select(c => c.UserId).ToArray();
            await using var auditCmd = new NpgsqlCommand("""
                INSERT INTO public.audit_log(actor_id, action, target_user_id, reason)
                SELECT @actor, 'CREATE_ACCOUNT', uid, 'Tạo tài khoản biên tập viên từ tệp CSV'
                FROM unnest(@ids) AS uid
                """, db, tx);
            auditCmd.Parameters.AddWithValue("actor", actorId);
            auditCmd.Parameters.AddWithValue("ids", createdIds);
            await auditCmd.ExecuteNonQueryAsync(ct);
        }

        await tx.CommitAsync(ct);
        return new BulkImportResult(created, skipped);
    }

    public async Task<AdminPatchResult> UpdateAccountAsync(long actorId, long targetId, string? status, bool unlock,
        string? reason, CancellationToken ct)
    {
        await using var db = await ConnectAsync(ct);
        await using var tx = await db.BeginTransactionAsync(ct);

        string? currentType = null;
        string? currentStatus = null;
        // Lock the target and the active administrators in one consistent order (BR-09).
        var activeAdmins = 0;
        await using (var lockCmd = new NpgsqlCommand("""
            SELECT user_id, account_type, status
            FROM public.user_account
            WHERE user_id = @id
               OR (@deactivate AND account_type = 'ADMIN' AND status = 'ACTIVE'
                   AND EXISTS (SELECT 1 FROM public.user_account WHERE user_id = @id AND account_type = 'ADMIN'))
            ORDER BY user_id FOR NO KEY UPDATE
            """, db, tx))
        {
            lockCmd.Parameters.AddWithValue("id", targetId);
            lockCmd.Parameters.AddWithValue("deactivate", status == "INACTIVE");
            await using var r = await lockCmd.ExecuteReaderAsync(ct);
            while (await r.ReadAsync(ct))
            {
                var type = r.GetString(1);
                var state = r.GetString(2);
                if (type == "ADMIN" && state == "ACTIVE")
                    activeAdmins++;
                if (r.GetInt64(0) != targetId) continue;
                currentType = type;
                currentStatus = state;
            }
        }

        if (currentType is null)
            return new AdminPatchResult(AdminPatchOutcome.NotFound);

        if (status == "INACTIVE")
        {
            if (currentStatus != "ACTIVE")
                return new AdminPatchResult(AdminPatchOutcome.InvalidTransition);

            if (currentType == "ADMIN")
            {
                if (targetId == actorId || activeAdmins <= 1)
                    return new AdminPatchResult(AdminPatchOutcome.LastActiveAdmin);
            }

            await using (var upd = new NpgsqlCommand(
                "UPDATE public.user_account SET status = 'INACTIVE' WHERE user_id = @id", db, tx))
            {
                upd.Parameters.AddWithValue("id", targetId);
                await upd.ExecuteNonQueryAsync(ct);
            }

            await auditLogWriter.WriteAsync(db, tx,
                new AuditLogEntry(actorId, "DEACTIVATE", AuditTargetKind.User, targetId, reason), ct);
        }
        else if (status == "ACTIVE")
        {
            if (currentStatus != "INACTIVE")
                return new AdminPatchResult(AdminPatchOutcome.InvalidTransition);

            await using (var upd = new NpgsqlCommand(
                "UPDATE public.user_account SET status = 'ACTIVE' WHERE user_id = @id", db, tx))
            {
                upd.Parameters.AddWithValue("id", targetId);
                await upd.ExecuteNonQueryAsync(ct);
            }

            await auditLogWriter.WriteAsync(db, tx,
                new AuditLogEntry(actorId, "REACTIVATE", AuditTargetKind.User, targetId, reason), ct);
        }

        if (unlock)
        {
            await using (var upd = new NpgsqlCommand(
                "UPDATE public.user_account SET failed_login_count = 0, locked_until = NULL WHERE user_id = @id", db, tx))
            {
                upd.Parameters.AddWithValue("id", targetId);
                await upd.ExecuteNonQueryAsync(ct);
            }

            await auditLogWriter.WriteAsync(db, tx,
                new AuditLogEntry(actorId, "UNLOCK", AuditTargetKind.User, targetId, reason), ct);
        }

        var updated = await FindByIdAsync(targetId, db, tx, ct);
        await tx.CommitAsync(ct);
        return new AdminPatchResult(AdminPatchOutcome.Ok, updated);
    }

    public async Task<AuditLogPage> ListAuditLogsAsync(string? actor, string? action, long? targetUserId,
        DateOnly? from, DateOnly? to, int page, int pageSize, CancellationToken ct)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 50);
        var actorFilter = string.IsNullOrWhiteSpace(actor) ? null : actor.Trim();

        const string fromJoin = """
            FROM public.audit_log al
            LEFT JOIN public.user_account act ON act.user_id = al.actor_id
            LEFT JOIN public.user_account tu ON tu.user_id = al.target_user_id
            LEFT JOIN public.teacher_application ta ON ta.application_id = al.target_application_id
            LEFT JOIN public.user_account tau ON tau.user_id = ta.applicant_id
            LEFT JOIN public.exam te ON te.exam_id = al.target_exam_id
            LEFT JOIN public.grammar_version tgv ON tgv.grammar_version_id = al.target_grammar_version_id
            """;

        const string where = """
            WHERE (@actor IS NULL
                   OR public.f_unaccent(lower(COALESCE(act.full_name, ''))) LIKE '%' || public.f_unaccent(lower(@actor)) || '%'
                   OR lower(COALESCE(act.email, '')) LIKE '%' || lower(@actor) || '%'
                   OR al.actor_id::text = @actor)
              AND (@action IS NULL OR al.action = @action)
              AND (@targetUserId IS NULL OR al.target_user_id = @targetUserId)
              AND (@from IS NULL OR public.vn_date(al.created_at) >= @from)
              AND (@to IS NULL OR public.vn_date(al.created_at) <= @to)
            """;

        await using var db = await ConnectAsync(ct);

        int total;
        await using (var countCmd = new NpgsqlCommand("SELECT count(*)::int " + fromJoin + " " + where, db))
        {
            AddAuditFilterParameters(countCmd, actorFilter, action, targetUserId, from, to);
            total = (int)(await countCmd.ExecuteScalarAsync(ct))!;
        }

        var items = new List<AuditLogItem>();
        await using (var listCmd = new NpgsqlCommand("""
            SELECT al.audit_log_id, al.actor_id, COALESCE(act.full_name, 'Đã xóa'), act.email, al.action,
                   CASE
                       WHEN al.target_user_id IS NOT NULL THEN 'USER'
                       WHEN al.target_application_id IS NOT NULL THEN 'TEACHER_APPLICATION'
                       WHEN al.target_exam_id IS NOT NULL THEN 'EXAM'
                       WHEN al.target_grammar_version_id IS NOT NULL THEN 'GRAMMAR_VERSION'
                       WHEN al.target_question_id IS NOT NULL THEN 'QUESTION'
                       ELSE 'QUESTION_GROUP'
                   END AS target_type,
                   COALESCE(al.target_user_id, al.target_application_id, al.target_exam_id,
                            al.target_grammar_version_id, al.target_question_id, al.target_question_group_id) AS target_id,
                   CASE
                       WHEN al.target_user_id IS NOT NULL THEN COALESCE(tu.full_name, tu.email, 'Tài khoản #' || al.target_user_id::text)
                       WHEN al.target_application_id IS NOT NULL THEN 'Đơn GV #' || al.target_application_id::text || COALESCE(' · ' || tau.full_name, '')
                       WHEN al.target_exam_id IS NOT NULL THEN COALESCE(te.title, 'Đề thi #' || al.target_exam_id::text)
                       WHEN al.target_grammar_version_id IS NOT NULL THEN COALESCE(tgv.structure, 'Ngữ pháp #' || al.target_grammar_version_id::text)
                       WHEN al.target_question_id IS NOT NULL THEN 'Câu hỏi #' || al.target_question_id::text
                       ELSE 'Nhóm câu hỏi #' || al.target_question_group_id::text
                   END AS target_label,
                   al.reason, al.created_at
            """ + " " + fromJoin + " " + where + " ORDER BY al.created_at DESC, al.audit_log_id DESC LIMIT @limit OFFSET @offset", db))
        {
            AddAuditFilterParameters(listCmd, actorFilter, action, targetUserId, from, to);
            listCmd.Parameters.AddWithValue("limit", pageSize);
            listCmd.Parameters.AddWithValue("offset", (page - 1) * pageSize);
            await using var r = await listCmd.ExecuteReaderAsync(ct);
            while (await r.ReadAsync(ct))
                items.Add(new AuditLogItem(r.GetInt64(0), r.GetInt64(1), r.GetString(2),
                    r.IsDBNull(3) ? null : r.GetString(3), r.GetString(4), r.GetString(5),
                    r.GetInt64(6), r.GetString(7), r.IsDBNull(8) ? null : r.GetString(8), r.GetDateTime(9)));
        }

        return new AuditLogPage(items, total, page, pageSize);
    }

    private static void AddAuditFilterParameters(NpgsqlCommand cmd, string? actor, string? action,
        long? targetUserId, DateOnly? from, DateOnly? to)
    {
        cmd.Parameters.AddWithValue("actor", NpgsqlDbType.Varchar, (object?)actor ?? DBNull.Value);
        cmd.Parameters.AddWithValue("action", NpgsqlDbType.Varchar, (object?)action ?? DBNull.Value);
        cmd.Parameters.AddWithValue("targetUserId", NpgsqlDbType.Bigint, (object?)targetUserId ?? DBNull.Value);
        cmd.Parameters.AddWithValue("from", NpgsqlDbType.Date, (object?)from ?? DBNull.Value);
        cmd.Parameters.AddWithValue("to", NpgsqlDbType.Date, (object?)to ?? DBNull.Value);
    }

    private static async Task<AdminAccountItem?> FindByIdAsync(long id, NpgsqlConnection db, NpgsqlTransaction tx, CancellationToken ct)
    {
        await using var cmd = new NpgsqlCommand(AccountSelect + " WHERE a.user_id = @id", db, tx);
        cmd.Parameters.AddWithValue("id", id);
        await using var r = await cmd.ExecuteReaderAsync(ct);
        return await r.ReadAsync(ct) ? ReadAccount(r) : null;
    }

    private static void AddFilterParameters(NpgsqlCommand cmd, string? q, string? accountType, string? status, bool lockedOnly)
    {
        cmd.Parameters.AddWithValue("q", NpgsqlDbType.Varchar, (object?)q ?? DBNull.Value);
        cmd.Parameters.AddWithValue("type", NpgsqlDbType.Varchar, (object?)accountType ?? DBNull.Value);
        cmd.Parameters.AddWithValue("status", NpgsqlDbType.Varchar, (object?)status ?? DBNull.Value);
        cmd.Parameters.AddWithValue("lockedOnly", lockedOnly);
    }

    private async ValueTask<NpgsqlConnection> ConnectAsync(CancellationToken ct)
    {
        if (dataSource is null)
            throw new AccountStoreUnavailableException();
        return await dataSource.OpenConnectionAsync(ct);
    }

    private static AdminAccountItem ReadAccount(DbDataReader r) => new(
        r.GetInt64(0),
        r.IsDBNull(1) ? null : r.GetString(1),
        r.IsDBNull(2) ? null : r.GetString(2),
        r.GetString(3),
        r.GetString(4),
        r.GetBoolean(5),
        r.GetBoolean(6),
        r.GetInt16(7),
        r.IsDBNull(8) ? null : r.GetDateTime(8),
        r.IsDBNull(9) ? null : r.GetDateTime(9),
        r.IsDBNull(10) ? null : r.GetDateTime(10),
        r.GetDateTime(11),
        r.IsDBNull(12) ? null : r.GetString(12));
}
