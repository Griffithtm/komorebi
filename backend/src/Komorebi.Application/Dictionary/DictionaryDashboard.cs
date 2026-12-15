namespace Komorebi.Application.Dictionary;

public sealed record DictionaryDashboard(IReadOnlyList<DictionaryDashboardLevel> Levels,
    IReadOnlyList<DictionaryDashboardReport> Reports, IReadOnlyList<DictionaryDashboardQuestion> Questions);
public sealed record DictionaryDashboardLevel(string Level, int UnverifiedCount, int WithoutTopicCount);
public sealed record DictionaryDashboardReport(string Kind, int OpenCount);
public sealed record DictionaryDashboardQuestion(string Level, string Section, int ItemCount);
public sealed record DictionaryRecentChange(string Id, string ItemId, string ItemText, string FieldName,
    string? OldValue, string? NewValue, string Source, DateTime ChangedAt);
public sealed record DictionaryTakenDown(string Id, string Message, DateTime CreatedAt);
