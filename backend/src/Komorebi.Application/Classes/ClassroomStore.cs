namespace Komorebi.Application.Classes;

public sealed record Classroom(long Id, string Name, string? Description, string Status, int MemberCount, string? JoinCode);

public sealed record ClassroomMember(long LearnerId, string FullName, string Status, bool IsBlocked,
    DateTime JoinedAt, DateTime? LeftAt);
public sealed record ClassroomMemberChange(ClassroomMember Member, int MemberCount);

public sealed record PublicTeacher(string FullName, string Region, string Specialty, string? Experience,
    string? Certificate, string? ContactChannel);

public enum ClassroomChange { Details, RotateJoinCode, Archive, Restore }

public sealed class ClassroomFailure(int status, string code, string message) : Exception(message)
{
    public int Status { get; } = status;
    public string Code { get; } = code;
}

public interface IClassroomStore
{
    Task<IReadOnlyList<PublicTeacher>> ListPublicTeachersAsync(string region, string specialty,
        CancellationToken cancellationToken);
    Task<IReadOnlyList<Classroom>> ListAsync(long accountId, bool teaching, CancellationToken cancellationToken);
    Task<Classroom> CreateAsync(long teacherId, string name, string? description, CancellationToken cancellationToken);
    Task<Classroom> ChangeAsync(long teacherId, long classroomId, ClassroomChange change,
        string? name, string? description, CancellationToken cancellationToken);
    Task<Classroom> JoinAsync(long learnerId, string joinCode, CancellationToken cancellationToken);
    Task LeaveAsync(long learnerId, long classroomId, CancellationToken cancellationToken);
    Task<IReadOnlyList<ClassroomMember>> ListMembersAsync(long teacherId, long classroomId,
        CancellationToken cancellationToken);
    Task<ClassroomMemberChange> ChangeMemberAsync(long teacherId, long classroomId, long learnerId,
        bool unblock, CancellationToken cancellationToken);
}
