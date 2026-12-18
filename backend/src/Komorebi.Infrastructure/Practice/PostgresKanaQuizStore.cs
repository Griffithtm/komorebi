using Komorebi.Application.Practice;
using Npgsql;

namespace Komorebi.Infrastructure.Practice;

public sealed class PostgresKanaQuizStore(NpgsqlDataSource dataSource) : IKanaQuizStore
{
    public async Task<IReadOnlyList<KanaQuizItem>> GetItemsAsync(long learner, string script, CancellationToken ct)
    {
        await using var db = await dataSource.OpenConnectionAsync(ct);
        await using var cmd = new NpgsqlCommand("""
            SELECT s.item_id, s.item_text, s.romaji, s.kana_group, s.confusable_group
            FROM public.study_item s LEFT JOIN public.mastery m ON m.item_id=s.item_id AND m.learner_id=@learner
            WHERE s.item_type='KANA' AND s.script=@script
            ORDER BY CASE WHEN m.due_on<=public.vn_date(now()) THEN 0 WHEN m.mastery_level<4 THEN 1
                          WHEN m.mastery_level IS NULL THEN 2 ELSE 3 END,
                     m.mastery_level NULLS LAST, random()
            """, db);
        cmd.Parameters.AddWithValue("learner", learner);
        cmd.Parameters.AddWithValue("script", script);
        await using var r = await cmd.ExecuteReaderAsync(ct);
        var items = new List<KanaQuizItem>();
        while (await r.ReadAsync(ct))
            items.Add(new KanaQuizItem(r.GetInt64(0), r.GetString(1), r.GetString(2), r.GetString(3),
                r.IsDBNull(4) ? null : r.GetString(4)));
        return items;
    }

    public async Task<IReadOnlyList<VocabularyQuizItem>> GetVocabularyAsync(long learner, string kind, CancellationToken ct)
    {
        await using var db = await dataSource.OpenConnectionAsync(ct);
        await using var cmd = new NpgsqlCommand("""
            SELECT s.item_id,s.item_text,s.level_code,s.reading,
                ARRAY(SELECT v.meaning_vi FROM public.item_meaning v WHERE v.item_id=s.item_id ORDER BY v.sort_order),
                s.audio_key
            FROM public.study_item s LEFT JOIN public.mastery m ON m.item_id=s.item_id AND m.learner_id=@learner
            WHERE s.item_type=@kind
            ORDER BY CASE WHEN m.due_on<=public.vn_date(now()) THEN 0 WHEN m.mastery_level<4 THEN 1
                          WHEN m.mastery_level IS NULL THEN 2 ELSE 3 END,
                     m.mastery_level NULLS LAST, random()
            """, db);
        cmd.Parameters.AddWithValue("learner", learner);
        cmd.Parameters.AddWithValue("kind", kind);
        await using var r = await cmd.ExecuteReaderAsync(ct);
        var items = new List<VocabularyQuizItem>();
        while (await r.ReadAsync(ct))
            items.Add(new VocabularyQuizItem(r.GetInt64(0), r.GetString(1), r.GetString(2),
                r.IsDBNull(3) ? null : r.GetString(3), r.GetFieldValue<string[]>(4),
                r.IsDBNull(5) ? null : r.GetString(5)));
        return items;
    }

    public async Task<KanaQuizGrade?> RecordAsync(long learner, long item, Guid attempt, bool passed, CancellationToken ct)
    {
        await using var db = await dataSource.OpenConnectionAsync(ct);
        await using var tx = await db.BeginTransactionAsync(ct);
        await using var accountLock = new NpgsqlCommand("""
            SELECT user_id FROM public.user_account WHERE user_id=@learner AND status='ACTIVE' FOR UPDATE
            """, db, tx);
        accountLock.Parameters.AddWithValue("learner", learner);
        if (await accountLock.ExecuteScalarAsync(ct) is null) return null;

        await using var create = new NpgsqlCommand("""
            INSERT INTO public.practice_attempt(learner_id,client_attempt_id,activity,item_id,is_passed,xp_awarded)
            SELECT @learner,@attempt,'QUIZ',s.item_id,@passed,
                   CASE WHEN @passed AND (SELECT count(*) FROM public.practice_attempt a
                       WHERE a.learner_id=@learner AND a.item_id=s.item_id AND a.xp_awarded>0 AND
                             a.practiced_at >= (public.vn_date(now())::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh') AND
                             a.practiced_at < ((public.vn_date(now()) + 1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')) < 3 THEN 10 ELSE 0 END
            FROM public.study_item s WHERE s.item_id=@item AND s.item_type IN ('KANA','KANJI','WORD')
            ON CONFLICT (learner_id,client_attempt_id) DO NOTHING;
            """, db, tx);
        create.Parameters.AddWithValue("learner", learner);
        create.Parameters.AddWithValue("attempt", attempt);
        create.Parameters.AddWithValue("item", item);
        create.Parameters.AddWithValue("passed", passed);
        if (await create.ExecuteNonQueryAsync(ct) > 0)
            await PostgresPracticeMastery.ApplyAsync(db, tx, learner, item, passed, ct);

        await using var read = new NpgsqlCommand("""
            SELECT is_passed, xp_awarded FROM public.practice_attempt
            WHERE learner_id=@learner AND client_attempt_id=@attempt AND item_id=@item AND activity='QUIZ'
            """, db, tx);
        read.Parameters.AddWithValue("learner", learner);
        read.Parameters.AddWithValue("attempt", attempt);
        read.Parameters.AddWithValue("item", item);
        KanaQuizGrade? result;
        await using (var r = await read.ExecuteReaderAsync(ct))
            result = await r.ReadAsync(ct) ? new KanaQuizGrade(r.GetBoolean(0), r.GetInt16(1)) : null;
        await tx.CommitAsync(ct);
        return result;
    }
}
