using System.Globalization;
using System.Security.Claims;
using System.Text.Json.Serialization;
using Komorebi.Api.Common;
using Komorebi.Application.Classes;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;

namespace Komorebi.Api.Classes;

[ApiController]
[Route("api/v1/classes")]
public sealed class ClassesController(IClassroomStore classrooms, ILogger<ClassesController> logger) : ControllerBase
{
    [AllowAnonymous]
    [HttpGet("teachers")]
    [ProducesResponseType<PublicTeacherDirectory>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiError>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiError>(StatusCodes.Status503ServiceUnavailable)]
    public Task<IActionResult> Teachers(CancellationToken cancellationToken)
    {
        var region = ReadTeacherFilter("region", 100);
        var specialty = ReadTeacherFilter("specialty", 200);
        Response.Headers.CacheControl = "no-store";
        return WithStore(async () => Ok(new PublicTeacherDirectory(
            await classrooms.ListPublicTeachersAsync(region, specialty, cancellationToken))));
    }

    [Authorize(Policy = "TeacherAccess")]
    [HttpGet("teaching")]
    public Task<IActionResult> Teaching(CancellationToken cancellationToken) => Run(async account =>
        Ok(new { Items = (await classrooms.ListAsync(account, true, cancellationToken)).Select(ToResponse).ToArray() }));

    [Authorize(Policy = "LearnerAccess")]
    [HttpGet("my")]
    public Task<IActionResult> Mine(CancellationToken cancellationToken) => Run(async account =>
        Ok(new { Items = (await classrooms.ListAsync(account, false, cancellationToken)).Select(ToResponse).ToArray() }));

    [Authorize(Policy = "TeacherAccess")]
    [HttpPost]
    public Task<IActionResult> Create([FromBody] ClassroomDetails? request, CancellationToken cancellationToken) =>
        Run(async account =>
        {
            var (name, description) = ReadDetails(request);
            var item = await classrooms.CreateAsync(account, name, description, cancellationToken);
            return StatusCode(StatusCodes.Status201Created, ToResponse(item));
        });

    [Authorize(Policy = "TeacherAccess")]
    [HttpPatch("{id}")]
    public Task<IActionResult> Edit(string id, [FromBody] ClassroomDetails? request, CancellationToken cancellationToken) =>
        Run(async account =>
        {
            var (name, description) = ReadDetails(request);
            return Ok(ToResponse(await classrooms.ChangeAsync(account, ReadId(id), ClassroomChange.Details,
                name, description, cancellationToken)));
        });

    [Authorize(Policy = "TeacherAccess")]
    [HttpPost("{id}/join-code")]
    public Task<IActionResult> RotateCode(string id, CancellationToken cancellationToken) =>
        Change(id, ClassroomChange.RotateJoinCode, cancellationToken);

    [Authorize(Policy = "TeacherAccess")]
    [HttpPost("{id}/archive")]
    public Task<IActionResult> Archive(string id, CancellationToken cancellationToken) =>
        Change(id, ClassroomChange.Archive, cancellationToken);

    [Authorize(Policy = "TeacherAccess")]
    [HttpPost("{id}/restore")]
    public Task<IActionResult> Restore(string id, CancellationToken cancellationToken) =>
        Change(id, ClassroomChange.Restore, cancellationToken);

    [Authorize(Policy = "LearnerAccess")]
    [HttpPost("join")]
    public Task<IActionResult> Join([FromBody] JoinRequest? request, CancellationToken cancellationToken) =>
        Run(async account =>
        {
            var code = request?.JoinCode;
            if (code is not { Length: 6 } || code.Any(c => c is not (>= 'A' and <= 'Z' or >= '0' and <= '9')) ||
                request?.Consent != true)
                throw Invalid("Nhập mã lớp gồm 6 chữ in hoa hoặc chữ số và xác nhận đã đọc thông báo dữ liệu.");
            return Ok(ToResponse(await classrooms.JoinAsync(account, code, cancellationToken)));
        });

    [Authorize(Policy = "LearnerAccess")]
    [HttpDelete("{id}/membership")]
    public Task<IActionResult> Leave(string id, CancellationToken cancellationToken) => Run(async account =>
    {
        await classrooms.LeaveAsync(account, ReadId(id), cancellationToken);
        return NoContent();
    });

    [Authorize(Policy = "TeacherAccess")]
    [HttpGet("{id}/members")]
    public Task<IActionResult> Members(string id, CancellationToken cancellationToken) => Run(async account =>
    {
        Response.Headers.CacheControl = "no-store";
        var members = await classrooms.ListMembersAsync(account, ReadId(id), cancellationToken);
        return Ok(new { Items = members.Select(ToResponse).ToArray() });
    });

    [Authorize(Policy = "TeacherAccess")]
    [HttpDelete("{id}/members/{learnerId}")]
    public Task<IActionResult> RemoveMember(string id, string learnerId, CancellationToken cancellationToken) =>
        ChangeMember(id, learnerId, unblock: false, cancellationToken);

    [Authorize(Policy = "TeacherAccess")]
    [HttpPost("{id}/members/{learnerId}/unblock")]
    public Task<IActionResult> UnblockMember(string id, string learnerId, CancellationToken cancellationToken) =>
        ChangeMember(id, learnerId, unblock: true, cancellationToken);

    private Task<IActionResult> ChangeMember(string id, string learnerId, bool unblock,
        CancellationToken cancellationToken) => Run(async account =>
    {
        var result = await classrooms.ChangeMemberAsync(account, ReadId(id), ReadId(learnerId), unblock, cancellationToken);
        return Ok(new { Member = ToResponse(result.Member), result.MemberCount });
    });

    private Task<IActionResult> Change(string id, ClassroomChange change, CancellationToken cancellationToken) =>
        Run(async account => Ok(ToResponse(await classrooms.ChangeAsync(account, ReadId(id), change,
            null, null, cancellationToken))));

    private Task<IActionResult> Run(Func<long, Task<IActionResult>> action)
    {
        if (!long.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), NumberStyles.None,
                CultureInfo.InvariantCulture, out var account) || account <= 0)
            throw new ApiFailureException(401, "AUTH_REQUIRED", "Bạn cần đăng nhập để tiếp tục.");

        return WithStore(() => action(account));
    }

    private async Task<IActionResult> WithStore(Func<Task<IActionResult>> action)
    {
        try
        {
            return await action();
        }
        catch (ClassroomFailure error)
        {
            throw new ApiFailureException(error.Status, error.Code, error.Message);
        }
        catch (Exception error) when (error is NpgsqlException or TimeoutException)
        {
            // Do not expose SQL or connection information to callers.
            logger.LogWarning("Classroom data request failed: {ErrorType}", error.GetType().Name);
            throw new ApiFailureException(503, "CLASSES_UNAVAILABLE", "Dữ liệu lớp học tạm thời không khả dụng.");
        }
    }

    private string ReadTeacherFilter(string name, int maxLength)
    {
        if (!Request.Query.TryGetValue(name, out var values)) return "";
        if (values.Count != 1 || values[0] is not string value || value.Length > maxLength || value.Any(char.IsControl))
            throw new ApiFailureException(400, "INVALID_TEACHER_FILTER", "Bộ lọc danh bạ giáo viên không hợp lệ.");
        return value.Trim();
    }

    private static (string Name, string? Description) ReadDetails(ClassroomDetails? request)
    {
        var name = request?.Name?.Trim();
        var description = request?.Description?.Trim();
        if (string.IsNullOrEmpty(name) || name.Length > 100 || description?.Length > 500)
            throw Invalid("Tên lớp cần từ 1 đến 100 ký tự. Mô tả tối đa 500 ký tự.");
        return (name, string.IsNullOrEmpty(description) ? null : description);
    }

    private static long ReadId(string id) =>
        id.Length is >= 1 and <= 19 && id[0] != '0' &&
        long.TryParse(id, NumberStyles.None, CultureInfo.InvariantCulture, out var parsed) && parsed > 0
            ? parsed
            : throw Invalid("Mã định danh lớp không hợp lệ.");

    private static ClassroomFailure Invalid(string message) => new(400, "INVALID_CLASS_INPUT", message);

    private static ClassroomResponse ToResponse(Classroom classroom) =>
        new(classroom.Id.ToString(CultureInfo.InvariantCulture), classroom.Name, classroom.Description,
            classroom.Status, classroom.MemberCount, classroom.JoinCode);

    private static MemberResponse ToResponse(ClassroomMember member) =>
        new(member.LearnerId.ToString(CultureInfo.InvariantCulture), member.FullName, member.Status,
            member.IsBlocked, member.JoinedAt, member.LeftAt);

    public sealed record ClassroomDetails(string? Name, string? Description);
    public sealed record PublicTeacherDirectory(IReadOnlyList<PublicTeacher> Items);
    public sealed record JoinRequest(string? JoinCode, bool? Consent);
    public sealed record MemberResponse(string LearnerId, string FullName, string Status, bool IsBlocked,
        DateTime JoinedAt, DateTime? LeftAt);
    public sealed record ClassroomResponse(string Id, string Name, string? Description, string Status, int MemberCount,
        [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? JoinCode);
}
