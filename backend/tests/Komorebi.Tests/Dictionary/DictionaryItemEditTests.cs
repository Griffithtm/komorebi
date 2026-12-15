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
    [InlineData("""{"level":"N3"}""")]                          // cấp ngoài phạm vi
    [InlineData("""{"stroke_count":0}""")]
    [InlineData("""{"reading":""}""")]                          // từ phải có cách đọc
    [InlineData("""{"meanings_vi":[]}""")]
    [InlineData("""{"meanings_vi":["a","a"]}""")]
    [InlineData("""{"topic_id":3}""")]                          // mã là chuỗi số
    [InlineData("""{"examples":[{"sentence_ja":"猫です。","source":"TATOEBA"}]}""")]   // Tatoeba cần source_ref
    public void RejectsInvalidEdit(string json) =>
        Assert.Throws<InvalidDictionaryEditException>(() => Parse(json));

    // BR-19: đổi cấp chỉ nhận N5/N4 và ánh xạ về cột level_code.
    [Theory]
    [InlineData("N5")]
    [InlineData("N4")]
    public void ReadsNewLevel(string level)
    {
        Assert.Equal(level, Parse("{\"level\":\"" + level + "\"}").Columns["level_code"]);
    }

    [Theory]
    [InlineData("null")]
    [InlineData("{}")]
    [InlineData("{\"kind\":\"KANJI\",\"text\":\"学\",\"level\":\"N5\",\"meaning_vi\":\"học\"}")]
    [InlineData("{\"kind\":\"WORD\",\"text\":\"学校\",\"level\":\"N5\",\"meaning_vi\":\"trường\"}")]
    [InlineData("{\"kind\":\"WORD\",\"text\":\"学校\",\"level\":\"N5\",\"reading\":\"がっこう\",\"meaning_vi\":\" ; \"}")]
    public void NewItemRequiresImportFields(string json) =>
        Assert.Throws<InvalidDictionaryEditException>(() => DictionaryImportFile.ParseNewItem(JsonDocument.Parse(json).RootElement));

    [Fact]
    public void FindsFieldThatDoesNotBelongToKind()
    {
        Assert.Equal("onyomi", Parse("""{"onyomi":"ガク"}""").FieldNotAllowedFor("WORD"));
        Assert.Equal("examples", Parse("""{"examples":[]}""").FieldNotAllowedFor("KANJI"));
        Assert.Null(Parse("""{"meaning_en":"study"}""").FieldNotAllowedFor("KANJI"));
    }
}
