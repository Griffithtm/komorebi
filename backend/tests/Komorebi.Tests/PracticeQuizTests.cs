using System.Security.Claims;
using System.Text.Json;
using Komorebi.Api.Common;
using Komorebi.Api.Practice;
using Komorebi.Application.Practice;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace Komorebi.Tests;

public class PracticeQuizTests
{
    private readonly EphemeralDataProtectionProvider protection = new();
    private readonly QuizStore store = new();
    private static readonly JsonSerializerOptions Json = new() { PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower };

    private KanaQuizController Controller(long learner = 1) => new(
        new ServiceCollection().AddSingleton<IKanaQuizStore>(store).BuildServiceProvider(), protection)
    {
        ControllerContext = new ControllerContext { HttpContext = new DefaultHttpContext {
            User = new ClaimsPrincipal(new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, learner.ToString())], "test")) } },
    };

    private static JsonElement Body(IActionResult result) => JsonSerializer.SerializeToElement(Assert.IsType<OkObjectResult>(result).Value, Json);
    private JsonElement Ticket(JsonElement question) => JsonSerializer.Deserialize<JsonElement>(protection.CreateProtector("Komorebi.KanaQuiz.v1")
        .ToTimeLimitedDataProtector().Unprotect(question.GetProperty("token").GetString()!));

    [Theory]
    [InlineData("READ", 5)] [InlineData("READ", 10)] [InlineData("READ", 20)]
    [InlineData("LISTEN", 5)] [InlineData("LISTEN", 10)] [InlineData("LISTEN", 20)]
    public async Task KanaCountAndTargetAndFourDistinctOptions(string mode, int count)
    {
        var questions = Body(await Controller().Start(new("KATAKANA", mode, count, "20"), default)).GetProperty("questions");
        Assert.Equal(count, questions.GetArrayLength());
        Assert.Equal(20, Ticket(questions[0]).GetProperty("Item").GetInt64());
        foreach (var question in questions.EnumerateArray())
        {
            var options = question.GetProperty("options").EnumerateArray().Select(o => o.GetString()).ToArray();
            Assert.Equal(4, options.Length);
            Assert.Equal(4, options.Distinct().Count());
            Assert.InRange(Ticket(question).GetProperty("CorrectIndex").GetInt32(), 0, 3);
            Assert.Equal(mode == "LISTEN", question.GetProperty("prompt").ValueKind == JsonValueKind.Null);
        }
    }

    [Theory]
    [InlineData("KANJI_MEANING")] [InlineData("WORD_READING")] [InlineData("WORD_MEANING")]
    [InlineData("MEANING_WORD")] [InlineData("LISTEN_WORD")]
    public async Task VocabularyModesHaveUnambiguousOptionsAndTargetFirst(string mode)
    {
        foreach (var count in new[] { 5, 10, 20 })
        {
            var questions = Body(await Controller().StartVocabulary(new("N5", mode, count, "20"), default)).GetProperty("questions");
            Assert.Equal(count, questions.GetArrayLength());
            Assert.Equal(20, Ticket(questions[0]).GetProperty("Item").GetInt64());
            var options = questions[0].GetProperty("options").EnumerateArray().Select(o => o.GetString()).ToArray();
            Assert.Equal(4, options.Distinct().Count());
            if (mode == "WORD_READING") Assert.DoesNotContain("alternate-reading", options);
            if (mode is "KANJI_MEANING" or "WORD_MEANING") Assert.DoesNotContain("alternate-meaning", options);
        }
    }

    [Theory]
    [InlineData("0")] [InlineData("01")] [InlineData("-1")] [InlineData("not-id")]
    [InlineData("999999999999999999999999")] [InlineData("999")]
    public async Task InvalidOrOutOfScopeTargetIsRejected(string target)
    {
        var error = await Assert.ThrowsAsync<ApiFailureException>(() => Controller().Start(new("HIRAGANA", "READ", 5, target), default));
        Assert.Equal(400, error.Status);
    }

    [Fact]
    public async Task TicketsCannotBeAnsweredByAnotherLearnerOrQuizScope()
    {
        var question = Body(await Controller().Start(new("HIRAGANA", "READ", 5), default)).GetProperty("questions")[0];
        var answer = new KanaQuizController.QuizAnswer(question.GetProperty("token").GetString(), 0);
        await Assert.ThrowsAsync<ApiFailureException>(() => Controller(2).Answer(answer, default));
        await Assert.ThrowsAsync<ApiFailureException>(() => Controller().AnswerVocabulary(answer, default));
        Assert.Equal(0, store.Records);
    }

    [Fact]
    public async Task AnswerUsesTicketItemAndAttemptAndServerResult()
    {
        var question = Body(await Controller().StartVocabulary(new("N5", "WORD_READING", 5, "20"), default)).GetProperty("questions")[0];
        var ticket = Ticket(question);
        var response = Body(await Controller().AnswerVocabulary(new(question.GetProperty("token").GetString(), ticket.GetProperty("CorrectIndex").GetInt32()), default));
        Assert.Equal(20, store.LastItem);
        Assert.True(response.GetProperty("passed").GetBoolean());
        Assert.NotEqual(Guid.Empty, store.LastAttempt);
    }

    [Fact]
    public async Task MissingDataAndWrongModeNeverProducePartialQuiz()
    {
        store.Small = true;
        Assert.Equal(409, (await Assert.ThrowsAsync<ApiFailureException>(() => Controller().Start(new("HIRAGANA", "READ", 20), default))).Status);
        Assert.Equal(400, (await Assert.ThrowsAsync<ApiFailureException>(() => Controller().StartVocabulary(new("N5", "READ", 5), default))).Status);
    }

    [Fact]
    public async Task ForgedExpiredTicketsAndInvalidOptionsNeverRecordAttempts()
    {
        var expired = protection.CreateProtector("Komorebi.KanaQuiz.v1").ToTimeLimitedDataProtector().Protect(
            JsonSerializer.Serialize(new { Learner = 1L, Item = 1L, Attempt = Guid.NewGuid(), CorrectIndex = 0, Scope = "KANA" }),
            DateTimeOffset.UtcNow.AddMinutes(-1));
        foreach (var input in new[] { new KanaQuizController.QuizAnswer("forged", 0),
            new KanaQuizController.QuizAnswer(expired, 0), new KanaQuizController.QuizAnswer(expired, 4) })
            Assert.Equal(400, (await Assert.ThrowsAsync<ApiFailureException>(() => Controller().Answer(input, default))).Status);
        Assert.Equal(0, store.Records);
    }

    [Fact]
    public void ReviewCursorIsStrictAndScopedWithoutLosingBigintPrecision()
    {
        var position = new ReviewPosition(7, new DateOnly(2026, 12, 15), 9007199254740993);
        Assert.Equal(position, ReviewPosition.Decode(position.Encode(), 7));
        Assert.Null(ReviewPosition.Decode(position.Encode(), 8));
        foreach (var cursor in new[] { "", "bad", "!!!", new string('a', 257), position.Encode() + "=" })
            Assert.Null(ReviewPosition.Decode(cursor, 7));
    }

    [Theory]
    [InlineData("LISTEN_WORD", "20", "word-20.mp3")]
    [InlineData("LISTEN_WORD", "21", null)]
    [InlineData("WORD_READING", "20", null)]
    [InlineData("WORD_MEANING", "20", null)]
    [InlineData("MEANING_WORD", "20", null)]
    [InlineData("KANJI_MEANING", "20", null)]
    public async Task VocabularyAudioUsesTheQuestionItemKeyOnlyForListening(string mode, string target, string? expected)
    {
        var question = Body(await Controller().StartVocabulary(new("N5", mode, 5, target), default))
            .GetProperty("questions")[0];
        Assert.Equal(long.Parse(target), Ticket(question).GetProperty("Item").GetInt64());
        Assert.Equal(expected, question.GetProperty("audio_key").GetString());
        var kana = Body(await Controller().Start(new("HIRAGANA", "LISTEN", 5), default)).GetProperty("questions")[0];
        Assert.False(kana.TryGetProperty("audio_key", out _));
        Assert.Equal(0, store.Records);
    }

    private sealed class QuizStore : IKanaQuizStore
    {
        public bool Small;
        public int Records;
        public long LastItem;
        public Guid LastAttempt;
        public Task<IReadOnlyList<KanaQuizItem>> GetItemsAsync(long learner, string script, CancellationToken ct) =>
            Task.FromResult<IReadOnlyList<KanaQuizItem>>(Enumerable.Range(1, Small ? 2 : 25)
                .Select(i => new KanaQuizItem(i, "字" + i, "romaji" + i, "BASIC", i < 3 ? "confusable" : null)).ToArray());
        public Task<IReadOnlyList<VocabularyQuizItem>> GetVocabularyAsync(long learner, string kind, CancellationToken ct) =>
            Task.FromResult<IReadOnlyList<VocabularyQuizItem>>(Enumerable.Range(1, 25)
                .Select(i => new VocabularyQuizItem(i, "字" + i, "N5", "reading" + i, ["meaning" + i, "alternate-meaning"],
                    i == 21 ? null : $"word-{i}.mp3"))
                .Append(new VocabularyQuizItem(100, "字20", "N4", "alternate-reading", ["meaning20"]))
                .Append(new VocabularyQuizItem(101, "他", "N5", "alternate-reading", ["alternate-meaning"]))
                .ToArray());
        public Task<KanaQuizGrade?> RecordAsync(long learner, long item, Guid attempt, bool passed, CancellationToken ct)
        {
            Records++; LastItem = item; LastAttempt = attempt;
            return Task.FromResult<KanaQuizGrade?>(new(passed, (short)(passed ? 10 : 0)));
        }
    }
}
