using System.Reflection;
using Komorebi.Api.Common;
using Komorebi.Api.Dictionary;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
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
        Assert.Equal(12, endpoints.Count);
        Assert.Contains(endpoints, endpoint => endpoint.Name == nameof(DictionaryManageController.ImportHistory));
        Assert.Contains(endpoints, endpoint => endpoint.Name == nameof(DictionaryManageController.ImportChanges));
        Assert.Contains(endpoints, endpoint => endpoint.Name == nameof(DictionaryManageController.Export));
        Assert.Contains(endpoints, endpoint => endpoint.Name == nameof(DictionaryManageController.CreateItem));
        Assert.Contains(endpoints, endpoint => endpoint.Name == nameof(DictionaryManageController.VerifyItems));
        foreach (var name in new[] { nameof(DictionaryManageController.CreateItem), nameof(DictionaryManageController.VerifyItems) })
        {
            var responses = controller.GetMethod(name)!.GetCustomAttributes<ProducesResponseTypeAttribute>().Select(response => response.StatusCode);
            Assert.Contains(401, responses);
            Assert.Contains(403, responses);
            Assert.Contains(409, responses);
        }
        Assert.All(endpoints, endpoint => Assert.Null(endpoint.GetCustomAttribute<AllowAnonymousAttribute>()));
        foreach (var name in new[] { nameof(DictionaryManageController.ImportHistory), nameof(DictionaryManageController.ImportChanges), nameof(DictionaryManageController.Export) })
        {
            var responses = controller.GetMethod(name)!.GetCustomAttributes<ProducesResponseTypeAttribute>().Select(response => response.StatusCode);
            Assert.Contains(401, responses);
            Assert.Contains(403, responses);
        }
    }

    // Controller không có tầng CSDL (null): các ca này phải bị chặn trước khi chạm tới nó.
    private static readonly DictionaryManageController Controller = new(null!, null!, null!, null!);

    public static TheoryData<string, Func<Task>> InvalidRequests => new()
    {
        { "INVALID_DICTIONARY_EDIT", () => Controller.VerifyItems(null, default) },
        { "INVALID_DICTIONARY_EDIT", () => Controller.VerifyItems(new VerifyItemsRequest([]), default) },
        { "INVALID_DICTIONARY_EDIT", () => Controller.VerifyItems(new VerifyItemsRequest(Enumerable.Range(1, 101).Select(id => (string?)id.ToString()).ToArray()), default) },
        { "INVALID_DICTIONARY_EDIT", () => Controller.VerifyItems(new VerifyItemsRequest(["1", "1"]), default) },
        { "INVALID_DICTIONARY_EDIT", () => Controller.VerifyItems(new VerifyItemsRequest(["0"]), default) },
        { "INVALID_DICTIONARY_EDIT", () => Controller.ImportChanges(null, default) },
        { "INVALID_DICTIONARY_EDIT", () => Controller.Export("N3", null, default) },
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
    public async Task RejectsInvalidRequestBeforeTouchingDatabase(string errorCode, Func<Task> call)
    {
        var failure = await Assert.ThrowsAsync<ApiFailureException>(call);
        Assert.Equal(errorCode, failure.ErrorCode);
        Assert.Equal(errorCode == "INVALID_DICTIONARY_EDIT" ? 400 : 404, failure.Status);
    }
}
