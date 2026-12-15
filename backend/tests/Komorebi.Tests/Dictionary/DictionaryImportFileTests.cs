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
        Assert.Equal([(3, "INVALID_LEVEL"), (6, "MISSING_FIELD")], result.Errors.Select(error => (error.Row, error.ErrorCode)));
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
        Assert.Equal((2, "DUPLICATE_IN_FILE"), (result.Errors[0].Row, result.Errors[0].ErrorCode));
    }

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
    [InlineData("KANJI,日,N5", "data.txt")]
    public void RejectsInvalidFile(string content, string fileName) =>
        Assert.Throws<InvalidImportFileException>(() => Parse(content, fileName));

    private const string Header =
        "kind,text,level,meaning_vi,reading,stroke_count,topic_id,onyomi,kunyomi,han_viet,radical,furigana,part_of_speech,meaning_en";
}
