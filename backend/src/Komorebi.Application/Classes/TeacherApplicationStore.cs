namespace Komorebi.Application.Classes;

public sealed record TeacherApplicationDetails(string Experience, string? Certificate, string Specialty, string Region,
    string ContactChannel, bool IsExperiencePublic, bool IsCertificatePublic, bool IsContactPublic);

public sealed record PendingTeacherApplication(string Id, string FullName, DateTime SubmittedAt);

public sealed record ManagedTeacher(string Id, string FullName, string Status, string Region, string Specialty,
    DateTime DecidedAt, string? DecisionReason);

public sealed record TeacherApplication(string Id, string FullName, string Status, DateTime SubmittedAt,
    DateTime? DecidedAt, string? DecisionReason, string? PreviousRejectionReason, string Experience, string? Certificate,
    string Specialty, string Region, string ContactChannel, bool IsExperiencePublic, bool IsCertificatePublic,
    bool IsContactPublic);

public sealed record TeacherApplicationList(IReadOnlyList<TeacherApplication> Items, int PendingCount);

public interface ITeacherApplicationStore
{
    Task<TeacherApplication?> FindOwnAsync(long learnerId, CancellationToken cancellationToken);
    Task<TeacherApplication> SubmitAsync(long learnerId, TeacherApplicationDetails input, CancellationToken cancellationToken);
    Task<TeacherApplication> WithdrawAsync(long learnerId, long applicationId, CancellationToken cancellationToken);
    Task<IReadOnlyList<PendingTeacherApplication>> ListPendingAsync(CancellationToken cancellationToken);
    Task<TeacherApplicationList> ListForAdminAsync(string? status, string? query, CancellationToken cancellationToken);
    Task<TeacherApplication?> FindForReviewAsync(long applicationId, CancellationToken cancellationToken);
    Task<TeacherApplication> DecideAsync(long adminId, long applicationId, bool approve, string? reason,
        CancellationToken cancellationToken);
    Task<IReadOnlyList<ManagedTeacher>> ListTeachersAsync(CancellationToken cancellationToken);
    Task<TeacherApplication> ChangeTeacherStatusAsync(long adminId, long applicationId, bool suspend, string? reason,
        CancellationToken cancellationToken);
}
