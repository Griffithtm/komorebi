using System.Data;
using System.Globalization;
using Komorebi.Application.Curriculum;
using Npgsql;
using NpgsqlTypes;

namespace Komorebi.Infrastructure.Curriculum;

internal sealed class PostgresGrammarAuthoring(string? connectionString) : IGrammarAuthoring
{
    public Task<IReadOnlyList<GrammarAuthoringPoint>> ListAsync(
        string? level, string? status, CancellationToken cancellationToken) =>
        UseConnectionAsync(async connection =>
        {
            await using var command = Command(connection, null, """
                SELECT i.item_id, i.point_code, i.item_text, i.level_code, i.lesson_no,
                       v.version_no, v.status, v.created_at, v.published_at, v.reviewed_at
                FROM public.study_item i
                LEFT JOIN public.grammar_version v
                  ON v.item_id = i.item_id AND (@status IS NULL OR v.status = @status)
                WHERE i.item_type = 'GRAMMAR'
                  AND (@level IS NULL OR i.level_code = @level)
                  AND (@status IS NULL OR v.grammar_version_id IS NOT NULL)
                ORDER BY i.level_code, i.lesson_no, v.version_no DESC
                """);
            AddText(command, "level", level);
            AddText(command, "status", status);

            var points = new List<GrammarAuthoringPoint>();
            var versions = new List<GrammarAuthoringVersionSummary>();
            long? currentId = null;
            string? pointCode = null;
            string? title = null;
            string? pointLevel = null;
            short lessonNo = 0;
            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            while (await reader.ReadAsync(cancellationToken))
            {
                var id = reader.GetInt64(0);
                if (currentId != id)
                {
                    if (currentId is not null)
                        points.Add(new GrammarAuthoringPoint(Id(currentId.Value), pointCode!, title!, pointLevel!, lessonNo, versions));
                    currentId = id;
                    pointCode = reader.GetString(1);
                    title = reader.GetString(2);
                    pointLevel = reader.GetString(3);
                    lessonNo = reader.GetInt16(4);
                    versions = [];
                }

                if (!reader.IsDBNull(5))
                    versions.Add(new GrammarAuthoringVersionSummary(
                        reader.GetInt16(5), reader.GetString(6), reader.GetDateTime(7),
                        ReadDateTime(reader, 8), ReadDateTime(reader, 9)));
            }

            if (currentId is not null)
                points.Add(new GrammarAuthoringPoint(Id(currentId.Value), pointCode!, title!, pointLevel!, lessonNo, versions));
            return (IReadOnlyList<GrammarAuthoringPoint>)points;
        }, cancellationToken);

    public Task<GrammarAuthoringPointDetail> CreatePointAsync(
        CreateGrammarPoint command, long actorId, CancellationToken cancellationToken) =>
        UseConnectionAsync(async connection =>
        {
            await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
            await using var insert = Command(connection, transaction, """
                INSERT INTO public.study_item (item_type, item_text, level_code, point_code, lesson_no)
                VALUES ('GRAMMAR', @title, @level, @point_code, @lesson_no)
                RETURNING item_id
                """);
            AddText(insert, "title", command.Title);
            AddText(insert, "level", command.Level);
            AddText(insert, "point_code", command.PointCode);
            insert.Parameters.AddWithValue("lesson_no", command.LessonNo);
            var itemId = (long)(await insert.ExecuteScalarAsync(cancellationToken))!;

            var versionId = await InsertVersionAsync(connection, transaction, itemId, 1, command.InitialVersion,
                actorId, cancellationToken);
            await InsertExamplesAndExercisesAsync(connection, transaction, versionId, command.InitialVersion, actorId, cancellationToken);
            var result = await ReadPointDetailAsync(connection, transaction, itemId, cancellationToken)
                ?? throw new GrammarAuthoringException(GrammarAuthoringFailure.Conflict, "Không thể tạo điểm ngữ pháp.");
            await transaction.CommitAsync(cancellationToken);
            return result;
        }, cancellationToken);

    public Task<GrammarAuthoringPointDetail?> GetPointAsync(long itemId, CancellationToken cancellationToken) =>
        UseConnectionAsync(async connection =>
        {
            await using var transaction = await connection.BeginTransactionAsync(IsolationLevel.RepeatableRead, cancellationToken);
            var result = await ReadPointDetailAsync(connection, transaction, itemId, cancellationToken);
            if (result is not null)
                await transaction.CommitAsync(cancellationToken);
            return result;
        }, cancellationToken);

    public Task<GrammarAuthoringVersion?> CreateVersionDraftAsync(
        long itemId, GrammarVersionWrite command, long actorId, CancellationToken cancellationToken) =>
        UseConnectionAsync(async connection =>
        {
            await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
            if (!await LockPointAsync(connection, transaction, itemId, cancellationToken))
                return null;

            await using var next = Command(connection, transaction, """
                SELECT COALESCE(MAX(version_no), 0) + 1
                FROM public.grammar_version WHERE item_id = @item_id
                """, ("item_id", itemId));
            var number = Convert.ToInt32(await next.ExecuteScalarAsync(cancellationToken), CultureInfo.InvariantCulture);
            if (number > short.MaxValue)
                throw new GrammarAuthoringException(GrammarAuthoringFailure.Conflict, "Đã đạt giới hạn phiên bản ngữ pháp.");

            var versionId = await InsertVersionAsync(connection, transaction, itemId, (short)number, command, actorId, cancellationToken);
            await InsertExamplesAndExercisesAsync(connection, transaction, versionId, command, actorId, cancellationToken);
            var result = await ReadVersionAsync(connection, transaction, itemId, (short)number, cancellationToken);
            await transaction.CommitAsync(cancellationToken);
            return result;
        }, cancellationToken);

    public Task<GrammarAuthoringVersion?> GetVersionAsync(
        long itemId, short versionNo, CancellationToken cancellationToken) =>
        UseConnectionAsync(async connection =>
        {
            await using var transaction = await connection.BeginTransactionAsync(IsolationLevel.RepeatableRead, cancellationToken);
            var result = await ReadVersionAsync(connection, transaction, itemId, versionNo, cancellationToken);
            if (result is not null)
                await transaction.CommitAsync(cancellationToken);
            return result;
        }, cancellationToken);

    public Task<GrammarAuthoringVersion?> UpdateVersionDraftAsync(
        long itemId, short versionNo, GrammarVersionWrite command, long actorId, CancellationToken cancellationToken) =>
        UseConnectionAsync(async connection =>
        {
            await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
            var versionId = await LockVersionAsync(connection, transaction, itemId, versionNo, cancellationToken);
            if (versionId is null)
                return null;
            if (!await IsDraftAsync(connection, transaction, versionId.Value, cancellationToken))
                throw Conflict("Chỉ sửa được phiên bản nháp.");

            await using var update = Command(connection, transaction, """
                UPDATE public.grammar_version
                SET structure = @structure, explanation = @explanation, source = @source, source_note = @source_note
                WHERE grammar_version_id = @version_id
                """);
            AddText(update, "structure", command.Structure);
            AddText(update, "explanation", command.Explanation);
            AddText(update, "source", command.Source);
            AddText(update, "source_note", command.SourceNote);
            update.Parameters.AddWithValue("version_id", versionId.Value);
            await update.ExecuteNonQueryAsync(cancellationToken);

            await using (var deleteExamples = Command(connection, transaction,
                "DELETE FROM public.example_sentence WHERE grammar_version_id = @version_id", ("version_id", versionId.Value)))
                await deleteExamples.ExecuteNonQueryAsync(cancellationToken);
            await using (var deleteExercises = Command(connection, transaction,
                "DELETE FROM public.question WHERE grammar_version_id = @version_id", ("version_id", versionId.Value)))
                await deleteExercises.ExecuteNonQueryAsync(cancellationToken);

            await InsertExamplesAndExercisesAsync(connection, transaction, versionId.Value, command, actorId, cancellationToken);
            var result = await ReadVersionAsync(connection, transaction, itemId, versionNo, cancellationToken);
            await transaction.CommitAsync(cancellationToken);
            return result;
        }, cancellationToken);

    public Task<bool> DeleteVersionDraftAsync(long itemId, short versionNo, CancellationToken cancellationToken) =>
        UseConnectionAsync(async connection =>
        {
            await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
            var versionId = await LockVersionAsync(connection, transaction, itemId, versionNo, cancellationToken);
            if (versionId is null)
                return false;
            if (!await IsDraftAsync(connection, transaction, versionId.Value, cancellationToken))
                throw Conflict("Chỉ xóa được phiên bản nháp.");

            await using var delete = Command(connection, transaction,
                "DELETE FROM public.grammar_version WHERE grammar_version_id = @version_id",
                ("version_id", versionId.Value));
            await delete.ExecuteNonQueryAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
            return true;
        }, cancellationToken);

    public Task<GrammarAuthoringVersion?> PublishVersionAsync(
        long itemId, short versionNo, CancellationToken cancellationToken) =>
        UseConnectionAsync(async connection =>
        {
            await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
            var versionId = await LockVersionAsync(connection, transaction, itemId, versionNo, cancellationToken);
            if (versionId is null)
                return null;
            if (!await IsDraftAsync(connection, transaction, versionId.Value, cancellationToken))
                throw Conflict("Phiên bản không còn là bản nháp. Hãy tải lại danh sách trước khi đăng.");
            if (!await IsPublishableAsync(connection, transaction, versionId.Value, cancellationToken))
                throw new GrammarAuthoringException(GrammarAuthoringFailure.Conflict,
                    "Cần ít nhất một ví dụ và hai bài tập hợp lệ trước khi đăng.");

            await using (var archive = Command(connection, transaction, """
                UPDATE public.grammar_version
                SET status = 'ARCHIVED', hidden_by = NULL, hidden_at = NULL, hidden_reason = NULL
                WHERE item_id = @item_id AND status IN ('PUBLISHED', 'HIDDEN')
                """, ("item_id", itemId)))
                await archive.ExecuteNonQueryAsync(cancellationToken);

            await using (var publish = Command(connection, transaction, """
                UPDATE public.grammar_version SET status = 'PUBLISHED', published_at = now()
                WHERE grammar_version_id = @version_id
                """, ("version_id", versionId.Value)))
                await publish.ExecuteNonQueryAsync(cancellationToken);

            var result = await ReadVersionAsync(connection, transaction, itemId, versionNo, cancellationToken);
            await transaction.CommitAsync(cancellationToken);
            return result;
        }, cancellationToken);

    public Task<GrammarAuthoringVersion?> ArchiveVersionAsync(
        long itemId, short versionNo, CancellationToken cancellationToken) =>
        UseConnectionAsync(async connection =>
        {
            await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
            var versionId = await LockVersionAsync(connection, transaction, itemId, versionNo, cancellationToken);
            if (versionId is null)
                return null;
            if (!await IsPublishedAsync(connection, transaction, versionId.Value, cancellationToken))
                throw Conflict("Chỉ lưu trữ được phiên bản đang đăng.");

            await using (var archive = Command(connection, transaction, """
                UPDATE public.grammar_version SET status = 'ARCHIVED'
                WHERE grammar_version_id = @version_id
                """, ("version_id", versionId.Value)))
                await archive.ExecuteNonQueryAsync(cancellationToken);
            var result = await ReadVersionAsync(connection, transaction, itemId, versionNo, cancellationToken);
            await transaction.CommitAsync(cancellationToken);
            return result;
        }, cancellationToken);

    private static async Task<long> InsertVersionAsync(
        NpgsqlConnection connection, NpgsqlTransaction transaction, long itemId, short versionNo,
        GrammarVersionWrite command, long actorId, CancellationToken cancellationToken)
    {
        await using var insert = Command(connection, transaction, """
            INSERT INTO public.grammar_version
                (item_id, version_no, structure, explanation, source, source_note, created_by)
            VALUES (@item_id, @version_no, @structure, @explanation, @source, @source_note, @actor_id)
            RETURNING grammar_version_id
            """);
        insert.Parameters.AddWithValue("item_id", itemId);
        insert.Parameters.AddWithValue("version_no", versionNo);
        AddText(insert, "structure", command.Structure);
        AddText(insert, "explanation", command.Explanation);
        AddText(insert, "source", command.Source);
        AddText(insert, "source_note", command.SourceNote);
        insert.Parameters.AddWithValue("actor_id", actorId);
        return (long)(await insert.ExecuteScalarAsync(cancellationToken))!;
    }

    private static async Task InsertExamplesAndExercisesAsync(
        NpgsqlConnection connection, NpgsqlTransaction transaction, long versionId,
        GrammarVersionWrite command, long actorId, CancellationToken cancellationToken)
    {
        for (var index = 0; index < command.Examples.Count; index++)
        {
            var example = command.Examples[index];
            await using var insert = Command(connection, transaction, """
                INSERT INTO public.example_sentence
                    (grammar_version_id, sort_order, sentence_ja, meaning_vi, source, source_ref)
                VALUES (@version_id, @sort_order, @sentence, @meaning, @source, @source_ref)
                """);
            insert.Parameters.AddWithValue("version_id", versionId);
            insert.Parameters.AddWithValue("sort_order", checked((short)(index + 1)));
            AddText(insert, "sentence", example.SentenceJa);
            AddText(insert, "meaning", example.MeaningVi);
            AddText(insert, "source", example.Source);
            AddText(insert, "source_ref", example.SourceRef);
            await insert.ExecuteNonQueryAsync(cancellationToken);
        }

        for (var index = 0; index < command.Exercises.Count; index++)
        {
            var exercise = command.Exercises[index];
            await using var insertQuestion = Command(connection, transaction, """
                INSERT INTO public.question (grammar_version_id, sort_order, question_type, prompt, explanation, created_by)
                VALUES (@version_id, @sort_order, @type, @prompt, @explanation, @actor_id)
                RETURNING question_id
                """);
            insertQuestion.Parameters.AddWithValue("version_id", versionId);
            insertQuestion.Parameters.AddWithValue("sort_order", checked((short)(index + 1)));
            AddText(insertQuestion, "type", exercise.Type);
            AddText(insertQuestion, "prompt", exercise.Prompt);
            AddText(insertQuestion, "explanation", exercise.Explanation);
            insertQuestion.Parameters.AddWithValue("actor_id", actorId);
            var questionId = (long)(await insertQuestion.ExecuteScalarAsync(cancellationToken))!;

            for (var optionIndex = 0; optionIndex < exercise.Options.Count; optionIndex++)
            {
                var option = exercise.Options[optionIndex];
                await using var insertOption = Command(connection, transaction, """
                    INSERT INTO public.question_option (question_id, option_no, content, is_correct)
                    VALUES (@question_id, @option_no, @content, @is_correct)
                    """);
                insertOption.Parameters.AddWithValue("question_id", questionId);
                insertOption.Parameters.AddWithValue("option_no", checked((short)(optionIndex + 1)));
                AddText(insertOption, "content", option.Content);
                insertOption.Parameters.AddWithValue("is_correct", option.IsCorrect);
                await insertOption.ExecuteNonQueryAsync(cancellationToken);
            }
        }
    }

    private static async Task<GrammarAuthoringPointDetail?> ReadPointDetailAsync(
        NpgsqlConnection connection, NpgsqlTransaction transaction, long itemId, CancellationToken cancellationToken)
    {
        await using var pointCommand = Command(connection, transaction, """
            SELECT point_code, item_text, level_code, lesson_no
            FROM public.study_item WHERE item_id = @item_id AND item_type = 'GRAMMAR'
            """, ("item_id", itemId));
        await using var reader = await pointCommand.ExecuteReaderAsync(cancellationToken);
        if (!await reader.ReadAsync(cancellationToken))
            return null;
        var pointCode = reader.GetString(0);
        var title = reader.GetString(1);
        var level = reader.GetString(2);
        var lessonNo = reader.GetInt16(3);
        await reader.DisposeAsync();

        var versions = await ReadVersionNumbersAsync(connection, transaction, itemId, cancellationToken);
        var details = new List<GrammarAuthoringVersion>(versions.Count);
        foreach (var number in versions)
        {
            var version = await ReadVersionAsync(connection, transaction, itemId, number, cancellationToken);
            if (version is not null)
                details.Add(version);
        }
        return new GrammarAuthoringPointDetail(Id(itemId), pointCode, title, level, lessonNo, details);
    }

    private static async Task<List<short>> ReadVersionNumbersAsync(
        NpgsqlConnection connection, NpgsqlTransaction transaction, long itemId, CancellationToken cancellationToken)
    {
        await using var command = Command(connection, transaction,
            "SELECT version_no FROM public.grammar_version WHERE item_id = @item_id ORDER BY version_no DESC",
            ("item_id", itemId));
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        var numbers = new List<short>();
        while (await reader.ReadAsync(cancellationToken))
            numbers.Add(reader.GetInt16(0));
        return numbers;
    }

    private static async Task<GrammarAuthoringVersion?> ReadVersionAsync(
        NpgsqlConnection connection, NpgsqlTransaction transaction, long itemId, short versionNo,
        CancellationToken cancellationToken)
    {
        await using var command = Command(connection, transaction, """
            SELECT v.grammar_version_id, v.version_no, v.status, v.created_at, v.published_at, v.reviewed_at,
                   v.structure, v.explanation, v.source, v.source_note
            FROM public.grammar_version v
            JOIN public.study_item i ON i.item_id = v.item_id
            WHERE v.item_id = @item_id AND v.version_no = @version_no AND i.item_type = 'GRAMMAR'
            """, ("item_id", itemId), ("version_no", versionNo));
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        if (!await reader.ReadAsync(cancellationToken))
            return null;
        var versionId = reader.GetInt64(0);
        var number = reader.GetInt16(1);
        var status = reader.GetString(2);
        var createdAt = new DateTimeOffset(reader.GetDateTime(3));
        var publishedAt = ReadDateTime(reader, 4);
        var reviewedAt = ReadDateTime(reader, 5);
        var structure = reader.GetString(6);
        var explanation = reader.GetString(7);
        var source = reader.GetString(8);
        var sourceNote = ReadText(reader, 9);
        await reader.DisposeAsync();

        var examples = await ReadExamplesAsync(connection, transaction, versionId, cancellationToken);
        var exercises = await ReadExercisesAsync(connection, transaction, versionId, cancellationToken);
        return new GrammarAuthoringVersion(number, status, createdAt, publishedAt, reviewedAt,
            structure, explanation, source, sourceNote, examples, exercises);
    }

    private static async Task<IReadOnlyList<GrammarAuthoringExample>> ReadExamplesAsync(
        NpgsqlConnection connection, NpgsqlTransaction transaction, long versionId, CancellationToken cancellationToken)
    {
        await using var command = Command(connection, transaction, """
            SELECT example_id, sort_order, sentence_ja, meaning_vi, source, source_ref
            FROM public.example_sentence
            WHERE grammar_version_id = @version_id ORDER BY sort_order
            """, ("version_id", versionId));
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        var examples = new List<GrammarAuthoringExample>();
        while (await reader.ReadAsync(cancellationToken))
            examples.Add(new GrammarAuthoringExample(Id(reader.GetInt64(0)), reader.GetInt16(1), reader.GetString(2),
                ReadText(reader, 3), reader.GetString(4), ReadText(reader, 5)));
        return examples;
    }

    private static async Task<IReadOnlyList<GrammarAuthoringExercise>> ReadExercisesAsync(
        NpgsqlConnection connection, NpgsqlTransaction transaction, long versionId, CancellationToken cancellationToken)
    {
        await using var command = Command(connection, transaction, """
            SELECT q.question_id, q.sort_order, q.question_type, q.prompt, q.explanation,
                   o.option_no, o.content, o.is_correct
            FROM public.question q
            LEFT JOIN public.question_option o ON o.question_id = q.question_id
            WHERE q.grammar_version_id = @version_id
            ORDER BY q.sort_order, o.option_no
            """, ("version_id", versionId));
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        var exercises = new List<GrammarAuthoringExercise>();
        List<GrammarAuthoringOption>? options = null;
        long? questionId = null;
        while (await reader.ReadAsync(cancellationToken))
        {
            var id = reader.GetInt64(0);
            if (questionId != id)
            {
                questionId = id;
                options = [];
                exercises.Add(new GrammarAuthoringExercise(Id(id), reader.GetInt16(1), reader.GetString(2),
                    reader.GetString(3), ReadText(reader, 4), options));
            }
            if (!reader.IsDBNull(5))
                options!.Add(new GrammarAuthoringOption(reader.GetInt16(5), reader.GetString(6), reader.GetBoolean(7)));
        }
        return exercises;
    }

    private static async Task<bool> LockPointAsync(
        NpgsqlConnection connection, NpgsqlTransaction transaction, long itemId, CancellationToken cancellationToken)
    {
        await using var command = Command(connection, transaction, """
            SELECT item_id FROM public.study_item
            WHERE item_id = @item_id AND item_type = 'GRAMMAR' FOR UPDATE
            """, ("item_id", itemId));
        return await command.ExecuteScalarAsync(cancellationToken) is not null;
    }

    private static async Task<long?> LockVersionAsync(
        NpgsqlConnection connection, NpgsqlTransaction transaction, long itemId, short versionNo,
        CancellationToken cancellationToken)
    {
        await using var command = Command(connection, transaction, """
            SELECT v.grammar_version_id
            FROM public.grammar_version v
            JOIN public.study_item i ON i.item_id = v.item_id
            WHERE v.item_id = @item_id AND v.version_no = @version_no AND i.item_type = 'GRAMMAR'
            FOR UPDATE OF v
            """, ("item_id", itemId), ("version_no", versionNo));
        var value = await command.ExecuteScalarAsync(cancellationToken);
        return value is null ? null : (long)value;
    }

    private static async Task<bool> IsDraftAsync(
        NpgsqlConnection connection, NpgsqlTransaction transaction, long versionId, CancellationToken cancellationToken) =>
        await ReadStatusAsync(connection, transaction, versionId, cancellationToken) == "DRAFT";

    private static async Task<bool> IsPublishedAsync(
        NpgsqlConnection connection, NpgsqlTransaction transaction, long versionId, CancellationToken cancellationToken) =>
        await ReadStatusAsync(connection, transaction, versionId, cancellationToken) == "PUBLISHED";

    private static async Task<string?> ReadStatusAsync(
        NpgsqlConnection connection, NpgsqlTransaction transaction, long versionId, CancellationToken cancellationToken)
    {
        await using var command = Command(connection, transaction,
            "SELECT status FROM public.grammar_version WHERE grammar_version_id = @version_id",
            ("version_id", versionId));
        return (string?)await command.ExecuteScalarAsync(cancellationToken);
    }

    private static async Task<bool> IsPublishableAsync(
        NpgsqlConnection connection, NpgsqlTransaction transaction, long versionId, CancellationToken cancellationToken)
    {
        await using var command = Command(connection, transaction, """
            SELECT
              (SELECT count(*) FROM public.example_sentence WHERE grammar_version_id = @version_id) >= 1
              AND (SELECT count(*) FROM public.question WHERE grammar_version_id = @version_id) >= 2
              AND NOT EXISTS (
                SELECT 1 FROM public.question q
                LEFT JOIN public.question_option o ON o.question_id = q.question_id
                WHERE q.grammar_version_id = @version_id
                GROUP BY q.question_id
                HAVING count(o.option_no) <> 4 OR count(*) FILTER (WHERE o.is_correct) <> 1
              )
            """, ("version_id", versionId));
        return (bool)(await command.ExecuteScalarAsync(cancellationToken))!;
    }

    private async Task<T> UseConnectionAsync<T>(
        Func<NpgsqlConnection, Task<T>> operation, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(connectionString))
            throw new CurriculumUnavailableException();
        try
        {
            await using var connection = new NpgsqlConnection(connectionString);
            await connection.OpenAsync(cancellationToken);
            return await operation(connection);
        }
        catch (PostgresException error) when (error.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            cancellationToken.ThrowIfCancellationRequested();
            throw Conflict(error.ConstraintName switch
            {
                "ux_study_item_point_code" => "Mã điểm ngữ pháp đã tồn tại. Hãy dùng mã khác hoặc chọn điểm hiện có.",
                "ux_study_item_lesson" => "Số thứ tự bài đã tồn tại trong cấp JLPT này. Hãy chọn số bài khác.",
                "ux_grammar_version_draft" => "Điểm ngữ pháp đã có bản nháp. Hãy mở bản nháp hiện có để sửa.",
                "ux_grammar_version_current" => "Điểm ngữ pháp đã có phiên bản đang dùng. Hãy tải lại và thử đăng bản nháp.",
                "uq_grammar_version_no" => "Số phiên bản đã tồn tại. Hãy tải lại điểm ngữ pháp.",
                _ => "Dữ liệu ngữ pháp bị trùng. Hãy tải lại và kiểm tra mã điểm, cấp và số bài."
            });
        }
        catch (Exception error) when (error is NpgsqlException or TimeoutException or ArgumentException)
        {
            cancellationToken.ThrowIfCancellationRequested();
            throw new CurriculumUnavailableException(error);
        }
    }

    private static NpgsqlCommand Command(
        NpgsqlConnection connection, NpgsqlTransaction? transaction, string sql,
        params (string Name, object Value)[] parameters)
    {
        var command = new NpgsqlCommand(sql, connection, transaction) { CommandTimeout = 5 };
        foreach (var (name, value) in parameters)
            command.Parameters.AddWithValue(name, value);
        return command;
    }

    private static void AddText(NpgsqlCommand command, string name, string? value) =>
        command.Parameters.Add(name, NpgsqlDbType.Text).Value = (object?)value ?? DBNull.Value;

    private static string Id(long id) => id.ToString(CultureInfo.InvariantCulture);

    private static DateTimeOffset? ReadDateTime(NpgsqlDataReader reader, int ordinal) =>
        reader.IsDBNull(ordinal) ? null : new DateTimeOffset(reader.GetDateTime(ordinal));

    private static string? ReadText(NpgsqlDataReader reader, int ordinal) =>
        reader.IsDBNull(ordinal) ? null : reader.GetString(ordinal);

    private static GrammarAuthoringException Conflict(string message) =>
        new(GrammarAuthoringFailure.Conflict, message);
}
