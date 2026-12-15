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

            Assert.DoesNotContain(await reports.ListOpenAsync(contentManager, default), item => item.Id == report.Id);
            Assert.Contains(await reports.ListOpenAsync(admin, default), item => item.Id == report.Id);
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
        var suffix = Guid.NewGuid().ToString("N");
        var existing = "dry-existing-" + suffix;
        var added = "dry-new-" + suffix;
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

        Assert.Equal((1, 1, 1), (preview.Created, preview.Updated, preview.Failed.Count));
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
        var text = "history-" + Guid.NewGuid().ToString("N");
        var file = DictionaryImportFile.Parse(new MemoryStream(Encoding.UTF8.GetBytes(
            $"kind,text,level,reading,meaning_vi\nWORD,{text},N4,てすと,ban đầu")), "test.csv");
        await import.ImportAsync(file, staff, default);
        var first = (await import.ListImportsAsync(default))[0];
        await import.ImportAsync(DictionaryImportFile.Parse(new MemoryStream(Encoding.UTF8.GetBytes(
            $"kind,text,level,reading,meaning_vi\nWORD,{text},N4,てすと,đã đổi")), "test.csv"), staff, default);
        var second = (await import.ListImportsAsync(default))[0];

        var changes = await import.ListImportChangesAsync(first.ImportedAt, default);
        Assert.Equal(("Import Test", 1, 3), (first.ImportedBy, first.ItemCount, first.FieldCount));
        Assert.Equal(3, changes.Count);
        Assert.All(changes, change => { Assert.Equal(text, change.ItemText); Assert.Null(change.OldValue); });
        Assert.Equal(new[] { ("LEVEL", "N4"), ("MEANING_VI", "ban đầu"), ("READING", "てすと") },
            changes.OrderBy(change => change.FieldName).Select(change => (change.FieldName, change.NewValue)).ToArray());
        var changed = Assert.Single(await import.ListImportChangesAsync(second.ImportedAt, default));
        Assert.Equal((text, "MEANING_VI", "ban đầu", "đã đổi"),
            (changed.ItemText, changed.FieldName, changed.OldValue, changed.NewValue));
    }

    // BR-19: CSV xuất phải đọc lại được, lọc đúng cấp/chủ đề và loại ngữ pháp.
    [DatabaseFact]
    public async Task ExportCsvRoundTripsDictionaryRowsAndExcludesGrammar()
    {
        var import = Service<IDictionaryImport>();
        var editor = Service<IDictionaryEditor>();
        var staff = await StaffIdAsync();
        var suffix = Guid.NewGuid().ToString("N")[..12];
        var text = "export-" + suffix;
        var topic = await editor.CreateTopicAsync("Test xuất " + suffix, "N4", default);
        var grammar = (long)(await ScalarAsync($"""
            INSERT INTO study_item (item_type, item_text, level_code, point_code, lesson_no)
            VALUES ('GRAMMAR', 'grammar-{suffix}', 'N4', 'exp-{suffix}', 1) RETURNING item_id
            """))!;
        try
        {
            var file = DictionaryImportFile.Parse(new MemoryStream(Encoding.UTF8.GetBytes($$"""
                [{"kind":"WORD","text":"{{text}}","level":"N4","reading":"てすと",
                  "meaning_vi":"nghĩa, một;nghĩa \"hai\"","topic_id":{{topic}},"meaning_en":"line 1\nline 2"},
                 {"kind":"WORD","text":"{{text}}-2","level":"N4","reading":"てすと","meaning_vi":"dòng hai","topic_id":{{topic}}}]
                """)), "test.json");
            await import.ImportAsync(file, staff, default);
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
            await ScalarAsync($"""
                UPDATE study_item SET topic_id = NULL WHERE topic_id = {topic};
                DELETE FROM topic WHERE topic_id = {topic};
                DELETE FROM study_item WHERE item_id = {grammar};
                """);
        }
    }

    // BR-19, BR-20: tạo tay dùng khóa nét của nhập tệp; tạo trùng không được ghi gì.
    [DatabaseFact]
    public async Task ManualCreationLogsFieldsAndDuplicateReturnsConflictWithoutWrites()
    {
        var staff = await StaffIdAsync();
        var controller = ManageController(staff);
        var editor = Service<IDictionaryEditor>();
        var kanji = (string)(await ScalarAsync("""
            SELECT chr(code) FROM generate_series(40864, 40959) code
            WHERE NOT EXISTS (SELECT 1 FROM study_item WHERE item_text = chr(code) AND item_type IN ('KANJI', 'KANA')) LIMIT 1
            """))!;
        JsonElement[] bodies = [
            JsonSerializer.SerializeToElement(new { kind = "KANJI", text = kanji, level = "N5", meaning_vi = "chữ thử", stroke_count = 4 }),
            JsonSerializer.SerializeToElement(new { kind = "WORD", text = "manual-" + Guid.NewGuid().ToString("N"), level = "N4", meaning_vi = "từ thử", reading = "てすと" }),
        ];
        foreach (var body in bodies)
        {
            var response = Assert.IsType<ObjectResult>(await controller.CreateItem(body, default));
            Assert.Equal(201, response.StatusCode);
            var detail = Assert.IsType<DictionaryDetail>(response.Value);
            if (detail.Item.Kind == "KANJI") Assert.Equal($"kanjivg/{char.ConvertToUtf32(kanji, 0):x5}.svg", detail.StrokeSvgKey);
            var changes = (await editor.ListChangesAsync(long.Parse(detail.Item.Id), default))!;
            Assert.NotEmpty(changes);
            Assert.All(changes, change => { Assert.Equal("MANUAL", change.Source); Assert.Null(change.OldValue); });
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
        for (var index = 0; index < 3; index++)
            ids.Add(await editor.CreateItemAsync(DictionaryImportFile.ParseNewItem(JsonSerializer.SerializeToElement(new {
                kind = "WORD", text = "verify-" + Guid.NewGuid().ToString("N"), level = "N5", reading = "てすと", meaning_vi = "thử"
            })), staff, default));
        await editor.UpdateAsync(ids[2], Edit("""{"meaning_vi_verified":true}"""), staff, default);
        var controller = ManageController(staff);
        var request = new VerifyItemsRequest(ids.Select(id => (string?)id.ToString()).ToArray());
        var first = Assert.IsType<DictionaryVerificationResult>(Assert.IsType<OkObjectResult>(await controller.VerifyItems(request, default)).Value);
        Assert.Equal(2, first.Updated);
        var before = await ScalarAsync("SELECT count(*) FROM item_change");
        var repeated = Assert.IsType<DictionaryVerificationResult>(Assert.IsType<OkObjectResult>(await controller.VerifyItems(request, default)).Value);
        Assert.Equal(0, repeated.Updated);
        Assert.Equal(before, await ScalarAsync("SELECT count(*) FROM item_change"));
        foreach (var id in ids)
        {
            var verification = Assert.Single((await editor.ListChangesAsync(id, default))!.Where(change => change.FieldName == "MEANING_VI_VERIFIED"));
            Assert.Equal(("false", "true", "MANUAL"), (verification.OldValue, verification.NewValue, verification.Source));
        }
        await editor.UpdateAsync(ids[0], Edit("""{"meaning_vi_verified":false}"""), staff, default);
        before = await ScalarAsync("SELECT count(*) FROM item_change");
        var missing = await Assert.ThrowsAsync<ApiFailureException>(() => controller.VerifyItems(new VerifyItemsRequest([ids[0].ToString(), long.MaxValue.ToString()]), default));
        Assert.Equal(404, missing.Status);
        Assert.Equal(before, await ScalarAsync("SELECT count(*) FROM item_change"));
        Assert.Equal(false, await ScalarAsync($"SELECT meaning_vi_verified FROM study_item WHERE item_id = {ids[0]}"));
    }

    // BR-20: biên 99 và 100 mã hợp lệ; số trả về chỉ tính mục mới được xác nhận.
    [DatabaseFact]
    public async Task BulkVerificationAcceptsOneHundredIds()
    {
        var staff = await StaffIdAsync();
        var suffix = "verify-limit-" + Guid.NewGuid().ToString("N");
        var csv = "kind,text,level,reading,meaning_vi\n" + string.Join("\n", Enumerable.Range(0, 100)
            .Select(index => $"WORD,{suffix}{index},N5,てすと,thử"));
        await Service<IDictionaryImport>().ImportAsync(DictionaryImportFile.Parse(new MemoryStream(Encoding.UTF8.GetBytes(csv)), "test.csv"), staff, default);
        var items = (await Service<IPublicDictionaryReader>().SearchAsync(new DictionaryFilter(suffix, "WORD", "N5", null, 100, 0, null), default)).Items;
        Assert.Equal(100, items.Count);
        var controller = ManageController(staff);
        var first = Assert.IsType<DictionaryVerificationResult>(Assert.IsType<OkObjectResult>(await controller.VerifyItems(
            new VerifyItemsRequest(items.Take(99).Select(item => (string?)item.Id).ToArray()), default)).Value);
        Assert.Equal(99, first.Updated);
        var last = Assert.IsType<DictionaryVerificationResult>(Assert.IsType<OkObjectResult>(await controller.VerifyItems(
            new VerifyItemsRequest(items.Select(item => (string?)item.Id).ToArray()), default)).Value);
        Assert.Equal(1, last.Updated);
    }

    // BR-19: đổi cấp bỏ chủ đề cũ, nhưng vẫn nhận chủ đề mới đúng cấp trong cùng lần sửa.
    [DatabaseFact]
    public async Task ChangingLevelClearsOldTopicAndLogsOnlyRealChanges()
    {
        var staff = await StaffIdAsync();
        var editor = Service<IDictionaryEditor>();
        var reader = Service<IPublicDictionaryReader>();
        var n4Topic = await editor.CreateTopicAsync("Thử đổi cấp N4", "N4", default);
        var n5Topic = await editor.CreateTopicAsync("Thử đổi cấp N5", "N5", default);
        var id = await editor.CreateItemAsync(DictionaryImportFile.ParseNewItem(JsonSerializer.SerializeToElement(new {
            kind = "WORD", text = "level-" + Guid.NewGuid().ToString("N"), level = "N4", reading = "てすと", meaning_vi = "thử", topic_id = n4Topic.ToString()
        })), staff, default);
        try
        {
            await editor.UpdateAsync(id, Edit("""{"level":"N5"}"""), staff, default);
            var detail = (await reader.GetAsync(id, null, default))!;
            Assert.Equal("N5", detail.Item.Level);
            Assert.Null(detail.Topic);
            var changes = (await editor.ListChangesAsync(id, default))!.Take(2).ToArray();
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
            await ScalarAsync($"UPDATE study_item SET topic_id = NULL WHERE topic_id IN ({n4Topic}, {n5Topic}); DELETE FROM topic WHERE topic_id IN ({n4Topic}, {n5Topic});");
        }
    }

    // BR-19, BR-20: bộ lọc mới phải kết hợp AND với từ khóa, loại, cấp và chủ đề.
    [DatabaseFact]
    public async Task EditorialFiltersCombineWithExistingSearchFilters()
    {
        var staff = await StaffIdAsync();
        var editor = Service<IDictionaryEditor>();
        var reader = Service<IPublicDictionaryReader>();
        var suffix = "filter-" + Guid.NewGuid().ToString("N");
        var topic = await editor.CreateTopicAsync("Thử lọc", "N4", default);
        try
        {
            var ids = new List<long>();
            for (var index = 0; index < 3; index++)
            {
                var id = await editor.CreateItemAsync(DictionaryImportFile.ParseNewItem(JsonSerializer.SerializeToElement(new {
                    kind = "WORD", text = suffix + index, level = "N4", reading = "てすと", meaning_vi = "thử", topic_id = topic.ToString()
                })), staff, default);
                ids.Add(id);
                await editor.UpdateAsync(id, Edit(JsonSerializer.Serialize(new {
                    meaning_vi_verified = index == 1,
                    examples = new[] { new { sentence_ja = "テストです。", source = index == 2 ? "SELF" : "AI_ASSISTED" } }
                })), staff, default);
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
            await ScalarAsync($"UPDATE study_item SET topic_id = NULL WHERE topic_id = {topic}; DELETE FROM topic WHERE topic_id = {topic};");
        }
    }

    // BR-20: gọi controller thật để kiểm cả mã HTTP và giao dịch trên database thử.
    private static DictionaryManageController ManageController(long staff) => new(
        Service<IDictionaryImport>(), Service<IDictionaryEditor>(), Service<IPublicDictionaryReader>(), NullLogger<DictionaryManageController>.Instance)
    {
        ControllerContext = new ControllerContext { HttpContext = new DefaultHttpContext {
            User = new ClaimsPrincipal(new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, staff.ToString()), new Claim(ClaimTypes.Role, "CONTENT_MANAGER")], "test"))
        } }
    };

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

    private static async Task<object?> ScalarAsync(string sql, long? staffId = null)
    {
        await using var connection = new NpgsqlConnection(ConnectionString);
        await connection.OpenAsync();
        await using var command = new NpgsqlCommand(sql, connection);
        if (staffId is not null) command.Parameters.AddWithValue("staff", staffId.Value);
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
