using System.Text.Json;
using Komorebi.Application.Dictionary;
using Xunit;

namespace Komorebi.Tests.Dictionary;

// Kiểm bước đọc thân PATCH khi sửa mục từ (spec 010, R-11, R-12). Bước ghi CSDL ở DictionaryImportDatabaseTests.
public sealed class DictionaryItemEditTests
{
    private static DictionaryItemEdit Parse(string json) => DictionaryItemEdit.Parse(JsonDocument.Parse(json).RootElement);

    [Fact]
    public void ReadsOnlyFieldsThatWereSent()
    {
        var edit = Parse("""{"han_viet":" Học ","meaning_en":null,"meanings_vi":["học","việc học"],"meaning_vi_verified":true,"topic_id":"3"}""");

        Assert.Equal(new Dictionary<string, string?> { ["han_viet"] = "Học", ["meaning_en"] = null, ["topic_id"] = "3" }, edit.Columns);
        Assert.Equal(["học", "việc học"], edit.MeaningsVi);
        Assert.True(edit.MeaningVerified);
        Assert.Null(edit.Examples);
    }

    [Theory]
    [InlineData("{}")]                                          // không gửi gì
    [InlineData("""{"level":"N4"}""")]                          // trường không sửa được
    [InlineData("""{"stroke_count":0}""")]
    [InlineData("""{"reading":""}""")]                          // từ phải có cách đọc
    [InlineData("""{"meanings_vi":[]}""")]
    [InlineData("""{"meanings_vi":["a","a"]}""")]
    [InlineData("""{"topic_id":3}""")]                          // mã là chuỗi số
    [InlineData("""{"examples":[{"sentence_ja":"猫です。","source":"TATOEBA"}]}""")]   // Tatoeba cần source_ref
    public void RejectsInvalidEdit(string json) =>
        Assert.Throws<InvalidDictionaryEditException>(() => Parse(json));

    [Fact]
    public void FindsFieldThatDoesNotBelongToKind()
    {
        Assert.Equal("onyomi", Parse("""{"onyomi":"ガク"}""").FieldNotAllowedFor("WORD"));
        Assert.Equal("examples", Parse("""{"examples":[]}""").FieldNotAllowedFor("KANJI"));
        Assert.Null(Parse("""{"meaning_en":"study"}""").FieldNotAllowedFor("KANJI"));
    }
}
