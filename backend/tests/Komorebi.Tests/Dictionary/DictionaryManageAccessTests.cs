using System.Reflection;
using Komorebi.Api.Common;
using Komorebi.Api.Dictionary;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Http;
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
        Assert.Equal(19, endpoints.Count);
        Assert.Contains(endpoints, endpoint => endpoint.Name == nameof(DictionaryManageController.ImportHistory));
        Assert.Contains(endpoints, endpoint => endpoint.Name == nameof(DictionaryManageController.ImportChanges));
        Assert.Contains(endpoints, endpoint => endpoint.Name == nameof(DictionaryManageController.Export));
        Assert.Contains(endpoints, endpoint => endpoint.Name == nameof(DictionaryManageController.CreateItem));
        Assert.Contains(endpoints, endpoint => endpoint.Name == nameof(DictionaryManageController.VerifyItems));
        foreach (var name in new[] { nameof(DictionaryManageController.CreateItem), nameof(DictionaryManageController.VerifyItems), nameof(DictionaryManageController.Revert), nameof(DictionaryManageController.DeleteTopic) })
        {
            var responses = controller.GetMethod(name)!.GetCustomAttributes<ProducesResponseTypeAttribute>().Select(response => response.StatusCode);
            Assert.Contains(401, responses);
            Assert.Contains(403, responses);
            Assert.Contains(409, responses);
        }
        Assert.Contains(endpoints, endpoint => endpoint.Name == nameof(DictionaryManageController.Revert));
        Assert.All(endpoints, endpoint => Assert.Null(endpoint.GetCustomAttribute<AllowAnonymousAttribute>()));
        foreach (var name in new[] { nameof(DictionaryManageController.Dashboard), nameof(DictionaryManageController.MyChanges), nameof(DictionaryManageController.TakenDown), nameof(DictionaryManageController.ImportHistory), nameof(DictionaryManageController.ImportChanges), nameof(DictionaryManageController.Export), nameof(DictionaryManageController.TopicStats), nameof(DictionaryManageController.RemoveTopicItem), nameof(DictionaryManageController.DeleteTopic) })
        {
            var responses = controller.GetMethod(name)!.GetCustomAttributes<ProducesResponseTypeAttribute>().Select(response => response.StatusCode);
            Assert.Contains(401, responses);
            Assert.Contains(403, responses);
        }
    }

    // BR-20: giá trị rỗng hoặc lặp trên URL phải bị chặn trước tầng CSDL.
    [Theory]
    [InlineData("?source=")]
    [InlineData("?field=")]
    [InlineData("?source=IMPORT&source=MANUAL")]
    [InlineData("?field=LEVEL&field=TOPIC")]
    public async Task RejectsEmptyOrRepeatedHistoryFilters(string query)
    {
        var controller = new DictionaryManageController(null!, null!, null!, null!) {
            ControllerContext = new ControllerContext { HttpContext = new DefaultHttpContext() }
        };
        controller.Request.QueryString = new QueryString(query);
        var failure = await Assert.ThrowsAsync<ApiFailureException>(() => controller.Changes("1", default));
        Assert.Equal((400, "INVALID_DICTIONARY_EDIT"), (failure.Status, failure.ErrorCode));
    }

    // Controller không có tầng CSDL (null): các ca này phải bị chặn trước khi chạm tới nó.
    private static readonly DictionaryManageController Controller = new(null!, null!, null!, null!) { ControllerContext = new ControllerContext { HttpContext = new DefaultHttpContext() } };

    public static TheoryData<string, Func<Task>> InvalidRequests => new()
    {
        { "INVALID_DICTIONARY_EDIT", () => Controller.TopicStats("N3", default) },
        { "TOPIC_NOT_FOUND", () => Controller.DeleteTopic("0", default) },
        { "DICTIONARY_ITEM_NOT_FOUND", () => Controller.RemoveTopicItem("1", "0", default) },
        { "INVALID_DICTIONARY_EDIT", () => Controller.Changes("1", default, source: "BAD") },
        { "INVALID_DICTIONARY_EDIT", () => Controller.Changes("1", default, source: "") },
        { "INVALID_DICTIONARY_EDIT", () => Controller.Changes("1", default, field: "BAD") },
        { "INVALID_DICTIONARY_EDIT", () => Controller.Changes("1", default, field: "") },
        { "DICTIONARY_ITEM_NOT_FOUND", () => Controller.Revert("1", "0", default) },
        { "DICTIONARY_ITEM_NOT_FOUND", () => Controller.Revert("0", "1", default) },
        { "INVALID_DICTIONARY_EDIT", () => Controller.VerifyItems(null, default) },
        { "INVALID_DICTIONARY_EDIT", () => Controller.VerifyItems(new VerifyItemsRequest([]), default) },
        { "INVALID_DICTIONARY_EDIT", () => Controller.VerifyItems(new VerifyItemsRequest(Enumerable.Range(1, 101).Select(id => (string?)id.ToString()).ToArray()), default) },
        { "INVALID_DICTIONARY_EDIT", () => Controller.VerifyItems(new VerifyItemsRequest(["1", "1"]), default) },
        { "INVALID_DICTIONARY_EDIT", () => Controller.VerifyItems(new VerifyItemsRequest(["0"]), default) },
        { "INVALID_DICTIONARY_EDIT", () => Controller.ImportChanges(null, default) },
        { "INVALID_DICTIONARY_EDIT", () => Controller.Export("N3", null, default) },
        { "INVALID_DICTIONARY_EDIT", () => Controller.CreateTopic(new CreateTopicRequest("   ", "N5"), default) },
        { "INVALID_DICTIONARY_EDIT", () => Controller.CreateTopic(new CreateTopicRequest("123", "N5"), default) },
        { "INVALID_DICTIONARY_EDIT", () => Controller.RenameTopic("1", new RenameTopicRequest("???"), default) },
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
