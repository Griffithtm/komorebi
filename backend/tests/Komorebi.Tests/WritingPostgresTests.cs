using Komorebi.Application.Practice;
using Komorebi.Domain.Practice;
using Komorebi.Infrastructure.Practice;
using Microsoft.Extensions.Configuration;
using Xunit;
using System.Diagnostics;
using System.Net;
using System.Net.Http.Json;
using System.Net.Sockets;
using System.Text;
using System.Text.Json;

namespace Komorebi.Tests;

public sealed class WritingPostgresTests(PracticeDatabase db) : IClassFixture<PracticeDatabase>
{
    [LocalPostgresFact]
    public Task HttpContractValidationAuthReplayAndServerResults() => HttpContract(true);
    [LocalPostgresFact]
    public Task HttpDefaultGateRejectsNewWrites() => HttpContract(false);

    private async Task HttpContract(bool approved)
    {
        using var listener = new TcpListener(IPAddress.Loopback, 0);
        listener.Start(); var port = ((IPEndPoint)listener.LocalEndpoint).Port; listener.Stop();
        var api = Path.Combine(db.RepositoryRoot, "backend/src/Komorebi.Api");
        var configuration = new DirectoryInfo(AppContext.BaseDirectory).Parent!.Name;
        var start = new ProcessStartInfo("dotnet") { WorkingDirectory = api, UseShellExecute = false,
            CreateNoWindow = true, RedirectStandardOutput = true, RedirectStandardError = true };
        start.ArgumentList.Add(Path.Combine(api, "bin", configuration, "net8.0", "Komorebi.Api.dll"));
        start.Environment["ConnectionStrings__Komorebi"] = db.ConnectionString;
        start.Environment["ASPNETCORE_ENVIRONMENT"] = "Development";
        start.Environment["ASPNETCORE_URLS"] = "http://127.0.0.1:" + port;
        start.Environment["Logging__LogLevel__Default"] = "Warning";
        // Matching approval is enabled only in this disposable fixture DB, never in app config.
        start.Environment["Writing__ApprovedGraderVersion"] = approved ? WritingGrader.Version : "";
        using var server = Process.Start(start)!;
        var stdout = server.StandardOutput.ReadToEndAsync(); var stderr = server.StandardError.ReadToEndAsync();
        using var client = new HttpClient(new HttpClientHandler { CookieContainer = new CookieContainer() }) { BaseAddress = new("http://127.0.0.1:" + port) };
        client.DefaultRequestHeaders.Add("X-Komorebi-Request", "1");
        try
        {
            var ready = false;
            for (var i = 0; i < 60 && !server.HasExited; i++)
            {
                try { ready = (await client.GetAsync("/api/v1/kana?script=HIRAGANA&group=BASIC")).IsSuccessStatusCode; }
                catch (HttpRequestException) { }
                if (ready) break;
                await Task.Delay(100);
            }
            Assert.True(ready, "Isolated writing HTTP server did not become ready.");
            var item = await db.Kana();
            var reference = await client.GetFromJsonAsync<WritingReference>("/api/v1/study/writing-reference?item_id=" + item,
                new JsonSerializerOptions { PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower });
            Assert.NotNull(reference);
            async Task Error(HttpResponseMessage response, HttpStatusCode status, string code)
            {
                Assert.Equal(status, response.StatusCode);
                var body = await response.Content.ReadFromJsonAsync<JsonElement>();
                Assert.Equal(code, body.GetProperty("error_code").GetString());
                Assert.False(string.IsNullOrEmpty(body.GetProperty("request_id").GetString()));
            }
            await Error(await client.GetAsync("/api/v1/study/writing-reference?item_id=01"), HttpStatusCode.BadRequest, "INVALID_WRITING_INPUT");
            await Error(await client.GetAsync($"/api/v1/study/writing-reference?item_id={item}&item_id={item}"), HttpStatusCode.BadRequest, "INVALID_WRITING_INPUT");
            var input = Input(reference);
            object Body(WritingInput value) => new { client_attempt_id = value.ClientAttemptId, item_id = value.ItemId.ToString(),
                activity = value.Activity, reference_version = value.ReferenceVersion, grader_version = value.GraderVersion,
                events = value.Events.Select(e => e.Type == "HINT" ? (object)new { type = "HINT" } : new { type = "STROKE", points = e.Points }).ToArray() };
            const string route = "/api/v1/study/writing-attempts";
            await Error(await client.PostAsJsonAsync(route, Body(input)), HttpStatusCode.Unauthorized, "AUTHENTICATION_REQUIRED");
            var email = Guid.NewGuid().ToString("N") + "@example.test"; var password = "Aa1!" + Guid.NewGuid().ToString("N");
            Assert.Equal(HttpStatusCode.Created, (await client.PostAsJsonAsync("/api/v1/auth/register", new { email, password, full_name = "Writing HTTP fixture" })).StatusCode);
            Assert.Equal(HttpStatusCode.OK, (await client.PostAsJsonAsync("/api/v1/auth/login", new { email, password })).StatusCode);
            var learner = (long)(await db.Scalar("SELECT user_id FROM user_account WHERE email=@email", ("email", email)))!;
            var json = JsonSerializer.Serialize(Body(input));
            foreach (var invalid in new[] { "{", "[]", json.Replace("\"activity\":\"RECALL\"", "\"activity\":\"QUIZ\""),
                json.Insert(1, "\"xp_awarded\":10,"), json.Replace("\"item_id\":\"" + item + "\"", "\"item_id\":1"),
                json.Replace("\"type\":\"STROKE\"", "\"type\":\"HINT\""),
                json.Replace("\"activity\":\"RECALL\"", "\"activity\":\"RECALL\",\"activity\":\"RECALL\"") })
                await Error(await client.PostAsync(route, new StringContent(invalid, Encoding.UTF8, "application/json")), HttpStatusCode.BadRequest, "INVALID_WRITING_INPUT");
            await Error(await client.PostAsync(route, new StringContent(new string(' ', 512 * 1024 + 1), Encoding.UTF8, "application/json")), HttpStatusCode.RequestEntityTooLarge, "WRITING_PAYLOAD_TOO_LARGE");
            var first = await client.PostAsJsonAsync(route, Body(input));
            if (!approved)
            {
                await Error(first, HttpStatusCode.ServiceUnavailable, "WRITING_REFERENCE_UNAVAILABLE");
                Assert.Equal(0L, await db.Scalar("SELECT count(*) FROM practice_attempt WHERE learner_id=@id", ("id", learner)));
                return;
            }
            Assert.Equal(HttpStatusCode.Created, first.StatusCode);
            var saved = await first.Content.ReadFromJsonAsync<JsonElement>();
            Assert.True(saved.GetProperty("is_passed").GetBoolean()); Assert.Equal(10, saved.GetProperty("xp_awarded").GetInt32());
            Assert.Equal(item.ToString(), saved.GetProperty("item_id").GetString());
            var retry = await client.PostAsJsonAsync(route, Body(input with { GraderVersion = "old" }));
            Assert.Equal(HttpStatusCode.OK, retry.StatusCode);
            Assert.Equal(saved.GetRawText(), (await retry.Content.ReadFromJsonAsync<JsonElement>()).GetRawText());
            await Error(await client.PostAsJsonAsync(route, Body(input with { Activity = "TRACE" })), HttpStatusCode.Conflict, "WRITING_ATTEMPT_REUSED");
            var extra = Input(reference) with { Events = [..input.Events, new("HINT")] };
            await Error(await client.PostAsJsonAsync(route, Body(extra)), HttpStatusCode.BadRequest, "INVALID_WRITING_INPUT");
            var progress = await client.GetFromJsonAsync<JsonElement>("/api/v1/study/progress");
            Assert.Equal(10, progress.GetProperty("total_xp").GetInt32());
            Assert.Equal(1, progress.GetProperty("passed_today").GetInt32());
            var mastery = await client.GetFromJsonAsync<JsonElement>($"/api/v1/study/items/{item}/mastery");
            Assert.Equal(1, mastery.GetProperty("mastery_level").GetInt32());
            var trace = await client.PostAsJsonAsync(route, Body(Input(reference, "TRACE")));
            Assert.Equal(HttpStatusCode.Created, trace.StatusCode);
            var traceResult = await trace.Content.ReadFromJsonAsync<JsonElement>();
            Assert.Equal(JsonValueKind.Null, traceResult.GetProperty("is_passed").ValueKind);
            Assert.Equal(2, traceResult.GetProperty("xp_awarded").GetInt32());
            var afterTrace = await client.GetFromJsonAsync<JsonElement>($"/api/v1/study/items/{item}/mastery");
            Assert.Equal(mastery.GetRawText(), afterTrace.GetRawText());
            var hinted = Input(reference) with { Events = [new("HINT"), ..input.Events] };
            var hintedResult = await client.PostAsJsonAsync(route, Body(hinted));
            Assert.Equal(HttpStatusCode.Created, hintedResult.StatusCode);
            var hintBody = await hintedResult.Content.ReadFromJsonAsync<JsonElement>();
            Assert.False(hintBody.GetProperty("is_passed").GetBoolean());
            Assert.True(hintBody.GetProperty("used_hint").GetBoolean());
            Assert.Equal(0, hintBody.GetProperty("xp_awarded").GetInt32());

            using var teacher = new HttpClient(new HttpClientHandler { CookieContainer = new CookieContainer() }) { BaseAddress = client.BaseAddress };
            teacher.DefaultRequestHeaders.Add("X-Komorebi-Request", "1");
            var teacherEmail = Guid.NewGuid().ToString("N") + "@example.test";
            var teacherPassword = "Aa1!" + Guid.NewGuid().ToString("N");
            Assert.Equal(HttpStatusCode.Created, (await teacher.PostAsJsonAsync("/api/v1/auth/register",
                new { email = teacherEmail, password = teacherPassword, full_name = "Isolated Writing Teacher fixture" })).StatusCode);
            var teacherId = (long)(await db.Scalar("SELECT user_id FROM user_account WHERE email=@email", ("email", teacherEmail)))!;
            var admin = await db.Learner();
            await db.Execute("""
                UPDATE user_account SET account_type='ADMIN',google_sub=NULL,
                password_hash=(SELECT password_hash FROM user_account WHERE user_id=@teacher) WHERE user_id=@admin;
                INSERT INTO teacher_application(applicant_id,status,experience,specialty,region,contact_channel,decided_by,decided_at)
                VALUES(@teacher,'APPROVED','Fixture','Fixture','Fixture','Fixture',@admin,now())
                """, ("admin", admin), ("teacher", teacherId));
            Assert.Equal(HttpStatusCode.OK, (await teacher.PostAsJsonAsync("/api/v1/auth/login",
                new { email = teacherEmail, password = teacherPassword })).StatusCode);
            Assert.Equal(0, (await teacher.GetFromJsonAsync<JsonElement>("/api/v1/study/progress")).GetProperty("total_xp").GetInt32());
            // Same client UUID is scoped to the session owner, not shared between accounts.
            var teacherSave = await teacher.PostAsJsonAsync(route, Body(input));
            Assert.Equal(HttpStatusCode.Created, teacherSave.StatusCode);
            var teacherBody = await teacherSave.Content.ReadFromJsonAsync<JsonElement>();
            Assert.NotEqual(saved.GetProperty("practice_attempt_id").GetString(), teacherBody.GetProperty("practice_attempt_id").GetString());
            Assert.Equal(10, (await teacher.GetFromJsonAsync<JsonElement>("/api/v1/study/progress")).GetProperty("total_xp").GetInt32());
            Assert.Equal(12, (await client.GetFromJsonAsync<JsonElement>("/api/v1/study/progress")).GetProperty("total_xp").GetInt32());
            await db.Execute("UPDATE user_account SET status='INACTIVE' WHERE user_id=@id", ("id", teacherId));
            await Error(await teacher.PostAsJsonAsync(route, Body(Input(reference))), HttpStatusCode.Unauthorized, "AUTHENTICATION_REQUIRED");
            Assert.Equal(1L, await db.Scalar("SELECT count(*) FROM practice_attempt WHERE learner_id=@id", ("id", teacherId)));
            client.DefaultRequestHeaders.Remove("X-Komorebi-Request");
            await Error(await client.PostAsJsonAsync(route, Body(Input(reference))), HttpStatusCode.BadRequest, "INVALID_REQUEST_ORIGIN");
            client.DefaultRequestHeaders.Add("X-Komorebi-Request", "1");
            Assert.Equal(HttpStatusCode.NoContent, (await client.PostAsync("/api/v1/auth/logout", null)).StatusCode);
            await Error(await client.PostAsJsonAsync(route, Body(Input(reference))), HttpStatusCode.Unauthorized, "AUTHENTICATION_REQUIRED");
            Assert.Equal(3L, await db.Scalar("SELECT count(*) FROM practice_attempt WHERE learner_id=@id", ("id", learner)));
        }
        finally
        {
            if (!server.HasExited) server.Kill(entireProcessTree: true);
            await server.WaitForExitAsync();
            await Task.WhenAll(stdout, stderr);
        }
    }
    private PostgresWritingStore Store(bool approved = true) => new(db.Source, new ConfigurationBuilder()
        .AddInMemoryCollection(new Dictionary<string, string?> { ["Writing:ApprovedGraderVersion"] = approved ? WritingGrader.Version : null }).Build());
    private static WritingInput Input(WritingReference r, string activity = "RECALL") => new(Guid.NewGuid(), long.Parse(r.ItemId), activity,
        r.ReferenceVersion, r.GraderVersion, r.Strokes.Select(s => new WritingEvent("STROKE", s.Points)).ToArray());
    [LocalPostgresFact]
    public async Task GateBlocksAllWritesAndReferenceIsReadOnly()
    {
        var learner = await db.Learner(); var item = await db.Kana();
        var store = Store(false); var reference = await store.ReferenceAsync(item, default);
        Assert.All(reference.Strokes, s => Assert.Equal(32, s.Points.Length));
        var error = await Assert.ThrowsAsync<WritingFailure>(() => store.SaveAsync(learner, Input(reference), default));
        Assert.Equal("WRITING_REFERENCE_UNAVAILABLE", error.Code);
        Assert.Equal(0L, await db.Scalar("SELECT count(*) FROM practice_attempt WHERE learner_id=@id", ("id", learner)));
        Assert.Equal(0L, await db.Scalar("SELECT count(*) FROM mastery WHERE learner_id=@id", ("id", learner)));
    }
    [LocalPostgresFact]
    public async Task TraceRecallRetryQuotaAndTwoLearnersUseRealTransactions()
    {
        var a = await db.Learner(); var b = await db.Learner(); var item = await db.Kana();
        var store = Store(); var r = await store.ReferenceAsync(item, default);
        var trace = await store.SaveAsync(a, Input(r, "TRACE"), default);
        Assert.Null(trace.Result.IsPassed); Assert.Equal(2, trace.Result.XpAwarded);
        Assert.Equal(0L, await db.Scalar("SELECT count(*) FROM mastery WHERE learner_id=@id", ("id", a)));
        var input = Input(r);
        var simultaneous = await Task.WhenAll(Enumerable.Range(0, 5).Select(_ => store.SaveAsync(a, input, default)));
        Assert.Single(simultaneous.Where(s => s.Created));
        Assert.Single(simultaneous.Select(s => s.Result.PracticeAttemptId).Distinct());
        Assert.All(simultaneous, s => Assert.Equal(10, s.Result.XpAwarded));
        // First-result authority precedes both version validation and the gate on retries.
        var retry = await Store(false).SaveAsync(a, input with { GraderVersion = "old", ReferenceVersion = "old" }, default);
        Assert.False(retry.Created); Assert.Equal(simultaneous[0].Result, retry.Result);
        var quota = await Task.WhenAll(Enumerable.Range(0, 5).Select(_ => store.SaveAsync(a, Input(r), default)));
        Assert.Equal(10, quota.Sum(s => s.Result.XpAwarded));
        Assert.Equal(1, (await new PostgresStudyProgress(db.Source).ItemAsync(a, item, default))!.MasteryLevel);
        Assert.Equal(10, (await store.SaveAsync(b, input, default)).Result.XpAwarded);
        var conflict = await Assert.ThrowsAsync<WritingFailure>(() => store.SaveAsync(a, input with { Activity = "TRACE" }, default));
        Assert.Equal("WRITING_ATTEMPT_REUSED", conflict.Code);
    }
    [LocalPostgresFact]
    public async Task HintsErrorsIncompleteAndChangedVersionsAreServerOwned()
    {
        var learner = await db.Learner(); var item = await db.Kana(); var store = Store();
        var r = await store.ReferenceAsync(item, default); var input = Input(r);
        var changed = await Assert.ThrowsAsync<WritingFailure>(() => store.SaveAsync(learner, input with { GraderVersion = "old" }, default));
        Assert.Equal("WRITING_REFERENCE_CHANGED", changed.Code);
        var wrong = new WritingEvent("STROKE", [[0, 0], [.001, .001]]);
        var hint = await store.SaveAsync(learner, input with { Events = [wrong, wrong, wrong, ..input.Events] }, default);
        Assert.False(hint.Result.IsPassed); Assert.True(hint.Result.UsedHint); Assert.Equal(3, hint.Result.StrokeErrorCount); Assert.Equal(0, hint.Result.XpAwarded);
        var partial = Input(r) with { Events = [wrong] };
        Assert.False((await store.SaveAsync(learner, partial, default)).Result.IsPassed);
        var incomplete = await Assert.ThrowsAsync<WritingFailure>(() => store.SaveAsync(learner, partial with { ClientAttemptId = Guid.NewGuid(), Activity = "TRACE" }, default));
        Assert.Equal("WRITING_TRACE_INCOMPLETE", incomplete.Code);
        var combo = await db.Kana(true);
        var unsupported = await Assert.ThrowsAsync<WritingFailure>(() => store.ReferenceAsync(combo, default));
        Assert.Equal("WRITING_ITEM_UNSUPPORTED", unsupported.Code);
        var missing = await Assert.ThrowsAsync<WritingFailure>(() => store.ReferenceAsync(long.MaxValue, default));
        Assert.Equal("WRITING_ITEM_NOT_FOUND", missing.Code);
    }

    [LocalPostgresFact]
    public async Task Writing_sets_count_only_passing_recalls_after_assignment_while_open()
    {
        var teacher = await db.Learner();
        var learner = await db.Learner();
        var store = Store();
        var first = await db.Kana();
        var second = (long)(await db.Scalar("SELECT item_id FROM study_item WHERE item_type='KANA' AND kana_group='BASIC' AND item_id<>@item ORDER BY item_id LIMIT 1", ("item", first)))!;
        var kanji = (long)(await db.Scalar("SELECT item_id FROM study_item WHERE item_type='KANJI' AND item_text='日'"))!;
        var a = await store.ReferenceAsync(first, default);
        var b = await store.ReferenceAsync(second, default);
        var c = await store.ReferenceAsync(kanji, default);
        var prior = Input(b);
        await store.SaveAsync(learner, prior, default);

        var classroom = (long)(await db.Scalar("""
            INSERT INTO classroom(teacher_id,class_name,join_code) VALUES(@teacher,'Writing integration','WR0502') RETURNING classroom_id
            """, ("teacher", teacher)))!;
        await db.Execute("INSERT INTO class_member(classroom_id,learner_id) VALUES(@class,@learner)",
            ("class", classroom), ("learner", learner));
        async Task<long> Assign(string type, params long[] items)
        {
            var id = (long)(await db.Scalar("""
                INSERT INTO assignment(classroom_id,assignment_type,title,due_at)
                VALUES(@class,@type,'Writing set',now()+interval '1 day') RETURNING assignment_id
                """, ("class", classroom), ("type", type)))!;
            await db.Execute("""
                INSERT INTO assignment_item(assignment_id,item_id) SELECT @id,unnest(@items);
                INSERT INTO submission(assignment_id,classroom_id,learner_id) VALUES(@id,@class,@learner)
                """, ("class", classroom), ("learner", learner), ("id", id), ("items", items));
            return id;
        }

        Task<object?> Status(long id) => db.Scalar(
            "SELECT status FROM submission WHERE assignment_id=@id AND learner_id=@learner", ("id", id), ("learner", learner));
        var kanaSet = await Assign("KANA_SET", first, second);
        var kanjiSet = await Assign("KANJI_SET", kanji);
        var closed = await Assign("KANJI_SET", kanji);
        await db.Execute("UPDATE assignment SET status='CLOSED',closed_at=now() WHERE assignment_id=@id", ("id", closed));
        await store.SaveAsync(teacher, Input(c), default);
        await store.SaveAsync(learner, Input(a, "TRACE"), default);
        Assert.Equal("NOT_STARTED", await Status(kanaSet));
        Assert.Equal("NOT_STARTED", await Status(kanjiSet));

        await store.SaveAsync(learner, Input(a), default);
        await store.SaveAsync(learner, prior, default);
        Assert.Equal("IN_PROGRESS", await Status(kanaSet));
        var failed = Input(b);
        await store.SaveAsync(learner, failed with { Events = [new("HINT"), ..failed.Events] }, default);
        Assert.Equal("IN_PROGRESS", await Status(kanaSet));
        await store.SaveAsync(learner, Input(b), default);
        Assert.Equal("SUBMITTED", await Status(kanaSet));

        await store.SaveAsync(learner, Input(c), default);
        Assert.Equal("SUBMITTED", await Status(kanjiSet));
        Assert.Equal("NOT_STARTED", await Status(closed));
    }
}
