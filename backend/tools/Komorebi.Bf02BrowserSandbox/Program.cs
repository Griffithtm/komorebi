using System.Diagnostics;
using System.Net;
using System.Net.Http.Json;
using System.Net.Sockets;
using System.Text.Json;
using Komorebi.Domain.Practice;
using Komorebi.Tests;
using Npgsql;

// Disposable test environment. Never select an existing application DB or claim content acceptance.
if (string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable("KOMOREBI_TEST_ADMIN")))
    throw new InvalidOperationException("Set KOMOREBI_TEST_ADMIN to a localhost PostgreSQL admin with CREATE DATABASE permission.");
var smoke = args.Contains("--smoke");
foreach (var port in smoke ? new[] { 5183 } : new[] { 5183, 5174 })
{
    using var probe = new TcpListener(IPAddress.Loopback, port);
    probe.Start(); probe.Stop();
}
var db = new PracticeDatabase();
Process? api = null, frontend = null;
using var shutdown = new CancellationTokenSource();
Console.CancelKeyPress += (_, e) => { e.Cancel = true; shutdown.Cancel(); };
try
{
    await db.InitializeAsync();
    var databaseName = new NpgsqlConnectionStringBuilder(db.ConnectionString).Database;
    if (databaseName is null || !databaseName.StartsWith("komorebi_bf02_test_", StringComparison.Ordinal))
        throw new InvalidOperationException("Refusing to enable test writes outside a generated fixture database.");
    var topic = (long)(await db.Scalar("INSERT INTO topic(topic_name,level_code,sort_order) VALUES('BF02 N4 FIXTURE ONLY','N4',1) RETURNING topic_id"))!;
    var resources = JsonSerializer.Deserialize<Dictionary<string, double[][][]>>(await File.ReadAllTextAsync(
        Path.Combine(db.RepositoryRoot, "backend/src/Komorebi.Infrastructure/Practice/writing-references.json")))!;
    const string n5 = "日月火水木金土人山川口目耳手足力大中小上";
    var available = resources.Keys.Order().Select(key => (char)Convert.ToInt32(Path.GetFileNameWithoutExtension(key), 16))
        .Where(glyph => glyph >= '\u4e00').ToArray();
    var spare = new Queue<char>(available.Where(glyph => !n5.Contains(glyph)));
    var actualN5 = new List<char>();
    foreach (var original in n5)
    {
        var glyph = resources.ContainsKey("kanjivg/" + ((int)original).ToString("x5") + ".svg") ? original : spare.Dequeue();
        var key = "kanjivg/" + ((int)glyph).ToString("x5") + ".svg";
        await db.Execute("UPDATE study_item SET item_text=@glyph,stroke_svg_key=@key,stroke_count=@count WHERE item_type='KANJI' AND item_text=@original",
            ("glyph", glyph.ToString()), ("key", key), ("count", (short)resources[key].Length), ("original", original.ToString()));
        actualN5.Add(glyph);
    }
    // Level and meanings are test fixtures; choose only glyphs with real bundled stroke resources.
    var n4 = string.Concat(available.Where(glyph => !actualN5.Contains(glyph)).Take(20));
    if (n4.Length != 20) throw new InvalidOperationException("Need twenty additional canonical Kanji references for the N4 test fixture.");
    for (var i = 0; i < n4.Length; i++)
    {
        var glyph = n4[i].ToString(); var key = "kanjivg/" + ((int)n4[i]).ToString("x5") + ".svg";
        if (!resources.TryGetValue(key, out var strokes)) throw new InvalidOperationException("Missing fixture reference " + key);
        var item = (long)(await db.Scalar("""
            INSERT INTO study_item(item_type,item_text,level_code,topic_id,stroke_count,stroke_svg_key,meaning_en)
            VALUES('KANJI',@glyph,'N4',@topic,@count,@key,'FIXTURE ONLY, not curriculum content') RETURNING item_id
            """, ("glyph", glyph), ("topic", topic), ("count", (short)strokes.Length), ("key", key)))!;
        await db.Execute("INSERT INTO item_meaning(item_id,sort_order,meaning_vi) VALUES(@id,1,@meaning)",
            ("id", item), ("meaning", "Nghĩa fixture N4 " + i));
        var word = (long)(await db.Scalar("""
            INSERT INTO study_item(item_type,item_text,level_code,topic_id,reading,meaning_en)
            VALUES('WORD',@text,'N4',@topic,@reading,'FIXTURE ONLY, not curriculum content') RETURNING item_id
            """, ("text", "検証" + i), ("topic", topic), ("reading", "けんしょう" + i)))!;
        await db.Execute("INSERT INTO item_meaning(item_id,sort_order,meaning_vi) VALUES(@id,1,@meaning)",
            ("id", word), ("meaning", "Từ fixture N4 " + i));
    }
    var apiDir = Path.Combine(db.RepositoryRoot, "backend/src/Komorebi.Api");
    var configuration = new DirectoryInfo(AppContext.BaseDirectory).Parent!.Name;
    var apiStart = new ProcessStartInfo("dotnet") { WorkingDirectory = apiDir, UseShellExecute = false, CreateNoWindow = true };
    apiStart.ArgumentList.Add(Path.Combine(apiDir, "bin", configuration, "net8.0", "Komorebi.Api.dll"));
    apiStart.Environment["ConnectionStrings__Komorebi"] = db.ConnectionString;
    apiStart.Environment["ASPNETCORE_ENVIRONMENT"] = "Development";
    apiStart.Environment["ASPNETCORE_URLS"] = "http://127.0.0.1:5183";
    apiStart.Environment["Writing__ApprovedGraderVersion"] = WritingGrader.Version;
    apiStart.Environment["Logging__LogLevel__Default"] = "Warning";
    api = Process.Start(apiStart)!;
    using var client = new HttpClient { BaseAddress = new Uri("http://127.0.0.1:5183") };
    client.DefaultRequestHeaders.Add("X-Komorebi-Request", "1");
    var ready = false;
    for (var i = 0; i < 100 && !api.HasExited; i++)
    {
        try { ready = (await client.GetAsync("/api/v1/kana?script=HIRAGANA&group=BASIC")).IsSuccessStatusCode; }
        catch (HttpRequestException) { }
        if (ready) break;
        await Task.Delay(100, shutdown.Token);
    }
    if (!ready) throw new InvalidOperationException("Sandbox API did not start.");
    var password = "Aa1!" + Guid.NewGuid().ToString("N");
    var emails = new[] { "learner-a-" + Guid.NewGuid().ToString("N") + "@example.test", "learner-b-" + Guid.NewGuid().ToString("N") + "@example.test" };
    var accounts = new List<long>();
    foreach (var email in emails)
    {
        var response = await client.PostAsJsonAsync("/api/v1/auth/register", new { email, password, full_name = "BF02 SANDBOX FIXTURE" });
        if (response.StatusCode != HttpStatusCode.Created) throw new InvalidOperationException("Sandbox registration failed.");
        var learner = (long)(await db.Scalar("SELECT user_id FROM user_account WHERE email=@email", ("email", email)))!;
        accounts.Add(learner);
        await db.Execute("UPDATE user_account SET current_level='N5' WHERE user_id=@id", ("id", learner));
    }
    var teacherAdmin = await db.Learner();
    await db.Execute("""
        UPDATE user_account SET account_type='ADMIN',google_sub=NULL,
            password_hash=(SELECT password_hash FROM user_account WHERE user_id=@teacher) WHERE user_id=@admin;
        INSERT INTO teacher_application(applicant_id,status,experience,specialty,region,contact_channel,decided_by,decided_at)
        VALUES(@teacher,'APPROVED','FIXTURE','FIXTURE','FIXTURE','FIXTURE',@admin,now())
        """, ("admin", teacherAdmin), ("teacher", accounts[1]));
    await db.Grammar(accounts[1]);
    var n4Grammar = await db.Grammar(accounts[1]);
    await db.Execute("UPDATE study_item SET level_code='N4' WHERE item_id=@id", ("id", n4Grammar.Item));
    foreach (var level in new[] { "N5", "N4" })
        foreach (var kind in new[] { "KANJI", "WORD" })
        {
            var page = await client.GetFromJsonAsync<JsonElement>($"/api/v1/dictionary/items?kind={kind}&level={level}&limit=100");
            if (page.GetProperty("items").GetArrayLength() < 20) throw new InvalidOperationException("Insufficient sandbox quiz fixtures.");
        }
    if (smoke)
    {
        if (!(await client.PostAsJsonAsync("/api/v1/auth/login", new { email = emails[0], password })).IsSuccessStatusCode)
            throw new InvalidOperationException("Sandbox login failed.");
        var refJson = await client.GetFromJsonAsync<JsonElement>("/api/v1/study/writing-reference?item_id=" + await db.Kana());
        var writing = await client.PostAsJsonAsync("/api/v1/study/writing-attempts", new {
            client_attempt_id = Guid.NewGuid(), item_id = refJson.GetProperty("item_id").GetString(), activity = "RECALL",
            reference_version = refJson.GetProperty("reference_version").GetString(), grader_version = refJson.GetProperty("grader_version").GetString(),
            events = refJson.GetProperty("strokes").EnumerateArray().Select(s => new { type = "STROKE", points = s.GetProperty("points").Clone() }).ToArray() });
        if (writing.StatusCode != HttpStatusCode.Created) throw new InvalidOperationException("Sandbox writing smoke failed.");
        Console.WriteLine("SMOKE PASS: isolated catalogue N5/N4, accounts, grammar setup and real HTTP Writing save. Fixture evidence only.");
    }
    else
    {
        var frontDir = Path.Combine(db.RepositoryRoot, "frontend");
        var start = new ProcessStartInfo("node") { WorkingDirectory = frontDir, UseShellExecute = false, CreateNoWindow = true };
        foreach (var arg in new[] { "node_modules/vite/bin/vite.js", "--host", "127.0.0.1", "--port", "5174", "--strictPort", "--bypass-lock" }) start.ArgumentList.Add(arg);
        start.Environment["KOMOREBI_API_PROXY_TARGET"] = "http://127.0.0.1:5183";
        frontend = Process.Start(start)!;
        using var browserCheck = new HttpClient { Timeout = TimeSpan.FromSeconds(2) };
        ready = false;
        for (var i = 0; i < 100 && !frontend.HasExited; i++)
        {
            try { ready = (await browserCheck.GetAsync("http://127.0.0.1:5174/guest/account/login")).IsSuccessStatusCode; }
            catch (HttpRequestException) { }
            if (ready) break;
            await Task.Delay(100, shutdown.Token);
        }
        if (!ready) throw new InvalidOperationException("Sandbox frontend did not start.");
        Console.WriteLine("\nISOLATED FIXTURE ENVIRONMENT — not real curriculum or quality acceptance.");
        Console.WriteLine("Open http://127.0.0.1:5174/guest/account/login");
        Console.WriteLine("Learner A: " + emails[0] + "\nTeacher B: " + emails[1] + "\nTemporary test password: " + password);
        Console.WriteLine("Writing save enabled ONLY in generated fixture DB. Original app ports5173/5182 unchanged.");
        Console.WriteLine("Grammar fixtures: choose option1 in each question. N4 and N5 vocabulary are clearly labelled placeholders.");
        Console.WriteLine("Press Enter or Ctrl+C to stop servers and delete this fixture database.");
        await Task.WhenAny(Task.Run(() => Console.ReadLine()), Task.Delay(Timeout.Infinite, shutdown.Token));
    }
}
catch (OperationCanceledException) when (shutdown.IsCancellationRequested) { }
finally
{
    foreach (var process in new[] { frontend, api })
        if (process is not null) { if (!process.HasExited) process.Kill(entireProcessTree: true); await process.WaitForExitAsync(); process.Dispose(); }
    await db.DisposeAsync();
    Console.WriteLine("Sandbox stopped and generated fixture database removed. Application data unchanged.");
}
