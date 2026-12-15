using System.Reflection;
using Komorebi.Api.Common;
using Komorebi.Api.Dictionary;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc.Routing;
using Xunit;

namespace Komorebi.Tests.Dictionary;

// Kiểm quyền (R-17) và các ca dữ liệu sai của màn quản lý từ điển. Không cần CSDL:
// quyền là thuộc tính trên controller, còn kiểm dữ liệu chạy trước khi gọi tầng CSDL.
public sealed class DictionaryManageAccessTests
{
    [Fact]
    public void EveryManageEndpointNeedsAnActiveContentManagerSession()
    {
        var controller = typeof(DictionaryManageController);
        var rules = controller.GetCustomAttributes<AuthorizeAttribute>().ToList();
        var endpoints = controller.GetMethods().Where(method => method.GetCustomAttributes<HttpMethodAttribute>().Any()).ToList();

        Assert.Contains(rules, rule => rule.Policy == "ActiveAccount");   // AccountSession.ActivePolicy: thiếu phiên → 401
        Assert.Contains(rules, rule => rule.Roles == "CONTENT_MANAGER");               // sai vai trò → 403
        Assert.Equal(7, endpoints.Count);   // thêm endpoint thì đếm lại và thêm ca vào bằng chứng T005
        Assert.All(endpoints, endpoint => Assert.Null(endpoint.GetCustomAttribute<AllowAnonymousAttribute>()));
    }

    // Controller không có tầng CSDL (null): các ca này phải bị chặn trước khi chạm tới nó.
    private static readonly DictionaryManageController Controller = new(null!, null!, null!, null!);

    public static TheoryData<string, Func<Task>> InvalidRequests => new()
    {
        { "INVALID_DICTIONARY_EDIT", () => Controller.CreateTopic(new CreateTopicRequest("   ", "N5"), default) },
        { "INVALID_DICTIONARY_EDIT", () => Controller.CreateTopic(new CreateTopicRequest(new string('a', 101), "N5"), default) },
        { "INVALID_DICTIONARY_EDIT", () => Controller.CreateTopic(new CreateTopicRequest("Gia đình", "N3"), default) },
        { "INVALID_DICTIONARY_EDIT", () => Controller.CreateTopic(null, default) },
        { "INVALID_DICTIONARY_EDIT", () => Controller.ReorderTopics(new ReorderTopicsRequest("N5", []), default) },
        { "INVALID_DICTIONARY_EDIT", () => Controller.AssignTopic("1", new AssignTopicRequest(["5", "5"]), default) },
        { "INVALID_DICTIONARY_EDIT", () => Controller.AssignTopic("1", new AssignTopicRequest(["05"]), default) },
        { "INVALID_DICTIONARY_EDIT", () => Controller.AssignTopic("1",
            new AssignTopicRequest(Enumerable.Range(1, 201).Select(id => id.ToString()).ToList()), default) },
        { "TOPIC_NOT_FOUND", () => Controller.RenameTopic("abc", new RenameTopicRequest("x"), default) },
        { "DICTIONARY_ITEM_NOT_FOUND", () => Controller.Changes("0", default) },
    };

    [Theory]
    [MemberData(nameof(InvalidRequests))]
    public async Task RejectsInvalidRequestBeforeTouchingDatabase(string errorCode, Func<Task> call) =>
        Assert.Equal(errorCode, (await Assert.ThrowsAsync<ApiFailureException>(call)).ErrorCode);
}
