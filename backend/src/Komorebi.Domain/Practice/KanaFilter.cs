namespace Komorebi.Domain.Practice;

public sealed record KanaFilter
{
    public string Script { get; }
    public string Group { get; }

    private KanaFilter(string script, string group)
    {
        Script = script;
        Group = group;
    }

    public static KanaFilter? Create(string? script, string? group) =>
        script is ("HIRAGANA" or "KATAKANA") && group is ("BASIC" or "VOICED" or "COMBO")
            ? new KanaFilter(script, group)
            : null;
}
