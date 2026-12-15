namespace Komorebi.Application.Dictionary;

/// <summary>
/// Báo lỗi nội dung (FR-208, BR-21). Mỗi báo lỗi trỏ tới đúng một nội dung: kanji, từ, điểm ngữ pháp
/// (cùng bảng study_item, nên dùng itemId), một câu hỏi (questionId) hoặc một đề (examId).
/// </summary>
public interface IDictionaryReports
{
    Task<IReadOnlyList<DictionaryReport>> ListMineAsync(long reporterId, CancellationToken cancellationToken, string? status = null);
    // BR-21: chỉ người gửi được sửa mô tả khi còn OPEN.
    Task<DictionaryReport?> EditDescriptionAsync(long id, long reporterId, string description, CancellationToken cancellationToken);
    // BR-21: rút báo lỗi OPEN của chính mình, không tạo thông báo.
    Task<bool> WithdrawAsync(long id, long reporterId, CancellationToken cancellationToken);
    Task<DictionaryReport?> SubmitAsync(long reporterId, long? itemId, long? questionId, long? examId, string description,
        CancellationToken cancellationToken);
    /// <summary>Lọc báo lỗi (mặc định OPEN), chỉ gồm các loại nội dung người xử lý được phép xử lý (kinds).</summary>
    Task<IReadOnlyList<DictionaryReport>> ListForReviewAsync(IReadOnlyList<string> kinds, CancellationToken cancellationToken, DictionaryReportFilter? filter = null);
    Task<DictionaryReport?> GetForReviewAsync(long id, CancellationToken cancellationToken);
    Task<DictionaryReport?> HandleAsync(long id, IReadOnlyList<string> kinds, long staffId, string status, string note,
        string? correctedMeaning, CancellationToken cancellationToken);
}

/// <summary>ItemKind là KANJI, WORD, GRAMMAR, QUESTION hoặc EXAM; ItemId là mã của nội dung đó; ItemText là chữ để hiển thị.</summary>
public sealed record DictionaryReport(string Id, string ItemId, string ItemKind, string ItemText, string Description,
    string Status, DateTime CreatedAt, string? HandlerNote);

public sealed record DictionaryReportFilter(string? Kind = null, string Status = "OPEN", long? ItemId = null, long? QuestionId = null, long? ExamId = null);

public sealed class DictionaryReportAlreadyOpenException : Exception;

public sealed class DictionaryReportAlreadyHandledException : Exception;

public sealed class DictionaryReportMeaningConflictException : Exception;

/// <summary>Báo lỗi thuộc loại nội dung mà vai trò hiện tại không xử lý (R-06).</summary>
public sealed class DictionaryReportOtherRoleException : Exception;
