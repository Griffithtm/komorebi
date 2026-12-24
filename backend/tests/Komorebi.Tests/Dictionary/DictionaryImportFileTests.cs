using System.Text;
using Komorebi.Application.Dictionary;
using Xunit;

namespace Komorebi.Tests.Dictionary;

// Kiểm bước đọc và kiểm dòng của nhập file (spec 010, R-07). Bước ghi CSDL kiểm bằng chạy thật (tasks.md T010).
public sealed class DictionaryImportFileTests
{
    private static DictionaryImportParse Parse(string content, string fileName = "data.csv") =>
        DictionaryImportFile.Parse(new MemoryStream(Encoding.UTF8.GetBytes(content)), fileName);

    [Fact]
    public void SampleFileKeepsFourRowsAndReportsTwoErrors()
    {
        var repo = new DirectoryInfo(AppContext.BaseDirectory);
        while (!Directory.Exists(Path.Combine(repo.FullName, "specs"))) repo = repo.Parent!;
        using var file = File.OpenRead(Path.Combine(repo.FullName, "specs/010-bf03-dictionary-content/import-sample.csv"));

        var result = DictionaryImportFile.Parse(file, "import-sample.csv");

        Assert.Equal(6, result.TotalRows);
        Assert.Equal(["学", "山", "学校", "山道"], result.Rows.Select(row => row.Text));
        Assert.Equal([(4, "INVALID_LEVEL"), (7, "MISSING_FIELD")], result.Errors.Select(error => (error.Row, error.ErrorCode)));
        Assert.Equal(["học", "việc học"], result.Rows[0].MeaningsVi);
        Assert.Equal("8", result.Rows[0].Optional["stroke_count"]);
    }

    [Theory]
    [InlineData("KANJI,日,N5,ngày,,,,,,,,{日|ひ},,", "FIELD_NOT_ALLOWED")]       // furigana chỉ dùng cho WORD
    [InlineData("WORD,日本,N5,Nhật Bản,にほん,2,,,,,,,,", "FIELD_NOT_ALLOWED")]  // stroke_count chỉ dùng cho KANJI
    [InlineData("KANJI,日,N5,ngày,,0,,,,,,,,", "INVALID_NUMBER")]
    [InlineData("KANJI,日,N5,ngày,,4,abc,,,,,,,", "INVALID_NUMBER")]
    [InlineData("KANA,あ,N5,a,,,,,,,,,,", "INVALID_KIND")]
    [InlineData("KANJI,学校,N5,trường,,8,,,,,,,,", "INVALID_KIND")]                // KANJI phải đúng một chữ
    [InlineData("KANJI,あ,N5,a,,3,,,,,,,,", "INVALID_KIND")]                     // kana không phải kanji
    [InlineData("KANJI,日,N5,ngày,,4", "MISSING_FIELD")]                         // thiếu cột
    [InlineData("KANJI,한,N5,a,,3,,,,,,,,", "INVALID_KIND")]                     // chữ Hàn
    [InlineData("KANJI,😀,N5,a,,3,,,,,,,,", "INVALID_KIND")]
    [InlineData("WORD,Demo,N5,thử,てすと,,,,,,,,,", "INVALID_TEXT")]              // mục từ không có chữ Nhật
    [InlineData("WORD,学校,N5,trường,gakkou,,,,,,,,,", "INVALID_TEXT")]           // cách đọc phải là kana
    [InlineData("WORD,学校,N5,trường,学校,,,,,,,,,", "INVALID_TEXT")]
    [InlineData("WORD,学校,N5,123,がっこう,,,,,,,,,", "INVALID_TEXT")]             // nghĩa không có chữ
    [InlineData("WORD,学校,N5,trường,がっこう,,,,,,,,123,", "INVALID_TEXT")]       // từ loại không có chữ
    [InlineData("WORD,学校,N5,trường,がっこう,,,,,,,学校,,", "INVALID_TEXT")]       // furigana thiếu cách đọc
    [InlineData("WORD,学校,N5,trường,がっこう,,,,,,,{学|がく}{生|せい},,", "INVALID_TEXT")] // furigana của từ khác
    [InlineData("KANJI,日,N5,ngày,,4,,nichi,,,,,,", "INVALID_TEXT")]
    [InlineData("KANJI,日,N5,ngày,,4,,,,,abc,,,", "INVALID_TEXT")]
    [InlineData("KANJI,日,N5,ng\u0000ày,,4,,,,,,,,", "INVALID_TEXT")]            // ký tự CSDL không lưu được
    [InlineData("KANJI,日,N5,a;b;c;d;e;f;g;h;i;j;k,,4,,,,,,,,", "INVALID_TEXT")]  // quá 10 nghĩa
    public void RejectsInvalidRow(string line, string expectedCode)
    {
        var result = Parse(Header + "\n" + line);

        Assert.Empty(result.Rows);
        Assert.Equal(expectedCode, Assert.Single(result.Errors).ErrorCode);
    }

    [Fact]
    public void SecondCopyOfSameItemIsDuplicate()
    {
        var result = Parse(Header + "\nKANJI,日,N5,ngày,,4,,,,,,,,\nKANJI,日,N5,mặt trời,,4,,,,,,,,");

        Assert.Single(result.Rows);
        Assert.Equal((3, "DUPLICATE_IN_FILE"), (result.Errors[0].Row, result.Errors[0].ErrorCode));
    }

    // Excel lưu dòng trống thành ",,,". Số dòng trong báo cáo phải khớp số dòng người dùng thấy trong Excel.
    [Fact]
    public void RowNumbersMatchExcelWhenFileHasBlankRows()
    {
        var result = Parse("kind,text,level,meaning_vi,stroke_count\r\nKANJI,鯛,N5,cá tráp,19\r\n,,,,\r\n,,,,\r\n,,,,\r\nKANJI,鯛,N5,cá tra,19\r\n");

        Assert.Equal(2, result.TotalRows);
        Assert.Equal("cá tráp", Assert.Single(result.Rows).MeaningsVi[0]);
        var error = Assert.Single(result.Errors);
        Assert.Equal((6, "DUPLICATE_IN_FILE"), (error.Row, error.ErrorCode));
        Assert.Contains("trùng với dòng 2", error.Message);
    }

    [Theory]
    [InlineData("KANJI,鯛,N5,cá tráp,,19,,チョウ、タイ,たい,Điêu,魚,,,sea bream")]
    [InlineData("KANJI,学,N5,học,,8,,ガク,まな.ぶ,Học,子,,,study")]
    [InlineData("KANJI,𠮟,N4,mắng,,5,,シツ,しか.る,Sất,口,,,scold")]                   // chữ Hán gồm hai char trong C#
    [InlineData("WORD,食べる,N5,ăn,たべる,,,,,,,{食|た}べる,Động từ nhóm 2,eat")]
    [InlineData("KANJI,日,N5,ng\uFFFEày,,4,,,,,,,,")]                                  // ký tự hỏng bị bỏ, không làm lỗi máy chủ
    [InlineData("WORD,Tシャツ,N5,áo thun,ティーシャツ,,,,,,,,danh từ,T-shirt")]
    public void AcceptsRealDictionaryRow(string line) => Assert.Empty(Parse(Header + "\n" + line).Errors);

    [Fact]
    public void ExcelWorkbookExplainsHowToSaveAsCsv() =>
        Assert.Contains("CSV UTF-8", Assert.Throws<InvalidImportFileException>(() => Parse("PK", "data.xlsx")).Message);

    [Fact]
    public void QuotedCellMayContainComma()
    {
        var result = Parse(Header + "\nWORD,学校,N5,\"trường, trường học\",がっこう,,,,,,,,,");

        Assert.Equal("trường, trường học", Assert.Single(result.Rows).MeaningsVi[0]);
    }

    [Fact]
    public void ReadsJsonArray()
    {
        var result = Parse("""[{"kind":"KANJI","text":"日","level":"N5","meaning_vi":"ngày","stroke_count":4}]""", "data.json");

        Assert.Equal("4", Assert.Single(result.Rows).Optional["stroke_count"]);
    }

    [Theory]
    [InlineData("kind,text\nKANJI,日", "data.csv")]                 // thiếu cột level
    [InlineData("kind,text,level,color\nKANJI,日,N5,red", "data.csv")] // cột lạ
    [InlineData("kind,text,level", "data.csv")]                      // không có dòng dữ liệu
    [InlineData("{}", "data.json")]
    [InlineData("[{\"kind\":\"WORD\",\"text\":\"\\ud800\",\"level\":\"N5\"}]", "data.json")]   // ký tự hỏng
    [InlineData("KANJI,日,N5", "data.txt")]
    public void RejectsInvalidFile(string content, string fileName) =>
        Assert.Throws<InvalidImportFileException>(() => Parse(content, fileName));

    private const string Header =
        "kind,text,level,meaning_vi,reading,stroke_count,topic_id,onyomi,kunyomi,han_viet,radical,furigana,part_of_speech,meaning_en";
}
