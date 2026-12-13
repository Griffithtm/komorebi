using System.Globalization;
using Komorebi.Api.Accounts;
using Failure = Komorebi.Api.Common.ApiFailureException;
using Komorebi.Application.Practice;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Komorebi.Api.Practice;

[ApiController]
[Authorize(Policy = AccountSession.LearnerPolicy)]
[Route("api/v1/study")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class StudyProgressController(IServiceProvider services) : ControllerBase
{
    private IStudyProgress ProgressStore => services.GetService<IStudyProgress>() ??
        throw new Failure(503, "DATABASE_UNAVAILABLE", "Dịch vụ dữ liệu tạm thời không khả dụng.");

    [HttpGet("progress")]
    public async Task<StudyProgress> Progress(CancellationToken ct) =>
        await ProgressStore.GetAsync(AccountSession.UserId(User), ct);

    [HttpGet("review")]
    public async Task<IActionResult> Review(CancellationToken ct) =>
        Ok(new { Items = await ProgressStore.ReviewAsync(AccountSession.UserId(User), ct) });

    [HttpGet("items/{itemId}/mastery")]
    public async Task<ItemMastery> Item(string itemId, CancellationToken ct)
    {
        if (itemId.StartsWith('0') || !long.TryParse(itemId, NumberStyles.None, CultureInfo.InvariantCulture, out var id) || id <= 0)
            throw new Failure(400, "INVALID_ITEM_ID", "Mã mục học không hợp lệ.");
        return await ProgressStore.ItemAsync(AccountSession.UserId(User), id, ct) ??
            throw new Failure(404, "STUDY_ITEM_NOT_FOUND", "Không tìm thấy mục theo dõi mức thuộc.");
    }
}
