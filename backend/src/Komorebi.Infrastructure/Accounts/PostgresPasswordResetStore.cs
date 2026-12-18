using System.Security.Cryptography;
using Komorebi.Application.Accounts;
using Npgsql;
using Password = BCrypt.Net.BCrypt;

namespace Komorebi.Infrastructure.Accounts;

public sealed class PostgresPasswordResetStore(NpgsqlDataSource dataSource) : IPasswordResetStore
{
    public async Task<string?> IssueCodeAsync(string email, string hash, CancellationToken ct)
    {
        // Chặn gửi lại OTP trong 60 giây đầu (TTL 10 phút -> còn > 9 phút), vẫn trả 202 để giữ BR-05
        await using var db = await dataSource.OpenConnectionAsync(ct);
        await using var cmd = new NpgsqlCommand("""
            UPDATE public.user_account
            SET reset_otp_hash=@hash, reset_otp_expires_at=now()+interval '10 minutes', reset_otp_failed_count=0
            WHERE lower(email)=lower(@email) AND status='ACTIVE'
              AND (reset_otp_expires_at IS NULL OR reset_otp_expires_at <= now() + interval '9 minutes')
            RETURNING email
            """, db);
        cmd.Parameters.AddWithValue("email", email);
        cmd.Parameters.AddWithValue("hash", hash);
        return await cmd.ExecuteScalarAsync(ct) as string;
    }

    public async Task<bool> ResetPasswordAsync(string email, string hash, string newPassword, CancellationToken ct)
    {
        await using var db = await dataSource.OpenConnectionAsync(ct);
        await using var tx = await db.BeginTransactionAsync(ct);
        await using var find = new NpgsqlCommand("""
            SELECT user_id, reset_otp_hash FROM public.user_account
            WHERE lower(email)=lower(@email) AND status='ACTIVE' AND reset_otp_expires_at>now() FOR UPDATE
            """, db, tx);
        find.Parameters.AddWithValue("email", email);
        long id;
        bool valid;
        await using (var reader = await find.ExecuteReaderAsync(ct))
        {
            if (!await reader.ReadAsync(ct)) return false;
            id = reader.GetInt64(0);
            valid = CryptographicOperations.FixedTimeEquals(Convert.FromHexString(hash),
                Convert.FromHexString(reader.GetString(1).Trim()));
        }

        if (valid)
        {
            await using var reset = new NpgsqlCommand("""
                UPDATE public.user_account SET password_hash=@password, email_verified=true,
                  must_change_password=false, failed_login_count=0, locked_until=NULL,
                  reset_otp_hash=NULL, reset_otp_expires_at=NULL, reset_otp_failed_count=0
                WHERE user_id=@id
                """, db, tx);
            reset.Parameters.AddWithValue("id", id);
            reset.Parameters.AddWithValue("password", Password.HashPassword(newPassword, 11));
            await reset.ExecuteNonQueryAsync(ct);
        }
        else
        {
            await using var failed = new NpgsqlCommand("""
                UPDATE public.user_account SET
                  reset_otp_hash=CASE WHEN reset_otp_failed_count>=5 THEN NULL ELSE reset_otp_hash END,
                  reset_otp_expires_at=CASE WHEN reset_otp_failed_count>=5 THEN NULL ELSE reset_otp_expires_at END,
                  reset_otp_failed_count=CASE WHEN reset_otp_failed_count>=5 THEN 0 ELSE reset_otp_failed_count+1 END
                WHERE user_id=@id
                """, db, tx);
            failed.Parameters.AddWithValue("id", id);
            await failed.ExecuteNonQueryAsync(ct);
        }
        await tx.CommitAsync(ct);
        return valid;
    }
}
