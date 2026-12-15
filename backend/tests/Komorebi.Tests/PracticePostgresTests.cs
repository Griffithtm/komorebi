using Komorebi.Application.Curriculum;
using Komorebi.Application.Practice;
using Komorebi.Infrastructure.Curriculum;
using Komorebi.Infrastructure.Practice;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;
using System.Diagnostics;
using System.Net;
using System.Net.Http.Json;
using System.Net.Sockets;
using System.Text.Json;
using Xunit;

namespace Komorebi.Tests;

public sealed class LocalPostgresFactAttribute : FactAttribute
{
    public LocalPostgresFactAttribute()
    {
        if (string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable("KOMOREBI_TEST_ADMIN")))
            Skip = "Set KOMOREBI_TEST_ADMIN to a localhost PostgreSQL connection with CREATE DATABASE permission.";
    }
}

// Every run creates its own DB from canonical migrations; never seeds or resets the user's database.
public sealed class PracticeDatabase : IAsyncLifetime
{
    private readonly string databaseName = "komorebi_bf02_test_" + Guid.NewGuid().ToString("N");
    private string? adminConnection;
    private bool created;
    public NpgsqlDataSource Source { get; private set; } = null!;
    public string ConnectionString { get; private set; } = "";
    public ServiceProvider Services { get; private set; } = null!;
    public DateOnly Today { get; private set; }
    public string RepositoryRoot { get; private set; } = "";

    public async Task InitializeAsync()
    {
        var configured = Environment.GetEnvironmentVariable("KOMOREBI_TEST_ADMIN");
        if (string.IsNullOrWhiteSpace(configured)) return;
        var builder = new NpgsqlConnectionStringBuilder(configured) { Pooling = false };
        if (builder.Host is not ("localhost" or "127.0.0.1" or "::1"))
            throw new InvalidOperationException("Integration tests only allow localhost PostgreSQL.");
        adminConnection = builder.ConnectionString;
        try
        {
            await using (var admin = new NpgsqlConnection(adminConnection))
            {
                await admin.OpenAsync();
                await using var create = new NpgsqlCommand($"CREATE DATABASE \"{databaseName}\"", admin);
                await create.ExecuteNonQueryAsync();
                created = true;
            }
            builder.Database = databaseName;
            ConnectionString = builder.ConnectionString;
            Source = NpgsqlDataSource.Create(ConnectionString);
            var root = new DirectoryInfo(AppContext.BaseDirectory);
            while (root is not null && !Directory.Exists(Path.Combine(root.FullName, "db", "migration"))) root = root.Parent;
            if (root is null) throw new DirectoryNotFoundException("Canonical migration folder not found.");
            RepositoryRoot = root.FullName;
            foreach (var path in Directory.GetFiles(Path.Combine(root.FullName, "db", "migration"), "V*.sql").Order())
                await Execute(await File.ReadAllTextAsync(path));
            var topic = (long)(await Scalar("INSERT INTO topic(topic_name,level_code,sort_order) VALUES('BF02 integration fixture','N5',1) RETURNING topic_id"))!;
            var glyphs = "日月火水木金土人山川口目耳手足力大中小上";
            for (var i = 0; i < glyphs.Length; i++)
            {
                var glyph = glyphs[i].ToString();
                var item = (long)(await Scalar("""
                    INSERT INTO study_item(item_type,item_text,level_code,topic_id,stroke_count,stroke_svg_key,meaning_en)
                    VALUES('KANJI',@glyph,'N5',@topic,1,@stroke,'Integration fixture only') RETURNING item_id
                    """, ("glyph", glyph), ("topic", topic), ("stroke", "kanjivg/" + ((int)glyphs[i]).ToString("x5") + ".svg")))!;
                await Execute("INSERT INTO item_meaning(item_id,sort_order,meaning_vi) VALUES(@item,1,@meaning)",
                    ("item", item), ("meaning", "Nghĩa fixture " + i));
                var word = (long)(await Scalar("""
                    INSERT INTO study_item(item_type,item_text,level_code,topic_id,reading,meaning_en)
                    VALUES('WORD',@glyph,'N5',@topic,@reading,'Integration fixture only') RETURNING item_id
                    """, ("glyph", "試験" + i), ("topic", topic), ("reading", "しけん" + i)))!;
                await Execute("INSERT INTO item_meaning(item_id,sort_order,meaning_vi) VALUES(@item,1,@meaning)",
                    ("item", word), ("meaning", "Từ fixture " + i));
            }
            Services = new ServiceCollection().AddCurriculum(ConnectionString).BuildServiceProvider();
            Today = DateOnly.FromDateTime((DateTime)(await Scalar("SELECT public.vn_date(now())"))!);
        }
        catch { await DisposeAsync(); throw; }
    }

    public async Task Execute(string sql, params (string Name, object Value)[] parameters)
    {
        await using var connection = await Source.OpenConnectionAsync();
        await using var command = new NpgsqlCommand(sql, connection);
        foreach (var (name, value) in parameters) command.Parameters.AddWithValue(name, value);
        await command.ExecuteNonQueryAsync();
    }
    public async Task<object?> Scalar(string sql, params (string Name, object Value)[] parameters)
    {
        await using var connection = await Source.OpenConnectionAsync();
        await using var command = new NpgsqlCommand(sql, connection);
        foreach (var (name, value) in parameters) command.Parameters.AddWithValue(name, value);
        return await command.ExecuteScalarAsync();
    }
    public async Task<long> Learner() => (long)(await Scalar("""
        INSERT INTO user_account(email,full_name,google_sub,current_level)
        VALUES (@email,'BF02 test learner',@sub,'INTRO') RETURNING user_id
        """, ("email", Guid.NewGuid().ToString("N") + "@example.test"), ("sub", Guid.NewGuid().ToString())))!;
    public async Task<long> Kana(bool combo = false) => (long)(await Scalar(
        "SELECT item_id FROM study_item WHERE item_type='KANA' AND (kana_group='COMBO')=@combo ORDER BY item_id LIMIT 1", ("combo", combo)))!;

    public async Task<(long Item, long Version)> Grammar(long creator)
    {
        var item = (long)(await Scalar("""
            INSERT INTO study_item(item_type,item_text,level_code,point_code,lesson_no)
            SELECT 'GRAMMAR','～は～です','N5',@code,(count(*)+1)::smallint FROM study_item WHERE item_type='GRAMMAR'
            RETURNING item_id
            """, ("code", Guid.NewGuid().ToString("N")[..20])))!;
        var version = (long)(await Scalar("""
            INSERT INTO grammar_version(item_id,version_no,status,structure,explanation,source,created_by,published_at)
            VALUES(@item,1,'PUBLISHED','A は B です','Integration fixture only','SELF',@creator,now()) RETURNING grammar_version_id
            """, ("item", item), ("creator", creator)))!;
        await Execute("""
            INSERT INTO example_sentence(grammar_version_id,sort_order,sentence_ja,meaning_vi,source)
            VALUES(@version,1,'{私|わたし}は{学生|がくせい}です。','Tôi là học sinh.','SELF');
            INSERT INTO question(grammar_version_id,sort_order,question_type,prompt,created_by)
            SELECT @version,n,CASE WHEN n=1 THEN 'SINGLE_CHOICE' ELSE 'STAR_ORDER' END,'Integration fixture question',@creator FROM generate_series(1,2) n;
            INSERT INTO question_option(question_id,option_no,content,is_correct)
            SELECT question_id,n,'Option '||n,n=1 FROM question CROSS JOIN generate_series(1,4) n WHERE grammar_version_id=@version
            """, ("version", version), ("creator", creator));
        return (item, version);
    }

    public async Task DisposeAsync()
    {
        if (Services is not null) await Services.DisposeAsync();
        if (Source is not null) await Source.DisposeAsync();
        if (!created || adminConnection is null) return;
        if (!databaseName.StartsWith("komorebi_bf02_test_", StringComparison.Ordinal) || databaseName.Length != 51)
            throw new InvalidOperationException("Unsafe test database cleanup target.");
        await using var admin = new NpgsqlConnection(adminConnection);
        await admin.OpenAsync();
        await using var drop = new NpgsqlCommand($"DROP DATABASE \"{databaseName}\" WITH (FORCE)", admin);
        await drop.ExecuteNonQueryAsync();
        created = false;
    }
}

public sealed class PracticePostgresTests(PracticeDatabase db) : IClassFixture<PracticeDatabase>
{
    private PostgresKanaQuizStore Quiz => new(db.Source);
    private PostgresStudyProgress Progress => new(db.Source);

    [LocalPostgresFact]
    public async Task RealHttpTwoLearnersQuizReviewAndAuthorization()
    {
        using var listener = new TcpListener(IPAddress.Loopback, 0);
        listener.Start(); var port = ((IPEndPoint)listener.LocalEndpoint).Port; listener.Stop();
        var apiDirectory = Path.Combine(db.RepositoryRoot, "backend", "src", "Komorebi.Api");
        var configuration = new DirectoryInfo(AppContext.BaseDirectory).Parent!.Name;
        var start = new ProcessStartInfo("dotnet") { WorkingDirectory = apiDirectory,
            UseShellExecute = false, CreateNoWindow = true, RedirectStandardOutput = true, RedirectStandardError = true };
        start.ArgumentList.Add(Path.Combine(apiDirectory, "bin", configuration, "net8.0", "Komorebi.Api.dll"));
        start.Environment["ConnectionStrings__Komorebi"] = db.ConnectionString;
        start.Environment["ASPNETCORE_ENVIRONMENT"] = "Development";
        start.Environment["ASPNETCORE_URLS"] = "http://127.0.0.1:" + port;
        start.Environment["Logging__LogLevel__Default"] = "Warning";
        using var server = Process.Start(start)!;
        var stdout = server.StandardOutput.ReadToEndAsync(); var stderr = server.StandardError.ReadToEndAsync();
        using var a = new HttpClient(new HttpClientHandler { CookieContainer = new CookieContainer() }) { BaseAddress = new Uri("http://127.0.0.1:" + port) };
        using var b = new HttpClient(new HttpClientHandler { CookieContainer = new CookieContainer() }) { BaseAddress = a.BaseAddress };
        a.DefaultRequestHeaders.Add("X-Komorebi-Request", "1"); b.DefaultRequestHeaders.Add("X-Komorebi-Request", "1");
        try
        {
            var ready = false;
            for (var i = 0; i < 60 && !server.HasExited; i++)
            {
                try { ready = (await a.GetAsync("/api/v1/kana?script=HIRAGANA&group=BASIC")).IsSuccessStatusCode; }
                catch (HttpRequestException) { }
                if (ready) break;
                await Task.Delay(100);
            }
            Assert.True(ready, "Isolated HTTP server did not become ready.");
            var anonymous = await a.GetAsync("/api/v1/study/progress");
            Assert.Equal(HttpStatusCode.Unauthorized, anonymous.StatusCode);
            var anonymousError = await anonymous.Content.ReadFromJsonAsync<JsonElement>();
            Assert.True(anonymousError.TryGetProperty("error_code", out _));
            Assert.True(anonymousError.TryGetProperty("request_id", out _));
            async Task<long> Register(HttpClient client)
            {
                var email = Guid.NewGuid().ToString("N") + "@example.test";
                var password = "Aa1!" + Guid.NewGuid().ToString("N");
                Assert.Equal(HttpStatusCode.Created, (await client.PostAsJsonAsync("/api/v1/auth/register", new { email, password, full_name = "BF02 isolated HTTP test" })).StatusCode);
                Assert.Equal(HttpStatusCode.OK, (await client.PostAsJsonAsync("/api/v1/auth/login", new { email, password })).StatusCode);
                return (long)(await db.Scalar("SELECT user_id FROM user_account WHERE email=@email", ("email", email)))!;
            }
            var learnerA = await Register(a); var learnerB = await Register(b);
            var admin = await db.Learner();
            await db.Execute("""
                UPDATE user_account SET account_type='ADMIN',google_sub=NULL,
                password_hash=(SELECT password_hash FROM user_account WHERE user_id=@a) WHERE user_id=@admin;
                INSERT INTO teacher_application(applicant_id,status,experience,specialty,region,contact_channel,decided_by,decided_at)
                VALUES(@b,'APPROVED','Fixture','Fixture','Fixture','Fixture',@admin,now());
                UPDATE user_account SET current_level='N5' WHERE user_id=@a
                """, ("a", learnerA), ("b", learnerB), ("admin", admin));
            // Teacher inherits Learner access through the same real cookie/session pipeline.
            Assert.Equal(HttpStatusCode.OK, (await b.GetAsync("/api/v1/study/progress")).StatusCode);
            var target = (long)(await db.Scalar("SELECT item_id FROM study_item WHERE script='KATAKANA' AND kana_group='BASIC' ORDER BY item_id LIMIT 1"))!;
            var started = await a.PostAsJsonAsync("/api/v1/study/kana-quiz", new { script = "KATAKANA", mode = "READ", count = 5, item_id = target.ToString() });
            Assert.Equal(HttpStatusCode.OK, started.StatusCode);
            var question = (await started.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("questions")[0];
            var glyph = question.GetProperty("prompt").GetString();
            Assert.Equal(target, await db.Scalar("SELECT item_id FROM study_item WHERE item_text=@glyph", ("glyph", glyph!)));
            var correct = (string)(await db.Scalar("SELECT romaji FROM study_item WHERE item_id=@item", ("item", target)))!;
            var option = Array.FindIndex(question.GetProperty("options").EnumerateArray().Select(x => x.GetString()).ToArray(), x => x == correct);
            var token = question.GetProperty("token").GetString();
            Assert.Equal(HttpStatusCode.BadRequest, (await b.PostAsJsonAsync("/api/v1/study/kana-quiz/answer", new { token, option_index = option })).StatusCode);
            var first = await a.PostAsJsonAsync("/api/v1/study/kana-quiz/answer", new { token, option_index = option });
            Assert.True((await first.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("passed").GetBoolean());
            var retry = await a.PostAsJsonAsync("/api/v1/study/kana-quiz/answer", new { token, option_index = (option + 1) % 4 });
            Assert.True((await retry.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("passed").GetBoolean());
            Assert.Equal(10, (await a.GetFromJsonAsync<JsonElement>("/api/v1/study/progress")).GetProperty("total_xp").GetInt32());
            Assert.Equal(0, (await b.GetFromJsonAsync<JsonElement>("/api/v1/study/progress")).GetProperty("total_xp").GetInt32());
            foreach (var mode in new[] { "KANJI_MEANING", "WORD_READING", "WORD_MEANING", "MEANING_WORD", "LISTEN_WORD" })
                foreach (var count in new[] { 5, 10, 20 })
                {
                    var response = await a.PostAsJsonAsync("/api/v1/study/vocabulary-quiz", new { level = "N5", mode, count });
                    Assert.Equal(HttpStatusCode.OK, response.StatusCode);
                    Assert.Equal(count, (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("questions").GetArrayLength());
                }
            var (grammar, _) = await db.Grammar(learnerA);
            var classroom = (long)(await db.Scalar("""
                INSERT INTO classroom(teacher_id,class_name,join_code) VALUES(@teacher,'BF02 fixture class','BF0201') RETURNING classroom_id
                """, ("teacher", learnerB)))!;
            var assignment = (long)(await db.Scalar("""
                INSERT INTO assignment(classroom_id,assignment_type,title,due_at,assigned_at)
                VALUES(@class,'GRAMMAR_SET','BF02 fixture assignment',now()+interval '1 day',now()-interval '1 minute') RETURNING assignment_id
                """, ("class", classroom)))!;
            await db.Execute("""
                INSERT INTO class_member(classroom_id,learner_id) VALUES(@class,@learner);
                INSERT INTO assignment_item(assignment_id,item_id) VALUES(@assignment,@item);
                INSERT INTO submission(assignment_id,classroom_id,learner_id) VALUES(@assignment,@class,@learner)
                """, ("class", classroom), ("learner", learnerA), ("assignment", assignment), ("item", grammar));
            var assignments = await a.GetFromJsonAsync<JsonElement>("/api/v1/classes/my-assignments");
            Assert.Contains(assignments.GetProperty("items").EnumerateArray(), i => i.GetProperty("id").GetString() == assignment.ToString());
            Assert.Equal("N5", (await a.GetFromJsonAsync<JsonElement>("/api/v1/account/me")).GetProperty("current_level").GetString());
            Assert.NotEmpty((await a.GetFromJsonAsync<JsonElement>("/api/v1/dictionary/topics")).GetProperty("items").EnumerateArray());
            var exercises = await a.GetFromJsonAsync<JsonElement>($"/api/v1/grammar/{grammar}/exercises");
            var grammarRequest = new { client_attempt_id = Guid.NewGuid(), version_no = 1,
                answers = exercises.GetProperty("questions").EnumerateArray().Select(q => new { question_id = q.GetProperty("id").GetString(), option_no = 1 }).ToArray() };
            var grammarSaved = await a.PostAsJsonAsync($"/api/v1/grammar/{grammar}/exercises/submit", grammarRequest);
            Assert.True((await grammarSaved.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("passed").GetBoolean());
            Assert.Equal(HttpStatusCode.OK, (await a.PostAsJsonAsync($"/api/v1/grammar/{grammar}/exercises/submit", grammarRequest)).StatusCode);
            var completed = (await a.GetFromJsonAsync<JsonElement>("/api/v1/classes/my-assignments")).GetProperty("items").EnumerateArray()
                .Single(i => i.GetProperty("id").GetString() == assignment.ToString());
            Assert.Equal("SUBMITTED", completed.GetProperty("submission_status").GetString());
            Assert.Equal(0, (await b.GetFromJsonAsync<JsonElement>($"/api/v1/study/items/{grammar}/mastery")).GetProperty("mastery_level").GetInt32());
            await db.Execute("""
                INSERT INTO mastery(learner_id,item_id,mastery_level,due_on)
                SELECT @learner,item_id,1,public.vn_date(now()) FROM study_item WHERE item_type='KANA' AND kana_group<>'COMBO'
                ON CONFLICT(learner_id,item_id) DO UPDATE SET due_on=public.vn_date(now())
                """, ("learner", learnerA));
            var page = await a.GetFromJsonAsync<JsonElement>("/api/v1/study/review");
            Assert.Equal(100, page.GetProperty("items").GetArrayLength());
            var cursor = page.GetProperty("next_cursor").GetString();
            var second = await a.GetFromJsonAsync<JsonElement>("/api/v1/study/review?cursor=" + cursor);
            Assert.Equal(42, second.GetProperty("items").GetArrayLength());
            Assert.Equal(HttpStatusCode.BadRequest, (await b.GetAsync("/api/v1/study/review?cursor=" + cursor)).StatusCode);
            Assert.Equal(HttpStatusCode.BadRequest, (await a.GetAsync("/api/v1/study/review?cursor=invalid")).StatusCode);
            await db.Execute("UPDATE user_account SET account_type='CONTENT_MANAGER',google_sub=NULL WHERE user_id=@learner", ("learner", learnerB));
            Assert.Equal(HttpStatusCode.Forbidden, (await b.GetAsync("/api/v1/study/progress")).StatusCode);
            await db.Execute("UPDATE user_account SET status='INACTIVE' WHERE user_id=@learner", ("learner", learnerB));
            Assert.Equal(HttpStatusCode.Unauthorized, (await b.GetAsync("/api/v1/study/progress")).StatusCode);
            a.DefaultRequestHeaders.Remove("X-Komorebi-Request");
            Assert.Equal(HttpStatusCode.BadRequest, (await a.PostAsJsonAsync("/api/v1/study/kana-quiz", new { script = "HIRAGANA", mode = "READ", count = 5 })).StatusCode);
            a.DefaultRequestHeaders.Add("X-Komorebi-Request", "1");
            Assert.Equal(HttpStatusCode.NoContent, (await a.PostAsJsonAsync("/api/v1/auth/logout", new { })).StatusCode);
            Assert.Equal(HttpStatusCode.Unauthorized, (await a.GetAsync("/api/v1/study/review")).StatusCode);
        }
        finally
        {
            if (!server.HasExited) server.Kill(entireProcessTree: true);
            await server.WaitForExitAsync();
            await Task.WhenAll(stdout, stderr);
        }
    }

    [LocalPostgresFact]
    public async Task DailyGoalExcludesComboAndDuplicateItemsButFailedActivityKeepsStreak()
    {
        var learner = await db.Learner();
        var item = await db.Kana();
        await Quiz.RecordAsync(learner, await db.Kana(true), Guid.NewGuid(), true, default);
        Assert.Equal(0, (await Progress.GetAsync(learner, default)).PassedToday);
        await Quiz.RecordAsync(learner, item, Guid.NewGuid(), false, default);
        var failed = await Progress.GetAsync(learner, default);
        Assert.Equal(1, failed.CurrentStreak);
        Assert.Equal(0, failed.PassedToday);
        await Quiz.RecordAsync(learner, item, Guid.NewGuid(), true, default);
        await Quiz.RecordAsync(learner, item, Guid.NewGuid(), true, default);
        Assert.Equal(1, (await Progress.GetAsync(learner, default)).PassedToday);
        Assert.Equal(0, (await Progress.GetAsync(await db.Learner(), default)).TotalXp);
    }

    [LocalPostgresFact]
    public async Task LeitnerFirstEarlyDueCapAndFailureFollowBr13()
    {
        var learner = await db.Learner(); var item = await db.Kana();
        await Quiz.RecordAsync(learner, item, Guid.NewGuid(), false, default);
        Assert.Equal(new ItemMastery(0, null), await Progress.ItemAsync(learner, item, default));
        await Quiz.RecordAsync(learner, item, Guid.NewGuid(), true, default);
        Assert.Equal(new ItemMastery(1, db.Today.AddDays(1)), await Progress.ItemAsync(learner, item, default));
        await Quiz.RecordAsync(learner, item, Guid.NewGuid(), true, default);
        Assert.Equal(new ItemMastery(1, db.Today.AddDays(1)), await Progress.ItemAsync(learner, item, default));
        for (short level = 1; level <= 5; level++)
        {
            await db.Execute("UPDATE mastery SET mastery_level=@level,due_on=public.vn_date(now()) WHERE learner_id=@learner AND item_id=@item",
                ("level", level), ("learner", learner), ("item", item));
            await Quiz.RecordAsync(learner, item, Guid.NewGuid(), true, default);
            Assert.Equal(new ItemMastery(Math.Min(level + 1, 5), db.Today.AddDays(1 << Math.Min(level, (short)4))),
                await Progress.ItemAsync(learner, item, default));
        }
        await Quiz.RecordAsync(learner, item, Guid.NewGuid(), false, default);
        Assert.Equal(new ItemMastery(1, db.Today.AddDays(1)), await Progress.ItemAsync(learner, item, default));
    }

    [LocalPostgresFact]
    public async Task ConcurrentRetriesAndXpCapAreAtomic()
    {
        var learner = await db.Learner(); var item = await db.Kana(); var attempt = Guid.NewGuid();
        var repeated = await Task.WhenAll(Enumerable.Range(0, 8).Select(_ => Quiz.RecordAsync(learner, item, attempt, true, default)));
        Assert.All(repeated, grade => Assert.Equal(new KanaQuizGrade(true, 10), grade));
        Assert.Equal(1L, await db.Scalar("SELECT count(*) FROM practice_attempt WHERE learner_id=@learner", ("learner", learner)));
        var original = await Quiz.RecordAsync(learner, item, attempt, false, default);
        Assert.True(original!.Passed);
        await Task.WhenAll(Enumerable.Range(0, 8).Select(_ => Quiz.RecordAsync(learner, item, Guid.NewGuid(), true, default)));
        Assert.Equal(30, (await Progress.GetAsync(learner, default)).TotalXp);
    }

    [LocalPostgresFact]
    public async Task MasteryFailureRollsBackAttemptAndXp()
    {
        var learner = await db.Learner(); var item = await db.Kana();
        // BR-13/NFR-03: force a mastery failure in this isolated test DB only.
        await db.Execute($"ALTER TABLE mastery ADD CONSTRAINT bf02_test_failure CHECK (learner_id <> {learner})");
        try
        {
            await Assert.ThrowsAsync<PostgresException>(() => Quiz.RecordAsync(learner, item, Guid.NewGuid(), true, default));
            Assert.Equal(0L, await db.Scalar("SELECT count(*) FROM practice_attempt WHERE learner_id=@learner", ("learner", learner)));
            Assert.Equal(0, (await Progress.GetAsync(learner, default)).TotalXp);
        }
        finally { await db.Execute("ALTER TABLE mastery DROP CONSTRAINT bf02_test_failure"); }
    }

    [LocalPostgresFact]
    public async Task MasteredPercentUsesKanaAndKanjiWordDenominatorsAndFloors()
    {
        var learner = await db.Learner();
        await db.Execute("""
            INSERT INTO mastery(learner_id,item_id,mastery_level,due_on)
            SELECT @learner,item_id,4,public.vn_date(now())+1 FROM study_item WHERE item_type IN ('KANJI','WORD') ORDER BY item_id LIMIT 3
            """, ("learner", learner));
        var data = await Progress.GetAsync(learner, default);
        var level = Assert.Single(data.Scopes, s => s.ScopeType == "LEVEL" && s.ScopeKey == "N5");
        Assert.Equal(40, level.ItemCount); Assert.Equal(3, level.MasteredCount); Assert.Equal(7, level.Percent);
        Assert.All(data.Scopes.Where(s => s.ScopeType == "KANA_TABLE"), s => Assert.Equal(71, s.ItemCount));
        var topic = Assert.Single(data.Scopes, s => s.ScopeType == "TOPIC");
        Assert.Equal(7, topic.Percent);
    }

    [LocalPostgresFact]
    public async Task ReviewAllPagesAreReachableScopedAndKeepKanaScript()
    {
        var learner = await db.Learner();
        await db.Execute("""
            INSERT INTO mastery(learner_id,item_id,mastery_level,due_on)
            SELECT @learner,item_id,1,public.vn_date(now()) FROM study_item
            WHERE item_type='KANA' AND kana_group<>'COMBO'
            """, ("learner", learner));
        var first = await Progress.ReviewAsync(learner, null, default);
        Assert.Equal(100, first.Items.Count);
        Assert.NotNull(first.NextCursor);
        var second = await Progress.ReviewAsync(learner, ReviewPosition.Decode(first.NextCursor!, learner), default);
        Assert.Equal(42, second.Items.Count);
        Assert.Null(second.NextCursor);
        Assert.Equal(142, first.Items.Concat(second.Items).Select(i => i.ItemId).Distinct().Count());
        Assert.All(first.Items.Concat(second.Items), i => Assert.Contains(i.Script, new[] { "HIRAGANA", "KATAKANA" }));
        Assert.Empty((await Progress.ReviewAsync(await db.Learner(), null, default)).Items);
    }

    [LocalPostgresFact]
    public async Task VietnamBoundaryGoalStreakAndHistoricalBestAreIndependent()
    {
        var learner = await db.Learner(); var item = await db.Kana();
        await db.Execute("""
            INSERT INTO practice_attempt(learner_id,client_attempt_id,activity,item_id,is_passed,xp_awarded,practiced_at)
            SELECT @learner,gen_random_uuid(),'QUIZ',@item,false,0,
                   ((public.vn_date(now()) + n)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')
            FROM unnest(ARRAY[-5,-4,-3,0]) n
            """, ("learner", learner), ("item", item));
        var data = await Progress.GetAsync(learner, default);
        Assert.Equal(1, data.CurrentStreak); Assert.Equal(3, data.BestStreak); Assert.Equal(0, data.PassedToday);
        Assert.Equal(new DateTime(2026, 12, 15), await db.Scalar("SELECT public.vn_date('2026-12-14 17:00:00+00'::timestamptz)"));
        Assert.Equal(new DateTime(2026, 12, 14), await db.Scalar("SELECT public.vn_date('2026-12-14 16:59:59+00'::timestamptz)"));
    }

    [LocalPostgresFact]
    public async Task PublishedGrammarAllQuestionsRetryVersionsFiltersAndIsolation()
    {
        var learner = await db.Learner();
        var (item, version) = await db.Grammar(learner);
        var exercises = db.Services.GetRequiredService<IGrammarExercises>();
        var catalog = db.Services.GetRequiredService<IPublishedCurriculumReader>();
        var questions = (await exercises.GetAsync(item, default))!.Questions;
        Assert.Equal(2, questions.Count);
        var answers = questions.ToDictionary(q => long.Parse(q.Id), _ => (short)1);
        var incomplete = answers.Take(1).ToDictionary();
        await Assert.ThrowsAsync<GrammarExerciseException>(() => exercises.SubmitAsync(learner, item, 1, Guid.NewGuid(), incomplete, default));
        var wrong = answers.ToDictionary(a => a.Key, _ => (short)2);
        Assert.False((await exercises.SubmitAsync(learner, item, 1, Guid.NewGuid(), wrong, default)).Passed);
        var attempt = Guid.NewGuid();
        var saved = await exercises.SubmitAsync(learner, item, 1, attempt, answers, default);
        Assert.True(saved.Passed); Assert.Equal(5, saved.XpAwarded); Assert.Equal(1, saved.MasteryLevel);
        var retry = await exercises.SubmitAsync(learner, item, 1, attempt, wrong, default);
        Assert.Equal(saved.AttemptId, retry.AttemptId); Assert.True(retry.Passed);
        Assert.Equal(5, (await Progress.GetAsync(learner, default)).TotalXp);
        Assert.Equal(0, (await Progress.ItemAsync(await db.Learner(), item, default))!.MasteryLevel);
        Assert.DoesNotContain(await catalog.ListGrammarAsync(learner, "N5", "DUE", default), g => g.Id == item.ToString());
        await db.Execute("UPDATE mastery SET mastery_level=4,due_on=public.vn_date(now()) WHERE learner_id=@learner AND item_id=@item",
            ("learner", learner), ("item", item));
        Assert.Contains(await catalog.ListGrammarAsync(learner, "N5", "MASTERED", default), g => g.Id == item.ToString());
        Assert.Contains((await Progress.ReviewAsync(learner, null, default)).Items, g => g.ItemId == item.ToString());
        await db.Execute("UPDATE grammar_version SET status='ARCHIVED' WHERE grammar_version_id=@version", ("version", version));
        Assert.DoesNotContain((await Progress.ReviewAsync(learner, null, default)).Items, g => g.ItemId == item.ToString());
        Assert.Null(await exercises.GetAsync(item, default));
        Assert.Equal(4, (await db.Scalar("SELECT mastery_level FROM mastery WHERE learner_id=@learner AND item_id=@item", ("learner", learner), ("item", item))) is short level ? level : -1);
    }
}
