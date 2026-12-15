using System.Security.Cryptography;
using Komorebi.Application.Classes;
using Komorebi.Infrastructure.Curriculum;
using Npgsql;
using NpgsqlTypes;

namespace Komorebi.Infrastructure.Classes;

internal sealed class PostgresClassroomStore(string? connectionString) : IClassroomStore
{
    private const string Projection = """
        SELECT c.classroom_id, c.class_name, c.description, c.status,
               (SELECT count(*)::int FROM class_member m WHERE m.classroom_id = c.classroom_id AND m.status = 'ACTIVE'),
               c.join_code
          FROM classroom c
        """;
    private const string MemberProjection = """
        SELECT m.learner_id, COALESCE(u.full_name, 'Học viên đã xóa tài khoản'), m.status,
               m.is_blocked, m.joined_at, m.left_at
          FROM public.classroom c
          LEFT JOIN public.class_member m ON m.classroom_id = c.classroom_id
          LEFT JOIN public.user_account u ON u.user_id = m.learner_id
         WHERE c.classroom_id = @id AND c.teacher_id = @teacher
        """;
    private const string CodeAlphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

    public async Task<IReadOnlyList<PublicTeacher>> ListPublicTeachersAsync(string region, string specialty,
        CancellationToken cancellationToken)
    {
        await using var connection = await OpenAsync(cancellationToken);
        // BR-29: v_teacher alone decides which profiles and optional fields are visible.
        await using var command = new NpgsqlCommand("""
            SELECT full_name, region, specialty, experience, certificate, contact_channel
            FROM public.v_teacher
            WHERE strpos(lower(public.f_unaccent(region)), lower(public.f_unaccent(@region))) > 0
              AND strpos(lower(public.f_unaccent(specialty)), lower(public.f_unaccent(@specialty))) > 0
            ORDER BY full_name, region, specialty, teacher_id
            """, connection);
        command.Parameters.AddWithValue("region", region);
        command.Parameters.AddWithValue("specialty", specialty);
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        var items = new List<PublicTeacher>();
        while (await reader.ReadAsync(cancellationToken))
            items.Add(new PublicTeacher(reader.GetString(0), reader.GetString(1), reader.GetString(2),
                ReadNullableText(reader, 3), ReadNullableText(reader, 4), ReadNullableText(reader, 5)));
        return items;
    }

    public async Task<IReadOnlyList<Classroom>> ListAsync(long accountId, bool teaching, CancellationToken cancellationToken)
    {
        await using var connection = await OpenAsync(cancellationToken);
        var filter = teaching
            ? " WHERE c.teacher_id = @account"
            : " WHERE EXISTS (SELECT 1 FROM class_member m WHERE m.classroom_id = c.classroom_id AND m.learner_id = @account AND m.status = 'ACTIVE')";
        await using var command = new NpgsqlCommand(Projection + filter + " ORDER BY c.created_at DESC, c.classroom_id DESC", connection);
        command.Parameters.AddWithValue("account", accountId);
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        var items = new List<Classroom>();
        while (await reader.ReadAsync(cancellationToken)) items.Add(Read(reader, teaching));
        return items;
    }

    public async Task<Classroom> CreateAsync(long teacherId, string name, string? description, CancellationToken cancellationToken)
    {
        await using var connection = await OpenAsync(cancellationToken);
        await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
        await RequireTeacherAsync(connection, transaction, teacherId, cancellationToken);
        for (var retry = 0; retry < 8; retry++)
        {
            // DO NOTHING avoids aborting the transaction when a random code is already in use.
            await using var insert = new NpgsqlCommand("""
                INSERT INTO classroom (teacher_id, class_name, description, join_code)
                VALUES (@teacher, @name, @description, @code)
                ON CONFLICT (join_code) DO NOTHING
                RETURNING classroom_id
                """, connection, transaction);
            insert.Parameters.AddWithValue("teacher", teacherId);
            insert.Parameters.AddWithValue("name", name);
            insert.Parameters.AddWithValue("description", NpgsqlDbType.Varchar, (object?)description ?? DBNull.Value);
            insert.Parameters.AddWithValue("code", NewCode());
            if (await insert.ExecuteScalarAsync(cancellationToken) is long id)
            {
                var classroom = await FindAsync(connection, transaction, id, true, cancellationToken);
                await transaction.CommitAsync(cancellationToken);
                return classroom;
            }
        }

        throw Unavailable();
    }

    public async Task<Classroom> ChangeAsync(long teacherId, long classroomId, ClassroomChange change,
        string? name, string? description, CancellationToken cancellationToken)
    {
        await using var connection = await OpenAsync(cancellationToken);
        for (var retry = 0; retry < 8; retry++)
        {
            await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
            await RequireTeacherAsync(connection, transaction, teacherId, cancellationToken);
            await using var ownership = new NpgsqlCommand("""
                SELECT join_code FROM classroom WHERE classroom_id = @id AND teacher_id = @teacher FOR UPDATE
                """, connection, transaction);
            ownership.Parameters.AddWithValue("id", classroomId);
            ownership.Parameters.AddWithValue("teacher", teacherId);
            var oldCode = await ownership.ExecuteScalarAsync(cancellationToken) as string ?? throw NotFound();
            if (change == ClassroomChange.Archive)
            {
                await ArchiveLockedClassesAsync(connection, transaction, [classroomId], cancellationToken);
            }
            else
            {
                var sql = change switch
                {
                    ClassroomChange.Details => "UPDATE classroom SET class_name = @name, description = @description WHERE classroom_id = @id",
                    ClassroomChange.RotateJoinCode => "UPDATE classroom SET join_code = @code WHERE classroom_id = @id",
                    ClassroomChange.Restore => "UPDATE classroom SET status = 'ACTIVE', archived_at = NULL WHERE classroom_id = @id",
                    _ => throw new ArgumentOutOfRangeException(nameof(change)),
                };
                await using var update = new NpgsqlCommand(sql, connection, transaction);
                update.Parameters.AddWithValue("id", classroomId);
                if (change == ClassroomChange.Details)
                {
                    update.Parameters.AddWithValue("name", name!);
                    update.Parameters.AddWithValue("description", NpgsqlDbType.Varchar, (object?)description ?? DBNull.Value);
                }
                if (change == ClassroomChange.RotateJoinCode)
                {
                    string code;
                    do { code = NewCode(); } while (code == oldCode);
                    update.Parameters.AddWithValue("code", code);
                }
                try
                {
                    await update.ExecuteNonQueryAsync(cancellationToken);
                }
                catch (PostgresException error) when (change == ClassroomChange.RotateJoinCode &&
                    error.SqlState == PostgresErrorCodes.UniqueViolation && error.ConstraintName == "ux_classroom_join_code")
                {
                    await transaction.RollbackAsync(cancellationToken);
                    continue;
                }
            }

            var result = await FindAsync(connection, transaction, classroomId, true, cancellationToken);
            await transaction.CommitAsync(cancellationToken);
            return result;
        }

        throw Unavailable();
    }

    // BR-28: lock every still-open classroom before settling work and archiving them together.
    internal static async Task ArchiveTeacherClassesAsync(NpgsqlConnection connection, NpgsqlTransaction transaction,
        long teacherId, CancellationToken cancellationToken)
    {
        await using var classes = new NpgsqlCommand("""
            SELECT classroom_id FROM public.classroom WHERE teacher_id = @teacher AND status = 'ACTIVE'
            ORDER BY classroom_id FOR UPDATE
            """, connection, transaction);
        classes.Parameters.AddWithValue("teacher", teacherId);
        var ids = new List<long>();
        await using (var rows = await classes.ExecuteReaderAsync(cancellationToken))
        {
            while (await rows.ReadAsync(cancellationToken)) ids.Add(rows.GetInt64(0));
        }
        if (ids.Count > 0) await ArchiveLockedClassesAsync(connection, transaction, [.. ids], cancellationToken);
    }

    private static async Task ArchiveLockedClassesAsync(NpgsqlConnection connection, NpgsqlTransaction transaction,
        long[] ids, CancellationToken cancellationToken)
    {
        var closedAt = await PostgresExamAttempts.SettleForClassClosureAsync(connection, transaction, ids, null, cancellationToken);
        await using var archive = new NpgsqlCommand("""
            UPDATE public.classroom SET status = 'ARCHIVED', archived_at = COALESCE(archived_at, @closed)
            WHERE classroom_id = ANY(@ids);
            WITH closed AS (
                UPDATE public.assignment SET status = 'CLOSED', closed_at = @closed
                WHERE classroom_id = ANY(@ids) AND status = 'OPEN'
                RETURNING assignment_id
            )
            UPDATE public.submission SET status = 'MISSED'
            WHERE assignment_id IN (SELECT assignment_id FROM closed)
              AND status IN ('NOT_STARTED', 'IN_PROGRESS');
            """, connection, transaction);
        archive.Parameters.AddWithValue("ids", ids);
        archive.Parameters.AddWithValue("closed", closedAt);
        await archive.ExecuteNonQueryAsync(cancellationToken);
    }

    private static async Task RequireTeacherAsync(NpgsqlConnection connection, NpgsqlTransaction transaction,
        long teacherId, CancellationToken cancellationToken)
    {
        // Lock the application before the classroom so a write cannot interleave with suspension.
        await using var command = new NpgsqlCommand("""
            SELECT 1 FROM public.teacher_application a JOIN public.user_account u ON u.user_id = a.applicant_id
            WHERE a.applicant_id = @teacher AND a.status = 'APPROVED' AND u.account_type = 'LEARNER'
              AND u.status = 'ACTIVE' AND NOT u.must_change_password
            FOR SHARE OF a
            """, connection, transaction);
        command.Parameters.AddWithValue("teacher", teacherId);
        if (await command.ExecuteScalarAsync(cancellationToken) is null)
            throw new ClassroomFailure(403, "FORBIDDEN", "Tài khoản hiện không có quyền giáo viên.");
    }

    public async Task<Classroom> JoinAsync(long learnerId, string joinCode, CancellationToken cancellationToken)
    {
        await using var connection = await OpenAsync(cancellationToken);
        await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
        // All capacity checks and changes serialize on the classroom row.
        await using var lockClass = new NpgsqlCommand("""
            SELECT classroom_id, teacher_id, status FROM classroom WHERE join_code = @code FOR UPDATE
            """, connection, transaction);
        lockClass.Parameters.AddWithValue("code", joinCode);

        long id;
        await using (var reader = await lockClass.ExecuteReaderAsync(cancellationToken))
        {
            if (!await reader.ReadAsync(cancellationToken)) throw NotFound();
            id = reader.GetInt64(0);
            if (reader.GetInt64(1) == learnerId)
                throw new ClassroomFailure(403, "OWN_CLASSROOM", "Bạn không thể tham gia lớp mình sở hữu.");
            if (reader.GetString(2) != "ACTIVE")
                throw new ClassroomFailure(409, "CLASS_ARCHIVED", "Lớp đã lưu trữ và không nhận thành viên mới.");
        }

        await using var getMembership = new NpgsqlCommand("""
            SELECT status, is_blocked FROM class_member WHERE classroom_id = @id AND learner_id = @learner
            """, connection, transaction);
        getMembership.Parameters.AddWithValue("id", id);
        getMembership.Parameters.AddWithValue("learner", learnerId);
        var activeMember = false;
        await using (var reader = await getMembership.ExecuteReaderAsync(cancellationToken))
        {
            if (await reader.ReadAsync(cancellationToken))
            {
                if (reader.GetBoolean(1))
                    throw new ClassroomFailure(403, "CLASS_MEMBERSHIP_BLOCKED", "Bạn chưa được phép tham gia lại lớp này.");
                activeMember = reader.GetString(0) == "ACTIVE";
            }
        }

        var previous = await FindAsync(connection, transaction, id, false, cancellationToken);
        if (!activeMember)
        {
            if (previous.MemberCount >= 50)
                throw new ClassroomFailure(409, "CLASS_FULL", "Lớp đã có đủ 50 thành viên.");
            await using var upsert = new NpgsqlCommand("""
                INSERT INTO class_member (classroom_id, learner_id) VALUES (@id, @learner)
                ON CONFLICT (classroom_id, learner_id) DO UPDATE
                SET status = 'ACTIVE', left_at = NULL, joined_at = now()
                """, connection, transaction);
            upsert.Parameters.AddWithValue("id", id);
            upsert.Parameters.AddWithValue("learner", learnerId);
            await upsert.ExecuteNonQueryAsync(cancellationToken);
        }

        // BR-31: a learner joining an active class also receives its existing open assignments.
        await using var startAssignments = new NpgsqlCommand("""
            INSERT INTO public.submission(assignment_id, classroom_id, learner_id)
            SELECT assignment_id, classroom_id, @learner FROM public.assignment WHERE classroom_id = @id AND status = 'OPEN'
            ON CONFLICT (assignment_id, learner_id) DO NOTHING
            """, connection, transaction);
        startAssignments.Parameters.AddWithValue("id", id);
        startAssignments.Parameters.AddWithValue("learner", learnerId);
        await startAssignments.ExecuteNonQueryAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return activeMember ? previous : previous with { MemberCount = previous.MemberCount + 1 };
    }

    public async Task LeaveAsync(long learnerId, long classroomId, CancellationToken cancellationToken)
    {
        await using var connection = await OpenAsync(cancellationToken);
        await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
        await using var lockClass = new NpgsqlCommand("SELECT classroom_id FROM classroom WHERE classroom_id = @id FOR UPDATE",
            connection, transaction);
        lockClass.Parameters.AddWithValue("id", classroomId);
        if (await lockClass.ExecuteScalarAsync(cancellationToken) is null) throw NotFound();
        await using var update = new NpgsqlCommand("""
            UPDATE class_member SET status = 'LEFT', left_at = now()
            WHERE classroom_id = @id AND learner_id = @learner AND status = 'ACTIVE'
            """, connection, transaction);
        update.Parameters.AddWithValue("id", classroomId);
        update.Parameters.AddWithValue("learner", learnerId);
        if (await update.ExecuteNonQueryAsync(cancellationToken) == 0) throw NotFound();
        await transaction.CommitAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<ClassroomMember>> ListMembersAsync(long teacherId, long classroomId,
        CancellationToken cancellationToken)
    {
        await using var connection = await OpenAsync(cancellationToken);
        await using var command = new NpgsqlCommand(MemberProjection +
            " ORDER BY m.status <> 'ACTIVE', u.full_name, m.learner_id", connection);
        command.Parameters.AddWithValue("id", classroomId);
        command.Parameters.AddWithValue("teacher", teacherId);
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        if (!await reader.ReadAsync(cancellationToken)) throw NotFound();

        var members = new List<ClassroomMember>();
        do
        {
            if (!reader.IsDBNull(0)) members.Add(ReadMember(reader));
        } while (await reader.ReadAsync(cancellationToken));
        return members;
    }

    public async Task<ClassroomMemberChange> ChangeMemberAsync(long teacherId, long classroomId, long learnerId,
        bool unblock, CancellationToken cancellationToken)
    {
        await using var connection = await OpenAsync(cancellationToken);
        await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
        await RequireTeacherAsync(connection, transaction, teacherId, cancellationToken);
        // BR-33: serialize membership changes with join and leave. Keep the member row for past submissions.
        await using var ownership = new NpgsqlCommand("""
            SELECT class_name FROM public.classroom
            WHERE classroom_id = @id AND teacher_id = @teacher FOR UPDATE
            """, connection, transaction);
        ownership.Parameters.AddWithValue("id", classroomId);
        ownership.Parameters.AddWithValue("teacher", teacherId);
        var className = await ownership.ExecuteScalarAsync(cancellationToken) as string ?? throw NotFound();

        await using var find = new NpgsqlCommand(MemberProjection + " AND m.learner_id = @learner", connection, transaction);
        find.Parameters.AddWithValue("id", classroomId);
        find.Parameters.AddWithValue("teacher", teacherId);
        find.Parameters.AddWithValue("learner", learnerId);
        ClassroomMember member;
        await using (var reader = await find.ExecuteReaderAsync(cancellationToken))
        {
            if (!await reader.ReadAsync(cancellationToken))
                throw new ClassroomFailure(404, "CLASS_MEMBER_NOT_FOUND", "Không tìm thấy học viên trong lớp.");
            member = ReadMember(reader);
        }

        if (unblock ? member.Status != "REMOVED" : member.Status == "LEFT")
            throw new ClassroomFailure(409, "CLASS_MEMBER_STATE_CONFLICT",
                unblock ? "Chỉ bỏ chặn được học viên đã bị xóa." : "Học viên đã tự rời lớp.");

        if (unblock ? member.IsBlocked : member.Status == "ACTIVE")
        {
            var update = unblock ? "is_blocked = false" : "status = 'REMOVED', is_blocked = true, left_at = clock_timestamp()";
            await using var change = new NpgsqlCommand($"""
                UPDATE public.class_member SET {update}
                 WHERE classroom_id = @id AND learner_id = @learner
                 RETURNING left_at
                """, connection, transaction);
            change.Parameters.AddWithValue("id", classroomId);
            change.Parameters.AddWithValue("learner", learnerId);
            var leftAt = (DateTime)(await change.ExecuteScalarAsync(cancellationToken))!;
            member = member with { Status = "REMOVED", IsBlocked = !unblock, LeftAt = leftAt };

            if (!unblock)
            {
                await using var notice = new NpgsqlCommand("""
                    INSERT INTO public.notification(recipient_id, event_type, message, link_path)
                    VALUES (@learner, 'REMOVED_FROM_CLASS', @message, '/learner/classes/roster')
                    """, connection, transaction);
                notice.Parameters.AddWithValue("learner", learnerId);
                notice.Parameters.AddWithValue("message", $"Bạn đã bị giáo viên xóa khỏi lớp {className}.");
                await notice.ExecuteNonQueryAsync(cancellationToken);
            }
        }

        var classroom = await FindAsync(connection, transaction, classroomId, false, cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return new ClassroomMemberChange(member, classroom.MemberCount);
    }

    private static ClassroomMember ReadMember(NpgsqlDataReader reader) => new(
        reader.GetInt64(0), reader.GetString(1), reader.GetString(2), reader.GetBoolean(3),
        reader.GetDateTime(4), reader.IsDBNull(5) ? null : reader.GetDateTime(5));

    private static async Task<Classroom> FindAsync(NpgsqlConnection connection, NpgsqlTransaction? transaction,
        long id, bool includeCode, CancellationToken cancellationToken)
    {
        await using var command = new NpgsqlCommand(Projection + " WHERE c.classroom_id = @id", connection, transaction);
        command.Parameters.AddWithValue("id", id);
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        if (!await reader.ReadAsync(cancellationToken)) throw NotFound();
        return Read(reader, includeCode);
    }

    private static Classroom Read(NpgsqlDataReader reader, bool includeCode) => new(
        reader.GetInt64(0), reader.GetString(1), reader.IsDBNull(2) ? null : reader.GetString(2),
        reader.GetString(3), reader.GetInt32(4), includeCode ? reader.GetString(5) : null);

    private static string? ReadNullableText(NpgsqlDataReader reader, int index) =>
        reader.IsDBNull(index) ? null : reader.GetString(index);

    private async Task<NpgsqlConnection> OpenAsync(CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(connectionString)) throw Unavailable();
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

    private static string NewCode() => RandomNumberGenerator.GetString(CodeAlphabet, 6);

    private static ClassroomFailure NotFound() => new(404, "CLASS_NOT_FOUND", "Không tìm thấy lớp.");
    private static ClassroomFailure Unavailable() => new(503, "CLASSES_UNAVAILABLE", "Dữ liệu lớp học tạm thời không khả dụng.");
}
