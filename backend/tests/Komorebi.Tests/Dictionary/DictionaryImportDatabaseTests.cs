using System.Text;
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
        var import = new ServiceCollection().AddDictionary(ConnectionString)
            .BuildServiceProvider().GetRequiredService<IDictionaryImport>();
        var staffId = (long)(await ScalarAsync("""
            INSERT INTO user_account (email, full_name, password_hash)
            VALUES ('import-test@komorebi.test', 'Import Test', '$2a$12$' || repeat('.', 53)) ON CONFLICT DO NOTHING;   -- đúng dạng bcrypt, không khớp mật khẩu nào
            SELECT user_id FROM user_account WHERE email = 'import-test@komorebi.test';
            """))!;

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
        Assert.Equal("N5|u uất|manual", await ScalarAsync("""
            SELECT level_code || '|' || (SELECT meaning_vi FROM item_meaning m WHERE m.item_id = i.item_id AND sort_order = 1) || '|' || radical
            FROM study_item i WHERE item_type = 'KANJI' AND item_text = '鬱'
            """));
        Assert.Equal(true, await ScalarAsync("""
            SELECT EXISTS (SELECT 1 FROM item_change c JOIN study_item i USING (item_id)
                           WHERE i.item_text = '鬱' AND c.field_name = 'LEVEL' AND c.new_value = 'N5' AND c.change_source = 'IMPORT')
            """));
    }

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
