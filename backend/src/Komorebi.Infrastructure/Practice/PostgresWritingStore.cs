using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Komorebi.Application.Practice;
using Komorebi.Domain.Practice;
using Komorebi.Infrastructure.Classes;
using Microsoft.Extensions.Configuration;
using Npgsql;
using NpgsqlTypes;

namespace Komorebi.Infrastructure.Practice;

public sealed class PostgresWritingStore(NpgsqlDataSource source, IConfiguration configuration) : IWritingStore
{
    private static readonly Dictionary<string, double[][][]> Resources = LoadResources();
    internal static string[] ReferenceKeys => Resources.Keys.ToArray();
    private static Dictionary<string, double[][][]> LoadResources()
    {
        using var stream = typeof(PostgresWritingStore).Assembly.GetManifestResourceStream(
            "Komorebi.Infrastructure.Practice.writing-references.json")!;
        return JsonSerializer.Deserialize<Dictionary<string, double[][][]>>(stream)!;
    }
    public async Task<WritingReference> ReferenceAsync(long item, CancellationToken ct)
    {
        await using var db = await source.OpenConnectionAsync(ct);
        return await Reference(db, null, item, ct);
    }
    private static async Task<WritingReference> Reference(NpgsqlConnection db, NpgsqlTransaction? tx, long item, CancellationToken ct)
    {
        await using var cmd = new NpgsqlCommand("SELECT item_type,item_text,kana_group,stroke_svg_key FROM public.study_item WHERE item_id=@item", db, tx);
        cmd.Parameters.AddWithValue("item", item);
        await using var r = await cmd.ExecuteReaderAsync(ct);
        if (!await r.ReadAsync(ct)) throw new WritingFailure(404, "WRITING_ITEM_NOT_FOUND", "Không tìm thấy chữ cần viết.");
        var kind = r.GetString(0);
        if (kind != "KANJI" && (kind != "KANA" || r.IsDBNull(2) || r.GetString(2) is not ("BASIC" or "VOICED")))
            throw new WritingFailure(409, "WRITING_ITEM_UNSUPPORTED", "Chỉ hỗ trợ Kana đơn và Kanji.");
        if (r.IsDBNull(3) || !Resources.TryGetValue(r.GetString(3), out var strokes))
            throw new WritingFailure(503, "WRITING_REFERENCE_UNAVAILABLE", "Chưa có tài nguyên nét chuẩn cho chữ này.");
        var hash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(JsonSerializer.Serialize(strokes))));
        return new(item.ToString(System.Globalization.CultureInfo.InvariantCulture), kind, r.GetString(1), hash,
            WritingGrader.Version, strokes.Select((p, i) => new WritingStroke(i, p)).ToArray());
    }
    public async Task<SavedWriting> SaveAsync(long learner, WritingInput input, CancellationToken ct)
    {
        await using var db = await source.OpenConnectionAsync(ct);
        await using var tx = await db.BeginTransactionAsync(ct);
        await using var account = new NpgsqlCommand("SELECT user_id FROM public.user_account WHERE user_id=@learner AND status='ACTIVE' FOR UPDATE", db, tx);
        account.Parameters.AddWithValue("learner", learner);
        if (await account.ExecuteScalarAsync(ct) is null) throw new WritingFailure(403, "FORBIDDEN", "Tài khoản không được phép lưu lượt viết.");
        var existing = await Read(db, tx, learner, input.ClientAttemptId, ct);
        if (existing is not null)
        {
            if (existing.ItemId != input.ItemId.ToString(System.Globalization.CultureInfo.InvariantCulture) || existing.Activity != input.Activity)
                throw new WritingFailure(409, "WRITING_ATTEMPT_REUSED", "Mã lượt đã được dùng cho hoạt động khác.");
            await tx.CommitAsync(ct);
            return new(existing, false);
        }
        var reference = await Reference(db, tx, input.ItemId, ct);
        if (reference.ReferenceVersion != input.ReferenceVersion || reference.GraderVersion != input.GraderVersion)
            throw new WritingFailure(409, "WRITING_REFERENCE_CHANGED", "Mẫu hoặc bộ chấm đã đổi. Hãy tải lại và bắt đầu lượt mới.");
        // The quality gate is fail-closed; preparing code never authorizes production XP.
        if (configuration["Writing:ApprovedGraderVersion"] != WritingGrader.Version)
            throw new WritingFailure(503, "WRITING_REFERENCE_UNAVAILABLE", "Bộ chấm đang chờ duyệt chất lượng; chưa lưu lượt hoặc cộng XP.");
        WritingGrade grade;
        try { grade = WritingGrader.Grade(reference.Strokes.Select(s => s.Points).ToArray(), input.Events, input.Activity); }
        catch (ArgumentException) { throw new WritingFailure(400, "INVALID_WRITING_INPUT", "Nét viết hoặc thứ tự sự kiện không hợp lệ."); }
        if (input.Activity == "TRACE" && !grade.Complete)
            throw new WritingFailure(400, "WRITING_TRACE_INCOMPLETE", "Hãy tô đủ tất cả các nét trước khi lưu.");
        await using var insert = new NpgsqlCommand("""
            INSERT INTO public.practice_attempt(learner_id,client_attempt_id,item_id,activity,is_passed,stroke_error_count,used_hint,xp_awarded)
            VALUES (@learner,@attempt,@item,@activity,@passed,@errors,@hint,
              CASE WHEN (SELECT count(*) FROM public.practice_attempt WHERE learner_id=@learner AND item_id=@item AND xp_awarded>0
                AND practiced_at >= (public.vn_date(now())::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')
                AND practiced_at < ((public.vn_date(now())+1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')) < 3 THEN @xp ELSE 0 END)
            """, db, tx);
        insert.Parameters.AddWithValue("learner", learner); insert.Parameters.AddWithValue("attempt", input.ClientAttemptId);
        insert.Parameters.AddWithValue("item", input.ItemId); insert.Parameters.AddWithValue("activity", input.Activity);
        insert.Parameters.AddWithValue("passed", NpgsqlDbType.Boolean, (object?)grade.IsPassed ?? DBNull.Value);
        insert.Parameters.AddWithValue("errors", (short)grade.StrokeErrorCount); insert.Parameters.AddWithValue("hint", grade.UsedHint);
        insert.Parameters.AddWithValue("xp", input.Activity == "TRACE" ? 2 : grade.IsPassed == true ? 10 : 0);
        await insert.ExecuteNonQueryAsync(ct);
        if (input.Activity == "RECALL")
        {
            await PostgresPracticeMastery.ApplyAsync(db, tx, learner, input.ItemId, grade.IsPassed == true, ct);
            await StudyAssignmentCompletion.RecordWritingAsync(db, tx, learner, input.ItemId, ct);
        }
        var saved = (await Read(db, tx, learner, input.ClientAttemptId, ct))!;
        await tx.CommitAsync(ct);
        return new(saved, true);
    }
    private static async Task<WritingResult?> Read(NpgsqlConnection db, NpgsqlTransaction tx, long learner, Guid attempt, CancellationToken ct)
    {
        await using var cmd = new NpgsqlCommand("""
            SELECT practice_attempt_id,client_attempt_id,item_id,activity,is_passed,stroke_error_count,used_hint,xp_awarded,practiced_at
            FROM public.practice_attempt WHERE learner_id=@learner AND client_attempt_id=@attempt
            """, db, tx);
        cmd.Parameters.AddWithValue("learner", learner); cmd.Parameters.AddWithValue("attempt", attempt);
        await using var r = await cmd.ExecuteReaderAsync(ct);
        if (!await r.ReadAsync(ct)) return null;
        // A UUID belonging to another activity must still be detected before reading writing-only nullable columns.
        if (r.GetString(3) is not ("TRACE" or "RECALL"))
            throw new WritingFailure(409, "WRITING_ATTEMPT_REUSED", "Mã lượt đã được dùng cho hoạt động khác.");
        return new(r.GetInt64(0).ToString(), r.GetGuid(1), r.GetInt64(2).ToString(), r.GetString(3),
            r.IsDBNull(4) ? null : r.GetBoolean(4), r.GetInt16(5), r.GetBoolean(6), r.GetInt16(7), r.GetDateTime(8));
    }
}
