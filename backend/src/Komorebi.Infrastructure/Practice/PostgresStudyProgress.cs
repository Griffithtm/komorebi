using System.Data;
using System.Globalization;
using Komorebi.Application.Practice;
using Npgsql;

namespace Komorebi.Infrastructure.Practice;

public sealed class PostgresStudyProgress(NpgsqlDataSource dataSource) : IStudyProgress
{
    public async Task<StudyProgress> GetAsync(long learner, CancellationToken ct)
    {
        await using var db = await dataSource.OpenConnectionAsync(ct);
        await using var transaction = await db.BeginTransactionAsync(IsolationLevel.RepeatableRead, ct);
        await using var command = new NpgsqlCommand("""
            SELECT public.vn_date(now()), u.daily_goal,
                   -- BR-16/35: COMBO is quiz content, not a mastery/daily-goal item.
                   (SELECT count(DISTINCT p.item_id)::int FROM public.practice_attempt p
                    JOIN public.study_item goal ON goal.item_id=p.item_id
                    WHERE p.learner_id = u.user_id AND p.is_passed AND goal.kana_group IS DISTINCT FROM 'COMBO' AND p.practiced_at >=
                      (public.vn_date(now())::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh') AND p.practiced_at <
                      ((public.vn_date(now()) + 1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')),
                   (SELECT count(*)::int FROM public.v_due_item d WHERE d.learner_id = u.user_id),
                   coalesce(x.total_xp,0), coalesce(x.learner_level,1),
                   coalesce(s.current_streak,0), coalesce(s.best_streak,0)
            FROM public.user_account u
            LEFT JOIN public.v_learner_xp x ON x.learner_id = u.user_id
            LEFT JOIN public.v_learner_streak s ON s.learner_id = u.user_id
            WHERE u.user_id = @learner;

            WITH scope AS (
                SELECT 'TOPIC' AS kind, topic_id::text AS key, count(*)::int AS total
                FROM public.study_item WHERE topic_id IS NOT NULL GROUP BY topic_id
                UNION ALL
                SELECT 'LEVEL', level_code, count(*)::int FROM public.study_item
                WHERE item_type IN ('KANJI','WORD') GROUP BY level_code
                UNION ALL
                SELECT 'KANA_TABLE', script, count(*)::int FROM public.study_item
                WHERE item_type = 'KANA' AND kana_group <> 'COMBO' GROUP BY script
            )
            SELECT kind, key, total, coalesce(p.mastered_count,0), coalesce(p.percent,0)
            FROM scope
            LEFT JOIN public.v_learner_progress p ON p.learner_id = @learner AND p.scope_type = kind AND p.scope_key = key
            ORDER BY kind, key;
            """, db, transaction);
        command.Parameters.AddWithValue("learner", learner);
        StudyProgress result;
        var scopes = new List<ProgressScope>();
        await using (var r = await command.ExecuteReaderAsync(ct))
        {
            if (!await r.ReadAsync(ct))
                throw new InvalidOperationException("Missing active learner.");
            result = new StudyProgress(r.GetFieldValue<DateOnly>(0), r.GetInt16(1), r.GetInt32(2), r.GetInt32(3),
                r.GetInt32(4), r.GetInt32(5), r.GetInt32(6), r.GetInt32(7), scopes);
            await r.NextResultAsync(ct);
            while (await r.ReadAsync(ct))
                scopes.Add(new ProgressScope(r.GetString(0), r.GetString(1), r.GetInt32(2), r.GetInt32(3), r.GetInt32(4)));
        }
        await transaction.CommitAsync(ct);
        return result;
    }

    public async Task<StudyReviewPage> ReviewAsync(long learner, ReviewPosition? after, CancellationToken ct)
    {
        await using var db = await dataSource.OpenConnectionAsync(ct);
        await using var command = new NpgsqlCommand("""
            SELECT d.item_id, d.item_type, s.item_text, s.level_code, d.mastery_level, d.due_on, s.script
            FROM public.v_due_item d JOIN public.study_item s USING (item_id)
            WHERE d.learner_id = @learner AND (@first OR (d.due_on, d.item_id) > (@due, @item))
            ORDER BY d.due_on, d.item_id LIMIT 101
            """, db);
        command.Parameters.AddWithValue("learner", learner);
        command.Parameters.AddWithValue("first", after is null);
        command.Parameters.AddWithValue("due", after?.DueOn ?? DateOnly.MinValue);
        command.Parameters.AddWithValue("item", after?.ItemId ?? 0);
        await using var r = await command.ExecuteReaderAsync(ct);
        var items = new List<DueStudyItem>();
        while (await r.ReadAsync(ct))
            items.Add(new DueStudyItem(r.GetInt64(0).ToString(CultureInfo.InvariantCulture), r.GetString(1),
                r.GetString(2), r.GetString(3), r.GetInt16(4), r.GetFieldValue<DateOnly>(5), r.IsDBNull(6) ? null : r.GetString(6)));
        var more = items.Count > 100;
        if (more) items.RemoveAt(items.Count - 1);
        var last = items.LastOrDefault();
        var cursor = more && last is not null ? new ReviewPosition(learner, last.DueOn, long.Parse(last.ItemId, CultureInfo.InvariantCulture)).Encode() : null;
        return new StudyReviewPage(items, cursor);
    }

    public async Task<ItemMastery?> ItemAsync(long learner, long item, CancellationToken ct)
    {
        await using var db = await dataSource.OpenConnectionAsync(ct);
        await using var command = new NpgsqlCommand("""
            SELECT coalesce(m.mastery_level,0::smallint), m.due_on
            FROM public.study_item s
            LEFT JOIN public.mastery m ON m.item_id=s.item_id AND m.learner_id=@learner
            WHERE s.item_id=@item AND s.kana_group IS DISTINCT FROM 'COMBO' AND
              (s.item_type <> 'GRAMMAR' OR EXISTS
               (SELECT 1 FROM public.grammar_version v WHERE v.item_id=s.item_id AND v.status='PUBLISHED'))
            """, db);
        command.Parameters.AddWithValue("learner", learner);
        command.Parameters.AddWithValue("item", item);
        await using var r = await command.ExecuteReaderAsync(ct);
        return await r.ReadAsync(ct) ? new ItemMastery(r.GetInt16(0),
            r.IsDBNull(1) ? null : r.GetFieldValue<DateOnly>(1)) : null;
    }
}
