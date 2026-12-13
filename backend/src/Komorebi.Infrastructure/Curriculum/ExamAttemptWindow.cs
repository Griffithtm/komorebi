namespace Komorebi.Infrastructure.Curriculum;

internal sealed record ExamAttemptWindow(
    long Id, long ExamId, string Mode, string Status, DateTime StartedAt,
    DateTime? Part1, DateTime? Part2, short VocabularyMinutes, short GrammarMinutes, short ListeningMinutes)
{
    public static readonly string[] Sections = ["VOCABULARY", "GRAMMAR_READING", "LISTENING"];

    public int NextPart => Part1 is null ? 0 : Part2 is null ? 1 : 2;

    public string? ActiveSection => Status != "IN_PROGRESS" ? null : Mode == "PRACTICE" ? "PRACTICE" : Sections[NextPart];

    public DateTime? Deadline => Mode != "MOCK" || Status != "IN_PROGRESS" ? null : NextPart switch
    {
        0 => StartedAt.AddMinutes(VocabularyMinutes),
        1 => Part1!.Value.AddMinutes(GrammarMinutes),
        _ => Part2!.Value.AddMinutes(ListeningMinutes),
    };

    public ExamAttemptWindow EndPart(DateTime time) => Mode == "PRACTICE" || NextPart == 2
        ? this with { Status = "SUBMITTED" }
        : NextPart == 0 ? this with { Part1 = time } : this with { Part2 = time };
}
