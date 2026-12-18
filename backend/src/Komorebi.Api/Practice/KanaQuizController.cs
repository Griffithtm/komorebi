using System.Security.Cryptography;
using System.Globalization;
using System.Text.Json;
using System.Text.Json.Serialization;
using Komorebi.Api.Accounts;
using Komorebi.Api.Common;
using Komorebi.Application.Practice;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Mvc;

namespace Komorebi.Api.Practice;

[ApiController]
[Authorize(Policy = AccountSession.LearnerPolicy)]
[Route("api/v1/study/kana-quiz")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class KanaQuizController(IServiceProvider services, IDataProtectionProvider protector) : ControllerBase
{
    private readonly ITimeLimitedDataProtector _tickets = protector.CreateProtector("Komorebi.KanaQuiz.v1")
        .ToTimeLimitedDataProtector();
    private IKanaQuizStore QuizStore => services.GetService<IKanaQuizStore>() ??
        throw new ApiFailureException(503, "DATABASE_UNAVAILABLE", "Dịch vụ dữ liệu tạm thời không khả dụng.");

    [HttpPost]
    public async Task<IActionResult> Start(QuizSettings settings, CancellationToken ct)
    {
        if (settings.Script is not ("HIRAGANA" or "KATAKANA") || settings.Mode is not ("READ" or "LISTEN") ||
            settings.Count is not (5 or 10 or 20))
            throw InvalidQuestion();

        var learner = AccountSession.UserId(User);
        var items = await QuizStore.GetItemsAsync(learner, settings.Script, ct);
        var target = Target(settings.ItemId);
        if (target is not null && !items.Any(item => item.Id == target)) throw InvalidQuestion();
        if (items.Count < settings.Count)
            throw new ApiFailureException(409, "KANA_QUIZ_DATA_MISSING", "Chưa đủ dữ liệu Kana cho bài quiz.");
        var listening = settings.Mode == "LISTEN";
        string Option(KanaQuizItem item) => listening ? item.Glyph : item.Romaji;

        var questions = items.OrderByDescending(item => item.Id == target).Take(settings.Count).Select(item =>
        {
            var distractors = items.Where(other => Option(other) != Option(item) &&
                    (!listening || other.Romaji != item.Romaji))
                .OrderByDescending(other => item.ConfusableGroup is not null && other.ConfusableGroup == item.ConfusableGroup)
                .ThenByDescending(other => other.Group == item.Group)
                .Select(Option).Distinct(StringComparer.Ordinal).Take(3).ToArray();
            if (distractors.Length < 3)
                throw new ApiFailureException(409, "KANA_QUIZ_DATA_MISSING", "Chưa đủ phương án cho một câu hỏi.");
            return Question(learner, item.Id, Option(item), distractors, listening ? null : item.Glyph,
                listening ? item.Glyph : null, "KANA");
        }).ToArray();
        return Ok(new { Questions = questions });
    }

    [HttpPost("answer")]
    public Task<IActionResult> Answer(QuizAnswer input, CancellationToken ct) => AnswerAsync(input, "KANA", ct);

    [HttpPost("/api/v1/study/vocabulary-quiz")]
    public async Task<IActionResult> StartVocabulary(VocabularySettings settings, CancellationToken ct)
    {
        if (settings.Level is not ("N5" or "N4") || settings.Mode is not
            ("KANJI_MEANING" or "WORD_READING" or "WORD_MEANING" or "MEANING_WORD" or "LISTEN_WORD") ||
            settings.Count is not (5 or 10 or 20))
            throw InvalidQuestion();

        var learner = AccountSession.UserId(User);
        var kind = settings.Mode == "KANJI_MEANING" ? "KANJI" : "WORD";
        var items = await QuizStore.GetVocabularyAsync(learner, kind, ct);
        var byLevel = items.Where(item => item.Level == settings.Level).ToArray();
        var target = Target(settings.ItemId);
        if (target is not null && !byLevel.Any(item => item.Id == target)) throw InvalidQuestion();
        var questions = new List<object>();
        foreach (var item in byLevel.OrderByDescending(item => item.Id == target))
        {
            var question = VocabularyQuestion(learner, settings.Mode, item, byLevel, items);
            if (item.Id == target && question is null)
                throw new ApiFailureException(409, "VOCABULARY_QUIZ_DATA_MISSING", "Mục cần ôn chưa có đủ dữ liệu cho kiểu câu này.");
            if (question is not null) questions.Add(question);
            if (questions.Count >= settings.Count)
                return Ok(new { Questions = questions });
        }
        throw new ApiFailureException(409, "VOCABULARY_QUIZ_DATA_MISSING", "Chưa đủ mục từ và phương án ở cấp này.");
    }

    [HttpPost("/api/v1/study/vocabulary-quiz/answer")]
    public Task<IActionResult> AnswerVocabulary(QuizAnswer input, CancellationToken ct) => AnswerAsync(input, "VOCABULARY", ct);

    private async Task<IActionResult> AnswerAsync(QuizAnswer input, string scope, CancellationToken ct)
    {
        if (input.Token is not { Length: > 0 and <= 2048 } || input.OptionIndex is < 0 or > 3)
            throw InvalidQuestion();

        QuizTicket? ticket;
        try
        {
            ticket = JsonSerializer.Deserialize<QuizTicket>(_tickets.Unprotect(input.Token));
        }
        catch (Exception e) when (e is CryptographicException or FormatException or JsonException)
        {
            throw InvalidQuestion();
        }
        var learner = AccountSession.UserId(User);
        if (ticket is null || ticket.Learner != learner || ticket.Scope != scope)
            throw InvalidQuestion();

        var grade = await QuizStore.RecordAsync(learner, ticket.Item, ticket.Attempt, input.OptionIndex == ticket.CorrectIndex, ct);
        if (grade is null)
            throw new ApiFailureException(409, "KANA_QUIZ_DATA_MISSING", "Không còn dữ liệu của câu hỏi này.");
        return Ok(new { grade.Passed, ticket.CorrectIndex, grade.XpAwarded });
    }

    private object? VocabularyQuestion(long learner, string mode, VocabularyQuizItem item,
        IReadOnlyList<VocabularyQuizItem> byLevel, IReadOnlyList<VocabularyQuizItem> all)
    {
        var compare = StringComparer.OrdinalIgnoreCase;
        string? prompt = item.Glyph;
        string? sound = null;
        string? correct;
        IEnumerable<string?> distractors;
        switch (mode)
        {
            case "WORD_READING":
                if (!item.Glyph.Any(c => c is >= '\u4e00' and <= '\u9fff' or '々')) return null;
                correct = item.Reading;
                var validReadings = all.Where(variant => variant.Glyph == item.Glyph)
                    .Select(variant => variant.Reading).ToHashSet(compare);
                distractors = byLevel.Select(variant => variant.Reading).Where(choice => !validReadings.Contains(choice));
                break;
            case "MEANING_WORD":
                prompt = item.Meanings.FirstOrDefault();
                correct = item.Glyph;
                if (prompt is null) return null;
                var equivalentWords = all.Where(variant => variant.Meanings.Contains(prompt, compare))
                    .Select(variant => variant.Glyph).ToHashSet(compare);
                distractors = byLevel.Select(variant => variant.Glyph).Where(glyph => !equivalentWords.Contains(glyph));
                break;
            case "LISTEN_WORD":
                sound = item.Reading;
                prompt = null;
                correct = item.Glyph;
                var homophones = all.Where(variant => compare.Equals(variant.Reading, item.Reading))
                    .Select(variant => variant.Glyph).ToHashSet(compare);
                distractors = byLevel.Select(variant => variant.Glyph).Where(glyph => !homophones.Contains(glyph));
                break;
            default:
                correct = item.Meanings.FirstOrDefault();
                if (mode == "WORD_MEANING") prompt += "（" + item.Reading + "）";
                var validMeanings = item.Meanings.ToHashSet(compare);
                distractors = byLevel.Select(variant => variant.Meanings.FirstOrDefault())
                    .Where(meaning => meaning is not null && !validMeanings.Contains(meaning));
                break;
        }
        if (correct is null) return null;
        var choices = distractors.OfType<string>().Where(choice => !compare.Equals(choice, correct))
            .Distinct(compare).Take(3).ToArray();
        return choices.Length == 3 ? Question(learner, item.Id, correct, choices, prompt,
            sound is null ? null : item.Glyph, "VOCABULARY", sound,
            mode == "LISTEN_WORD" ? item.AudioKey : null) : null;
    }

    private object Question(long learner, long itemId, string correct, IEnumerable<string> distractors,
        string? prompt, string? sound, string scope, string? audioReading = null, string? audioKey = null)
    {
        var options = distractors.Append(correct).ToArray();
        Random.Shared.Shuffle(options);
        var ticket = new QuizTicket(learner, itemId, Guid.NewGuid(), Array.IndexOf(options, correct), scope);
        var question = new
        {
            Token = _tickets.Protect(JsonSerializer.Serialize(ticket), TimeSpan.FromMinutes(20)),
            Prompt = prompt,
            AudioGlyph = sound,
            AudioReading = audioReading,
            Options = options,
        };
        return scope == "VOCABULARY" ? (object)new
        {
            question.Token, question.Prompt, question.AudioGlyph, question.AudioReading,
            AudioKey = audioKey, question.Options,
        } : question;
    }

    private static ApiFailureException InvalidQuestion() =>
        new(400, "INVALID_KANA_QUIZ", "Kiểm tra cài đặt quiz hoặc bắt đầu lại nếu mã câu hỏi đã hết hạn.");

    private static long? Target(string? id)
    {
        if (id is null) return null;
        if (id.StartsWith('0') || !long.TryParse(id, NumberStyles.None, CultureInfo.InvariantCulture, out var value) || value <= 0)
            throw InvalidQuestion();
        return value;
    }

    private sealed record QuizTicket(long Learner, long Item, Guid Attempt, int CorrectIndex, string Scope);
    public sealed record QuizSettings(string? Script, string? Mode, int Count, string? ItemId = null);
    public sealed record VocabularySettings(string? Level, string? Mode, int Count, string? ItemId = null);
    public sealed record QuizAnswer(string? Token, [property: JsonRequired] int OptionIndex);
}
