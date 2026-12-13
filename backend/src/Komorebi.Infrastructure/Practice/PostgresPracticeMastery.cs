using Npgsql;

namespace Komorebi.Infrastructure.Practice;

internal static class PostgresPracticeMastery
{
    public static async Task ApplyAsync(NpgsqlConnection connection, NpgsqlTransaction transaction,
        long learnerId, long itemId, bool passed, CancellationToken cancellationToken)
    {
        await using var command = new NpgsqlCommand("""
            INSERT INTO public.mastery (learner_id, item_id, mastery_level, due_on)
            SELECT @learner, s.item_id, 1, public.vn_date(now()) + 1
            FROM public.study_item s WHERE s.item_id = @item AND s.kana_group IS DISTINCT FROM 'COMBO'
              AND (@passed OR EXISTS (SELECT 1 FROM public.mastery WHERE learner_id = @learner AND item_id = @item))
            ON CONFLICT (learner_id, item_id) DO UPDATE
            SET mastery_level = CASE WHEN @passed THEN least(mastery.mastery_level + 1, 5) ELSE 1 END,
                due_on = public.vn_date(now()) + CASE WHEN @passed THEN 1 << least(mastery.mastery_level, 4) ELSE 1 END,
                updated_at = now()
            WHERE NOT @passed OR mastery.due_on <= public.vn_date(now());
            """, connection, transaction) { CommandTimeout = 5 };
        command.Parameters.AddWithValue("learner", learnerId);
        command.Parameters.AddWithValue("item", itemId);
        command.Parameters.AddWithValue("passed", passed);
        await command.ExecuteNonQueryAsync(cancellationToken);
    }
}
