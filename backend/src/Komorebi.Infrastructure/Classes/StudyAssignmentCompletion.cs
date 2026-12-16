using Npgsql;

namespace Komorebi.Infrastructure.Classes;

internal static class StudyAssignmentCompletion
{
    public static Task RecordGrammarAsync(NpgsqlConnection connection, NpgsqlTransaction transaction,
        long learnerId, long itemId, CancellationToken cancellationToken) =>
        RecordAsync(connection, transaction, learnerId, itemId, ["GRAMMAR_SET"], ["GRAMMAR"], cancellationToken);

    public static Task RecordWritingAsync(NpgsqlConnection connection, NpgsqlTransaction transaction,
        long learnerId, long itemId, CancellationToken cancellationToken) =>
        RecordAsync(connection, transaction, learnerId, itemId, ["KANA_SET", "KANJI_SET"],
            ["RECALL", "CHALLENGE", "LISTEN_WRITE"], cancellationToken);

    // BR-31: only attempts after assignment count, and a closed assignment cannot be submitted.
    private static async Task RecordAsync(NpgsqlConnection connection, NpgsqlTransaction transaction,
        long learnerId, long itemId, string[] types, string[] activities, CancellationToken cancellationToken)
    {
        // Take the assignment lock before reading eligibility so a concurrent hide is seen in the next statement.
        await using var locked = new NpgsqlCommand("""
            SELECT a.assignment_id
            FROM public.assignment a
            JOIN public.assignment_item i ON i.assignment_id = a.assignment_id
            JOIN public.submission s ON s.assignment_id = a.assignment_id AND s.learner_id = @learner
            WHERE i.item_id = @item AND a.assignment_type = ANY(@types) AND a.status = 'OPEN'
              AND s.status IN ('NOT_STARTED', 'IN_PROGRESS')
            ORDER BY a.assignment_id FOR SHARE OF a
            """, connection, transaction);
        locked.Parameters.AddWithValue("learner", learnerId);
        locked.Parameters.AddWithValue("item", itemId);
        locked.Parameters.AddWithValue("types", types);
        await locked.ExecuteNonQueryAsync(cancellationToken);

        await using var update = new NpgsqlCommand("""
            WITH relevant AS MATERIALIZED (
                SELECT a.assignment_id, a.assigned_at, a.assignment_type
                FROM public.assignment a
                JOIN public.assignment_item current_item ON current_item.assignment_id = a.assignment_id
                JOIN public.class_member m ON m.classroom_id = a.classroom_id AND m.learner_id = @learner
                JOIN public.submission s ON s.assignment_id = a.assignment_id AND s.learner_id = @learner
                WHERE a.assignment_type = ANY(@types) AND a.status = 'OPEN' AND current_item.item_id = @item
                  AND m.status = 'ACTIVE' AND s.status IN ('NOT_STARTED','IN_PROGRESS')
                  AND EXISTS (
                      SELECT 1 FROM public.practice_attempt p
                      WHERE p.learner_id = @learner AND p.item_id = @item AND p.activity = ANY(@activities)
                        AND p.practiced_at > a.assigned_at
                  )
                ORDER BY a.assignment_id FOR SHARE OF m
            ), progress AS (
                SELECT a.assignment_id, min(p.practiced_at) AS started_at, max(p.practiced_at) AS last_attempt,
                       NOT EXISTS (
                          SELECT 1 FROM public.assignment_item required
                          WHERE required.assignment_id = a.assignment_id AND (a.assignment_type <> 'GRAMMAR_SET' OR EXISTS (
                              SELECT 1 FROM public.grammar_version g
                              WHERE g.item_id = required.item_id AND g.status = 'PUBLISHED'
                          )) AND NOT EXISTS (
                              SELECT 1 FROM public.practice_attempt pass
                              WHERE pass.learner_id = @learner AND pass.item_id = required.item_id
                                AND pass.activity = ANY(@activities) AND pass.is_passed AND pass.practiced_at > a.assigned_at
                          )
                       ) AS complete
                FROM relevant a
                JOIN public.assignment_item i ON i.assignment_id = a.assignment_id
                JOIN public.practice_attempt p ON p.learner_id = @learner AND p.item_id = i.item_id
                                                AND p.activity = ANY(@activities) AND p.practiced_at > a.assigned_at
                GROUP BY a.assignment_id, a.assigned_at, a.assignment_type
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
        update.Parameters.AddWithValue("types", types);
        update.Parameters.AddWithValue("activities", activities);
        await update.ExecuteNonQueryAsync(cancellationToken);
    }

    public static async Task ExcludeHiddenGrammarAsync(NpgsqlConnection connection, NpgsqlTransaction transaction,
        long versionId, CancellationToken cancellationToken)
    {
        const string affected = """
            SELECT a.assignment_id, a.classroom_id, a.assigned_at
            FROM public.assignment a
            JOIN public.assignment_item i ON i.assignment_id = a.assignment_id
            JOIN public.grammar_version v ON v.item_id = i.item_id AND v.grammar_version_id = @version
            WHERE a.assignment_type = 'GRAMMAR_SET' AND a.status = 'OPEN'
            """;
        await using var locked = new NpgsqlCommand(affected + " ORDER BY a.assignment_id FOR UPDATE OF a", connection, transaction);
        locked.Parameters.AddWithValue("version", versionId);
        await locked.ExecuteNonQueryAsync(cancellationToken);

        // BR-24 and BR-31: exclude hidden items immediately, while requiring some actual learning evidence.
        await using var complete = new NpgsqlCommand($"""
            WITH affected AS ({affected}), eligible AS (
                SELECT a.assignment_id, a.assigned_at, i.item_id
                FROM affected a
                JOIN public.assignment_item i ON i.assignment_id = a.assignment_id
                WHERE EXISTS (
                    SELECT 1 FROM public.grammar_version g WHERE g.item_id = i.item_id AND g.status = 'PUBLISHED'
                )
            ), active_submissions AS MATERIALIZED (
                SELECT s.assignment_id, s.learner_id
                FROM affected a
                JOIN public.submission s ON s.assignment_id = a.assignment_id
                JOIN public.class_member m ON m.classroom_id = a.classroom_id AND m.learner_id = s.learner_id
                WHERE m.status = 'ACTIVE' AND s.status IN ('NOT_STARTED', 'IN_PROGRESS')
                ORDER BY s.assignment_id, s.learner_id FOR SHARE OF m
            ), completed AS (
                SELECT s.assignment_id, s.learner_id, min(pass.practiced_at) AS started_at
                FROM active_submissions s JOIN eligible e ON e.assignment_id = s.assignment_id
                LEFT JOIN LATERAL (
                    SELECT min(p.practiced_at) AS practiced_at
                    FROM public.practice_attempt p
                    WHERE p.learner_id = s.learner_id AND p.item_id = e.item_id AND p.activity = 'GRAMMAR'
                      AND p.is_passed AND p.practiced_at > e.assigned_at
                ) pass ON true
                GROUP BY s.assignment_id, s.learner_id
                HAVING bool_and(pass.practiced_at IS NOT NULL)
            )
            UPDATE public.submission s
            SET status = 'SUBMITTED', started_at = coalesce(s.started_at, c.started_at), submitted_at = statement_timestamp()
            FROM completed c WHERE s.assignment_id = c.assignment_id AND s.learner_id = c.learner_id
              AND s.status IN ('NOT_STARTED', 'IN_PROGRESS')
            """, connection, transaction);
        complete.Parameters.AddWithValue("version", versionId);
        await complete.ExecuteNonQueryAsync(cancellationToken);
    }
}
