namespace Komorebi.Application.Dictionary;

public interface IDictionaryReports
{
    Task<IReadOnlyList<DictionaryReport>> ListMineAsync(long reporterId, CancellationToken cancellationToken);
    Task<DictionaryReport?> SubmitAsync(long reporterId, long itemId, string description, CancellationToken cancellationToken);
    Task<IReadOnlyList<DictionaryReport>> ListOpenAsync(CancellationToken cancellationToken);
    Task<DictionaryReport?> GetForReviewAsync(long id, CancellationToken cancellationToken);
    Task<DictionaryReport?> HandleAsync(long id, long staffId, string status, string note, string? correctedMeaning,
        CancellationToken cancellationToken);
}

public sealed record DictionaryReport(string Id, string ItemId, string ItemKind, string ItemText, string Description,
    string Status, DateTime CreatedAt, string? HandlerNote);

public sealed class DictionaryReportAlreadyOpenException : Exception;

public sealed class DictionaryReportAlreadyHandledException : Exception;

public sealed class DictionaryReportMeaningConflictException : Exception;
