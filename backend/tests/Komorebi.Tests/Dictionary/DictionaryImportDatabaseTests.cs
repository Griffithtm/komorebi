using System.Text;
using System.Text.Json;
using System.Security.Claims;
using Komorebi.Api.Common;
using Komorebi.Api.Dictionary;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging.Abstractions;
using Komorebi.Application.Dictionary;
using Komorebi.Infrastructure.Dictionary;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;
using Xunit;

namespace Komorebi.Tests.Dictionary;

/// <summary>
/// Kiểm luật ghi CSDL của nhập file trên PostgreSQL thật: giữ N5 (R-09), không ghi đè nghĩa đã xác nhận
/// và trường sửa tay (R-08), ghi lịch sử IMPORT (R-10).
/// Chỉ chạy khi biến môi trường KOMOREBI_TEST_DB chứa chuỗi kết nối tới một database THỬ: test ghi dữ liệu vào đó.
/// Chạy lại nhiều lần vẫn đúng.
/// </summary>
public sealed class DictionaryImportDatabaseTests
{
    private static readonly string? ConnectionString = Environment.GetEnvironmentVariable("KOMOREBI_TEST_DB");

    [DatabaseFact]
    public async Task ReimportKeepsN5VerifiedMeaningAndHandEditedField()
    {
        var import = Service<IDictionaryImport>();
        var staffId = await StaffIdAsync();

        await import.ImportAsync(Csv("KANJI,鬱,N4,u uất,29,"), staffId, default);
        // Content Manager xác nhận nghĩa và sửa tay bộ thủ.
        await ScalarAsync("""
            UPDATE study_item SET meaning_vi_verified = true, radical = 'manual' WHERE item_type = 'KANJI' AND item_text = '鬱';
            INSERT INTO item_change (item_id, field_name, old_value, new_value, change_source, changed_by)
            SELECT item_id, 'RADICAL', NULL, 'manual', 'MANUAL', @staff FROM study_item WHERE item_type = 'KANJI' AND item_text = '鬱';
            """, staffId);

        var report = await import.ImportAsync(Csv("KANJI,鬱,N5,nghĩa khác,29,鬯"), staffId, default);
        await import.ImportAsync(Csv("KANJI,鬱,N4,u uất,29,"), staffId, default);   // file ghi N4 vẫn giữ N5

        Assert.Equal(2, report.ProtectedFields);
        Assert.Equal(1, report.WithoutTopic);   // tệp không có topic_id nên 鬱 vẫn chưa có chủ đề
        Assert.Empty(report.NewKanji);   // 鬱 đã có, nên không phải kanji mới
        Assert.Equal("N5|u uất|manual", await ScalarAsync("""
            SELECT level_code || '|' || (SELECT meaning_vi FROM item_meaning m WHERE m.item_id = i.item_id AND sort_order = 1) || '|' || radical
            FROM study_item i WHERE item_type = 'KANJI' AND item_text = '鬱'
            """));
        Assert.Equal(true, await ScalarAsync("""
            SELECT EXISTS (SELECT 1 FROM item_change c JOIN study_item i USING (item_id)
                           WHERE i.item_text = '鬱' AND c.field_name = 'LEVEL' AND c.new_value = 'N5' AND c.change_source = 'IMPORT')
            """));
    }

    [DatabaseFact]
    public async Task HandEditIsLoggedNewestFirstAndSurvivesReimport()
    {
        var import = Service<IDictionaryImport>();
        var editor = Service<IDictionaryEditor>();
        var staffId = await StaffIdAsync();
        await import.ImportAsync(Csv("KANJI,麗,N4,đẹp,19,鹿"), staffId, default);
        var itemId = (long)(await ScalarAsync("SELECT item_id FROM study_item WHERE item_type = 'KANJI' AND item_text = '麗'"))!;
        var hanViet = "Lệ " + Guid.NewGuid().ToString("N")[..6];   // giá trị mới mỗi lần chạy để luôn có thay đổi

        await editor.UpdateAsync(itemId, Edit($$"""{"han_viet":"{{hanViet}}"}"""), staffId, default);
        var newest = (await editor.ListChangesAsync(itemId, default))![0];
        var report = await import.ImportAsync(DictionaryImportFile.Parse(
            new MemoryStream(Encoding.UTF8.GetBytes("kind,text,level,han_viet\nKANJI,麗,N4,Lệ")), "test.csv"), staffId, default);

        Assert.Equal(("HAN_VIET", hanViet, "MANUAL", "Import Test"), (newest.FieldName, newest.NewValue, newest.Source, newest.ChangedBy));
        Assert.Equal(1, report.ProtectedFields);
        Assert.Equal(hanViet, await ScalarAsync($"SELECT han_viet FROM study_item WHERE item_id = {itemId}"));
        await Assert.ThrowsAsync<InvalidDictionaryEditException>(() =>
            editor.UpdateAsync(itemId, Edit("""{"reading":"れい"}"""), staffId, default));   // reading chỉ dùng cho WORD
    }

    [DatabaseFact]
    public async Task EditOfMeaningsVerificationAndExamplesIsLoggedPerField()
    {
        var import = Service<IDictionaryImport>();
        var editor = Service<IDictionaryEditor>();
        var staffId = await StaffIdAsync();
        await import.ImportAsync(DictionaryImportFile.Parse(new MemoryStream(Encoding.UTF8.GetBytes(
            "kind,text,level,reading,meaning_vi\nWORD,麗人,N4,れいじん,người đẹp")), "test.csv"), staffId, default);
        var itemId = (long)(await ScalarAsync("SELECT item_id FROM study_item WHERE item_type = 'WORD' AND item_text = '麗人'"))!;
        await editor.UpdateAsync(itemId, Edit("""{"meaning_vi_verified":false,"examples":[]}"""), staffId, default);   // trạng thái đầu giống nhau mỗi lần chạy
        var meaning = "người đẹp " + Guid.NewGuid().ToString("N")[..6];

        await editor.UpdateAsync(itemId, Edit($$"""
            {"meanings_vi":["{{meaning}}"],"meaning_vi_verified":true,
             "examples":[{"sentence_ja":"麗人です。","meaning_vi":"Là người đẹp.","source":"SELF"}]}
            """), staffId, default);
        await editor.UpdateAsync(itemId, Edit("""
            {"examples":[{"sentence_ja":"麗人です。","meaning_vi":"Đó là người đẹp.","source":"SELF"}]}
            """), staffId, default);   // chỉ sửa bản dịch của câu
        var changes = (await editor.ListChangesAsync(itemId, default))!;

        Assert.Equal(["EXAMPLE", "EXAMPLE", "MEANING_VI_VERIFIED", "MEANING_VI"], changes.Take(4).Select(change => change.FieldName));
        Assert.Equal("麗人です。 | Là người đẹp. | SELF", changes[0].OldValue);
        Assert.Equal("麗人です。 | Đó là người đẹp. | SELF", changes[0].NewValue);
        Assert.Equal(("false", "true"), (changes[2].OldValue, changes[2].NewValue));
        Assert.Equal(meaning, changes[3].NewValue);
        Assert.Equal(true, await ScalarAsync($"SELECT meaning_vi_verified FROM study_item WHERE item_id = {itemId}"));
    }

    [DatabaseFact]
    public async Task TopicsAreCreatedLastReorderedAndAssignOnlySameLevelItems()
    {
        var import = Service<IDictionaryImport>();
        var editor = Service<IDictionaryEditor>();
        var reader = Service<IPublicDictionaryReader>();
        var staffId = await StaffIdAsync();
        var first = await editor.CreateTopicAsync("Test chủ đề A", "N4", default);
        var second = await editor.CreateTopicAsync("Test chủ đề B", "N4", default);
        try
        {
            var others = (await reader.ListTopicsAsync("N4", null, default)).Select(topic => long.Parse(topic.Id))
                .Where(id => id != first && id != second);

            Assert.True(await editor.ReorderTopicsAsync("N4", [second, first, .. others], default));   // đổi chỗ hai chủ đề vừa tạo, lên đầu
            Assert.False(await editor.ReorderTopicsAsync("N4", [second], default));   // thiếu chủ đề của cấp
            var order = (await reader.ListTopicsAsync("N4", null, default)).Take(2).Select(topic => (topic.Id, topic.SortOrder));
            Assert.Equal([(second.ToString(), (short)1), (first.ToString(), (short)2)], order);

            await import.ImportAsync(DictionaryImportFile.Parse(new MemoryStream(Encoding.UTF8.GetBytes(
                "kind,text,level,meaning_vi,stroke_count\nKANJI,鶴,N4,hạc,21\nKANJI,亀,N4,rùa,11\nKANJI,鳩,N5,bồ câu,13")), "test.csv"), staffId, default);
            var crane = (long)(await ScalarAsync("SELECT item_id FROM study_item WHERE item_type = 'KANJI' AND item_text = '鶴'"))!;
            var turtle = (long)(await ScalarAsync("SELECT item_id FROM study_item WHERE item_type = 'KANJI' AND item_text = '亀'"))!;
            var n5Item = (long)(await ScalarAsync("SELECT item_id FROM study_item WHERE item_type = 'KANJI' AND item_text = '鳩'"))!;

            await Assert.ThrowsAsync<DictionaryTopicLevelMismatchException>(() => editor.AssignTopicAsync(first, [crane, n5Item], staffId, default));
            Assert.Null(await ScalarAsync($"SELECT topic_id FROM study_item WHERE item_id = {crane} AND topic_id = {first}"));   // không gán mục nào
            Assert.True(await editor.AssignTopicAsync(first, [crane, turtle], staffId, default));
            Assert.Equal(2, (await reader.ListTopicsAsync("N4", null, default)).Single(topic => topic.Id == first.ToString()).ItemCount);
            Assert.Equal(("TOPIC", first.ToString()), (await editor.ListChangesAsync(crane, default))!
                .Select(change => (change.FieldName, change.NewValue)).First());
        }
        finally
        {
            // Dọn 2 chủ đề vừa tạo và trả các chủ đề N4 còn lại về thứ tự 1, 2, 3... để database thử không đầy chủ đề rác.
            await ScalarAsync($"UPDATE study_item SET topic_id = NULL WHERE topic_id IN ({first}, {second}); DELETE FROM topic WHERE topic_id IN ({first}, {second});");
            var remaining = (await reader.ListTopicsAsync("N4", null, default)).Select(topic => long.Parse(topic.Id)).ToArray();
            if (remaining.Length > 0) await editor.ReorderTopicsAsync("N4", remaining, default);
        }
    }

    [DatabaseFact]
    public async Task LearnerSeesMasteryAndTopicPercentGuestDoesNot()
    {
        var import = Service<IDictionaryImport>();
        var editor = Service<IDictionaryEditor>();
        var reader = Service<IPublicDictionaryReader>();
        var staffId = await StaffIdAsync();
        var learnerId = await LearnerIdAsync();
        await import.ImportAsync(DictionaryImportFile.Parse(new MemoryStream(Encoding.UTF8.GetBytes(
            "kind,text,level,meaning_vi,stroke_count\nKANJI,鴨,N5,vịt,16\nKANJI,鷹,N5,chim ưng,24")), "test.csv"), staffId, default);
        var duck = (long)(await ScalarAsync("SELECT item_id FROM study_item WHERE item_type = 'KANJI' AND item_text = '鴨'"))!;
        var hawk = (long)(await ScalarAsync("SELECT item_id FROM study_item WHERE item_type = 'KANJI' AND item_text = '鷹'"))!;
        var topic = await editor.CreateTopicAsync("Test mức thuộc", "N5", default);
        try
        {
            await editor.AssignTopicAsync(topic, [duck, hawk], staffId, default);
            await ScalarAsync($"""
                DELETE FROM mastery WHERE learner_id = {learnerId};
                INSERT INTO mastery (learner_id, item_id, mastery_level, due_on) VALUES ({learnerId}, {duck}, 4, current_date);
                """);   // thuộc 鴨 (mức 4), chưa học 鷹

            async Task<int?> Percent(long? learner) =>
                (await reader.ListTopicsAsync("N5", learner, default)).Single(item => item.Id == topic.ToString()).MasteredPercent;
            Assert.Equal(50, await Percent(learnerId));   // 1 trong 2 mục có mức ≥ 4
            Assert.Null(await Percent(null));             // Guest không có %

            Assert.Equal(4, (await reader.GetAsync(duck, learnerId, default))!.Item.MasteryLevel);
            Assert.Equal(0, (await reader.GetAsync(hawk, learnerId, default))!.Item.MasteryLevel);   // chưa có dòng mastery
            Assert.Null((await reader.GetAsync(duck, null, default))!.Item.MasteryLevel);
            var page = await reader.SearchAsync(new DictionaryFilter(null, null, null, topic, 30, 0, learnerId), default);
            Assert.Equal([0, 4], page.Items.Select(item => item.MasteryLevel).Order());
        }
        finally
        {
            await ScalarAsync($"""
                DELETE FROM mastery WHERE learner_id = {learnerId};
                UPDATE study_item SET topic_id = NULL WHERE topic_id = {topic};
                DELETE FROM topic WHERE topic_id = {topic};
                """);
        }
    }

    [DatabaseFact]
    public async Task QuestionAndExamReportsGoToAdminOnlyAndNotifyTheReporter()
    {
        var reports = Service<IDictionaryReports>();
        var staffId = await StaffIdAsync();
        var learnerId = await LearnerIdAsync();
        var kana = (long)(await ScalarAsync("SELECT item_id FROM study_item WHERE item_type = 'KANA' LIMIT 1"))!;
        var examId = (long)(await ScalarAsync("""
            INSERT INTO exam (level_code, exam_type, title, vocabulary_minutes, grammar_reading_minutes, listening_minutes, created_by)
            VALUES ('N5', 'SHORT', 'Đề thử báo lỗi', 20, 40, 30, @staff) RETURNING exam_id
            """, staffId))!;
        var questionId = (long)(await ScalarAsync("""
            INSERT INTO question (level_code, section_code, question_type, prompt, source, created_by)
            VALUES ('N5', 'VOCABULARY', 'SINGLE_CHOICE', 'Câu hỏi thử báo lỗi', 'SELF', @staff) RETURNING question_id
            """, staffId))!;
        string[] contentManager = ["KANJI", "WORD"], admin = ["GRAMMAR", "QUESTION", "EXAM"];
        try
        {
            Assert.Null(await reports.SubmitAsync(learnerId, kana, null, null, "Kana sai", default));   // kana không nhận báo lỗi
            // Đề còn nháp và câu hỏi chưa nằm trong đề nào: Learner chưa được thấy, nên không nhận báo lỗi.
            Assert.Null(await reports.SubmitAsync(learnerId, null, null, examId, "Đề nháp", default));
            Assert.Null(await reports.SubmitAsync(learnerId, null, questionId, null, "Câu chưa dùng", default));
            await ScalarAsync($"""
                UPDATE exam SET status = 'PUBLISHED', published_at = now() WHERE exam_id = {examId};
                INSERT INTO exam_question (exam_id, question_id, level_code, section_code, sort_order)
                VALUES ({examId}, {questionId}, 'N5', 'VOCABULARY', 1);
                """);
            var question = (await reports.SubmitAsync(learnerId, null, questionId, null, "Đáp án B mới đúng", default))!;
            Assert.Equal(("QUESTION", "Câu hỏi thử báo lỗi"), (question.ItemKind, question.ItemText));
            Assert.Equal(1L, await ScalarAsync($"SELECT count(*) FROM question WHERE question_id = {questionId} AND taken_down_at IS NULL"));   // không tự gỡ
            var report = (await reports.SubmitAsync(learnerId, null, null, examId, "Câu 3 sai đáp án", default))!;
            Assert.Equal(("EXAM", "Đề thử báo lỗi", "OPEN"), (report.ItemKind, report.ItemText, report.Status));
            await Assert.ThrowsAsync<DictionaryReportAlreadyOpenException>(
                () => reports.SubmitAsync(learnerId, null, null, examId, "Gửi lần hai", default));

            Assert.DoesNotContain(await reports.ListForReviewAsync(contentManager, default), item => item.Id == report.Id);
            Assert.Contains(await reports.ListForReviewAsync(admin, default), item => item.Id == report.Id);
            var id = long.Parse(report.Id);
            await Assert.ThrowsAsync<DictionaryReportOtherRoleException>(
                () => reports.HandleAsync(id, contentManager, staffId, "DISMISSED", "Không phải việc của tôi", null, default));

            var handled = await reports.HandleAsync(id, admin, staffId, "RESOLVED", "Đã sửa đáp án câu 3", null, default);
            Assert.Equal(("RESOLVED", "Đã sửa đáp án câu 3"), (handled!.Status, handled.HandlerNote));
            Assert.Equal("Báo lỗi của bạn về Đề thử báo lỗi đã được xử lý.", await ScalarAsync($"""
                SELECT message FROM notification WHERE recipient_id = {learnerId} AND event_type = 'REPORT_HANDLED'
                ORDER BY notification_id DESC LIMIT 1
                """));
        }
        finally
        {
            await ScalarAsync($"""
                DELETE FROM notification WHERE recipient_id = {learnerId} AND event_type = 'REPORT_HANDLED';
                DELETE FROM content_report WHERE exam_id = {examId} OR question_id = {questionId};
                DELETE FROM exam WHERE exam_id = {examId};   -- exam_question xóa theo (ON DELETE CASCADE)
                DELETE FROM question WHERE question_id = {questionId};
                """);
        }
    }

    // BR-19: kiểm thử phải trả cùng báo cáo nhập thật mà không để lại thay đổi.
    [DatabaseFact]
    public async Task DryRunLeavesItemsAndChangesUnchangedAndMatchesRealImport()
    {
        var import = Service<IDictionaryImport>();
        var staff = await StaffIdAsync();
        const string existing = "試験dry-existing", added = "試験dry-new";
        var addedExists = (bool)(await ScalarAsync("SELECT EXISTS (SELECT 1 FROM study_item WHERE item_type = 'WORD' AND item_text = '試験dry-new' AND reading = 'てすと')"))!;
        await import.ImportAsync(DictionaryImportFile.Parse(new MemoryStream(Encoding.UTF8.GetBytes(
            $"kind,text,level,reading,meaning_vi\nWORD,{existing},N4,てすと,cũ")), "test.csv"), staff, default);
        var file = DictionaryImportFile.Parse(new MemoryStream(Encoding.UTF8.GetBytes(
            $"kind,text,level,reading,meaning_vi\nWORD,{existing},N4,てすと,mới\nWORD,{added},N5,てすと,tạo mới\nWORD,thiếu cách đọc,N5,,lỗi")), "test.csv");
        const string snapshotSql = """
            SELECT jsonb_build_object(
                'study_item', (SELECT jsonb_agg(to_jsonb(i) ORDER BY item_id) FROM study_item i),
                'item_change', (SELECT jsonb_agg(to_jsonb(c) ORDER BY item_change_id) FROM item_change c),
                'item_meaning', (SELECT jsonb_agg(to_jsonb(m) ORDER BY item_id, sort_order) FROM item_meaning m))::text
            """;
        var before = await ScalarAsync(snapshotSql);
        var preview = await import.DryRunAsync(file, staff, default);
        Assert.Equal(before, await ScalarAsync(snapshotSql));
        var saved = await import.ImportAsync(file, staff, default);

        Assert.Equal((addedExists ? 0 : 1, 1, 1), (preview.Created, preview.Updated, preview.Failed.Count));
        Assert.Equal((saved.TotalRows, saved.Created, saved.Updated, saved.ProtectedFields, saved.WithoutTopic),
            (preview.TotalRows, preview.Created, preview.Updated, preview.ProtectedFields, preview.WithoutTopic));
        Assert.Equal(saved.NewKanji.ToArray(), preview.NewKanji.ToArray());
        Assert.Equal(saved.Failed.ToArray(), preview.Failed.ToArray());
    }

    // BR-19, BR-20: thời điểm từ danh sách phải mở đúng trường của lần nhập đó.
    [DatabaseFact]
    public async Task ImportHistoryTimestampReturnsOnlyChangesFromThatImport()
    {
        var import = Service<IDictionaryImport>();
        var staff = await StaffIdAsync();
        const string text = "試験history";
        // BR-19: khôi phục nghĩa nền để lần nhập được kiểm luôn ghi thay đổi, kể cả sau lần chạy lỗi.
        await import.ImportAsync(DictionaryImportFile.Parse(new MemoryStream(Encoding.UTF8.GetBytes(
            $"kind,text,level,reading,meaning_vi\nWORD,{text},N4,てすと,chuẩn bị")), "test.csv"), staff, default);
        var file = DictionaryImportFile.Parse(new MemoryStream(Encoding.UTF8.GetBytes(
            $"kind,text,level,reading,meaning_vi\nWORD,{text},N4,てすと,ban đầu")), "test.csv");
        await import.ImportAsync(file, staff, default);
        var first = (await import.ListImportsAsync(default))[0];
        await import.ImportAsync(DictionaryImportFile.Parse(new MemoryStream(Encoding.UTF8.GetBytes(
            $"kind,text,level,reading,meaning_vi\nWORD,{text},N4,てすと,đã đổi")), "test.csv"), staff, default);
        var second = (await import.ListImportsAsync(default))[0];

        Assert.Equal(("Import Test", 1, 1), (first.ImportedBy, first.ItemCount, first.FieldCount));
        var initial = Assert.Single(await import.ListImportChangesAsync(first.ImportedAt, default));
        Assert.Equal((text, "MEANING_VI", "chuẩn bị", "ban đầu"),
            (initial.ItemText, initial.FieldName, initial.OldValue, initial.NewValue));
        var changed = Assert.Single(await import.ListImportChangesAsync(second.ImportedAt, default));
        Assert.Equal((text, "MEANING_VI", "ban đầu", "đã đổi"),
            (changed.ItemText, changed.FieldName, changed.OldValue, changed.NewValue));
    }

    // BR-19: CSV xuất phải đọc lại được, lọc đúng cấp/chủ đề và loại ngữ pháp.
    [DatabaseFact]
    public async Task ExportCsvRoundTripsDictionaryRowsAndExcludesGrammar()
    {
        var import = Service<IDictionaryImport>();
        var suffix = Guid.NewGuid().ToString("N")[..12];
        var text = "試験export-" + suffix;
        var topic = await Service<IDictionaryEditor>().CreateTopicAsync("Test xuất " + suffix, "N4", default);
        var ids = new List<long>();
        try
        {
            // BR-19: dữ liệu nền không ghi item_change để jlpt_app xóa được trong finally.
            ids.Add((long)(await ScalarAsync($"""
                INSERT INTO study_item (item_type, item_text, level_code, point_code, lesson_no)
                SELECT 'GRAMMAR', 'grammar-{suffix}', 'N4', 'exp-{suffix}', coalesce(max(lesson_no), 0) + 1
                FROM study_item WHERE level_code = 'N4' AND item_type = 'GRAMMAR' RETURNING item_id
                """))!);
            var file = DictionaryImportFile.Parse(new MemoryStream(Encoding.UTF8.GetBytes($$"""
                [{"kind":"WORD","text":"{{text}}","level":"N4","reading":"てすと",
                  "meaning_vi":"nghĩa, một;nghĩa \"hai\"","topic_id":{{topic}},"meaning_en":"line 1\nline 2"},
                 {"kind":"WORD","text":"{{text}}-2","level":"N4","reading":"てすと","meaning_vi":"dòng hai","topic_id":{{topic}}}]
                """)), "test.json");
            foreach (var row in file.Rows)
            {
                var id = (long)(await ScalarAsync("""
                    INSERT INTO study_item (item_type, item_text, level_code, reading, topic_id, meaning_en)
                    VALUES ('WORD', @text, 'N4', @reading, @topic, NULLIF(@meaning_en, '')) RETURNING item_id
                    """, null, new("text", row.Text), new("reading", row.Reading!), new("topic", topic),
                    new("meaning_en", row.Optional.GetValueOrDefault("meaning_en", ""))))!;
                ids.Add(id);
                await ScalarAsync("""
                    INSERT INTO item_meaning (item_id, sort_order, meaning_vi)
                    SELECT @id, meaning.position, meaning.text FROM unnest(@meanings) WITH ORDINALITY AS meaning(text, position)
                    """, null, new("id", id), new("meanings", row.MeaningsVi.ToArray()));
            }
            var csv = await import.ExportCsvAsync("N4", topic, default);
            var parsed = DictionaryImportFile.Parse(new MemoryStream(Encoding.UTF8.GetBytes(csv)), "export.csv");
            Assert.Empty(parsed.Errors);
            Assert.Equal(2, parsed.TotalRows);
            Assert.Equal(file.Rows.Select(row => (row.Kind, row.Text, row.Level, row.Reading, row.TopicId)).ToArray(),
                parsed.Rows.Select(row => (row.Kind, row.Text, row.Level, row.Reading, row.TopicId)).ToArray());
            for (var index = 0; index < file.Rows.Count; index++)
                Assert.Equal(file.Rows[index].MeaningsVi.ToArray(), parsed.Rows[index].MeaningsVi.ToArray());
            Assert.Equal(file.Rows[0].Optional["meaning_en"], parsed.Rows[0].Optional["meaning_en"]);
            var allCsv = await import.ExportCsvAsync("N4", null, default);
            Assert.Contains(text, allCsv);
            Assert.DoesNotContain("GRAMMAR", allCsv);
            Assert.DoesNotContain("grammar-" + suffix, allCsv);
            Assert.DoesNotContain(text, await import.ExportCsvAsync("N5", null, default));
        }
        finally
        {
            await ScalarAsync("DELETE FROM study_item WHERE item_id = ANY(@ids)", null, new NpgsqlParameter("ids", ids.ToArray()));
            await ScalarAsync($"DELETE FROM topic WHERE topic_id = {topic}");
        }
        Assert.Equal(0L, await ScalarAsync("SELECT count(*) FROM study_item WHERE item_text = ANY(@texts)", null,
            new NpgsqlParameter("texts", new[] { text, text + "-2", "grammar-" + suffix })));
    }

    // BR-19, BR-20: tạo tay dùng khóa nét của nhập tệp; tạo trùng không được ghi gì.
    [DatabaseFact]
    public async Task ManualCreationLogsFieldsAndDuplicateReturnsConflictWithoutWrites()
    {
        var staff = await StaffIdAsync();
        var controller = ManageController(staff);
        var editor = Service<IDictionaryEditor>();
        var reader = Service<IPublicDictionaryReader>();
        const string kanji = "鿿";   // BR-19: một chữ cố định dành cho test, không lấy thêm chữ mỗi lần chạy.
        JsonElement[] bodies = [
            JsonSerializer.SerializeToElement(new { kind = "KANJI", text = kanji, level = "N5", meaning_vi = "chữ thử", stroke_count = 4 }),
            JsonSerializer.SerializeToElement(new { kind = "WORD", text = "試験manual", level = "N4", meaning_vi = "từ thử", reading = "てすと" }),
        ];
        foreach (var body in bodies)
        {
            var existingId = await ScalarAsync("""
                SELECT item_id FROM study_item WHERE item_type = @kind AND item_text = @text
                AND (@kind = 'KANJI' OR reading = 'てすと')
                """, null, new("kind", body.GetProperty("kind").GetString()!), new("text", body.GetProperty("text").GetString()!));
            var checkpoint = await LastChangeIdAsync();
            DictionaryDetail detail;
            if (existingId is null)
            {
                var response = Assert.IsType<ObjectResult>(await controller.CreateItem(body, default));
                Assert.Equal(201, response.StatusCode);
                detail = Assert.IsType<DictionaryDetail>(response.Value);
                var changes = (await editor.ListChangesAsync(long.Parse(detail.Item.Id), default))!
                    .Where(change => long.Parse(change.Id) > checkpoint).ToArray();
                Assert.NotEmpty(changes);
                Assert.All(changes, change => { Assert.Equal("MANUAL", change.Source); Assert.Null(change.OldValue); });
            }
            else detail = (await reader.GetAsync((long)existingId, null, default))!;
            if (detail.Item.Kind == "KANJI") Assert.Equal($"kanjivg/{char.ConvertToUtf32(kanji, 0):x5}.svg", detail.StrokeSvgKey);
            const string counts = "SELECT (SELECT count(*) FROM study_item)::text || '|' || (SELECT count(*) FROM item_change)::text";
            var before = await ScalarAsync(counts);
            var duplicate = await Assert.ThrowsAsync<ApiFailureException>(() => controller.CreateItem(body, default));
            Assert.Equal((409, "ITEM_EXISTS"), (duplicate.Status, duplicate.ErrorCode));
            Assert.Equal(before, await ScalarAsync(counts));
        }
    }

    // BR-20: chỉ xác nhận mục chưa kiểm và không ghi lịch sử thừa khi gọi lại.
    [DatabaseFact]
    public async Task BulkVerificationChangesOnlyUnverifiedItemsAndDoesNotRepeatHistory()
    {
        var staff = await StaffIdAsync();
        var editor = Service<IDictionaryEditor>();
        var ids = new List<long>();
        // BR-20: dùng lại ba mục cố định và chỉ kiểm lịch sử mới, vì lịch sử cũ không được xóa.
        for (var index = 0; index < 3; index++)
            ids.Add((long)(await ScalarAsync("""
                INSERT INTO study_item (item_type, item_text, level_code, reading, meaning_vi_verified)
                VALUES ('WORD', @text, 'N5', 'てすと', @verified)
                ON CONFLICT (item_text, reading) WHERE item_type = 'WORD'
                DO UPDATE SET meaning_vi_verified = EXCLUDED.meaning_vi_verified RETURNING item_id
                """, null, new("text", $"verify-test-{index}"), new("verified", index == 2)))!);
        var checkpoint = await LastChangeIdAsync();
        var controller = ManageController(staff);
        var request = new VerifyItemsRequest(ids.Select(id => (string?)id.ToString()).ToArray());
        var first = Assert.IsType<DictionaryVerificationResult>(Assert.IsType<OkObjectResult>(await controller.VerifyItems(request, default)).Value);
        Assert.Equal(2, first.Updated);
        var before = await ScalarAsync("SELECT count(*) FROM item_change");
        var repeated = Assert.IsType<DictionaryVerificationResult>(Assert.IsType<OkObjectResult>(await controller.VerifyItems(request, default)).Value);
        Assert.Equal(0, repeated.Updated);
        Assert.Equal(before, await ScalarAsync("SELECT count(*) FROM item_change"));
        for (var index = 0; index < ids.Count; index++)
        {
            var changes = (await editor.ListChangesAsync(ids[index], default))!
                .Where(change => long.Parse(change.Id) > checkpoint).ToArray();
            if (index == 2) Assert.Empty(changes);
            else
            {
                var verification = Assert.Single(changes);
                Assert.Equal(("MEANING_VI_VERIFIED", "false", "true", "MANUAL"),
                    (verification.FieldName, verification.OldValue, verification.NewValue, verification.Source));
            }
        }
        await editor.UpdateAsync(ids[0], Edit("""{"meaning_vi_verified":false}"""), staff, default);
        before = await ScalarAsync("SELECT count(*) FROM item_change");
        var missing = await Assert.ThrowsAsync<ApiFailureException>(() => controller.VerifyItems(new VerifyItemsRequest([ids[0].ToString(), long.MaxValue.ToString()]), default));
        Assert.Equal(404, missing.Status);
        Assert.Equal(before, await ScalarAsync("SELECT count(*) FROM item_change"));
        Assert.Equal(false, await ScalarAsync($"SELECT meaning_vi_verified FROM study_item WHERE item_id = {ids[0]}"));
    }

    // BR-20: 100 mục đã kiểm phải trả 0, không ghi lịch sử và phải dọn được bằng jlpt_app.
    [DatabaseFact]
    public async Task BulkVerificationAcceptsOneHundredIds()
    {
        var staff = await StaffIdAsync();
        var editor = Service<IDictionaryEditor>();
        var ids = (long[])(await ScalarAsync("""
            WITH inserted AS (
                INSERT INTO study_item (item_type, item_text, level_code, reading, meaning_vi_verified)
                SELECT 'WORD', @prefix || fixture.number, 'N5', 'てすと', true FROM generate_series(1, 100) AS fixture(number)
                RETURNING item_id)
            SELECT array_agg(item_id ORDER BY item_id) FROM inserted
            """, null, new NpgsqlParameter("prefix", "verify-limit-fixture-" + Guid.NewGuid().ToString("N"))))!;
        try
        {
            Assert.Equal(100, ids.Length);
            var before = await ScalarAsync("SELECT count(*) FROM item_change");
            Assert.Equal(0, await editor.VerifyItemsAsync(ids.Take(99).ToArray(), staff, default));
            Assert.Equal(0, await editor.VerifyItemsAsync(ids, staff, default));
            Assert.Equal(before, await ScalarAsync("SELECT count(*) FROM item_change"));
        }
        finally
        {
            await ScalarAsync("DELETE FROM study_item WHERE item_id = ANY(@ids)", null, new NpgsqlParameter("ids", ids));
        }
        Assert.Equal(0L, await ScalarAsync("SELECT count(*) FROM study_item WHERE item_id = ANY(@ids)", null, new NpgsqlParameter("ids", ids)));
    }

    // BR-19: đổi cấp bỏ chủ đề cũ, nhưng vẫn nhận chủ đề mới đúng cấp trong cùng lần sửa.
    [DatabaseFact]
    public async Task ChangingLevelClearsOldTopicAndLogsOnlyRealChanges()
    {
        var staff = await StaffIdAsync();
        var editor = Service<IDictionaryEditor>();
        var reader = Service<IPublicDictionaryReader>();
        var topics = new List<long>();
        try
        {
            var n4Topic = await editor.CreateTopicAsync("Thử đổi cấp N4", "N4", default);
            topics.Add(n4Topic);
            var n5Topic = await editor.CreateTopicAsync("Thử đổi cấp N5", "N5", default);
            topics.Add(n5Topic);
            // BR-19: khôi phục mục cố định về N4 để mỗi lần chạy đều kiểm cùng một lần đổi cấp.
            var id = (long)(await ScalarAsync("""
                INSERT INTO study_item (item_type, item_text, level_code, reading, topic_id)
                VALUES ('WORD', 'level-test', 'N4', 'てすと', @topic)
                ON CONFLICT (item_text, reading) WHERE item_type = 'WORD'
                DO UPDATE SET level_code = 'N4', topic_id = EXCLUDED.topic_id RETURNING item_id
                """, null, new NpgsqlParameter("topic", n4Topic)))!;
            var checkpoint = await LastChangeIdAsync();
            await editor.UpdateAsync(id, Edit("""{"level":"N5"}"""), staff, default);
            var detail = (await reader.GetAsync(id, null, default))!;
            Assert.Equal("N5", detail.Item.Level);
            Assert.Null(detail.Topic);
            var changes = (await editor.ListChangesAsync(id, default))!.Where(change => long.Parse(change.Id) > checkpoint).ToArray();
            Assert.Equal(2, changes.Length);
            Assert.Contains(changes, change => change.FieldName == "LEVEL" && change.OldValue == "N4" && change.NewValue == "N5" && change.Source == "MANUAL");
            Assert.Contains(changes, change => change.FieldName == "TOPIC" && change.OldValue == n4Topic.ToString() && change.NewValue is null && change.Source == "MANUAL");
            var before = await ScalarAsync("SELECT count(*) FROM item_change");
            await editor.UpdateAsync(id, Edit("""{"level":"N5"}"""), staff, default);
            Assert.Equal(before, await ScalarAsync("SELECT count(*) FROM item_change"));
            await editor.UpdateAsync(id, Edit(JsonSerializer.Serialize(new { level = "N4", topic_id = n4Topic.ToString() })), staff, default);
            await editor.UpdateAsync(id, Edit(JsonSerializer.Serialize(new { level = "N5", topic_id = n5Topic.ToString() })), staff, default);
            Assert.Equal(n5Topic.ToString(), (await reader.GetAsync(id, null, default))!.Topic!.Id);
            await Assert.ThrowsAsync<DictionaryTopicLevelMismatchException>(() => editor.UpdateAsync(id,
                Edit(JsonSerializer.Serialize(new { level = "N4", topic_id = n5Topic.ToString() })), staff, default));
            Assert.Equal("N5", (await reader.GetAsync(id, null, default))!.Item.Level);
        }
        finally
        {
            await ScalarAsync("UPDATE study_item SET topic_id = NULL WHERE topic_id = ANY(@ids); DELETE FROM topic WHERE topic_id = ANY(@ids)",
                null, new NpgsqlParameter("ids", topics.ToArray()));
        }
    }

    // BR-19: tên chủ đề không trùng trong một cấp, kể cả khi hai người bấm tạo cùng lúc.
    [DatabaseFact]
    public async Task TopicNamesAreUniqueWithinOneLevel()
    {
        var editor = Service<IDictionaryEditor>();
        var controller = ManageController(await StaffIdAsync());
        var topics = new List<long>();
        try
        {
            async Task<long?> Create()
            {
                try { return await editor.CreateTopicAsync("Test tên trùng", "N4", default); }
                catch (DictionaryTopicExistsException) { return null; }
            }
            var created = await Task.WhenAll(Create(), Create());
            topics.AddRange(created.OfType<long>());
            Assert.Single(topics);
            var other = await editor.CreateTopicAsync("Test tên khác", "N4", default);
            topics.Add(other);
            topics.Add(await editor.CreateTopicAsync("Test tên trùng", "N5", default));   // cấp khác thì được

            var duplicate = await Assert.ThrowsAsync<ApiFailureException>(() => controller.CreateTopic(new CreateTopicRequest(" TEST tên trùng ", "N4"), default));
            Assert.Equal((409, "TOPIC_EXISTS"), (duplicate.Status, duplicate.ErrorCode));
            await Assert.ThrowsAsync<DictionaryTopicExistsException>(() => editor.RenameTopicAsync(other, "Test tên trùng", default));
            Assert.True(await editor.RenameTopicAsync(other, "TEST tên khác", default));   // đổi hoa thường của chính nó
            Assert.False(await editor.RenameTopicAsync(long.MaxValue, "Test tên mới", default));
            Assert.Equal("TEST tên khác", await ScalarAsync($"SELECT topic_name FROM topic WHERE topic_id = {other}"));
        }
        finally
        {
            await ScalarAsync("DELETE FROM topic WHERE topic_id = ANY(@ids)", null, new NpgsqlParameter("ids", topics.ToArray()));
        }
    }

    // BR-20: furigana sửa tay phải ghép lại đúng mục từ đang sửa.
    [DatabaseFact]
    public async Task EditRejectsFuriganaOfAnotherWord()
    {
        var staff = await StaffIdAsync();
        var editor = Service<IDictionaryEditor>();
        var id = (long)(await ScalarAsync("""
            INSERT INTO study_item (item_type, item_text, level_code, reading) VALUES ('WORD', '試験', 'N4', 'てすと')
            ON CONFLICT (item_text, reading) WHERE item_type = 'WORD' DO UPDATE SET furigana = NULL RETURNING item_id
            """))!;
        await Assert.ThrowsAsync<InvalidDictionaryEditException>(() => editor.UpdateAsync(id, Edit("""{"furigana":"{学|がっ}{校|こう}"}"""), staff, default));
        await editor.UpdateAsync(id, Edit("""{"furigana":"{試|し}{験|けん}"}"""), staff, default);
        Assert.Equal("{試|し}{験|けん}", (await Service<IPublicDictionaryReader>().GetAsync(id, null, default))!.Furigana);
    }

    // BR-19, BR-20: bộ lọc mới phải kết hợp AND với từ khóa, loại, cấp và chủ đề.
    [DatabaseFact]
    public async Task EditorialFiltersCombineWithExistingSearchFilters()
    {
        var reader = Service<IPublicDictionaryReader>();
        var suffix = "filter-fixture-" + Guid.NewGuid().ToString("N");
        var topic = await Service<IDictionaryEditor>().CreateTopicAsync("Thử lọc", "N4", default);
        var ids = new List<long>();
        try
        {
            // BR-20: câu ví dụ và cờ kiểm chỉ là dữ liệu nền; không gọi editor để tránh sinh lịch sử.
            for (var index = 0; index < 3; index++)
            {
                var id = (long)(await ScalarAsync("""
                    INSERT INTO study_item (item_type, item_text, level_code, reading, topic_id, meaning_vi_verified)
                    VALUES ('WORD', @text, 'N4', 'てすと', @topic, @verified) RETURNING item_id
                    """, null, new("text", suffix + index), new("topic", topic), new("verified", index == 1)))!;
                ids.Add(id);
                await ScalarAsync("""
                    INSERT INTO example_sentence (item_id, sort_order, sentence_ja, source)
                    VALUES (@id, 1, 'テストです。', @source)
                    """, null, new("id", id), new("source", index == 2 ? "SELF" : "AI_ASSISTED"));
            }
            var filter = new DictionaryFilter(suffix, "WORD", "N4", topic, 20, 0, null, false, "AI_ASSISTED");
            Assert.Equal(ids[0].ToString(), Assert.Single((await reader.SearchAsync(filter, default)).Items).Id);
            Assert.Equal(ids[1].ToString(), Assert.Single((await reader.SearchAsync(filter with { Verified = true }, default)).Items).Id);
            Assert.Equal(ids[2].ToString(), Assert.Single((await reader.SearchAsync(filter with { ExampleSource = "SELF" }, default)).Items).Id);
            Assert.Empty((await reader.SearchAsync(filter with { Level = "N5" }, default)).Items);
            Assert.Empty((await reader.SearchAsync(filter with { Kind = "KANJI" }, default)).Items);
            Assert.Empty((await reader.SearchAsync(filter with { TopicId = long.MaxValue }, default)).Items);
        }
        finally
        {
            await ScalarAsync("DELETE FROM study_item WHERE item_id = ANY(@ids)", null, new NpgsqlParameter("ids", ids.ToArray()));
            await ScalarAsync($"DELETE FROM topic WHERE topic_id = {topic}");
        }
        Assert.Equal(0L, await ScalarAsync("SELECT count(*) FROM study_item WHERE item_text = ANY(@texts)", null,
            new NpgsqlParameter("texts", Enumerable.Range(0, 3).Select(index => suffix + index).ToArray())));
    }

    // BR-20: hoàn tác nghĩa phải giữ thứ tự và ghi một thay đổi MANUAL mới.
    [DatabaseFact]
    public async Task RevertRestoresOrderedMeaningsAndRecordsManualChange()
    {
        var staff = await StaffIdAsync();
        var editor = Service<IDictionaryEditor>();
        var id = await RevertFixtureAsync("revert-meanings-test");
        var checkpoint = await LastChangeIdAsync();
        await editor.UpdateAsync(id, Edit("""{"meanings_vi":["c","d"]}"""), staff, default);
        var change = Assert.Single((await editor.ListChangesAsync(id, default))!.Where(row => long.Parse(row.Id) > checkpoint));
        checkpoint = await LastChangeIdAsync();
        var result = Assert.IsType<DictionaryDetail>(Assert.IsType<OkObjectResult>(await ManageController(staff).Revert(id.ToString(), change.Id, default)).Value);
        Assert.Equal(new[] { "a", "b" }, result.MeaningsVi);
        var reverted = Assert.Single((await editor.ListChangesAsync(id, default))!.Where(row => long.Parse(row.Id) > checkpoint));
        Assert.Equal(("MEANING_VI", "c; d", "a; b", "MANUAL"), (reverted.FieldName, reverted.OldValue, reverted.NewValue, reverted.Source));
    }

    // BR-20: hai yêu cầu cùng hoàn tác chỉ được ghi một lần dưới khóa mục.
    [DatabaseFact]
    public async Task ConcurrentRevertsRestoreOnlyOnce()
    {
        var staff = await StaffIdAsync();
        var editor = Service<IDictionaryEditor>();
        var id = await RevertFixtureAsync("revert-concurrent-test");
        await editor.UpdateAsync(id, Edit("""{"meanings_vi":["c","d"]}"""), staff, default);
        var change = (await editor.ListChangesAsync(id, default))![0];
        var checkpoint = await LastChangeIdAsync();
        async Task<int> Revert()
        {
            try { await ManageController(staff).Revert(id.ToString(), change.Id, default); return 200; }
            catch (ApiFailureException failure) { return failure.Status; }
        }
        var statuses = await Task.WhenAll(Revert(), Revert());
        Assert.Equal(new[] { 200, 409 }, statuses.OrderBy(status => status));
        Assert.Equal(new[] { "a", "b" }, (await Service<IPublicDictionaryReader>().GetAsync(id, null, default))!.MeaningsVi);
        Assert.Single((await editor.ListChangesAsync(id, default))!.Where(row => long.Parse(row.Id) > checkpoint));
    }

    // BR-20: lỗi hoàn tác không được đổi mục hoặc thêm lịch sử, kể cả mã lịch sử của mục khác.
    [DatabaseFact]
    public async Task RevertRejectsOutdatedAndForeignChangesWithoutWrites()
    {
        var staff = await StaffIdAsync();
        var editor = Service<IDictionaryEditor>();
        var id = await RevertFixtureAsync("revert-outdated-test");
        var other = await RevertFixtureAsync("revert-other-test");
        await editor.UpdateAsync(id, Edit("""{"meaning_en":"first"}"""), staff, default);
        var change = (await editor.ListChangesAsync(id, default))![0];
        await editor.UpdateAsync(id, Edit("""{"meaning_en":"second"}"""), staff, default);
        var checkpoint = await LastChangeIdAsync();
        var controller = ManageController(staff);
        var outdated = await Assert.ThrowsAsync<ApiFailureException>(() => controller.Revert(id.ToString(), change.Id, default));
        Assert.Equal((409, "CHANGE_OUTDATED"), (outdated.Status, outdated.ErrorCode));
        var foreign = await Assert.ThrowsAsync<ApiFailureException>(() => controller.Revert(other.ToString(), change.Id, default));
        Assert.Equal(404, foreign.Status);
        Assert.Equal(checkpoint, await LastChangeIdAsync());
        Assert.Equal("second", (await Service<IPublicDictionaryReader>().GetAsync(id, null, default))!.MeaningEn);
    }

    // BR-20: không hoàn tác câu ví dụ hoặc giá trị rỗng của trường bắt buộc.
    [DatabaseFact]
    public async Task UnsupportedRevertsLeaveItemAndHistoryUnchanged()
    {
        var staff = await StaffIdAsync();
        var id = await RevertFixtureAsync("revert-unsupported-test");
        foreach (var field in new[] { "EXAMPLE", "MEANING_VI", "LEVEL", "READING" })
        {
            var change = await RecordFixtureChangeAsync(id, field, null, field == "LEVEL" ? "N4" : field == "READING" ? "てすと" : "a; b", "IMPORT", staff);
            var checkpoint = await LastChangeIdAsync();
            var rejected = await Assert.ThrowsAsync<ApiFailureException>(() => ManageController(staff).Revert(id.ToString(), change.ToString(), default));
            Assert.Equal((409, "REVERT_NOT_SUPPORTED"), (rejected.Status, rejected.ErrorCode));
            Assert.Equal(checkpoint, await LastChangeIdAsync());
        }
        var detail = (await Service<IPublicDictionaryReader>().GetAsync(id, null, default))!;
        Assert.Equal(("N4", "てすと"), (detail.Item.Level, detail.Item.Reading));
        Assert.Equal(new[] { "a", "b" }, detail.MeaningsVi);
    }

    // BR-19, BR-20: hoàn tác cấp dùng luật bỏ chủ đề của PATCH; chủ đề cũ khác cấp bị từ chối.
    [DatabaseFact]
    public async Task RevertingLevelClearsTopicAndRejectsTopicFromAnotherLevel()
    {
        var staff = await StaffIdAsync();
        var editor = Service<IDictionaryEditor>();
        var id = await RevertFixtureAsync("revert-level-test");
        var topic = await editor.CreateTopicAsync("Chủ đề thử hoàn tác", "N4", default);
        try
        {
            await editor.UpdateAsync(id, Edit("""{"level":"N5"}"""), staff, default);
            await editor.UpdateAsync(id, Edit("""{"level":"N4"}"""), staff, default);
            var change = (await editor.ListChangesAsync(id, default))![0];
            await editor.UpdateAsync(id, Edit(JsonSerializer.Serialize(new { topic_id = topic.ToString() })), staff, default);
            var checkpoint = await LastChangeIdAsync();
            var result = Assert.IsType<DictionaryDetail>(Assert.IsType<OkObjectResult>(await ManageController(staff).Revert(id.ToString(), change.Id, default)).Value);
            Assert.Equal("N5", result.Item.Level);
            Assert.Null(result.Topic);
            var changes = (await editor.ListChangesAsync(id, default))!.Where(row => long.Parse(row.Id) > checkpoint).ToArray();
            Assert.Equal(2, changes.Length);
            Assert.Contains(changes, row => row.FieldName == "LEVEL" && row.OldValue == "N4" && row.NewValue == "N5" && row.Source == "MANUAL");
            var topicChange = Assert.Single(changes.Where(row => row.FieldName == "TOPIC"));
            checkpoint = await LastChangeIdAsync();
            var rejected = await Assert.ThrowsAsync<ApiFailureException>(() => ManageController(staff).Revert(id.ToString(), topicChange.Id, default));
            Assert.Equal((409, "TOPIC_LEVEL_MISMATCH"), (rejected.Status, rejected.ErrorCode));
            Assert.Equal(checkpoint, await LastChangeIdAsync());
            Assert.Null((await Service<IPublicDictionaryReader>().GetAsync(id, null, default))!.Topic);
        }
        finally
        {
            await ScalarAsync($"UPDATE study_item SET topic_id = NULL WHERE topic_id = {topic}; DELETE FROM topic WHERE topic_id = {topic}");
        }
    }

    // BR-20: lọc nguồn và trường trước giới hạn lịch sử, không nhầm không khớp thành không có mục.
    [DatabaseFact]
    public async Task HistoryFiltersCombineAndReturnEmptyForExistingItem()
    {
        var staff = await StaffIdAsync();
        var editor = Service<IDictionaryEditor>();
        var id = await RevertFixtureAsync("revert-filter-test");
        var checkpoint = await LastChangeIdAsync();
        await RecordFixtureChangeAsync(id, "MEANING_EN", "a", "b", "IMPORT", staff);
        await RecordFixtureChangeAsync(id, "MEANING_EN", "b", "c", "MANUAL", staff);
        var all = (await editor.ListChangesAsync(id, default))!.Where(row => long.Parse(row.Id) > checkpoint).ToArray();
        Assert.Equal(new[] { "MANUAL", "IMPORT" }, all.Select(row => row.Source));
        var filtered = (await editor.ListChangesAsync(id, default, "IMPORT", "MEANING_EN"))!.Where(row => long.Parse(row.Id) > checkpoint);
        Assert.Equal("IMPORT", Assert.Single(filtered).Source);
        var empty = await editor.ListChangesAsync(id, default, "MANUAL", "RADICAL");
        Assert.NotNull(empty);
        Assert.Empty(empty!);
        var controller = ManageController(staff);
        controller.Request.QueryString = new QueryString("?source=IMPORT&field=MEANING_EN");
        var response = Assert.IsType<DictionaryChangeList>(Assert.IsType<OkObjectResult>(await controller.Changes(id.ToString(), default)).Value);
        Assert.Equal("IMPORT", Assert.Single(response.Items.Where(row => long.Parse(row.Id) > checkpoint)).Source);
    }

    // BR-19: dữ liệu nền chỉ chèn SQL và dọn cả mục lẫn chủ đề dù assert thất bại.
    [DatabaseFact]
    public async Task TopicStatisticsAndUnassignedFilterMatchOnlyDictionaryItems()
    {
        var editor = Service<IDictionaryEditor>();
        var reader = Service<IPublicDictionaryReader>();
        var topics = new List<long>();
        var ids = new List<long>();
        var prefix = "topic-background-" + Guid.NewGuid().ToString("N");
        var checkpoint = await LastChangeIdAsync();
        try
        {
            topics.Add(await TopicFixtureAsync("Thử thống kê"));
            topics.Add(await TopicFixtureAsync("Thử chủ đề rỗng"));
            foreach (var (kind, assigned, verified, level) in new[] {
                ("KANJI", true, false, "N4"), ("WORD", true, true, "N4"),
                ("WORD", false, false, "N4"), ("WORD", false, false, "N5"), ("GRAMMAR", false, false, "N4") })
            {
                ids.Add((long)(await ScalarAsync("""
                    INSERT INTO study_item (item_type, item_text, level_code, reading, stroke_count, stroke_svg_key, point_code, lesson_no, topic_id, meaning_vi_verified)
                    VALUES (@kind, @text, @level, CASE WHEN @kind = 'WORD' THEN 'てすと' END,
                        CASE WHEN @kind = 'KANJI' THEN 1 END, CASE WHEN @kind = 'KANJI' THEN 'kanjivg/test.svg' END,
                        CASE WHEN @kind = 'GRAMMAR' THEN right(@text, 20) END,
                        CASE WHEN @kind = 'GRAMMAR' THEN (SELECT coalesce(max(lesson_no), 0) + 1 FROM study_item WHERE level_code = @level) END,
                        @topic, @verified) RETURNING item_id
                    """, null, new("kind", kind), new("text", prefix + ids.Count), new("level", level),
                    new NpgsqlParameter("topic", NpgsqlTypes.NpgsqlDbType.Bigint) { Value = assigned ? topics[0] : DBNull.Value }, new("verified", verified)))!);
            }
            var stats = await editor.TopicStatsAsync("N4", default);
            var populated = stats.Single(topic => topic.Id == topics[0].ToString());
            Assert.Equal((2, 1, 1, 1), (populated.ItemCount, populated.KanjiCount, populated.WordCount, populated.UnverifiedCount));
            var empty = stats.Single(topic => topic.Id == topics[1].ToString());
            Assert.Equal((0, 0, 0, 0), (empty.ItemCount, empty.KanjiCount, empty.WordCount, empty.UnverifiedCount));
            var filter = new DictionaryFilter(prefix, "WORD", "N4", null, 100, 0, null, Verified: false, WithoutTopic: true);
            Assert.Equal(ids[2].ToString(), Assert.Single((await reader.SearchAsync(filter, default)).Items).Id);
            Assert.Empty((await reader.SearchAsync(filter with { TopicId = topics[0] }, default)).Items);
            Assert.Equal(2, (await reader.SearchAsync(filter with { WithoutTopic = false, Verified = null }, default)).Items.Count);
            Assert.Equal(checkpoint, await LastChangeIdAsync());
        }
        finally
        {
            await ScalarAsync("DELETE FROM study_item WHERE item_id = ANY(@ids); DELETE FROM topic WHERE topic_id = ANY(@topics)",
                null, new("ids", ids.ToArray()), new("topics", topics.ToArray()));
        }
        Assert.Equal(0L, await ScalarAsync("SELECT count(*) FROM study_item WHERE item_id = ANY(@ids)", null, new NpgsqlParameter("ids", ids.ToArray())));
        Assert.Equal(0L, await ScalarAsync("SELECT count(*) FROM topic WHERE topic_id = ANY(@ids)", null, new NpgsqlParameter("ids", topics.ToArray())));
    }

    // BR-19, BR-20: gán nguyên tử và gỡ chỉ ghi TOPIC khi mục thuộc đúng chủ đề.
    [DatabaseFact]
    public async Task RemovingTopicMemberLogsManualChangeAndRejectsWrongTopic()
    {
        var staff = await StaffIdAsync();
        var editor = Service<IDictionaryEditor>();
        var first = await RevertFixtureAsync("topic-member-first-test");
        var second = await RevertFixtureAsync("topic-member-second-test");
        var topic = await TopicFixtureAsync("Thử gỡ mục");
        try
        {
            var checkpoint = await LastChangeIdAsync();
            Assert.False(await editor.AssignTopicAsync(topic, [first, long.MaxValue], staff, default));
            Assert.Null((await Service<IPublicDictionaryReader>().GetAsync(first, null, default))!.Topic);
            Assert.Equal(checkpoint, await LastChangeIdAsync());
            Assert.True(await editor.AssignTopicAsync(topic, [first, second], staff, default));
            checkpoint = await LastChangeIdAsync();
            var conflict = await Assert.ThrowsAsync<ApiFailureException>(() => ManageController(staff).DeleteTopic(topic.ToString(), default));
            Assert.Equal((409, "TOPIC_NOT_EMPTY"), (conflict.Status, conflict.ErrorCode));
            var missing = await Assert.ThrowsAsync<ApiFailureException>(() => ManageController(staff).RemoveTopicItem(long.MaxValue.ToString(), first.ToString(), default));
            Assert.Equal(404, missing.Status);
            Assert.Equal(checkpoint, await LastChangeIdAsync());
            Assert.IsType<NoContentResult>(await ManageController(staff).RemoveTopicItem(topic.ToString(), first.ToString(), default));
            var change = Assert.Single((await editor.ListChangesAsync(first, default))!.Where(row => long.Parse(row.Id) > checkpoint));
            Assert.Equal(("TOPIC", topic.ToString(), (string?)null, "MANUAL"), (change.FieldName, change.OldValue, change.NewValue, change.Source));
            checkpoint = await LastChangeIdAsync();
            Assert.False(await editor.RemoveTopicItemAsync(topic, first, staff, default));
            Assert.Equal(checkpoint, await LastChangeIdAsync());
        }
        finally
        {
            await ScalarAsync("UPDATE study_item SET topic_id = NULL WHERE topic_id = @topic; DELETE FROM topic WHERE topic_id = @topic", null, new NpgsqlParameter("topic", topic));
        }
    }

    // BR-19: xóa giữa dãy phải qua hai bước để không vi phạm uq_topic_sort tức thời.
    [DatabaseFact]
    public async Task DeletingMiddleTopicKeepsContiguousOrder()
    {
        var editor = Service<IDictionaryEditor>();
        var reader = Service<IPublicDictionaryReader>();
        var original = (await reader.ListTopicsAsync("N4", null, default)).Select(topic => long.Parse(topic.Id)).ToArray();
        var topics = new List<long>();
        try
        {
            for (var index = 0; index < 4; index++) topics.Add(await TopicFixtureAsync("Thử xóa giữa " + index));
            Assert.True(await editor.ReorderTopicsAsync("N4", [.. topics, .. original], default));
            Assert.IsType<NoContentResult>(await ManageController(await StaffIdAsync()).DeleteTopic(topics[1].ToString(), default));
            var remaining = await reader.ListTopicsAsync("N4", null, default);
            Assert.Equal(new[] { topics[0], topics[2], topics[3] }.Select(id => id.ToString()), remaining.Take(3).Select(topic => topic.Id));
            Assert.Equal(Enumerable.Range(1, remaining.Count), remaining.Select(topic => (int)topic.SortOrder));
            Assert.False(await editor.DeleteTopicAsync(topics[1], default));
        }
        finally
        {
            await ScalarAsync("DELETE FROM topic WHERE topic_id = ANY(@ids)", null, new NpgsqlParameter("ids", topics.ToArray()));
            if (original.Length > 0) Assert.True(await editor.ReorderTopicsAsync("N4", original, default));
        }
        Assert.Equal(0L, await ScalarAsync("SELECT count(*) FROM topic WHERE topic_id = ANY(@ids)", null, new NpgsqlParameter("ids", topics.ToArray())));
    }

    // BR-19: tạo và xóa đồng thời không lấy trùng thứ tự, mọi chủ đề thử đều được dọn.
    [DatabaseFact]
    public async Task ConcurrentTopicCreationAndDeletionKeepContiguousOrder()
    {
        var editor = Service<IDictionaryEditor>();
        var reader = Service<IPublicDictionaryReader>();
        var original = (await reader.ListTopicsAsync("N4", null, default)).Select(topic => long.Parse(topic.Id)).ToArray();
        var topics = new List<long>();
        // Ghi nhận từng mã ngay sau khi tạo để finally vẫn dọn được nếu tác vụ còn lại lỗi.
        async Task<long> Create(string name)
        {
            var id = await editor.CreateTopicAsync(name, "N4", default);
            lock (topics) topics.Add(id);
            return id;
        }
        try
        {
            var created = await Task.WhenAll(Create("Thử đồng thời A"), Create("Thử đồng thời B"));
            await Task.WhenAll(editor.DeleteTopicAsync(created[0], default), Create("Thử đồng thời C"));
            var remaining = await reader.ListTopicsAsync("N4", null, default);
            Assert.Equal(original.Length + 2, remaining.Count);
            Assert.Equal(Enumerable.Range(1, remaining.Count), remaining.Select(topic => (int)topic.SortOrder));
        }
        finally
        {
            await ScalarAsync("DELETE FROM topic WHERE topic_id = ANY(@ids)", null, new NpgsqlParameter("ids", topics.ToArray()));
            if (original.Length > 0) Assert.True(await editor.ReorderTopicsAsync("N4", original, default));
        }
        Assert.Equal(0L, await ScalarAsync("SELECT count(*) FROM topic WHERE topic_id = ANY(@ids)", null, new NpgsqlParameter("ids", topics.ToArray())));
    }

    // BR-19: chủ đề nền chèn trực tiếp ở cuối cấp và luôn được dọn trong finally của test.
    private static async Task<long> TopicFixtureAsync(string name) => (long)(await ScalarAsync("""
        INSERT INTO topic (topic_name, level_code, sort_order)
        SELECT @name, 'N4', coalesce(max(sort_order), 0) + 1 FROM topic WHERE level_code = 'N4' RETURNING topic_id
        """, null, new NpgsqlParameter("name", name)))!;

    // BR-20: mục có lịch sử dùng tên cố định và khôi phục dữ liệu nền bằng SQL, không sinh thêm mục mỗi lần chạy.
    private static async Task<long> RevertFixtureAsync(string text)
    {
        var id = (long)(await ScalarAsync("""
            INSERT INTO study_item (item_type, item_text, level_code, reading)
            VALUES ('WORD', @text, 'N4', 'てすと')
            ON CONFLICT (item_text, reading) WHERE item_type = 'WORD'
            DO UPDATE SET level_code = 'N4', topic_id = NULL, meaning_en = NULL, meaning_vi_verified = false RETURNING item_id
            """, null, new NpgsqlParameter("text", text)))!;
        await ScalarAsync($"DELETE FROM item_meaning WHERE item_id = {id}; INSERT INTO item_meaning (item_id, sort_order, meaning_vi) VALUES ({id}, 1, 'a'), ({id}, 2, 'b'); DELETE FROM example_sentence WHERE item_id = {id};");
        return id;
    }

    // BR-20: lịch sử nền chỉ thêm; mốc ID tách các dòng của lần chạy này khỏi lịch sử cũ.
    private static async Task<long> RecordFixtureChangeAsync(long id, string field, string? oldValue, string newValue, string source, long staff) =>
        (long)(await ScalarAsync("""
            INSERT INTO item_change (item_id, field_name, old_value, new_value, change_source, changed_by)
            VALUES (@id, @field, @old, @new, @source, @staff) RETURNING item_change_id
            """, staff, new("id", id), new("field", field),
            new NpgsqlParameter("old", NpgsqlTypes.NpgsqlDbType.Text) { Value = (object?)oldValue ?? DBNull.Value }, new("new", newValue), new("source", source)))!;

    // BR-20: gọi controller thật để kiểm cả mã HTTP và giao dịch trên database thử.
    private static DictionaryManageController ManageController(long staff) => new(
        Service<IDictionaryImport>(), Service<IDictionaryEditor>(), Service<IPublicDictionaryReader>(), NullLogger<DictionaryManageController>.Instance)
    {
        ControllerContext = new ControllerContext { HttpContext = new DefaultHttpContext {
            User = new ClaimsPrincipal(new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, staff.ToString()), new Claim(ClaimTypes.Role, "CONTENT_MANAGER")], "test"))
        } }
    };

    // BR-18: một mục có mức khác nhau ở hai người vẫn chỉ lọc theo người đang xem.
    [DatabaseFact]
    public async Task MasteryFiltersUseOnlyCurrentLearnerAndCombineWithKanjiFilters()
    {
        var ids = new List<long>();
        var learner = await LearnerIdAsync();
        var other = await StaffIdAsync();
        var prefix = "learning-filter-" + Guid.NewGuid().ToString("N");
        try
        {
            for (var index = 0; index < 5; index++)
                ids.Add(await DictionaryFixtureAsync("KANJI", prefix + index, "N4", "木", index == 4 ? 30 : 1));
            await ScalarAsync("""
                INSERT INTO mastery (learner_id, item_id, mastery_level, due_on)
                VALUES (@learner, @one, 1, vn_date(now())), (@learner, @three, 3, vn_date(now())),
                       (@learner, @four, 4, vn_date(now())), (@learner, @five, 5, vn_date(now())),
                       (@other, @new, 5, vn_date(now())), (@other, @four, 2, vn_date(now()))
                """, null, new NpgsqlParameter("learner", learner), new NpgsqlParameter("other", other),
                new NpgsqlParameter("new", ids[0]), new NpgsqlParameter("one", ids[1]), new NpgsqlParameter("three", ids[2]),
                new NpgsqlParameter("four", ids[3]), new NpgsqlParameter("five", ids[4]));
            var reader = Service<IPublicDictionaryReader>();
            var filter = new DictionaryFilter(prefix, "KANJI", "N4", null, 100, 0, learner, Radical: "木", Mastery: "NEW");
            Assert.Equal(ids.Take(1).Select(id => id.ToString()), (await reader.SearchAsync(filter, default)).Items.Select(item => item.Id));
            Assert.Equal(ids.Skip(1).Take(2).Select(id => id.ToString()), (await reader.SearchAsync(filter with { Mastery = "LEARNING" }, default)).Items.Select(item => item.Id));
            Assert.Equal(ids.Skip(3).Select(id => id.ToString()), (await reader.SearchAsync(filter with { Mastery = "MASTERED" }, default)).Items.Select(item => item.Id));
            Assert.Equal(ids[4].ToString(), Assert.Single((await reader.SearchAsync(filter with { Mastery = "MASTERED", StrokeCount = 30 }, default)).Items).Id);
            Assert.Empty((await reader.SearchAsync(filter with { Radical = "木木" }, default)).Items);
            Assert.Equal(ids[0].ToString(), Assert.Single((await reader.SearchAsync(filter with { LearnerId = other, Mastery = "MASTERED" }, default)).Items).Id);
        }
        finally
        {
            await DeleteDictionaryFixturesAsync(ids);
        }
    }

    // FR-204: chữ ngoài BMP, lặp và kana không làm sai thứ tự các kanji có trong từ điển.
    [DatabaseFact]
    public async Task WordKanjiPartsAreUniqueInFirstAppearanceOrderAndKanjiHasNoParts()
    {
        var ids = new List<long>();
        try
        {
            ids.Add(await DictionaryFixtureAsync("KANJI", "𫝀", "N4", "木", 1));
            ids.Add(await DictionaryFixtureAsync("KANJI", "𫝁", "N5", "水", 2));
            ids.Add(await DictionaryFixtureAsync("WORD", "𫝁あ𫝀𫝁" + Guid.NewGuid().ToString("N"), "N4"));
            await ScalarAsync("INSERT INTO item_meaning (item_id, sort_order, meaning_vi) VALUES (@id, 1, 'nghĩa thử')", null, new NpgsqlParameter("id", ids[1]));
            var reader = Service<IPublicDictionaryReader>();
            var parts = (await reader.GetAsync(ids[2], null, default))!.KanjiParts;
            Assert.Equal(new[] { ids[1].ToString(), ids[0].ToString() }, parts.Select(part => part.Id));
            Assert.Equal(("𫝁", "nghĩa thử", "N5"), (parts[0].Text, parts[0].MeaningVi, parts[0].Level));
            Assert.Empty((await reader.GetAsync(ids[0], null, default))!.KanjiParts);
        }
        finally
        {
            await DeleteDictionaryFixturesAsync(ids);
        }
    }

    // BR-13, NFR-06: hạn Việt Nam chỉ lấy mastery của người xem, không lấy mục chưa học.
    [DatabaseFact]
    public async Task DueFilterUsesVietnamDateAndOnlyCurrentLearner()
    {
        var ids = new List<long>();
        var learner = await LearnerIdAsync();
        var other = await StaffIdAsync();
        var prefix = "due-filter-" + Guid.NewGuid().ToString("N");
        var topic = await TopicFixtureAsync("Thử đến hạn");
        try
        {
            for (var index = 0; index < 4; index++) ids.Add(await DictionaryFixtureAsync("WORD", prefix + index, "N4"));
            await ScalarAsync("""
                UPDATE study_item SET topic_id = @topic WHERE item_id = ANY(@ids);
                INSERT INTO mastery (learner_id, item_id, mastery_level, due_on)
                VALUES (@learner, @past, 1, vn_date(now()) - 1), (@learner, @today, 3, vn_date(now())),
                       (@learner, @future, 4, vn_date(now()) + 1), (@other, @future, 2, vn_date(now()) - 1),
                       (@other, @unlearned, 5, vn_date(now()))
                """, null, new NpgsqlParameter("topic", topic), new NpgsqlParameter("ids", ids.ToArray()),
                new NpgsqlParameter("learner", learner), new NpgsqlParameter("other", other), new NpgsqlParameter("past", ids[0]),
                new NpgsqlParameter("today", ids[1]), new NpgsqlParameter("future", ids[2]), new NpgsqlParameter("unlearned", ids[3]));
            var reader = Service<IPublicDictionaryReader>();
            // NFR-06: buộc ngày phiên CSDL khác Việt Nam để current_date không thể qua test nhờ trùng ngày.
            var timezone = (string)(await ScalarAsync("""
                SELECT CASE WHEN (now() AT TIME ZONE 'Etc/GMT+12')::date <> vn_date(now())
                       THEN 'Etc/GMT+12' ELSE 'Pacific/Kiritimati' END
                """))!;
            var settings = new NpgsqlConnectionStringBuilder(ConnectionString);
            settings["Timezone"] = timezone;
            using var provider = new ServiceCollection().AddDictionary(settings.ConnectionString).BuildServiceProvider();
            reader = provider.GetRequiredService<IPublicDictionaryReader>();
            var filter = new DictionaryFilter(prefix, "WORD", "N4", topic, 100, 0, learner, Due: true);
            Assert.Equal(ids.Take(2).Select(id => id.ToString()), (await reader.SearchAsync(filter, default)).Items.Select(item => item.Id));
            Assert.Equal(ids.Skip(2).Select(id => id.ToString()), (await reader.SearchAsync(filter with { LearnerId = other }, default)).Items.Select(item => item.Id));
            Assert.Empty((await reader.SearchAsync(filter with { Mastery = "NEW" }, default)).Items);
            Assert.Empty((await reader.SearchAsync(filter with { Mastery = "MASTERED" }, default)).Items);
            Assert.Equal(4, (await reader.SearchAsync(filter with { Due = false }, default)).Items.Count);
            Assert.Equal(true, await ScalarAsync("""
                SET TIME ZONE 'UTC';
                SELECT vn_date('2026-12-15 16:59:59+00'::timestamptz) = DATE '2026-12-15'
                   AND vn_date('2026-12-15 17:00:00+00'::timestamptz) = DATE '2026-12-16'
                """));
        }
        finally
        {
            try { await DeleteDictionaryFixturesAsync(ids); }
            finally { await ScalarAsync("DELETE FROM topic WHERE topic_id = @id", null, new NpgsqlParameter("id", topic)); }
        }
    }

    // BR-18: tiến độ làm tròn xuống và không ghép mức của người khác.
    [DatabaseFact]
    public async Task LevelProgressAlwaysReturnsBothLevelsAndFloorsPersonalPercent()
    {
        var ids = new List<long>();
        var learner = await LearnerIdAsync();
        var other = await StaffIdAsync();
        var reader = Service<IPublicDictionaryReader>();
        var baseline = await reader.ProgressAsync(learner, default);
        var otherBaseline = await reader.ProgressAsync(other, default);
        try
        {
            for (var index = 0; index < 3; index++) ids.Add(await DictionaryFixtureAsync("WORD", "progress-" + Guid.NewGuid().ToString("N"), "N4"));
            await ScalarAsync("""
                INSERT INTO mastery (learner_id, item_id, mastery_level, due_on)
                VALUES (@learner, @first, 4, vn_date(now())), (@learner, @second, 3, vn_date(now())),
                       (@other, @second, 5, vn_date(now())), (@other, @third, 5, vn_date(now()))
                """, null, new NpgsqlParameter("learner", learner), new NpgsqlParameter("other", other),
                new NpgsqlParameter("first", ids[0]), new NpgsqlParameter("second", ids[1]), new NpgsqlParameter("third", ids[2]));
            var progress = await reader.ProgressAsync(learner, default);
            Assert.Equal(new[] { "N5", "N4" }, progress.Select(item => item.Level));
            Assert.Equal(baseline[0], progress[0]);
            var n4 = progress[1];
            Assert.Equal((baseline[1].ItemCount + 3, baseline[1].MasteredCount + 1), (n4.ItemCount, n4.MasteredCount));
            Assert.Equal((int)Math.Floor(100m * n4.MasteredCount / n4.ItemCount), n4.Percent);
            var otherProgress = (await reader.ProgressAsync(other, default))[1];
            Assert.Equal(otherBaseline[1].MasteredCount + 2, otherProgress.MasteredCount);
            Assert.Equal((int)Math.Floor(100m * otherProgress.MasteredCount / otherProgress.ItemCount), otherProgress.Percent);
            Assert.All(await reader.ProgressAsync(long.MaxValue, default), item => Assert.Equal((0, 0), (item.MasteredCount, item.Percent)));
        }
        finally
        {
            await DeleteDictionaryFixturesAsync(ids);
        }
    }

    // BR-12: dữ liệu nền không có lịch sử, mỗi mã được giữ để dọn trong finally.
    private static async Task<long> DictionaryFixtureAsync(string kind, string text, string level, string? radical = null, int? strokes = null) =>
        (long)(await ScalarAsync("""
            INSERT INTO study_item (item_type, item_text, level_code, reading, radical, stroke_count, stroke_svg_key)
            VALUES (@kind, @text, @level, CASE WHEN @kind = 'WORD' THEN 'てすと' END, @radical, @strokes,
                    CASE WHEN @kind = 'KANJI' THEN 'kanjivg/test.svg' END) RETURNING item_id
            """, null, new NpgsqlParameter("kind", kind), new NpgsqlParameter("text", text), new NpgsqlParameter("level", level),
            new NpgsqlParameter("radical", NpgsqlTypes.NpgsqlDbType.Text) { Value = (object?)radical ?? DBNull.Value },
            new NpgsqlParameter("strokes", NpgsqlTypes.NpgsqlDbType.Integer) { Value = (object?)strokes ?? DBNull.Value }))!;

    // BR-12: xóa mức thuộc trước mục để không vướng khóa ngoại, không đụng lịch sử thật.
    private static async Task DeleteDictionaryFixturesAsync(IReadOnlyList<long> ids)
    {
        await ScalarAsync("DELETE FROM mastery WHERE item_id = ANY(@ids); DELETE FROM study_item WHERE item_id = ANY(@ids)",
            null, new NpgsqlParameter("ids", ids.ToArray()));
        Assert.Equal(0L, await ScalarAsync("SELECT count(*) FROM study_item WHERE item_id = ANY(@ids)", null, new NpgsqlParameter("ids", ids.ToArray())));
        Assert.Equal(0L, await ScalarAsync("SELECT count(*) FROM mastery WHERE item_id = ANY(@ids)", null, new NpgsqlParameter("ids", ids.ToArray())));
    }

    // BR-21: chủ sở hữu được kiểm trước trạng thái, mọi lỗi không đổi dữ liệu.
    [DatabaseFact]
    public async Task OnlyOwnerCanEditOrWithdrawOpenReportsAndFilterOwnStatuses()
    {
        var owner = await LearnerIdAsync();
        var other = await StaffIdAsync();
        var ids = new List<long>();
        var text = "own-report-" + Guid.NewGuid().ToString("N");
        try
        {
            ids.Add(await DictionaryFixtureAsync("WORD", text, "N4"));
            var open = await ReportFixtureAsync(ids[0], owner, "OPEN");
            var resolved = await ReportFixtureAsync(ids[0], owner, "RESOLVED");
            var dismissed = await ReportFixtureAsync(ids[0], owner, "DISMISSED");
            var foreign = await ReportFixtureAsync(ids[0], other, "OPEN");
            foreach (var id in new[] { open, resolved, dismissed })
            {
                Assert.Equal(404, (await Assert.ThrowsAsync<ApiFailureException>(() => ReportsController(other, "LEARNER").EditDescription(id.ToString(), new EditDictionaryReportRequest("sửa"), default))).Status);
                Assert.Equal(404, (await Assert.ThrowsAsync<ApiFailureException>(() => ReportsController(other, "LEARNER").Withdraw(id.ToString(), default))).Status);
            }
            foreach (var id in new[] { resolved, dismissed })
            {
                var error = await Assert.ThrowsAsync<ApiFailureException>(() => ReportsController(owner, "LEARNER").EditDescription(id.ToString(), new EditDictionaryReportRequest("sửa"), default));
                Assert.Equal((409, "DICTIONARY_REPORT_ALREADY_HANDLED"), (error.Status, error.ErrorCode));
                Assert.Equal(409, (await Assert.ThrowsAsync<ApiFailureException>(() => ReportsController(owner, "LEARNER").Withdraw(id.ToString(), default))).Status);
            }
            var changed = Assert.IsType<DictionaryReport>(Assert.IsType<OkObjectResult>(await ReportsController(owner, "LEARNER").EditDescription(open.ToString(), new EditDictionaryReportRequest("  mới\nđúng  "), default)).Value);
            Assert.Equal("mới\nđúng", changed.Description);
            foreach (var (status, id) in new[] { ("OPEN", open), ("RESOLVED", resolved), ("DISMISSED", dismissed) })
            {
                var controller = ReportsController(owner, "LEARNER");
                controller.Request.QueryString = new QueryString("?status=" + status);
                var list = Assert.IsType<DictionaryReportList>(Assert.IsType<OkObjectResult>(await controller.Mine(default)).Value);
                Assert.Equal(id.ToString(), Assert.Single(list.Items.Where(row => row.ItemId == ids[0].ToString())).Id);
                Assert.DoesNotContain(list.Items, row => row.Id == foreign.ToString());
            }
            Assert.IsType<NoContentResult>(await ReportsController(owner, "LEARNER").Withdraw(open.ToString(), default));
            Assert.Equal(404, (await Assert.ThrowsAsync<ApiFailureException>(() => ReportsController(owner, "LEARNER").Withdraw(open.ToString(), default))).Status);
            Assert.Equal(3L, await ScalarAsync("SELECT count(*) FROM content_report WHERE item_id = @id", null, new NpgsqlParameter("id", ids[0])));
        }
        finally { await DeleteReportFixturesAsync(ids, text); }
    }

    // BR-21: sửa/rút và xử lý cùng khóa một báo lỗi, không có ghi dở hoặc thông báo lặp.
    [DatabaseFact]
    public async Task OwnerEditsAndWithdrawalsSerializeWithReportHandling()
    {
        var owner = await LearnerIdAsync();
        var staff = await StaffIdAsync();
        var ids = new List<long>();
        var text = "report-race-" + Guid.NewGuid().ToString("N");
        async Task<int> Attempt(Func<Task<IActionResult>> operation)
        {
            try { var result = await operation(); return result is ObjectResult value ? value.StatusCode ?? 200 : ((StatusCodeResult)result).StatusCode; }
            catch (ApiFailureException error) { return error.Status; }
        }
        try
        {
            ids.Add(await DictionaryFixtureAsync("WORD", text, "N4"));
            var edit = await ReportFixtureAsync(ids[0], owner, "OPEN");
            var statuses = await Task.WhenAll(
                Attempt(() => ReportsController(owner, "LEARNER").EditDescription(edit.ToString(), new EditDictionaryReportRequest("bản sửa"), default)),
                Attempt(() => ReportsController(staff, "CONTENT_MANAGER").Review(edit.ToString(), new HandleDictionaryReportRequest("RESOLVED", "đã kiểm", null), default)));
            Assert.Equal(200, statuses[1]);
            Assert.Contains(statuses[0], new[] { 200, 409 });
            var report = (await Service<IDictionaryReports>().GetForReviewAsync(edit, default))!;
            Assert.Equal(("RESOLVED", statuses[0] == 200 ? "bản sửa" : "nền"), (report.Status, report.Description));
            var withdraw = await ReportFixtureAsync(ids[0], owner, "OPEN");
            statuses = await Task.WhenAll(
                Attempt(() => ReportsController(owner, "LEARNER").Withdraw(withdraw.ToString(), default)),
                Attempt(() => ReportsController(staff, "CONTENT_MANAGER").Review(withdraw.ToString(), new HandleDictionaryReportRequest("DISMISSED", "đã kiểm", null), default)));
            Assert.True(statuses.SequenceEqual(new[] { 204, 404 }) || statuses.SequenceEqual(new[] { 409, 200 }));
            Assert.Equal(statuses[1] == 200 ? 2L : 1L, await ScalarAsync("SELECT count(*) FROM notification WHERE event_type = 'REPORT_HANDLED' AND strpos(message, @text) > 0", null, new NpgsqlParameter("text", text)));
        }
        finally { await DeleteReportFixturesAsync(ids, text); }
    }

    // BR-21: fixture chèn SQL, không gọi đường sửa nghĩa để không phát sinh lịch sử không xóa được.
    private static async Task<long> ReportFixtureAsync(long itemId, long owner, string status) => (long)(await ScalarAsync("""
        INSERT INTO content_report (reporter_id, item_id, description, status, handled_by, handled_at, handler_note)
        VALUES (@owner, @item, 'nền', @status, CASE WHEN @status <> 'OPEN' THEN @owner END,
                CASE WHEN @status <> 'OPEN' THEN now() END, CASE WHEN @status <> 'OPEN' THEN 'đã kiểm' END) RETURNING report_id
        """, null, new NpgsqlParameter("owner", owner), new NpgsqlParameter("item", itemId), new NpgsqlParameter("status", status)))!;

    // BR-21: chỉ dọn thông báo có chữ mục GUID của test và báo lỗi gắn các mã nền của test.
    private static async Task DeleteReportFixturesAsync(IReadOnlyList<long> ids, string text)
    {
        await ScalarAsync("DELETE FROM notification WHERE event_type = 'REPORT_HANDLED' AND strpos(message, @text) > 0; DELETE FROM content_report WHERE item_id = ANY(@ids)",
            null, new NpgsqlParameter("text", text), new NpgsqlParameter("ids", ids.ToArray()));
        await DeleteDictionaryFixturesAsync(ids);
        Assert.Equal(0L, await ScalarAsync("SELECT count(*) FROM content_report WHERE item_id = ANY(@ids)", null, new NpgsqlParameter("ids", ids.ToArray())));
        Assert.Equal(0L, await ScalarAsync("SELECT count(*) FROM notification WHERE event_type = 'REPORT_HANDLED' AND strpos(message, @text) > 0", null, new NpgsqlParameter("text", text)));
    }

    // BR-21: gọi controller thật để kiểm mã HTTP và luôn lấy chủ sở hữu từ phiên.
    private static DictionaryReportsController ReportsController(long userId, string role) => new(Service<IDictionaryReports>(), NullLogger<DictionaryReportsController>.Instance) {
        ControllerContext = new ControllerContext { HttpContext = new DefaultHttpContext { User = new ClaimsPrincipal(new ClaimsIdentity(
            [new Claim(ClaimTypes.NameIdentifier, userId.ToString()), new Claim(ClaimTypes.Role, role)], "test")) } }
    };

    // BR-21: lọc trước LIMIT, ALL đủ trạng thái nhưng không vượt phạm vi Content Manager/Admin.
    [DatabaseFact]
    public async Task ReviewFiltersAllStatusesAndTargetsWithinRoleScope()
    {
        var staff = await StaffIdAsync();
        var owner = await LearnerIdAsync();
        var ids = new List<long>();
        long question = 0, exam = 0;
        var prefix = "review-filter-" + Guid.NewGuid().ToString("N");
        try
        {
            ids.Add(await DictionaryFixtureAsync("WORD", prefix + "word", "N4"));
            ids.Add(await DictionaryFixtureAsync("KANJI", prefix + "kanji", "N4", "木", 1));
            ids.Add((long)(await ScalarAsync("""
                INSERT INTO study_item (item_type, item_text, level_code, point_code, lesson_no)
                SELECT 'GRAMMAR', @text, 'N4', right(@text, 20), coalesce(max(lesson_no), 0) + 1
                FROM study_item WHERE level_code = 'N4' RETURNING item_id
                """, null, new NpgsqlParameter("text", prefix)))!);
            question = (long)(await ScalarAsync("""
                INSERT INTO question (level_code, section_code, question_type, prompt, source, created_by)
                VALUES ('N4', 'VOCABULARY', 'SINGLE_CHOICE', @text, 'SELF', @staff) RETURNING question_id
                """, staff, new NpgsqlParameter("text", prefix)))!;
            exam = (long)(await ScalarAsync("""
                INSERT INTO exam (level_code, exam_type, title, vocabulary_minutes, grammar_reading_minutes, listening_minutes, created_by)
                VALUES ('N4', 'SHORT', @text, 20, 40, 30, @staff) RETURNING exam_id
                """, staff, new NpgsqlParameter("text", prefix)))!;
            foreach (var status in new[] { "OPEN", "RESOLVED", "DISMISSED" })
            {
                foreach (var item in ids) await ReportFixtureAsync(item, owner, status);
                foreach (var isQuestion in new[] { true, false })
                    await ScalarAsync("""
                        INSERT INTO content_report (reporter_id, question_id, exam_id, description, status, handled_by, handled_at, handler_note)
                        VALUES (@owner, @question, @exam, 'nền', @status, CASE WHEN @status <> 'OPEN' THEN @owner END,
                                CASE WHEN @status <> 'OPEN' THEN now() END, CASE WHEN @status <> 'OPEN' THEN 'đã kiểm' END)
                        """, null, new NpgsqlParameter("owner", owner), new NpgsqlParameter("status", status),
                        new NpgsqlParameter("question", NpgsqlTypes.NpgsqlDbType.Bigint) { Value = isQuestion ? question : DBNull.Value },
                        new NpgsqlParameter("exam", NpgsqlTypes.NpgsqlDbType.Bigint) { Value = isQuestion ? DBNull.Value : exam });
            }
            var reports = Service<IDictionaryReports>();
            string[] manager = ["KANJI", "WORD"], admin = ["GRAMMAR", "QUESTION", "EXAM"];
            var cases = new[] {
                ("CONTENT_MANAGER", new DictionaryReportFilter("WORD", "ALL", ItemId: ids[0])),
                ("CONTENT_MANAGER", new DictionaryReportFilter("KANJI", "ALL", ItemId: ids[1])),
                ("ADMIN", new DictionaryReportFilter("GRAMMAR", "ALL", ItemId: ids[2])),
                ("ADMIN", new DictionaryReportFilter("QUESTION", "ALL", QuestionId: question)),
                ("ADMIN", new DictionaryReportFilter("EXAM", "ALL", ExamId: exam)) };
            foreach (var (role, filter) in cases)
            {
                var kinds = role == "ADMIN" ? admin : manager;
                var all = await reports.ListForReviewAsync(kinds, default, filter);
                Assert.Equal(new[] { "DISMISSED", "OPEN", "RESOLVED" }, all.Select(row => row.Status).Order());
                Assert.All(all, row => Assert.Equal(filter.Kind, row.ItemKind));
                foreach (var status in new[] { "OPEN", "RESOLVED", "DISMISSED" })
                    Assert.Equal(status, Assert.Single(await reports.ListForReviewAsync(kinds, default, filter with { Status = status })).Status);
                Assert.Empty(await reports.ListForReviewAsync(role == "ADMIN" ? manager : admin, default, filter));
            }
            Assert.All(await reports.ListForReviewAsync(manager, default), report => Assert.Equal("OPEN", report.Status));
            Assert.All(await reports.ListForReviewAsync(admin, default, new DictionaryReportFilter(Status: "ALL")), report => Assert.Contains(report.ItemKind, admin));
            var controller = ReportsController(staff, "CONTENT_MANAGER");
            controller.Request.QueryString = new QueryString("?status=ALL&item_id=" + ids[0]);
            var result = Assert.IsType<DictionaryReportList>(Assert.IsType<OkObjectResult>(await controller.ReviewQueue(default)).Value);
            Assert.Equal(3, result.Items.Count);
        }
        finally
        {
            await ScalarAsync("DELETE FROM content_report WHERE item_id = ANY(@ids) OR question_id = @question OR exam_id = @exam; DELETE FROM question WHERE question_id = @question; DELETE FROM exam WHERE exam_id = @exam",
                null, new NpgsqlParameter("ids", ids.ToArray()), new NpgsqlParameter("question", question), new NpgsqlParameter("exam", exam));
            await DeleteReportFixturesAsync(ids, prefix);
            Assert.Equal(0L, await ScalarAsync("SELECT count(*) FROM content_report WHERE question_id = @question OR exam_id = @exam", null, new NpgsqlParameter("question", question), new NpgsqlParameter("exam", exam)));
        }
    }

    // FR-807: đối chiếu chênh lệch trên fixture của mọi cấp/phần, không đếm GRAMMAR hoặc báo lỗi đã xử lý.
    [DatabaseFact]
    public async Task DashboardCountsBothLevelsDictionaryOpenReportsAndQuestions()
    {
        var editor = Service<IDictionaryEditor>();
        var baseline = await editor.DashboardAsync(default);
        var staff = await StaffIdAsync();
        var ids = new List<long>();
        var questions = new List<long>();
        var prefix = "dashboard-count-" + Guid.NewGuid().ToString("N");
        long topic = 0;
        try
        {
            topic = await TopicFixtureAsync("Thử tổng quan");
            ids.Add(await DictionaryFixtureAsync("WORD", prefix + "n5", "N5"));
            ids.Add(await DictionaryFixtureAsync("KANJI", prefix + "n4", "N4", "木", 1));
            ids.Add(await DictionaryFixtureAsync("WORD", prefix + "verified", "N4"));
            await ScalarAsync("UPDATE study_item SET meaning_vi_verified = true, topic_id = @topic WHERE item_id = @id", null,
                new NpgsqlParameter("topic", topic), new NpgsqlParameter("id", ids[2]));
            ids.Add((long)(await ScalarAsync("""
                INSERT INTO study_item (item_type, item_text, level_code, point_code, lesson_no)
                SELECT 'GRAMMAR', @text, 'N4', right(@text, 20), coalesce(max(lesson_no), 0) + 1
                FROM study_item WHERE level_code = 'N4' RETURNING item_id
                """, null, new NpgsqlParameter("text", prefix)))!);
            await ReportFixtureAsync(ids[0], staff, "OPEN");
            await ReportFixtureAsync(ids[1], staff, "OPEN");
            await ReportFixtureAsync(ids[2], staff, "RESOLVED");
            await ReportFixtureAsync(ids[3], staff, "OPEN");
            foreach (var level in new[] { "N5", "N4" })
                foreach (var section in new[] { "VOCABULARY", "GRAMMAR_READING", "LISTENING" })
                    questions.Add((long)(await ScalarAsync("""
                        INSERT INTO question (level_code, section_code, question_type, prompt, source, audio_key, created_by)
                        VALUES (@level, @section, 'SINGLE_CHOICE', @text, 'SELF', 'audio/test.mp3', @staff) RETURNING question_id
                        """, staff, new NpgsqlParameter("level", level), new NpgsqlParameter("section", section), new NpgsqlParameter("text", prefix)))!);
            // Báo lỗi câu hỏi không thuộc bộ đếm KANJI/WORD.
            await ScalarAsync("INSERT INTO content_report (reporter_id, question_id, description) VALUES (@staff, @id, 'nền')", staff, new NpgsqlParameter("id", questions[0]));
            var result = Assert.IsType<DictionaryDashboard>(Assert.IsType<OkObjectResult>(await ManageController(staff).Dashboard(default)).Value);
            Assert.Equal(new[] { "N5", "N4" }, result.Levels.Select(row => row.Level));
            foreach (var level in result.Levels)
            {
                var before = baseline.Levels.Single(row => row.Level == level.Level);
                Assert.Equal((before.UnverifiedCount + 1, before.WithoutTopicCount + 1), (level.UnverifiedCount, level.WithoutTopicCount));
            }
            Assert.Equal(2, result.Reports.Count);
            foreach (var report in result.Reports)
                Assert.Equal(baseline.Reports.Single(row => row.Kind == report.Kind).OpenCount + 1, report.OpenCount);
            Assert.Equal(6, result.Questions.Count);
            foreach (var question in result.Questions)
                Assert.Equal(baseline.Questions.Single(row => row.Level == question.Level && row.Section == question.Section).ItemCount + 1, question.ItemCount);
        }
        finally
        {
            await ScalarAsync("DELETE FROM content_report WHERE question_id = ANY(@ids); DELETE FROM question WHERE question_id = ANY(@ids)", null, new NpgsqlParameter("ids", questions.ToArray()));
            try { await DeleteReportFixturesAsync(ids, prefix); }
            finally { if (topic != 0) await ScalarAsync("DELETE FROM topic WHERE topic_id = @id", null, new NpgsqlParameter("id", topic)); }
        }
    }

    // BR-20: mục cố định giữ lịch sử append-only; assert chỉ các ID phát sinh trong lần chạy này.
    [DatabaseFact]
    public async Task MyRecentChangesAreNewestFirstLimitedAndExcludeOtherEditors()
    {
        var staff = await StaffIdAsync();
        var other = await LearnerIdAsync();
        var item = await RevertFixtureAsync("dashboard-history-test");
        var checkpoint = await LastChangeIdAsync();
        // BR-20: thời điểm khác thứ tự ID và có nhóm cùng giờ để kiểm cả hai khóa sắp xếp.
        await ScalarAsync("""
            INSERT INTO item_change (item_id, field_name, old_value, new_value, change_source, changed_by, changed_at)
            SELECT @item, 'MEANING_EN', 'old', n::text,
                   CASE WHEN n % 2 = 0 THEN 'MANUAL' ELSE 'IMPORT' END, @staff, now() + (n % 3) * interval '1 microsecond'
            FROM generate_series(1, 24) AS series(n) ORDER BY series.n;
            INSERT INTO item_change (item_id, field_name, old_value, new_value, change_source, changed_by)
            VALUES (@item, 'MEANING_EN', 'old', 'other', 'MANUAL', @other)
            """, staff, new NpgsqlParameter("item", item), new NpgsqlParameter("other", other));
        var result = Assert.IsType<DictionaryRecentChangeList>(Assert.IsType<OkObjectResult>(await ManageController(staff).MyChanges(default)).Value);
        Assert.Equal(20, result.Items.Count);
        Assert.All(result.Items, row => {
            Assert.True(long.Parse(row.Id) > checkpoint);
            Assert.Equal(item.ToString(), row.ItemId);
            Assert.NotEqual("other", row.NewValue);
        });
        Assert.Equal(Enumerable.Range(1, 24).OrderByDescending(value => value % 3).ThenByDescending(value => value).Take(20).Select(value => value.ToString()), result.Items.Select(row => row.NewValue));
        Assert.Equal(result.Items.OrderByDescending(row => row.ChangedAt).ThenByDescending(row => long.Parse(row.Id)), result.Items);
        Assert.Contains(result.Items, row => row.Source == "IMPORT");
        Assert.Contains(result.Items, row => row.Source == "MANUAL");
        var foreign = (await Service<IDictionaryEditor>().MyChangesAsync(other, default)).Where(row => long.Parse(row.Id) > checkpoint);
        Assert.Equal("other", Assert.Single(foreign).NewValue);
    }

    // FR-807: đọc thông báo bị gỡ không sửa read_at, không lấy sự kiện khác hoặc người khác.
    [DatabaseFact]
    public async Task TakenDownNotificationsArePersonalLimitedAndNeverMarkedRead()
    {
        var staff = await StaffIdAsync();
        var other = await LearnerIdAsync();
        var ids = new List<long>();
        try
        {
            for (var index = 0; index < 24; index++)
                ids.Add((long)(await ScalarAsync("""
                    INSERT INTO notification (recipient_id, event_type, message, created_at)
                    VALUES (@staff, 'CONTENT_TAKEN_DOWN', @message, now()) RETURNING notification_id
                    """, staff, new NpgsqlParameter("message", "Thử bị gỡ " + index)))!);
            ids.Add((long)(await ScalarAsync("INSERT INTO notification (recipient_id, event_type, message) VALUES (@staff, 'CONTENT_RESTORED', 'ngoài loại') RETURNING notification_id", staff))!);
            ids.Add((long)(await ScalarAsync("INSERT INTO notification (recipient_id, event_type, message) VALUES (@owner, 'CONTENT_TAKEN_DOWN', 'người khác') RETURNING notification_id", null, new NpgsqlParameter("owner", other)))!);
            var result = Assert.IsType<DictionaryTakenDownList>(Assert.IsType<OkObjectResult>(await ManageController(staff).TakenDown(default)).Value);
            Assert.Equal(ids.Take(24).Reverse().Take(20).Select(id => id.ToString()), result.Items.Select(row => row.Id));
            Assert.Equal(0L, await ScalarAsync("SELECT count(*) FROM notification WHERE notification_id = ANY(@ids) AND read_at IS NOT NULL", null, new NpgsqlParameter("ids", ids.ToArray())));
        }
        finally
        {
            await ScalarAsync("DELETE FROM notification WHERE notification_id = ANY(@ids)", null, new NpgsqlParameter("ids", ids.ToArray()));
        }
        Assert.Equal(0L, await ScalarAsync("SELECT count(*) FROM notification WHERE notification_id = ANY(@ids)", null, new NpgsqlParameter("ids", ids.ToArray())));
    }

    private static T Service<T>() where T : notnull =>
        new ServiceCollection().AddDictionary(ConnectionString).BuildServiceProvider().GetRequiredService<T>();

    private static DictionaryItemEdit Edit(string json) => DictionaryItemEdit.Parse(System.Text.Json.JsonDocument.Parse(json).RootElement);

    private static async Task<long> StaffIdAsync() => (long)(await ScalarAsync("""
        INSERT INTO user_account (email, full_name, password_hash)
        VALUES ('import-test@komorebi.test', 'Import Test', '$2a$12$' || repeat('.', 53)) ON CONFLICT DO NOTHING;   -- đúng dạng bcrypt, không khớp mật khẩu nào
        SELECT user_id FROM user_account WHERE email = 'import-test@komorebi.test';
        """))!;

    private static async Task<long> LearnerIdAsync() => (long)(await ScalarAsync("""
        INSERT INTO user_account (email, full_name, password_hash)
        VALUES ('learner-db-test@komorebi.test', 'Learner DB Test', '$2a$12$' || repeat('.', 53)) ON CONFLICT DO NOTHING;
        SELECT user_id FROM user_account WHERE email = 'learner-db-test@komorebi.test';
        """))!;

    private static DictionaryImportParse Csv(string row) => DictionaryImportFile.Parse(
        new MemoryStream(Encoding.UTF8.GetBytes("kind,text,level,meaning_vi,stroke_count,radical\n" + row)), "test.csv");

    // BR-20: lọc theo mã lịch sử để assert không đếm thay đổi của các lần chạy trước.
    private static async Task<long> LastChangeIdAsync() => (long)(await ScalarAsync("SELECT coalesce(max(item_change_id), 0) FROM item_change"))!;

    private static async Task<object?> ScalarAsync(string sql, long? staffId = null, params NpgsqlParameter[] parameters)
    {
        await using var connection = new NpgsqlConnection(ConnectionString);
        await connection.OpenAsync();
        await using var command = new NpgsqlCommand(sql, connection);
        if (staffId is not null) command.Parameters.AddWithValue("staff", staffId.Value);
        command.Parameters.AddRange(parameters);
        return await command.ExecuteScalarAsync();
    }
}

/// <summary>Test cần PostgreSQL: báo "Skipped" thay vì "Passed" khi chưa đặt KOMOREBI_TEST_DB.</summary>
public sealed class DatabaseFactAttribute : FactAttribute
{
    public DatabaseFactAttribute()
    {
        if (Environment.GetEnvironmentVariable("KOMOREBI_TEST_DB") is null)
            Skip = "Đặt KOMOREBI_TEST_DB (chuỗi kết nối tới database thử) để chạy test này.";
    }
}
