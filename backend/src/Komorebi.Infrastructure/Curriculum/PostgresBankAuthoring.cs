using System.Globalization;
using Komorebi.Application.Curriculum;
using Npgsql;

namespace Komorebi.Infrastructure.Curriculum;

internal sealed class PostgresBankAuthoring(string? connectionString) : IBankAuthoring
{
    public Task<IReadOnlyList<QuestionTopic>> ListTopicsAsync(string? level, CancellationToken ct) => UseAsync(async c =>
    {
        await using var cmd = Command(c, null, "SELECT question_topic_id,level_code,topic_name FROM question_topic WHERE (CAST(@level AS text) IS NULL OR level_code=@level) ORDER BY level_code,topic_name", ("level", level));
        var topics = new List<QuestionTopic>();
        await using var reader = await cmd.ExecuteReaderAsync(ct);
        while (await reader.ReadAsync(ct)) topics.Add(new(Id(reader.GetInt64(0)), reader.GetString(1), reader.GetString(2)));
        return (IReadOnlyList<QuestionTopic>)topics;
    }, ct);

    public Task<QuestionTopic> CreateTopicAsync(string level, string name, CancellationToken ct) => UseAsync(async c =>
    {
        await using var cmd = Command(c, null, "INSERT INTO question_topic(level_code,topic_name) VALUES(@level,@name) RETURNING question_topic_id", ("level", level), ("name", name));
        return new QuestionTopic(Id((long)(await cmd.ExecuteScalarAsync(ct))!), level, name);
    }, ct);

    public Task<QuestionTopic?> RenameTopicAsync(long id, string name, CancellationToken ct) => UseAsync(async c =>
    {
        await using var cmd = Command(c, null, "UPDATE question_topic SET topic_name=@name WHERE question_topic_id=@id RETURNING level_code", ("id", id), ("name", name));
        var level = await cmd.ExecuteScalarAsync(ct) as string;
        return level is null ? null : new QuestionTopic(Id(id), level, name);
    }, ct);

    public Task<IReadOnlyList<BankQuestion>> ListQuestionsAsync(string? level, string? section, long? groupId, bool includeHidden, CancellationToken ct, long? topicId = null) =>
        UseAsync(async c =>
        {
            await using var cmd = Command(c, null, """
                SELECT q.question_id FROM question q WHERE q.grammar_version_id IS NULL
                  AND (CAST(@level AS text) IS NULL OR q.level_code=@level) AND (CAST(@section AS text) IS NULL OR q.section_code=@section)
                  AND (CAST(@topic AS bigint) IS NULL OR q.question_topic_id=@topic)
                  AND (CAST(@group AS bigint) IS NULL OR q.question_group_id=@group)
                  AND (@hidden OR q.taken_down_at IS NULL AND NOT EXISTS (
                    SELECT 1 FROM question_group hidden_group
                    WHERE hidden_group.question_group_id=q.question_group_id AND hidden_group.taken_down_at IS NOT NULL))
                ORDER BY q.level_code,q.section_code,q.question_group_id NULLS FIRST,q.sort_order NULLS LAST,q.question_id
                """, ("level", level), ("section", section), ("group", groupId), ("hidden", includeHidden), ("topic", topicId));
            var ids = new List<long>(); await using var r = await cmd.ExecuteReaderAsync(ct);
            while (await r.ReadAsync(ct)) ids.Add(r.GetInt64(0));
            await r.CloseAsync();
            return await ReadQuestionsAsync(c, null, ids, ct);
        }, ct);

    public Task<BankQuestion> CreateQuestionAsync(BankQuestionWrite x, long actorId, CancellationToken ct) =>
        UseAsync(async c =>
        {
            await using var tx = await c.BeginTransactionAsync(ct);
            if (x.QuestionGroupId is not null) await ValidateQuestionGroupAsync(c, tx, x.QuestionGroupId.Value, x.Level, x.Section, ct);
            await ValidateTopicAsync(c, tx, x.QuestionTopicId, x.Level, ct);
            var id = await InsertQuestionAsync(c, tx, x, actorId, null, ct);
            await InsertOptionsAsync(c, tx, id, x.Options, ct);
            var result = await ReadQuestionAsync(c, tx, id, ct) ?? throw Conflict("Không thể tạo câu hỏi.");
            await tx.CommitAsync(ct); return result;
        }, ct);

    public Task<BankQuestion?> GetQuestionAsync(long id, CancellationToken ct) => UseAsync(async c =>
    { await using var tx=await c.BeginTransactionAsync(System.Data.IsolationLevel.RepeatableRead,ct); var r=await ReadQuestionAsync(c,tx,id,ct); if(r is not null) await tx.CommitAsync(ct); return r; }, ct);

    public Task<BankQuestion?> UpdateQuestionAsync(long id, BankQuestionWrite x, CancellationToken ct) =>
        UseAsync(async c =>
        {
            await using var tx=await c.BeginTransactionAsync(ct);
            await using var lockCmd=Command(c,tx,"SELECT question_group_id FROM question WHERE question_id=@id FOR UPDATE",("id",id));
            await using var lockedQuestion=await lockCmd.ExecuteReaderAsync(ct);
            if(!await lockedQuestion.ReadAsync(ct)) return null;
            var oldGroupId=NullLong(lockedQuestion,0);
            await lockedQuestion.CloseAsync();
            if(await IsLockedQuestionAsync(c,tx,id,ct)
                || oldGroupId is not null && await IsLockedGroupAsync(c,tx,oldGroupId.Value,ct))
                throw Conflict("Câu hỏi hoặc nhóm đã thuộc đề PUBLISHED, HIDDEN hoặc ARCHIVED.");
            if(x.QuestionGroupId is not null) await ValidateQuestionGroupAsync(c,tx,x.QuestionGroupId.Value,x.Level,x.Section,ct);
            await ValidateTopicAsync(c, tx, x.QuestionTopicId, x.Level, ct);
            await using var u=Command(c,tx,"UPDATE question SET question_topic_id=@topic,level_code=@level,section_code=@section,question_type=@type,prompt=@prompt,question_group_id=@group,sort_order=@sort,audio_key=@audio,image_key=@image,explanation=@explanation,source=@source,source_note=@source_note WHERE question_id=@id",
                ("topic",x.QuestionTopicId),("level",x.Level),("section",x.Section),("type",x.Type),("prompt",x.Prompt),("group",x.QuestionGroupId),("sort",x.SortOrder),("audio",x.AudioKey),("image",x.ImageKey),("explanation",x.Explanation),("source",x.Source),("source_note",x.SourceNote),("id",id));
            await u.ExecuteNonQueryAsync(ct);
            await using(var d=Command(c,tx,"DELETE FROM question_option WHERE question_id=@id",("id",id))) await d.ExecuteNonQueryAsync(ct);
            await InsertOptionsAsync(c,tx,id,x.Options,ct);
            var r=await ReadQuestionAsync(c,tx,id,ct); await tx.CommitAsync(ct); return r;
        },ct);

    public Task<BankQuestion?> CloneQuestionAsync(long id,long? groupId,short? sort,long actorId,CancellationToken ct)=>UseAsync(async c=>{
        await using var tx=await c.BeginTransactionAsync(ct);
        await using var s=Command(c,tx,"SELECT level_code,section_code,question_type,prompt,audio_key,image_key,explanation,source,source_note,taken_down_at,question_group_id,question_topic_id FROM question WHERE question_id=@id FOR UPDATE",("id",id));
        await using var r=await s.ExecuteReaderAsync(ct); if(!await r.ReadAsync(ct)) return null;
        var level=r.GetString(0);var section=r.GetString(1);var type=r.GetString(2);var prompt=r.GetString(3);
        var audio=Txt(r,4);var image=Txt(r,5);var explanation=Txt(r,6);var source=r.GetString(7);var sourceNote=Txt(r,8);
        var sourceGroupId=NullLong(r,10); var topicId=NullLong(r,11);
        if (!r.IsDBNull(9)) throw Conflict("Nội dung đã bị gỡ và không được nhân bản.");
        await r.CloseAsync();
        if(sourceGroupId is not null){
            await using var sourceGroup=Command(c,tx,"SELECT taken_down_at FROM question_group WHERE question_group_id=@id FOR UPDATE",("id",sourceGroupId.Value));
            var groupTakenDown=await sourceGroup.ExecuteScalarAsync(ct);
            if(groupTakenDown is not null&&groupTakenDown is not DBNull)
                throw Conflict("Nhóm đã bị gỡ và không được nhân bản.");
        }
        if(groupId is not null) await ValidateQuestionGroupAsync(c,tx,groupId.Value,level,section,ct);
        var write=new BankQuestionWrite(level,section,type,prompt,groupId,sort,audio,image,explanation,source,sourceNote,[],topicId);
        var newId=await InsertQuestionAsync(c,tx,write,actorId,id,ct);
        var options=await ReadOptionsAsync(c,tx,id,ct); await InsertOptionsAsync(c,tx,newId,options,ct);
        var result=await ReadQuestionAsync(c,tx,newId,ct);await tx.CommitAsync(ct);return result;
    },ct);

    public Task<IReadOnlyList<QuestionGroup>> ListGroupsAsync(string? level,string? section,bool includeHidden,CancellationToken ct)=>UseAsync(async c=>{
        await using var cmd=Command(c,null,"SELECT question_group_id FROM question_group WHERE (CAST(@level AS text) IS NULL OR level_code=@level) AND (CAST(@section AS text) IS NULL OR section_code=@section) AND (@hidden OR taken_down_at IS NULL) ORDER BY created_at DESC,question_group_id DESC",
            ("level",level),("section",section),("hidden",includeHidden));
        var ids=new List<long>();await using var r=await cmd.ExecuteReaderAsync(ct);while(await r.ReadAsync(ct))ids.Add(r.GetInt64(0));await r.CloseAsync();
        var result=new List<QuestionGroup>();foreach(var id in ids){var g=await ReadGroupAsync(c,null,id,ct);if(g is not null)result.Add(g);}return (IReadOnlyList<QuestionGroup>)result;
    },ct);

    public Task<QuestionGroup> CreateGroupAsync(QuestionGroupWrite x,long actorId,CancellationToken ct)=>UseAsync(async c=>{
        await using var tx=await c.BeginTransactionAsync(ct);await using var i=Command(c,tx,"INSERT INTO question_group(level_code,section_code,passage,audio_key,image_key,source,source_note,created_by) VALUES(@level,@section,@passage,@audio,@image,@source,@source_note,@actor) RETURNING question_group_id",
            ("level",x.Level),("section",x.Section),("passage",x.Passage),("audio",x.AudioKey),("image",x.ImageKey),("source",x.Source),("source_note",x.SourceNote),("actor",actorId));
        var id=(long)(await i.ExecuteScalarAsync(ct))!;var r=await ReadGroupAsync(c,tx,id,ct)??throw Conflict("Không thể tạo nhóm.");await tx.CommitAsync(ct);return r;
    },ct);

    public Task<QuestionGroup?> GetGroupAsync(long id,CancellationToken ct)=>UseAsync(async c=>{await using var tx=await c.BeginTransactionAsync(System.Data.IsolationLevel.RepeatableRead,ct);var r=await ReadGroupAsync(c,tx,id,ct);if(r is not null)await tx.CommitAsync(ct);return r;},ct);

    public Task<QuestionGroup?> UpdateGroupAsync(long id,QuestionGroupWrite x,CancellationToken ct)=>UseAsync(async c=>{
        await using var tx=await c.BeginTransactionAsync(ct);await using var l=Command(c,tx,"SELECT question_group_id FROM question_group WHERE question_group_id=@id FOR UPDATE",("id",id));if(await l.ExecuteScalarAsync(ct) is null)return null;
        if(await IsLockedGroupAsync(c,tx,id,ct))throw Conflict("Nhóm đã thuộc đề PUBLISHED, HIDDEN hoặc ARCHIVED.");
        await using(var members=Command(c,tx,"SELECT EXISTS(SELECT 1 FROM question WHERE question_group_id=@id AND (level_code<>@level OR section_code<>@section))",("id",id),("level",x.Level),("section",x.Section)))
            if((bool)(await members.ExecuteScalarAsync(ct))!)throw Conflict("Không thể đổi cấp hoặc phần khi nhóm đã có câu hỏi.");
        await using var u=Command(c,tx,"UPDATE question_group SET level_code=@level,section_code=@section,passage=@passage,audio_key=@audio,image_key=@image,source=@source,source_note=@source_note WHERE question_group_id=@id",
            ("level",x.Level),("section",x.Section),("passage",x.Passage),("audio",x.AudioKey),("image",x.ImageKey),("source",x.Source),("source_note",x.SourceNote),("id",id));
        await u.ExecuteNonQueryAsync(ct);var r=await ReadGroupAsync(c,tx,id,ct);await tx.CommitAsync(ct);return r;
    },ct);

    public Task<QuestionGroup?> CloneGroupAsync(long id,long actorId,CancellationToken ct)=>UseAsync(async c=>{
        await using var tx=await c.BeginTransactionAsync(ct);
        var qids=new List<long>();
        await using(var ids=Command(c,tx,"SELECT question_id FROM question WHERE question_group_id=@id ORDER BY question_id",("id",id)))
        await using(var reader=await ids.ExecuteReaderAsync(ct)){while(await reader.ReadAsync(ct))qids.Add(reader.GetInt64(0));}
        foreach(var qid in qids){
            await using var lockQuestion=Command(c,tx,"SELECT question_id FROM question WHERE question_id=@question AND question_group_id=@group FOR UPDATE",("question",qid),("group",id));
            if(await lockQuestion.ExecuteScalarAsync(ct) is null)throw Conflict("Thành viên nhóm đã thay đổi; hãy thử lại.");
        }
        await using var s=Command(c,tx,"SELECT level_code,section_code,passage,audio_key,image_key,source,source_note,taken_down_at FROM question_group WHERE question_group_id=@id FOR UPDATE",("id",id));
        await using var r=await s.ExecuteReaderAsync(ct);if(!await r.ReadAsync(ct))return null;
        var level=r.GetString(0);var section=r.GetString(1);var passage=Txt(r,2);var audio=Txt(r,3);var image=Txt(r,4);var source=r.GetString(5);var sourceNote=Txt(r,6);
        if(!r.IsDBNull(7))throw Conflict("Nhóm đã bị gỡ và không được nhân bản.");
        await r.CloseAsync();
        var currentIds=new List<long>();
        await using(var ids=Command(c,tx,"SELECT question_id FROM question WHERE question_group_id=@id ORDER BY question_id",("id",id)))
        await using(var reader=await ids.ExecuteReaderAsync(ct)){while(await reader.ReadAsync(ct))currentIds.Add(reader.GetInt64(0));}
        if(!qids.SequenceEqual(currentIds))throw Conflict("Thành viên nhóm đã thay đổi; hãy thử lại.");
        await using var i=Command(c,tx,"INSERT INTO question_group(level_code,section_code,passage,audio_key,image_key,source,source_note,cloned_from_id,created_by) VALUES(@level,@section,@passage,@audio,@image,@source,@source_note,@clone,@actor) RETURNING question_group_id",
            ("level",level),("section",section),("passage",passage),("audio",audio),("image",image),("source",source),("source_note",sourceNote),("clone",id),("actor",actorId));
        var newId=(long)(await i.ExecuteScalarAsync(ct))!;
        foreach(var qid in qids){var original=await ReadQuestionAsync(c,tx,qid,ct);if(original is null||original.TakenDown)continue;var write=new BankQuestionWrite(level,section,original.Type,original.Prompt,newId,original.SortOrder,original.AudioKey,original.ImageKey,original.Explanation,original.Source,original.SourceNote,[],original.QuestionTopicId is null ? null : long.Parse(original.QuestionTopicId, CultureInfo.InvariantCulture));
            var newQ=await InsertQuestionAsync(c,tx,write,actorId,qid,ct);await InsertOptionsAsync(c,tx,newQ,await ReadOptionsAsync(c,tx,qid,ct),ct);}
        var result=await ReadGroupAsync(c,tx,newId,ct);await tx.CommitAsync(ct);return result;
    },ct);

    public Task<IReadOnlyList<ExamDraft>> ListExamsAsync(string? level,string? examType,string? status,CancellationToken ct)=>UseAsync(async c=>{
        await using var cmd=Command(c,null,"SELECT exam_id FROM exam WHERE exam_type<> 'GENERATED' AND (CAST(@level AS text) IS NULL OR level_code=@level) AND (CAST(@type AS text) IS NULL OR exam_type=@type) AND (CAST(@status AS text) IS NULL OR status=@status) ORDER BY created_at DESC,exam_id DESC",
            ("level",level),("type",examType),("status",status));
        var ids=new List<long>();await using var r=await cmd.ExecuteReaderAsync(ct);while(await r.ReadAsync(ct))ids.Add(r.GetInt64(0));await r.CloseAsync();
        return await ReadExamsAsync(c, null, ids, ct);
    },ct);

    public Task<ExamDraft> CreateExamAsync(ExamDraftWrite x,long actorId,CancellationToken ct)=>UseAsync(async c=>{
        await using var tx=await c.BeginTransactionAsync(ct);var id=await InsertExamAsync(c,tx,x,actorId,null,ct);await ReplaceExamSectionsAsync(c,tx,id,x.Level,x.Sections,ct);
        var r=await ReadExamAsync(c,tx,id,ct)??throw Conflict("Không thể tạo đề.");await tx.CommitAsync(ct);return r;
    },ct);
    public Task<ExamDraft?> GetExamAsync(long id,CancellationToken ct)=>UseAsync(async c=>{await using var tx=await c.BeginTransactionAsync(System.Data.IsolationLevel.RepeatableRead,ct);var r=await ReadExamAsync(c,tx,id,ct);if(r is not null)await tx.CommitAsync(ct);return r;},ct);

    public Task<ExamDraft?> UpdateExamAsync(long id,ExamDraftWrite x,CancellationToken ct)=>UseAsync(async c=>{
        await using var tx=await c.BeginTransactionAsync(ct);await using var l=Command(c,tx,"SELECT status,exam_type FROM exam WHERE exam_id=@id FOR UPDATE",("id",id));await using var lr=await l.ExecuteReaderAsync(ct);if(!await lr.ReadAsync(ct))return null;var status=Txt(lr,0)??"";var type=lr.GetString(1);await lr.CloseAsync();
        if(status!="DRAFT"||type=="GENERATED")throw Conflict("Chỉ đề DRAFT mới được cập nhật.");
        await using(var d=Command(c,tx,"DELETE FROM exam_question WHERE exam_id=@id",("id",id)))await d.ExecuteNonQueryAsync(ct);
        var minutes=Minutes(x.Sections);await using var u=Command(c,tx,"UPDATE exam SET title=@title,level_code=@level,exam_type=@type,vocabulary_minutes=@vocabulary,grammar_reading_minutes=@grammar,listening_minutes=@listening WHERE exam_id=@id",
            ("title",x.Title),("level",x.Level),("type",x.ExamType),("vocabulary",minutes["VOCABULARY"]),("grammar",minutes["GRAMMAR_READING"]),("listening",minutes["LISTENING"]),("id",id));
        await u.ExecuteNonQueryAsync(ct);
        await ReplaceExamSectionsAsync(c,tx,id,x.Level,x.Sections,ct);var r=await ReadExamAsync(c,tx,id,ct);await tx.CommitAsync(ct);return r;
    },ct);

    public Task<bool> DeleteExamAsync(long id,CancellationToken ct)=>UseAsync(async c=>{
        await using var tx=await c.BeginTransactionAsync(ct);await using var s=Command(c,tx,"SELECT status,exam_type FROM exam WHERE exam_id=@id FOR UPDATE",("id",id));await using var r=await s.ExecuteReaderAsync(ct);if(!await r.ReadAsync(ct))return false;var status=Txt(r,0)??"";var type=r.GetString(1);await r.CloseAsync();
        if(status!="DRAFT"||type=="GENERATED")throw Conflict("Chỉ đề DRAFT mới được xóa.");await using var d=Command(c,tx,"DELETE FROM exam WHERE exam_id=@id",("id",id));await d.ExecuteNonQueryAsync(ct);await tx.CommitAsync(ct);return true;
    },ct);

    public Task<ExamClone?> CloneExamAsync(long id,string? title,long actorId,CancellationToken ct)=>UseAsync(async c=>{
        await using var tx=await c.BeginTransactionAsync(ct);await using var s=Command(c,tx,"SELECT level_code,exam_type,title,vocabulary_minutes,grammar_reading_minutes,listening_minutes FROM exam WHERE exam_id=@id FOR UPDATE",("id",id));await using var sr=await s.ExecuteReaderAsync(ct);if(!await sr.ReadAsync(ct))return null;
        var level=sr.GetString(0);var type=sr.GetString(1);var sourceTitle=sr.GetString(2);var v=sr.GetInt16(3);var g=sr.GetInt16(4);var l=sr.GetInt16(5);await sr.CloseAsync();if(type is not ("SHORT" or "FULL"))throw Conflict("Không thể nhân bản loại đề này.");
        var write=new ExamDraftWrite(string.IsNullOrWhiteSpace(title)?sourceTitle:title.Trim(),level,type,[new("VOCABULARY",v,[]),new("GRAMMAR_READING",g,[]),new("LISTENING",l,[])]);
        var newId=await InsertExamAsync(c,tx,write,actorId,id,ct);var excluded=new List<ExamExcludedItem>();
        await using(var lockQuestions=Command(c,tx,"SELECT q.question_id FROM question q JOIN exam_question eq ON eq.question_id=q.question_id WHERE eq.exam_id=@id ORDER BY q.question_id FOR UPDATE OF q",("id",id)))
        await using(var locked=await lockQuestions.ExecuteReaderAsync(ct)){while(await locked.ReadAsync(ct)){}}
        await using(var lockGroups=Command(c,tx,"SELECT question_group_id FROM question_group WHERE question_group_id IN (SELECT DISTINCT q.question_group_id FROM exam_question eq JOIN question q ON q.question_id=eq.question_id WHERE eq.exam_id=@id AND q.question_group_id IS NOT NULL) ORDER BY question_group_id FOR UPDATE",("id",id)))
        await using(var locked=await lockGroups.ExecuteReaderAsync(ct)){while(await locked.ReadAsync(ct)){}}
        await using var eq=Command(c,tx,"SELECT eq.question_id,eq.section_code,eq.sort_order,q.taken_down_at IS NOT NULL OR g.taken_down_at IS NOT NULL,q.question_group_id FROM exam_question eq JOIN question q ON q.question_id=eq.question_id LEFT JOIN question_group g ON g.question_group_id=q.question_group_id WHERE eq.exam_id=@id ORDER BY eq.section_code,eq.sort_order",("id",id));
        await using var er=await eq.ExecuteReaderAsync(ct);var copies=new List<(long Id,string Section,short Sort,bool Hidden,long? Group)>();while(await er.ReadAsync(ct))copies.Add((er.GetInt64(0),er.GetString(1),er.GetInt16(2),er.GetBoolean(3),NullLong(er,4)));await er.CloseAsync();
        var excludedGroups=copies.Where(copy=>copy.Hidden&&copy.Group is not null).Select(copy=>copy.Group!.Value).ToHashSet();
        foreach(var copy in copies){
            if(copy.Group is not null&&excludedGroups.Contains(copy.Group.Value)){continue;}
            if(copy.Hidden){excluded.Add(new("QUESTION",Id(copy.Id)));continue;}
            await InsertExamQuestionAsync(c,tx,newId,level,copy.Section,copy.Id,copy.Sort,ct);
        }
        foreach(var groupId in excludedGroups)excluded.Add(new("QUESTION_GROUP",Id(groupId)));
        var result=await ReadExamAsync(c,tx,newId,ct)??throw Conflict("Không thể nhân bản đề.");await tx.CommitAsync(ct);return new ExamClone(result,excluded);
    },ct);

    public Task<ExamDraft?> PublishExamAsync(long id,CancellationToken ct)=>UseAsync(async c=>{
        await using var tx=await c.BeginTransactionAsync(ct);await using var s=Command(c,tx,"SELECT level_code,exam_type,status FROM exam WHERE exam_id=@id FOR UPDATE",("id",id));await using var r=await s.ExecuteReaderAsync(ct);if(!await r.ReadAsync(ct))return null;var level=r.GetString(0);var type=r.GetString(1);var status=Txt(r,2)??"";await r.CloseAsync();
        if(status!="DRAFT"||type is not ("SHORT" or "FULL"))throw Conflict("Chỉ đề DRAFT hợp lệ mới được đăng.");
        await ValidatePublishAsync(c,tx,id,level,type,ct);await using var u=Command(c,tx,"UPDATE exam SET status='PUBLISHED',published_at=now(),reviewed_at=NULL,reviewed_by=NULL WHERE exam_id=@id",("id",id));await u.ExecuteNonQueryAsync(ct);
        var result=await ReadExamAsync(c,tx,id,ct);await tx.CommitAsync(ct);return result;
    },ct);

    public Task<ExamDraft?> ArchiveExamAsync(long id,CancellationToken ct)=>UseAsync(async c=>{
        await using var tx=await c.BeginTransactionAsync(ct);await using var s=Command(c,tx,"SELECT exam_type,status FROM exam WHERE exam_id=@id FOR UPDATE",("id",id));await using var r=await s.ExecuteReaderAsync(ct);if(!await r.ReadAsync(ct))return null;var type=r.GetString(0);var status=Txt(r,1)??"";await r.CloseAsync();
        if(type is not ("SHORT" or "FULL")||status!="PUBLISHED")throw Conflict("Chỉ đề đang đăng mới được lưu trữ.");
        await using var u=Command(c,tx,"UPDATE exam SET status='ARCHIVED' WHERE exam_id=@id",("id",id));await u.ExecuteNonQueryAsync(ct);var result=await ReadExamAsync(c,tx,id,ct);await tx.CommitAsync(ct);return result;
    },ct);

    private async Task<long> InsertQuestionAsync(NpgsqlConnection c,NpgsqlTransaction tx,BankQuestionWrite x,long actor,long? clone,CancellationToken ct){
        await using var i=Command(c,tx,"INSERT INTO question(question_topic_id,question_group_id,level_code,section_code,sort_order,question_type,prompt,audio_key,image_key,explanation,source,source_note,cloned_from_id,created_by) VALUES(@topic,@group,@level,@section,@sort,@type,@prompt,@audio,@image,@explanation,@source,@source_note,@clone,@actor) RETURNING question_id",
            ("topic",x.QuestionTopicId),("group",x.QuestionGroupId),("level",x.Level),("section",x.Section),("sort",x.SortOrder),("type",x.Type),("prompt",x.Prompt),("audio",x.AudioKey),("image",x.ImageKey),("explanation",x.Explanation),("source",x.Source),("source_note",x.SourceNote),("clone",clone),("actor",actor));
        return (long)(await i.ExecuteScalarAsync(ct))!;
    }
    private static async Task InsertOptionsAsync(NpgsqlConnection c,NpgsqlTransaction tx,long id,IReadOnlyList<BankOptionWrite> options,CancellationToken ct){for(short n=1;n<=4;n++){var o=options[n-1];await using var i=Command(c,tx,"INSERT INTO question_option(question_id,option_no,content,is_correct) VALUES(@id,@no,@content,@correct)",("id",id),("no",n),("content",o.Content),("correct",o.IsCorrect));await i.ExecuteNonQueryAsync(ct);}}
    private async Task<IReadOnlyList<BankOptionWrite>> ReadOptionsAsync(NpgsqlConnection c,NpgsqlTransaction? tx,long id,CancellationToken ct){await using var cmd=Command(c,tx,"SELECT content,is_correct FROM question_option WHERE question_id=@id ORDER BY option_no",("id",id));var r=new List<BankOptionWrite>();await using var rd=await cmd.ExecuteReaderAsync(ct);while(await rd.ReadAsync(ct))r.Add(new(rd.GetString(0),rd.GetBoolean(1)));return r;}
    private static async Task<IReadOnlyList<BankQuestion>> ReadQuestionsAsync(
        NpgsqlConnection c, NpgsqlTransaction? tx, IReadOnlyList<long> ids, CancellationToken ct)
    {
        if (ids.Count == 0) return [];
        await using var cmd = Command(c, tx, """
            SELECT q.question_id,q.level_code,q.section_code,q.question_type,q.prompt,q.question_group_id,
                   q.sort_order,q.audio_key,q.image_key,q.explanation,q.source,q.source_note,q.cloned_from_id,
                   q.taken_down_at IS NOT NULL,EXISTS(SELECT 1 FROM exam_question eq JOIN exam e ON e.exam_id=eq.exam_id
                     WHERE eq.question_id=q.question_id AND e.status IN ('PUBLISHED','HIDDEN','ARCHIVED')),
                   o.option_no,o.content,o.is_correct,q.question_topic_id
            FROM question q LEFT JOIN question_option o ON o.question_id=q.question_id
            WHERE q.question_id=ANY(@ids) ORDER BY q.question_id,o.option_no
            """, ("ids", ids.ToArray()));
        var questions = new Dictionary<long, BankQuestion>();
        var options = new Dictionary<long, List<BankOption>>();
        await using var r = await cmd.ExecuteReaderAsync(ct);
        while (await r.ReadAsync(ct))
        {
            var id = r.GetInt64(0);
            if (!questions.ContainsKey(id))
            {
                var choices = new List<BankOption>();
                options.Add(id, choices);
                questions.Add(id, new BankQuestion(Id(id), r.GetString(1), r.GetString(2), r.GetString(3),
                    r.GetString(4), NullLong(r, 5), NullShort(r, 6), Txt(r, 7), Txt(r, 8), Txt(r, 9),
                    r.GetString(10), Txt(r, 11), choices, r.GetBoolean(13), r.GetBoolean(14), NullId(r, 12), NullId(r, 18)));
            }
            if (!r.IsDBNull(15)) options[id].Add(new BankOption(r.GetInt16(15), r.GetString(16), r.GetBoolean(17)));
        }
        return ids.Where(questions.ContainsKey).Select(id => questions[id]).ToArray();
    }

    private static async Task<BankQuestion?> ReadQuestionAsync(NpgsqlConnection c, NpgsqlTransaction? tx, long id, CancellationToken ct) =>
        (await ReadQuestionsAsync(c, tx, [id], ct)).FirstOrDefault();

    private static async Task ValidateTopicAsync(NpgsqlConnection c, NpgsqlTransaction tx, long? id, string level, CancellationToken ct)
    {
        if (id is null) throw Conflict("Chọn chủ đề cho câu hỏi.");
        await using var cmd = Command(c, tx, "SELECT 1 FROM question_topic WHERE question_topic_id=@id AND level_code=@level FOR KEY SHARE", ("id", id.Value), ("level", level));
        if (await cmd.ExecuteScalarAsync(ct) is null) throw Conflict("Chủ đề không tồn tại hoặc khác cấp câu hỏi.");
    }

    private async Task ValidateQuestionGroupAsync(NpgsqlConnection c,NpgsqlTransaction tx,long id,string level,string section,CancellationToken ct,bool allowLocked=false){
        await using var cmd=Command(c,tx,"SELECT g.level_code,g.section_code,g.taken_down_at,EXISTS(SELECT 1 FROM question q JOIN exam_question eq ON eq.question_id=q.question_id JOIN exam e ON e.exam_id=eq.exam_id WHERE q.question_group_id=g.question_group_id AND e.status IN ('PUBLISHED','HIDDEN','ARCHIVED')) FROM question_group g WHERE g.question_group_id=@id FOR UPDATE",("id",id));
        await using var r=await cmd.ExecuteReaderAsync(ct);
        if(!await r.ReadAsync(ct))throw new BankAuthoringException(BankAuthoringFailure.Missing,"Không tìm thấy nhóm câu hỏi.");
        if(r.GetString(0)!=level||r.GetString(1)!=section||!r.IsDBNull(2)||!allowLocked&&r.GetBoolean(3))
            throw Conflict("Nhóm phải cùng cấp, phần, chưa bị gỡ và chưa bị khóa.");
    }
    private async Task<bool> IsLockedQuestionAsync(NpgsqlConnection c,NpgsqlTransaction tx,long id,CancellationToken ct){await using var cmd=Command(c,tx,"SELECT EXISTS(SELECT 1 FROM exam_question eq JOIN exam e ON e.exam_id=eq.exam_id WHERE eq.question_id=@id AND e.status IN ('PUBLISHED','HIDDEN','ARCHIVED'))",("id",id));return (bool)(await cmd.ExecuteScalarAsync(ct))!;}
    private async Task<bool> IsLockedGroupAsync(NpgsqlConnection c,NpgsqlTransaction tx,long id,CancellationToken ct){await using var cmd=Command(c,tx,"SELECT EXISTS(SELECT 1 FROM question q JOIN exam_question eq ON eq.question_id=q.question_id JOIN exam e ON e.exam_id=eq.exam_id WHERE q.question_group_id=@id AND e.status IN ('PUBLISHED','HIDDEN','ARCHIVED'))",("id",id));return (bool)(await cmd.ExecuteScalarAsync(ct))!;}

    private async Task<QuestionGroup?> ReadGroupAsync(NpgsqlConnection c,NpgsqlTransaction? tx,long id,CancellationToken ct){
        await using var cmd=Command(c,tx,"SELECT question_group_id,level_code,section_code,passage,audio_key,image_key,source,source_note,cloned_from_id,taken_down_at IS NOT NULL,EXISTS(SELECT 1 FROM question q JOIN exam_question eq ON eq.question_id=q.question_id JOIN exam e ON e.exam_id=eq.exam_id WHERE q.question_group_id=question_group.question_group_id AND e.status IN ('PUBLISHED','HIDDEN','ARCHIVED')) FROM question_group WHERE question_group_id=@id",("id",id));await using var r=await cmd.ExecuteReaderAsync(ct);if(!await r.ReadAsync(ct))return null;
        var values=new object?[]{r.GetInt64(0),r.GetString(1),r.GetString(2),Txt(r,3),Txt(r,4),Txt(r,5),r.GetString(6),Txt(r,7),NullId(r,8),r.GetBoolean(9),r.GetBoolean(10)};await r.CloseAsync();
        await using var qs=Command(c,tx,"SELECT question_id FROM question WHERE question_group_id=@id ORDER BY sort_order",("id",id));var ids=new List<long>();await using var qr=await qs.ExecuteReaderAsync(ct);while(await qr.ReadAsync(ct))ids.Add(qr.GetInt64(0));await qr.CloseAsync();
        var questions=await ReadQuestionsAsync(c,tx,ids,ct);
        return new QuestionGroup(Id(id),(string)values[1]!,(string)values[2]!,(string?)values[3],(string?)values[4],(string?)values[5],
            (string)values[6]!,(string?)values[7],(bool)values[9]!,(bool)values[10]!,(string?)values[8],questions);
    }

    private async Task<long> InsertExamAsync(NpgsqlConnection c,NpgsqlTransaction tx,ExamDraftWrite x,long actor,long? clone,CancellationToken ct){var m=Minutes(x.Sections);await using var i=Command(c,tx,"INSERT INTO exam(level_code,exam_type,title,vocabulary_minutes,grammar_reading_minutes,listening_minutes,status,cloned_from_id,created_by) VALUES(@level,@type,@title,@v,@g,@l,'DRAFT',@clone,@actor) RETURNING exam_id",("level",x.Level),("type",x.ExamType),("title",x.Title),("v",m["VOCABULARY"]),("g",m["GRAMMAR_READING"]),("l",m["LISTENING"]),("clone",clone),("actor",actor));return(long)(await i.ExecuteScalarAsync(ct))!;}
    private async Task ReplaceExamSectionsAsync(NpgsqlConnection c,NpgsqlTransaction tx,long examId,string level,IReadOnlyList<ExamSectionWrite> sections,CancellationToken ct){foreach(var section in sections){short sort=1;foreach(var item in section.Items){    if(item.Kind=="QUESTION"){await using var q=Command(c,tx,"SELECT level_code,section_code,taken_down_at FROM question WHERE question_id=@id FOR UPDATE",("id",long.Parse(item.QuestionId!,CultureInfo.InvariantCulture)));await using var qr=await q.ExecuteReaderAsync(ct);if(!await qr.ReadAsync(ct))throw new BankAuthoringException(BankAuthoringFailure.Missing,"Không tìm thấy câu hỏi.");if(qr.GetString(0)!=level||qr.GetString(1)!=section.Code||!qr.IsDBNull(2))throw Conflict("Câu phải cùng cấp, phần và chưa bị gỡ.");await qr.CloseAsync();await InsertExamQuestionAsync(c,tx,examId,level,section.Code,long.Parse(item.QuestionId!,CultureInfo.InvariantCulture),sort++,ct);}
        else{
            var gid=long.Parse(item.QuestionGroupId!,CultureInfo.InvariantCulture);
            await using var qs=Command(c,tx,"SELECT question_id,taken_down_at IS NOT NULL,audio_key,sort_order FROM question WHERE question_group_id=@id ORDER BY question_id FOR UPDATE",("id",gid));
            var members=new List<(long Id,bool Hidden,string? Audio,short Sort)>();
            await using var qsr=await qs.ExecuteReaderAsync(ct);
            while(await qsr.ReadAsync(ct))members.Add((qsr.GetInt64(0),qsr.GetBoolean(1),Txt(qsr,2),qsr.GetInt16(3)));
            await qsr.CloseAsync();
            await ValidateQuestionGroupAsync(c,tx,gid,level,section.Code,ct,allowLocked:true);
            var currentIds=new List<long>();
            await using(var membership=Command(c,tx,"SELECT question_id FROM question WHERE question_group_id=@id ORDER BY question_id",("id",gid)))
            await using(var current=await membership.ExecuteReaderAsync(ct)){while(await current.ReadAsync(ct))currentIds.Add(current.GetInt64(0));}
            if(!members.Select(member=>member.Id).SequenceEqual(currentIds))throw Conflict("Thành viên nhóm đã thay đổi; hãy thử lại.");
            await using var gc=Command(c,tx,"SELECT audio_key FROM question_group WHERE question_group_id=@id",("id",gid));
            var groupAudio=(string?)await gc.ExecuteScalarAsync(ct);
            if(members.Count==0||members.Any(member=>member.Hidden))throw Conflict("Nhóm phải có câu hỏi và không chứa câu đã bị gỡ.");
            if(section.Code=="LISTENING"&&string.IsNullOrWhiteSpace(groupAudio)&&members.Any(member=>string.IsNullOrWhiteSpace(member.Audio)))
                throw Conflict("Mỗi câu nghe trong nhóm cần audio riêng hoặc audio dùng chung của nhóm.");
            foreach(var member in members.OrderBy(member=>member.Sort))await InsertExamQuestionAsync(c,tx,examId,level,section.Code,member.Id,sort++,ct);
        }
    }}}
    private static async Task InsertExamQuestionAsync(NpgsqlConnection c,NpgsqlTransaction tx,long examId,string level,string section,long qid,short sort,CancellationToken ct){await using var i=Command(c,tx,"INSERT INTO exam_question(exam_id,question_id,level_code,section_code,sort_order) VALUES(@exam,@question,@level,@section,@sort)",("exam",examId),("question",qid),("level",level),("section",section),("sort",sort));await i.ExecuteNonQueryAsync(ct);}

    private async Task ValidatePublishAsync(NpgsqlConnection c,NpgsqlTransaction tx,long examId,string level,string type,CancellationToken ct){
        await using(var lockQuestions=Command(c,tx,"SELECT q.question_id FROM question q JOIN exam_question eq ON eq.question_id=q.question_id WHERE eq.exam_id=@id ORDER BY q.question_id FOR UPDATE OF q",("id",examId)))
        await using(var locked=await lockQuestions.ExecuteReaderAsync(ct)){while(await locked.ReadAsync(ct)){}}
        await using(var lockGroups=Command(c,tx,"SELECT question_group_id FROM question_group WHERE question_group_id IN (SELECT DISTINCT q.question_group_id FROM exam_question eq JOIN question q ON q.question_id=eq.question_id WHERE eq.exam_id=@id AND q.question_group_id IS NOT NULL) ORDER BY question_group_id FOR UPDATE",("id",examId)))
        await using(var locked=await lockGroups.ExecuteReaderAsync(ct)){while(await locked.ReadAsync(ct)){}}
        await using var sc=Command(c,tx,"SELECT section_code,count(*) FROM exam_question WHERE exam_id=@id GROUP BY section_code",("id",examId));var counts=new Dictionary<string,long>();await using var sr=await sc.ExecuteReaderAsync(ct);while(await sr.ReadAsync(ct))counts[sr.GetString(0)]=sr.GetInt64(1);await sr.CloseAsync();
        foreach(var code in new[]{"VOCABULARY","GRAMMAR_READING","LISTENING"}) {
            counts.TryGetValue(code,out var n);
            if(type=="SHORT" ? n<5 : n!=FullExamStructure.Section(level,code).Count)
                throw Conflict(type=="SHORT" ? "Đề SHORT phải có ít nhất 5 câu ở mỗi phần." : $"Phần {code} của đề FULL phải có đúng {FullExamStructure.Section(level,code).Count} câu.");
        }
        await using var h=Command(c,tx,"SELECT EXISTS(SELECT 1 FROM exam_question eq JOIN question q ON q.question_id=eq.question_id LEFT JOIN question_group g ON g.question_group_id=q.question_group_id WHERE eq.exam_id=@id AND (q.taken_down_at IS NOT NULL OR g.taken_down_at IS NOT NULL))",("id",examId));if((bool)(await h.ExecuteScalarAsync(ct))!)throw Conflict("Đề chứa câu hoặc nhóm đã bị gỡ.");
        await using var groups=Command(c,tx,"SELECT EXISTS(SELECT q.question_group_id FROM exam_question eq JOIN question q ON q.question_id=eq.question_id WHERE eq.exam_id=@id AND q.question_group_id IS NOT NULL GROUP BY q.question_group_id HAVING COUNT(*)<>(SELECT COUNT(*) FROM question member WHERE member.question_group_id=q.question_group_id) OR MAX(eq.sort_order)-MIN(eq.sort_order)+1<>COUNT(*) OR ARRAY_AGG(q.question_id ORDER BY eq.sort_order)<>(SELECT ARRAY_AGG(member.question_id ORDER BY member.sort_order) FROM question member WHERE member.question_group_id=q.question_group_id))",("id",examId));if((bool)(await groups.ExecuteScalarAsync(ct))!)throw Conflict("Đề phải giữ nguyên toàn bộ câu hỏi theo thứ tự của từng nhóm.");
        await using var audio=Command(c,tx,"SELECT EXISTS(SELECT 1 FROM exam_question eq JOIN question q ON q.question_id=eq.question_id LEFT JOIN question_group g ON g.question_group_id=q.question_group_id WHERE eq.exam_id=@id AND eq.section_code='LISTENING' AND COALESCE(g.audio_key,q.audio_key) IS NULL)",("id",examId));if((bool)(await audio.ExecuteScalarAsync(ct))!)throw Conflict("Mỗi câu nghe cần audio riêng hoặc audio dùng chung của nhóm.");
        await using var m=Command(c,tx,"SELECT vocabulary_minutes,grammar_reading_minutes,listening_minutes FROM exam WHERE exam_id=@id",("id",examId));await using var mr=await m.ExecuteReaderAsync(ct);if(!await mr.ReadAsync(ct)||mr.GetInt16(0)<=0||mr.GetInt16(1)<=0||mr.GetInt16(2)<=0)throw Conflict("Mỗi phần phải có thời gian dương.");
        if(type=="FULL" && (mr.GetInt16(0)!=FullExamStructure.Section(level,"VOCABULARY").Minutes || mr.GetInt16(1)!=FullExamStructure.Section(level,"GRAMMAR_READING").Minutes || mr.GetInt16(2)!=FullExamStructure.Section(level,"LISTENING").Minutes))throw Conflict("Thời gian đề FULL phải đúng cấu trúc đã chốt.");await mr.CloseAsync();
        await using var x=Command(c,tx,"SELECT EXISTS(SELECT 1 FROM exam_question eq JOIN question q ON q.question_id=eq.question_id JOIN exam e ON e.exam_id=eq.exam_id WHERE eq.exam_id=@id AND(q.level_code<>e.level_code OR q.level_code<>@level OR q.section_code<>eq.section_code))",("id",examId),("level",level));if((bool)(await x.ExecuteScalarAsync(ct))!)throw Conflict("Câu và đề phải cùng cấp và phần.");
    }

    private static async Task<IReadOnlyList<ExamDraft>> ReadExamsAsync(
        NpgsqlConnection c, NpgsqlTransaction? tx, IReadOnlyList<long> ids, CancellationToken ct)
    {
        if (ids.Count == 0) return [];
        await using var cmd = Command(c, tx, """
            SELECT e.exam_id,e.level_code,e.exam_type,e.title,e.status,e.cloned_from_id,e.published_at,e.reviewed_at,
                   e.vocabulary_minutes,e.grammar_reading_minutes,e.listening_minutes,
                   eq.section_code,eq.question_id,q.question_group_id
            FROM exam e LEFT JOIN exam_question eq ON eq.exam_id=e.exam_id
            LEFT JOIN question q ON q.question_id=eq.question_id
            WHERE e.exam_id=ANY(@ids) AND e.exam_type<>'GENERATED'
            ORDER BY e.exam_id,eq.section_code,eq.sort_order
            """, ("ids", ids.ToArray()));
        var exams = new Dictionary<long, ExamDraft>();
        var items = new Dictionary<(long, string), List<ExamSelection>>();
        var groups = new HashSet<(long, string, long)>();
        await using var r = await cmd.ExecuteReaderAsync(ct);
        while (await r.ReadAsync(ct))
        {
            var id = r.GetInt64(0);
            if (!exams.ContainsKey(id))
            {
                var sections = new List<ExamSectionWrite>();
                var codes = new[] { "VOCABULARY", "GRAMMAR_READING", "LISTENING" };
                for (var i = 0; i < codes.Length; i++)
                {
                    var selections = new List<ExamSelection>();
                    items.Add((id, codes[i]), selections);
                    sections.Add(new(codes[i], r.GetInt16(8 + i), selections));
                }
                exams.Add(id, new(Id(id), r.GetString(3), r.GetString(1), r.GetString(2), sections,
                    Txt(r, 4) ?? "DRAFT", NullId(r, 5), Dtt(r, 6), Dtt(r, 7)));
            }
            if (r.IsDBNull(11)) continue;
            var code = r.GetString(11);
            var group = NullLong(r, 13);
            if (group is null) items[(id, code)].Add(new("QUESTION", Id(r.GetInt64(12)), null));
            else if (groups.Add((id, code, group.Value))) items[(id, code)].Add(new("QUESTION_GROUP", null, Id(group.Value)));
        }
        return ids.Where(exams.ContainsKey).Select(id => exams[id]).ToArray();
    }

    private static async Task<ExamDraft?> ReadExamAsync(NpgsqlConnection c, NpgsqlTransaction? tx, long id, CancellationToken ct) =>
        (await ReadExamsAsync(c, tx, [id], ct)).FirstOrDefault();

    private async Task<T> UseAsync<T>(Func<NpgsqlConnection,Task<T>> operation,CancellationToken ct){
        if(string.IsNullOrWhiteSpace(connectionString))throw new CurriculumUnavailableException();
        try{await using var c=new NpgsqlConnection(connectionString);await c.OpenAsync(ct);return await operation(c);}
        catch(PostgresException e) when(e.SqlState=="23505" && e.ConstraintName=="ux_question_topic_name"){ct.ThrowIfCancellationRequested();throw Conflict("Tên chủ đề đã tồn tại trong cấp này.");}
        catch(PostgresException e) when(e.SqlState=="23505"){ct.ThrowIfCancellationRequested();throw Conflict("Nội dung đã tồn tại hoặc trạng thái không cho phép thao tác.");}
        catch(Exception e) when(e is NpgsqlException or TimeoutException or ArgumentException){ct.ThrowIfCancellationRequested();throw new CurriculumUnavailableException(e);}
    }
    private static NpgsqlCommand Command(NpgsqlConnection c,NpgsqlTransaction? tx,string sql,params(string Name,object? Value)[] ps){var cmd=new NpgsqlCommand(sql,c,tx){CommandTimeout=5};foreach(var p in ps)cmd.Parameters.AddWithValue(p.Name,p.Value??DBNull.Value);return cmd;}
    private static string Id(long id)=>id.ToString(CultureInfo.InvariantCulture);
    private static string? Txt(NpgsqlDataReader r,int i)=>r.IsDBNull(i)?null:r.GetString(i);
    private static long? NullLong(NpgsqlDataReader r,int i)=>r.IsDBNull(i)?null:r.GetInt64(i);
    private static short? NullShort(NpgsqlDataReader r,int i)=>r.IsDBNull(i)?null:r.GetInt16(i);
    private static string? NullId(NpgsqlDataReader r,int i)=>r.IsDBNull(i)?null:Id(r.GetInt64(i));
    private static DateTimeOffset? Dtt(NpgsqlDataReader r,int i)=>r.IsDBNull(i)?null:new DateTimeOffset(r.GetDateTime(i));
    private static Dictionary<string,short> Minutes(IReadOnlyList<ExamSectionWrite> sections)=>sections.ToDictionary(s=>s.Code,s=>s.Minutes);
    private static BankAuthoringException Conflict(string message)=>new(BankAuthoringFailure.Conflict,message);
}
