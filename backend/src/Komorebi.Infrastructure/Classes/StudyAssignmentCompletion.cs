using Npgsql;

namespace Komorebi.Infrastructure.Classes;

internal static class StudyAssignmentCompletion
{
    public static async Task RecordGrammarAsync(NpgsqlConnection connection, NpgsqlTransaction transaction,
        long learnerId, long itemId, CancellationToken cancellationToken)
    {
        await using var update = new NpgsqlCommand("""
            WITH relevant AS MATERIALIZED (
                SELECT a.assignment_id, a.assigned_at
                FROM public.assignment a
                JOIN public.assignment_item current_item ON current_item.assignment_id = a.assignment_id
                JOIN public.class_member m ON m.classroom_id = a.classroom_id AND m.learner_id = @learner
                JOIN public.submission s ON s.assignment_id = a.assignment_id AND s.learner_id = @learner
                WHERE a.assignment_type = 'GRAMMAR_SET' AND a.status = 'OPEN' AND current_item.item_id = @item
                  AND m.status = 'ACTIVE' AND s.status IN ('NOT_STARTED','IN_PROGRESS')
                  AND EXISTS (
                      SELECT 1 FROM public.practice_attempt p
                      WHERE p.learner_id = @learner AND p.item_id = @item AND p.activity = 'GRAMMAR'
                        AND p.practiced_at > a.assigned_at
                  )
                ORDER BY a.assignment_id FOR SHARE OF a, m
            ), progress AS (
                SELECT a.assignment_id, min(p.practiced_at) AS started_at, max(p.practiced_at) AS last_attempt,
                       NOT EXISTS (
                          SELECT 1 FROM public.assignment_item required
                          WHERE required.assignment_id = a.assignment_id AND EXISTS (
                              SELECT 1 FROM public.grammar_version g
                              WHERE g.item_id = required.item_id AND g.status = 'PUBLISHED'
                          ) AND NOT EXISTS (
                              SELECT 1 FROM public.practice_attempt pass
                              WHERE pass.learner_id = @learner AND pass.item_id = required.item_id
                                AND pass.activity = 'GRAMMAR' AND pass.is_passed AND pass.practiced_at > a.assigned_at
                          )
                       ) AS complete
                FROM relevant a
                JOIN public.assignment_item i ON i.assignment_id = a.assignment_id
                JOIN public.practice_attempt p ON p.learner_id = @learner AND p.item_id = i.item_id
                                                AND p.activity = 'GRAMMAR' AND p.practiced_at > a.assigned_at
                GROUP BY a.assignment_id, a.assigned_at
            )
            UPDATE public.submission s
            SET status = CASE WHEN p.complete THEN 'SUBMITTED' ELSE 'IN_PROGRESS' END,
                started_at = coalesce(s.started_at, p.started_at),
                submitted_at = CASE WHEN p.complete THEN p.last_attempt END
            FROM progress p WHERE s.assignment_id = p.assignment_id AND s.learner_id = @learner
                AND s.status IN ('NOT_STARTED','IN_PROGRESS')
            """, connection, transaction);
        update.Parameters.AddWithValue("learner", learnerId);
        update.Parameters.AddWithValue("item", itemId);
        await update.ExecuteNonQueryAsync(cancellationToken);
    }
}
