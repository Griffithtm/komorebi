using System.Text;

namespace Komorebi.Domain.Dictionary;

public static class KanaSearch
{
    private static readonly Dictionary<string, string> Syllables = BuildSyllables();

    public static string? Hiragana(string query)
    {
        var normalized = query.Normalize(NormalizationForm.FormKC);
        if (normalized.All(letter => letter is >= 'ぁ' and <= 'ゖ' or >= 'ァ' and <= 'ヶ' or 'ー'))
            return ConvertScript(normalized, 'ァ', 'ヶ', -0x60);
        normalized = normalized.ToLowerInvariant().Replace('’', '\'').Replace("ā", "aa").Replace("ī", "ii")
            .Replace("ū", "uu").Replace("ē", "ee").Replace("ō", "ou");
        if (normalized.Length == 0 || normalized.Any(letter => letter is not (>= 'a' and <= 'z' or '\'' or '-')))
            return null;

        var result = new StringBuilder();
        for (var index = 0; index < normalized.Length;)
        {
            var head = normalized[index];
            var next = index + 1 < normalized.Length ? normalized[index + 1] : '\0';
            if (head == 'n' && (next == '\0' || !"aeiouy".Contains(next)))
            {
                result.Append('ん');
                index += next == '\'' ? 2 : 1;
                continue;
            }
            if ((head == next && !"aeioun'-".Contains(head)) || (head == 't' && next == 'c'))
            {
                result.Append('っ');
                index++;
                continue;
            }

            var size = Math.Min(3, normalized.Length - index);
            for (; size > 0; size--)
            {
                if (!Syllables.TryGetValue(normalized.Substring(index, size), out var kana)) continue;
                result.Append(kana);
                break;
            }
            if (size == 0) return null;
            index += size;
        }
        return result.ToString();
    }

    public static string Katakana(string hiragana) => ConvertScript(hiragana, 'ぁ', 'ゖ', 0x60);

    private static string ConvertScript(string text, char from, char to, int shift) =>
        string.Concat(text.Select(letter => letter >= from && letter <= to ? (char)(letter + shift) : letter));

    private static Dictionary<string, string> BuildSyllables()
    {
        var kana = new Dictionary<string, string> { ["-"] = "ー" };
        AddRow("a i u e o", "あいうえお");
        AddRow("ka ki ku ke ko", "かきくけこ");
        AddRow("sa shi su se so", "さしすせそ");
        AddRow("ta chi tsu te to", "たちつてと");
        AddRow("na ni nu ne no", "なにぬねの");
        AddRow("ha hi fu he ho", "はひふへほ");
        AddRow("ma mi mu me mo", "まみむめも");
        AddRow("ya yu yo", "やゆよ");
        AddRow("ra ri ru re ro", "らりるれろ");
        AddRow("wa wo", "わを");
        AddRow("ga gi gu ge go", "がぎぐげご");
        AddRow("za ji zu ze zo", "ざじずぜぞ");
        AddRow("da di du de do", "だぢづでど");
        AddRow("ba bi bu be bo", "ばびぶべぼ");
        AddRow("pa pi pu pe po", "ぱぴぷぺぽ");
        foreach (var (prefix, syllable) in new[] { ("ky", "き"), ("sh", "し"), ("ch", "ち"), ("ny", "に"),
                     ("hy", "ひ"), ("my", "み"), ("ry", "り"), ("gy", "ぎ"), ("j", "じ"), ("by", "び"), ("py", "ぴ") })
        {
            kana[prefix + "a"] = syllable + "ゃ";
            kana[prefix + "u"] = syllable + "ゅ";
            kana[prefix + "o"] = syllable + "ょ";
        }
        kana["fa"] = "ふぁ";
        kana["fi"] = "ふぃ";
        kana["fe"] = "ふぇ";
        kana["fo"] = "ふぉ";
        kana["she"] = "しぇ";
        kana["che"] = "ちぇ";
        kana["je"] = "じぇ";
        kana["si"] = "し";
        kana["ti"] = "ち";
        kana["tu"] = "つ";
        kana["hu"] = "ふ";
        kana["zi"] = "じ";
        return kana;

        void AddRow(string romaji, string letters)
        {
            foreach (var (key, letter) in romaji.Split(' ').Zip(letters)) kana[key] = letter.ToString();
        }
    }
}
