# BF-02 — Frontend-first Completion Readiness

Ngày 14/12/2026. Nhánh ThanhHTHE194166. HEAD 282210506e66dd9174ed456819b7264cfceab22c.

Audit / Technical Review / Planning, Checkpoint 1–8. **Các task mới là PROPOSED — NOT APPROVED. Không triển khai source trong phiên này.** Kế thừa ID roadmap, đối chiếu lại nguồn hiện tại; không dùng approval A01 để suy ra approval writing hoặc A03.

## 1. Executive Summary

**GO để đề nghị approval A03; chưa được triển khai trước approval cụ thể, chưa đủ điều kiện đóng BF-02.** Trong 21 FR: 15 PARTIALLY COMPLETED, 2 INCORRECT, 4 NOT IMPLEMENTED theo source review. Không FR nào đủ bằng chứng COMPLETED toàn nghiệp vụ trong phiên này. Đây không phải tỷ lệ phần trăm hoàn thành.

Live APIs đã có cho Kana, quiz, grammar, mastery, progress. Frontend vẫn thiếu error states, response guards, cleanup, refresh grammar, mastery các loại mục và dashboard composition. Writing không chỉ thiếu API: evaluator, per-stroke counters/hint, authoritative grade và persistence chưa có. Statistics và Badge chưa có pipeline chính thức. UI demo/localStorage không chứng minh postcondition nghiệp vụ.

39/39 frontend tests, lint, architecture check và production build đã chạy PASS. Authenticated Backend E2E, database integration, Safari/touch/pen chưa kiểm trong phiên này. Build có cảnh báo chunk >500 kB.

Database chính thức PostgreSQL/Npgsql. Tìm thấy SQL Server reference không có hậu tố (1), đang untracked trong migration directory. Không chạy SQL. Nếu commit file ở vị trí này, workflow wildcard sẽ đưa T-SQL vào psql; đây là rủi ro tĩnh, chưa phải CI failure đã quan sát.

## 2. Git Status

VERIFIED: HEAD 2822105; hai commit trước b6d1733 A01 routing và ea9d5a7 integration. Tracked tree sạch khi kiểm đầu phiên. Kiểm sau có `?? db/migration/Komorebi_SQLServer_Local.sql`; file không thuộc HEAD/merge đã ghi nhận. Giữ nguyên nội dung user. Agent chỉ tạo báo cáo này; build sinh ignored dist theo script sẵn có.

Không fetch nên độ mới so với remote UNVERIFIED. Không pull, merge, rebase, reset, checkout, stash, commit hoặc push. Không coi SQL reference untracked là schema change do agent.

## 3. Rules đã đọc

Đã đọc lại AGENTS.md; CLAUDE.md; .specify/memory/constitution.md 1.0.0; docs/process/workflow.md; docs/process/ai-tools.md; docs/frontend/architecture.md 1.0.0; docs/frontend/DESIGN.md 1.0.0; PR template; frontend/db workflows; README root/frontend/backend. Links và hashes ở Appendix A.

Không tìm thấy bộ Project Rules/Coding Guidelines/Branch Policy/Auth Guidelines riêng; dùng nguồn có thật trên. AGENTS cho phép ghi docs và yêu cầu plan approval. Constitution: DATA-01/02, API-01, SEC, ARCH-06/08/09/10, ENG-04/05/06 áp dụng. Foundation approval history không xác minh remote; không vì vậy bỏ qua instruction hiện hành. Workflow yêu cầu review độc lập trước merge, không tự bịa thêm approval trước implementation nếu chưa có quy định đó.

CLAUDE: BF-02 Hoàng Thành, BF-01 Cường, BF-03 Công Thành, BF-04 Minh, BF-05 Hoàng. Không tự sửa source owner khác.

## 4. Specifications đã đọc

Requirement v1.3: BF-02 flow, 21 FR, BR-12–18/35 và BR-24/27/31, NFR liên quan. Đọc specs/001-database/data-model.md; specs/002-backend-skeleton/spec.md/tasks.md; specs/005-api-bf02/public-kana.md; specs/009-fe-skeleton/spec.md/plan.md/tasks.md; CORE/SHELL templates và screen plan v1.3. Frontend/backend foundation còn Draft; T005/T006 frontend chưa đủ review/Safari-touch evidence. Public Kana spec không phải writer spec.

Đọc lại các hồ sơ kế thừa: SCHEMA_COMPATIBILITY, CORE_SPEC_STROKE_EVALUATION v0.1, TECHNICAL_SPIKE, PROPOSED_API_CONTRACTS, REVISED_ROADMAP, FIRST_TASK_IMPLEMENTATION_PROMPT; A01 SHELL v0.2, plan/test plan/prompt; implementation report/results; C02/C01 agenda. Chúng nằm trong workspace tài liệu, danh mục ở Appendix A. CORE/thresholds/stateful session/new contracts vẫn NOT APPROVED. Header A01 cũ còn PROPOSED phải đọc cùng approval D9 user đã cho và implementation report sau đó.

## 5. API Contracts đã đọc

Đọc current 12 contracts: kana-public; bf02-study; bf02-kana-quiz; bf02-vocabulary-quiz; bf04-content; bf04-grammar-exercises; bf03-catalog; bf01-account; bf01-password-reset; bf05-assignments; bf05-gradebook; bf04-exam-attempts, cùng docs/api/README.

40 operations inventory: 12 trực tiếp Kana/study/quiz/grammar, 28 supporting/adjacent. Không có nghĩa BF-02 phải implement lại toàn bộ 28 operations. Assignments/gradebook version 0.1.0; các contract còn lại 1.0.0. Appendix B chứa nguyên current contracts để tra từng parameter, body, required, nullable, enum, response, error và security. Local contracts là nguồn đối chiếu; GitHub approval history UNVERIFIED.

## 6. Ponytail Status

VERIFIED: plugin cache 5.4.0, manifest, skills và active flag chế độ full hiện diện. Đã đọc ponytail/SKILL.md và ponytail-review/SKILL.md. Áp dụng scope/call-site review, reuse trước, stdlib và existing dependencies, không wrapper song song, không cắt validation/security/a11y. Không cài lại hoặc đổi config. Ponytail không thay BA/QA/owner approval hoặc chứng minh evaluator.

## 7. Database Provider Assessment

VERIFIED_STATIC: Infrastructure.csproj có Npgsql EF PostgreSQL 8.0.11, Npgsql 8.0.9; Program/KanaRegistration đăng ký Npgsql/UseNpgsql. Stores dùng NpgsqlDataSource và PostgreSQL SQL. Canonical schema V001__init.sql + V002__seed_kana.sql. Không có bằng chứng provider runtime đã chuyển SQL Server; chưa kết nối DB, không in connection string.

SQL Server local là reference. Không thể trỏ Npgsql vào SQL Server bằng đổi connection string. Provider/query changes ngoài scope và bị cấm. Frontend chỉ gọi API, không gọi DB trực tiếp.

## 8. SQL Server / PostgreSQL Comparison

Không tìm thấy đúng tên Komorebi_SQLServer_Local(1).sql trong hai workspace. Tìm thấy db/migration/Komorebi_SQLServer_Local.sql, untracked. Header ghi SQL Server 2019+, nguồn V001/V002, tạo KomorebiLocal, 25 tables/7 views/208 Kana. Có CREATE DATABASE, USE, GO và guard empty DB; chưa chạy.

| Hạng mục | PostgreSQL | SQL Server reference | Kết luận |
|---|---|---|---|
| Tables/fields | 25 CREATE TABLE | 25, cùng tập tên; audit_log.[action] là escaping tên action | So cấu trúc tĩnh, chưa chứng minh equivalence engine |
| Types | BIGINT identity, TEXT/VARCHAR, BOOLEAN, UUID | BIGINT IDENTITY(1,1), NVARCHAR, BIT, UNIQUEIDENTIFIER | Backend mapping khác; API ID vẫn string |
| Time | TIMESTAMPTZ, now, vn_date | DATETIMEOFFSET(6), UTC defaults, SWITCHOFFSET +07:00 | Cùng ý định VN day, chưa boundary test |
| Writing | TRACE iff passed NULL; đủ errors/hint cho writing | Explicit OR predicates cùng ý định | Không đổi null thành false; không coi CHECK là evaluator |
| Mastery | PK learner/item, stored1–5; no row=0 | Cùng PK/range/date | API virtual level0 hợp lệ |
| Search/case | lower-email unique, regex, unaccent, GIN/trigram | CI_AS_SC email + filtered unique, enum BIN2, LIKE, f_unaccent, B-tree | Không hứa collation/search/security predicates tương đương |
| Clone FK | ON DELETE SET NULL | NO ACTION/default, yêu cầu clear clones trong transaction | Khác hành vi xóa; owner content/BE, không FE patch |
| Views | 7, XP/streak/due/progress/teacher/exam/submission | 7, rewrite aggregation/time SQL | Business intent gần nhau; runtime parity UNVERIFIED |
| Seeds | Probe xác nhận 208 Kana | Header/INSERT cùng thiết kế208, chưa so từng giá trị | Không chạy seed, không hứa hai DB identical |
| Discovery | db.yml/AGENTS dùng db/migration/*.sql → psql | Reference nằm trong wildcard | Nếu commit tại đây sẽ bị psql parse T-SQL; rủi ro tĩnh chưa chạy CI |

Giữ nguyên reference; cần user/DB owner quyết định vị trí lưu riêng ở task khác. Workflow hiện dùng shell wildcard, không phải Flyway chỉ chọn tên V00N.

## 9. Database Constraints Impact

study_item: KANA/KANJI/WORD/GRAMMAR và level theo loại. COMBO được hiển thị/nghe/quiz nhưng không có mastery, không tính bảng%, không luyện như chữ đơn. Không loại COMBO khỏi toàn bộ bảng/quiz.

mastery: no row=0, stored1–5, >=4 mastered, due_on DATE. Pass từ0→1 ngày mai; fail từ0 vẫn0; pass due tăng cap5 theo1/2/4/8/16 ngày; pass sớm không đổi; fail existing→1 ngày mai. Reuse PostgresPracticeMastery.ApplyAsync, không tự tăng FE.

practice_attempt: 7 activity enums; GRAMMAR iff version not NULL; TRACE iff passed NULL; writing phải có errors/hint, others NULL; số không âm; unique(learner,client UUID). CHECK pass⇒errors<=2/nohint không chứng minh đủ nét/chữ đúng/time. TRACE2XP/no mastery; writing pass10/fail0 theo BR17, cap3 positive-XP lượt/item/VNday. Transaction/learner lock/UUID patterns hiện có ở quiz và grammar.

XP/streak/progress derived views đủ current aggregates. passed_today hiện chưa exclude COMBO nếu quiz tạo pass: BE-GOAL, FE không subtract phỏng đoán. Assignment schema đủ lưu kết quả bộ chữ; code hiện chỉ RecordGrammarAsync, writer completion chưa có. Quiz/TRACE không hoàn thành bộ chữ BR31.

Không có raw strokes/start/duration/template version, mastery before/after hoặc award ledger. Aggregate writing result lưu được có điều kiện; durable replay/resume/history không tự có. Không nhét JSON vào audit_log, notification hoặc teacher_comment.

## 10. Requirement Traceability Matrix

Actor: Learner; Guest chỉ nội dung công khai; Teacher theo LearnerAccess hiện tại. Trigger: mở bảng/luyện/quiz/grammar/review/dashboard. Precondition: ACTIVE/password_ready/cookie với API private; item/content/template/media hợp lệ. Main flow: xem→luyện/quiz/grammar→server grade→transaction attempt/XP/mastery/assignment→đọc progress/review. Alternatives: due/low/new, early/due/unlearned, COMBO, TRACE. Exceptions: auth, unsupported/hidden/version, expiry/network/retry/duplicate/concurrent close. Postcondition phải là own result lưu chính thức, không phải demo state.

Matrix chi tiết 21 FR, từng implementation/evidence/status/severity/task tại Appendix C. COMPLETED/PARTIALLY COMPLETED/NOT IMPLEMENTED/INCORRECT/UNVERIFIED/N/A là trạng thái nghiệp vụ. VERIFIED_STATIC/VERIFIED_EXECUTED/INFERRED/PROPOSED/BLOCKED là mức bằng chứng, không trộn hai hệ. INCORRECT mô tả demo logic sai, không khẳng định demo đang ghi DB.

## 11. API Compliance Matrix

Appendix D: 40 operation, owner/FR, method/path, auth/authz, headers, parameters/request/response/error/paging, BE class.method/line, FE consumer và mismatch. Appendix B giải quyết shared schema refs, required/nullable/enums cho từng operation; không suy field API từ column DB.

Existing httpClient: cookie credentials, JSON snake_case, ID string, uppercase enums; mutation marker X-Komorebi-Request:1; Program kiểm thêm Sec-Fetch-Site. AccountSession: HttpOnly SameSiteStrict cookie15min không sliding; ACTIVE/stamp kiểm mỗi request; LearnerAccess LEARNER/TEACHER + password_ready. Runtime security chưa kiểm; không coi request marker một mình là mọi CSRF protection.

Quiz encrypted ticket owner/item/UUID/correctindex, expiry20min khác auth15min. Invalid/expired ticket dùng existing400, không tự thêm409/errorcode. No targeted item quiz parameter, no review cursor. Review max100 đúng contract nhưng chưa đủ “mọi mục” FR403. Kana quiz BE thêm audio_reading chưa declare trong Kana quiz OAS; additionalProperties không cấm nên chưa chứng minh invalid payload. BF04 một số401/403 chỉ description: documentation gap với error schema đầy đủ, không tự sửa OpenAPI. Constitution envelope vẫn error_code/message/request_id.

## 12. Current Flow Assessment

Kana: router→PracticeFlowPage live dispatch→PublicKanaPage/usePublicKana→kanaApi→KanaController.List→PostgresPublicKanaReader/EF→study_item. Own mastery: studyApi→StudyProgressController.Item→PostgresStudyProgress.ItemAsync→mastery; errors bị nuốt.

Quiz: URL→quizSettings→form hiện tại→useKanaQuiz.start→kanaQuizApi→KanaQuizController→PostgresKanaQuizStore GetItems/GetVocabulary→questions/tickets. Answer token+option_index→server decrypt/ownership/expiry/grade→RecordAsync transaction attempt+XP cap+PostgresPracticeMastery→server result→FE score/XP. Pipeline thật có trong source; chưa runtime DB/auth verification.

Grammar: PUBLISHED list/detail→exercises version→form UUID+answers→GrammarExercisesController→PostgresGrammarExercises.SubmitAsync→all-correct grade→attempt/XP/mastery/RecordGrammarAsync transaction→result. FE setResult chưa invalidate list.

Writer/game: PracticeFlowPage→DemoPracticePage/usePracticePage→static library/length check/client clock hoặc makeQuiz→stored.record→progress.js/localStorage. Không có writer Controller/Service/Repository/DB path. Progress/dashboard live→studyApi→PostgresStudyProgress/views. Statistics demo component bị live progress dispatcher bypass.

## 13. Frontend Gap Analysis

Writer: unknown item fallback mục đầu; một path đủ dài có thể đạt demo; rejected toàn lượt thay vì cùng nét; hint không official; scale0–100 không theo109viewBox/letterbox; pointercancel gọi end; word error/reset semantics chưa đúng; không server save.

Kana: img SVG tĩnh chưa có thứ tự minh họa; mastery loading/error cùng null, không retry riêng; adapter bỏ audio_key/script/group. Quiz: A01 resolver giữ đúng approved policy; thiếu guards/abort/expiry recovery; audio fallback; count đổi radio cần browser regression mới.

Review: max100, filter local không pagination; chỉ GRAMMAR có per-item action; KANA global quiz default HIRAGANA dù due có thể KATAKANA; payload review thiếu script; vocab global không targeted. Progress lọc bỏ TOPIC. Kanji/WORD detail chưa consume own mastery.

Grammar: MASTERED query chưa init như DUE, submit không refresh DUE/MASTERED, detail mastery chỉ sau result. Dashboard mới có live summary, hai cards learning/assignments chỉ link/static; thiếu current-level%, first topic ordered<100%, deadline list. Settings BF01 đã save thật nhưng BF02 grid/hint/audio/furigana chưa consume qua public interface.

Pronunciation: six examples không có filename mapper mong đợi, device voice fallback không đạt NFR05; audio element thiếu playback error UI. Paired listening chưa có; game còn demo/local persistence.

## 14. Root Cause Analysis

Live và demo cùng dispatcher nhưng không chung server pipeline. Chưa approved CORE/contract và evaluator; nối POST không sửa được demo grade. A01 root cause đã xử lý, không lặp fix routing. Hook/adapter thiếu state và trust-boundary guarantees; tests thiên helper/query. Public exports BF01/03/05 chưa có khiến integration bị owner boundary. Aggregate schema không phải history/award ledger. Có UI/API/method không đồng nghĩa đạt business postcondition.

## 15. Must Completion Plan

Giữ13 Must: FR201 A03/A08/A10;301 B01/B05/C02/C03/C04/C05/C06;302 C02–06/C11;305 C02–05/C11;306 C01/C06/C11/BE-WRITE;401 A04/A05/A10/A11/B06/D06;402 A01/A04/A05/B06/D06;403 A07/C07/BE-REVIEW/writer;404 A03/B03/D02/D03;405 A01/A04/A05/A10/D06;503 A06/D03/D06;801 D06/BE-WRITE;805 B04/D01/D02/D04/BE-GOAL.

Điều kiện đóng: đúng từng FR/BR, all modes, own results, all due reachable, four types mastery, full6dashboard fields, real persistence và authenticated/device evidence. Không fake writer API để đóng Must. Proposed sequencing: A03→A04→A05→A06→A11→A07; A08/A10 theo media/design; consumers/dashboard sau owner exports; approved CORE/spike rồi writer FE preparation và BE integration. C02 vẫn gate writing nhưng không chặn mọi FE ready task.

## 16. Should Completion Plan

FR303→C10: duration/server timing chờ review, demo30s không approved. FR802→B04/D06/BE-WRITE: current XP display có, toàn contribution/cap còn integration. FR804→C08/BE-STATS: count feasible, newly-mastered history chưa chứng minh. FR901→A09/A10: map licensed lesson audio đúng ví dụ và playback các browser. Không loại Should vì deadline.

## 17. Could Completion Plan

FR307→C10 approved writer + audio; FR803→C09 permanent awards BLOCKED; FR902→A12 paired dataset/audio/choice feedback; FR904→B02 reuse real Kana quiz count5. Giữ scope và gates riêng, không bỏ Could. FR304 Should BF03 ngoài mẫu số21; D07 chỉ cross-flow, cần owner.

## 18. Frontend Readiness Classification

A FRONTEND READY: có thể đề nghị task FE không cần API mới, chưa phải approved/done. B PARTIALLY READY: còn media/owner/CORE/integration. C BACKEND DEPENDENCY: contract/service/delivery thiếu. D SCHEMA CONSTRAINT/BACKLOG: chưa chứng minh dữ liệu dưới Freeze. Một FR có nhiều subscope; mapping từng FR ở Appendix C.

## 19. Writing Technical Feasibility

VERIFIED_STATIC probes: 212SVG/964paths, ID -s1… tuần tự, tất cả viewBox0 0 109109; 296MP3. PG seed208Kana:46BASIC+25VOICED+33COMBO mỗi script; đủSVG cho142noncombo và fileaudio cho208Kana theo current mapper. Không chứng minh toàn catalog Kanji N5/N4 vì chưa đọc DB. Six pronunciation examples thiếu expected word-unicode MP3; presence lesson files chưa chứng minh đúng content mapping.

あ03042 có3paths, 学05b66 có8. Ordered paths/direction/viewBox là input, chưa evaluator. DOCTYPE/internal kvg namespace cần trusted offline normalization và runtime parser cấm DTD/external entities nếu thiết kế được duyệt; không inject raw SVG/client URLs. KanjiVG CC BY-SA3.0 và OpenJTalk/Mei CC BY3.0 cần giữ attribution. Không sửa assets. Regex probe không chứng minh geometry/audio correctness/accuracy.

BR14 yêu cầu mọi nét, <=2 lỗi, no hint, ba lỗi cùng nét tự hint/fail; không quy định numeric shape/direction thresholds. Order/direction/shape là evaluator proposal cần spike. Cần rect→viewBox uniform scale/letterbox, pointer/DPI/resize/cancel, per-stroke+total errors và retry dedup, hint setting không vô hiệu BR14.

| Tiêu chí | A Submit toàn transcript, BE replay | B Start/ordered events/submit | C Local preview + batch/receipts candidate |
|---|---|---|---|
| BR14/FR301–307 | Replay submitted strokes/counters/hints | Authoritative counters trên events đã nhận | Cần chứng minh counters/hints/coverage |
| Forged grade/history | Regrade chống forged pass, không chứng minh client không bỏ errors/hint | Không quên events đã nhận; vẫn có thể bỏ event trước gửi/mở lượt mới | Signed chain không tự chặn fork về token cũ |
| FE complexity | Buffer/provisional/retry UUID | Sequence/acks/queue/reconcile | Batch/receipts chưa thiết kế, không mặc định đơn giản |
| BE complexity | Trusted parser/evaluator/replay/store | Thêm state/TTL/locks/cleanup | Tùy design, chưa implementation |
| Requests/latency | Một submit, payload lớn, retry whole | Start+events/batches+submit, benchmark RTT/local preview | Tradeoff batch/ack cần đo |
| Expiry/restart | Auth15min; challenge cần trusted start, client clock không đủ | TTL/auth; volatile state mất thì reject/restart rõ | Phải chốt lifetime/rollback/restart |
| Multi-instance | Pure replay ít session state; timing/history vẫn vấn đề | In-memory một instance không đủ transparent scale; shared state/sticky cần review | Stateless proof không tự ngăn forks |
| Idempotency/transaction | UUID unique chống duplicate insert; changed payload cần contract | Event dedup/concurrent finalize + UUID unique | Không lạm dụng cột lưu hash/JSON; all atomic |
| Schema Freeze | Aggregate lưu được, transcript không durable | Final aggregate lưu được, temporary state không schema change | Feasible có điều kiện, chưa chứng minh requirement |
| Effort/NFR | Include replay/parity/security/corpus | Include network/deployment/races/TTL | Discovery trước estimate, không chọn vì nhanh/ít API |

**Chưa chọn architecture.** C02 review trước C01 contract. C03 spike10Kana+10Kanji chỉ feasibility, chưa đại diện mọi chữ. Draft32samples/TTL/thresholds/falseaccept5%/falsereject10% chưa approved; corpus người thật, holdout, FE/BE parity và device/performance cần evidence riêng. Không coi spike3–4h là production evaluator.

## 20. Frontend Completion Roadmap

Giữ38 parentIDs A00, A01–12, B01–07, C01–11, D01–07. Appendix E có owner/effort/current→expected/solution/contracts/DB/BE/files/deps/AC/tests/risk/start/end cho từng task. P0/P1/P2 task priority không thay FR MoSCoW. Mỗi task một phiên<=4h; vượt scope phải split/approval trước. Start/end là conditions, chưa cam kết calendar/resource.

A01 IMPLEMENTED — PARTIALLY VERIFIED;21unitPASS, fullDoD pending. A00 chỉ gateA01 đạt, không fullBF02done. A03 đề xuất2–3h thay1–2h cũ do explicit boundary validation/tests. Các task khác chưa tự đổi completion.

Child packages kế thừa: C02.1 FE template/normalize, .2 FE evaluator, .3 C# evaluator, .4 parity/security/perf, mỗi3–4h; không nằm trong C02review2–3h. C03.1 feasibility, .2 corpus, .3 calibration, .4 holdout/parity, mỗi3–4h; thiếu data thì gate pending. Exact files/AC của production CORE phải chốt sau design/spike, không giả đã approved.

Estimate cũ91–130h + core/spike21–28h + sixBEtasks17–23h =129–181h chỉ lịch sử sơ bộ theo giả định architecture; không phải forecast fullBF02, chưa gồm Stats/Badge delivery/wait/resource/discovery. BE-WRITE.1/.2 cũ giả định stateful nên phải re-estimate sau lựa chọn, không kế thừa ba operations như quyết định.

## 21. File-level Change Plan

PROPOSED, phiên này chỉ report. KEEP mọi Backend/db/migrations/contracts/requirements/Constitution/deps; không REMOVE file nào.

| Decision | Files | Task / lý do |
|---|---|---|
| KEEP | quizSettings.js, quiz-navigation.test.js | Reuse A01, không duplicate resolver |
| MODIFY A03 | practice/model/usePublicKana.js | Keyed mastery state/error/retry/cancel |
| MODIFY A03 | practice/pages/PublicKanaPage.jsx | Loading/error/retry/a11y, reuse shared UI |
| MODIFY A03 | practice/api/studyApi.js | Exact existing response guard tại trust boundary |
| CREATE A03 | frontend/tests/kana-mastery.test.js | Test contract/AC riêng bằng existing Node; không dependency |
| MODIFY later | kanaQuizApi.js, useKanaQuiz.js, KanaQuizPage.jsx | A04/A05/A11 guard/error/cleanup |
| MODIFY later | usePublishedGrammar.js, PublishedGrammarPage.jsx, GrammarExercises.jsx | A06 refresh/selection |
| MODIFY later | useStudyProgress.js, StudyProgressPage.jsx | A07/A11/B04/C07; reuse dashboard mới |
| MODIFY later | audio.js, AudioCue.jsx, library.js | A09/A10/A12, correct licensed media |
| MODIFY later | usePracticePage.js, PracticeFlowPage.jsx, Practice.module.css | A02 guard; approved B01/B02/C04/C05 |
| MODIFY owner only | account/dictionary/classes/practice index.js, PublicDictionaryDetail.jsx, LiveAssignmentsPage.jsx, shared Furigana nếu cần | Public exports/consumer, không deep import/copy caller |
| CREATE conditional | Writer evaluator/state/adapter/tests dưới practice | Tên file chính xác chốt trong approved CORE/C01; không invent file như đã tồn tại |
| KEEP user file | Komorebi_SQLServer_Local.sql untracked | Không move/delete; owner quyết định migration wildcard riêng |

Các task later không phải scope A03; nếu cần thêm file thứ5 A03 phải dừng xin điều chỉnh trước.

## 22. Backend Dependencies

| Dependency | Current→expected / AC | Schema / contract / effort |
|---|---|---|
| BE-WRITE | Missing evaluator/controller/store→trusted grade, errors/hint, atomic result/XP/mastery, UUID/races | Aggregate đủ; C02/C01 approval; three3–4h packages cũ conditional architecture |
| BE-REVIEW | LIMIT100/no script/continuation→mọi due reachable, correct context | No schema change; contract trước,3–4h candidate |
| BE-GOAL | COMBO counted→exclude COMBO distinct VNday regression | No new schema/API field,2–3h |
| BE-ASSIGN-WRITE | Only grammar completion→KANA/KANJI writepass sets, close/membership races | BF02/BF05 approval, no DB change,3–4h |
| BE-STATS.0/.1 | Prove newly-mastered replay; count attempts7/30/90 | 3–4h feasibility +3–4h count query conditional; fullFR blocked |
| BE-BADGE | Missing permanent award ledger/API | BLOCKED Freeze, chưa estimate/approved solution |
| D06 environment | Runtime auth/fixtures chưa kiểm | Local riêng do owner/QA cấp; không tự chạm cloud/shared DB |

## 23. Database Schema Freeze Compliance

Không SQL execution/DB connection/migration/seed/data/provider/connection string/schema/index/view change. Không lạm dụng cột business để lưu JSON. Report đọc schema, không cập nhật schema. SQL untracked là file user, giữ nguyên. A03 chỉ4FEfiles, không Backend/OpenAPI/deps. Stats/Badge không được đổi schema để hoàn thành.

## 24. Statistics và Badge Feasibility

Attempt count7/30/90: practice_attempt từng lượt viết/câuquiz/grammar + exam_attempt SUBMITTED, VNday; TRACE/fail completed là activity, abandoned exam không coi submitted. Query khả thi không schema change, nhưng chưa API/service/FE chính thức.

Current mastered lấy mastery>=4; không được đổi nhãn thành newly-mastered trong khoảng. updated_at chỉ latest, không transition history. Replay từ attempt logs có điều kiện: phải chứng minh log đầy đủ từ0, stable order/rules/catalog/initial state; chưa có evidence. Không khẳng định replay bất khả thi tuyệt đối, cũng không hứa chính xác.

best_streak>=7 có thể suy ra một mốc nếu logs đầy đủ, chưa full Badge implementation. Permanent bảng/topic/N5 awards không chứng minh bằng current mastery/current catalog khi mastery tụt hoặc catalog thay đổi. Không localStorage/current100%/notification award ledger. FullFR803 BLOCKED; fullFR804 newly-mastered pending feasibility.

## 25. Backlog

Giữ FR804Should/FR803Could pending dưới Freeze; không drop. Challenge303, listen-write307, pronunciation901, pair-listening902, game904 giữ roadmap/gates. FR304Should BF03 ngoài21FR vẫn giữ integrationD07. Security/parity/device/NFR evidence thiếu là pending work, không done vì unit/build.

## 26. Testing Plan

Fresh executed trên HEAD2822105: npm test39/39PASS (21A01+18existing); lintPASS136files; architecturePASS118modules; buildPASS654modules. JS531.70kB/gzip154.72kB, CSS55.09kB/gzip10.48kB; warning chunk>500kB. Static assets/seed probes mục19.

Không chạy backend build/tests, SQL/schema tests/migrations, authenticated E2E, browser hoặc Safari/touch/pen trong phiên này. Browser evidence A01 cũ không coi fresh PASS sau radio UI merge. Không kết luận Backend không tồn tại chỉ vì chưa kết nối.

Test plan bổ sung ở Appendix F. Fixtures/mocked HTTP chỉ automated tests và ghi rõ; không fake runtime API/localStorage để báo hoàn thành. D06 cần approved local isolated environment/fixtures; không tự đổi DB chung.

## 27. Acceptance Criteria

Toàn BF02: giữ21FR/priorities;13Must có main/alternative/exception evidence, đúng BR, official persistence, API/owner/Freeze compliant; runtime/DB/device tests tương ứng. Stats/Badge chưa chứng minh thì không fullDoD. A03AC ở mục32; làm A03 không tự đóngFR201/404 vì còn illustration/consumer/integration.

## 28. Risks và Blockers

P0 writing demo grade không chứng minh đúng chữ/hint, không official save. P1 SQL reference trong PG wildcard, COMBO goal, due100/context, silent mastery failure, stale grammar, dashboard/settings gaps. P2 history Statistics/Badge, media mapping/game demo, bundle warning. Severity không thay FR priority. Owner/API/CORE approvals, corpus/devices/testenv là blockers; writer blocker không chặn A03.

## 29. Approval Decisions

Appendix G giữ D1–D9 theo evidence. D9 approval chỉ A01; A00 chưa full approval gate. User cần duyệt A03 scope4files/AC/test/2–3h. Writing architecture/CORE/thresholds/API, owner exports, Statistics/Badge feasibility cần review/approval riêng. SQL reference location cần user/DB owner quyết định ở task khác, không chặn A03. Không tự phê duyệt thay owner khác.

## 30. Rules Compliance / Constitution Self-check

DATA01/02 PASS scope, no writes; runtime constraints UNVERIFIED. API01 PASS no new contracts/fields; future proposals unapproved. SEC01 PASS no secrets printed; SEC02/03 static reviewed/runtime UNVERIFIED; SEC04 N/A report-only. GIT01 PASS no Git mutation/push; GIT02 remoteCI/reviewer approval UNVERIFIED.

ARCH01/02/03 error/VN/idempotency source evidence, runtime pending. ARCH06/08 owner boundary/no source changes, architecture check PASS. ARCH09 no writer integration before approved CORE. ARCH10/DESIGN device evidence UNVERIFIED. ENG04 IDs string/snake_case/uppercase in plan; ENG05 tests not misrepresented; ENG06 existing JS/deps. Không đánh[x]code task chưa làm. Báo cáo docs được AGENTS cho phép.

## 31. Ponytail / Minimal Change Self-review

Chọn no-op cho schema/provider/API changes; reuse study API, quiz tickets/pipeline, mastery transaction, grammar pipeline, dashboard mới, shared UI/assets/Node tests. Không thêm ReactQuery/global store/Redis/generated SDK/Dashboard API/duplicate caller. Stateful session không tự là overengineering nếu trust model cần, nhưng chưa approved. Writer production cần logic mới vì length check không đạt BR14. Không cắt security/validation/error/a11y để ít code. Self-review này không thay independent review.

## 32. First Frontend Task — A03 (PROPOSED)

**Own mastery loading/error/retry trên bảng Kana**, Must FR201/404. Không chờ writer API. Root cause: usePublicKana catch setMastery(null), cùng null với chưa tải; retry hiện đổi catalog key nhưng mastery effect chỉ phụ thuộc masteryId, không retry riêng khi ID không đổi.

Existing GET /api/v1/study/items/{item_id}/mastery: positive decimal string ID; response required mastery_level integer0–5 và due_on date-string hoặc null. Không thêm fields/enums/server errorcodes. Invalid200 là client contract error UI. Không suy level0 không hợp lệ từ DB1–5. Không thêm semantic relation level/due ngoài OAS.

Scope4files: MODIFY usePublicKana.js, PublicKanaPage.jsx, api/studyApi.js; CREATE frontend/tests/kana-mastery.test.js. Kiểm helper/pattern hiện có trước implementation. Reuse shared UI/state/HTTP; không abstraction/dependency mới. Node tests meaningful cho boundary/AC; browser manual cho React behavior khi harness hiện tại không mount React, không coi source-text assertions là state tests.

Effort2–3h (cũ1–2, thêm explicit guard/validation evidence), không gồm provisioning Backend/authE2E. Owner BF02. Start: user duyệt task. End: AC evidence, checks, diff/self-review; runtime nào chưa chạy ghi UNVERIFIED. Nếu cần file thứ5, dừng giải thích trước khi sửa.

A03 Acceptance Criteria:

1. Guest/COMBO/empty catalog không request own mastery; ID phải thuộc item thật đã tải.
2. Phân biệt loading, success0–5, auth/forbidden/notfound/unavailable/error; level0 không biến mất vì falsy check.
3. Missing required/invalid type/range/date-format hiển thị lỗi, không default0; nullable date đúng OAS.
4. Retry đúng own item, không force reload catalog;401 login,403 message,404 unsupported,503 retry theo existing statuses.
5. Stale/aborted result/error không ghi đè selection mới; không show old level; retry không tạo history/XP.
6. Shared tokens/UI, keyboard/focus/aria-live phù hợp DESIGN; không API/dependency/globalstore mới.
7. Existing39tests/21A01 không regress; new AC cases, lint/architecture/build; ghi riêng unit/browser/real E2E outcomes.
8. Diff chỉ4approved FEfiles; Backend/db/OpenAPI/requirement/Constitution/deps không đổi; không commit/push; không markFR201/404 complete.

A03 tests: K01Guest, K02COMBO, K03loading→0/null, K04levels1–5/date, K05malformed response, K06401, K07403, K08404, K09503/retry, K10rapidA→B stale, K11abort/unmount, K12emptycatalog, K13same-item retry without catalog reload, K14keyboard/status, K15A01query regression, K16full checks/diff Freeze. **Chưa chạy các case A03 vì chưa implementation.**

Implementation prompt riêng, chỉ dùng sau approval:

> Triển khai duy nhất A03 theo mục32. Đọc lại AGENTS/Constitution/DESIGN/architecture/bf02-study OpenAPI; kiểm Git, helper và owner. Scope4FEfiles nêu trên. Validate exact mastery response; own keyed loading/error/retry/cancel; Guest/COMBO guard; UI401/403/404/503 và a11y. Không newAPI/BE/DB/deps, không mock runtime business, không sửa A01 policy. Tests theo AC bằng tools hiện có; ghi riêng unit/browser/real authenticated E2E. Chạy tests/lint/architecture/build/diff; self-review/Freeze verification. Cần thêm file hoặc design ngoài scope thì dừng xin điều chỉnh trước. Không commit/push, không tự chuyển task tiếp theo.

Sau A03: đề xuất A04 response guards, hoặc A06 grammar refresh theo owner priority; C02 vẫn technical review gate writing, không thực hiện trong phiên A03. Mỗi task cần approval riêng. Dừng tại Checkpoint8 theo yêu cầu user.


## Appendix A — Current evidence links và manifest

SHA256 khóa snapshot đọc, không thay runtime proof. Manifest gồm scope và supporting files; không khẳng định từng supporting feature đã được audit toàn bộ.

| File | SHA256 |
|---|---|
| [AGENTS.md:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/AGENTS.md:1>) | dc7b4cb4f73ff7796f08aeb7f31388d3786fdbee72d7e9518781666bd928e887 |
| [CLAUDE.md:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/CLAUDE.md:1>) | 7c6a2c153cdfb7e5f7418443d9060fa3250d29e7fca54758b63fbae4b1364f67 |
| [constitution.md:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/.specify/memory/constitution.md:1>) | c1592369093839c999ceab200c2fc640c1103559ad657fa78b9112cec1c80ec9 |
| [workflow.md:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/process/workflow.md:1>) | 56749270c19a5691a429344077f839b636469ce05150d3b8a42e98942fdd459a |
| [ai-tools.md:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/process/ai-tools.md:1>) | a8cdd0ca950f938e83767f763f606c703908cdd8f77bc6b57639c3ed661948a6 |
| [architecture.md:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/frontend/architecture.md:1>) | 68d2e5a3c831cafa621989ece75d570906d6375971ed7eae906b052f51cb66cc |
| [DESIGN.md:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/frontend/DESIGN.md:1>) | 2a88672fa35a6c591d2d50a59480c7cb053b69c8e5d262ae998007ba8ed7bd6a |
| [frontend.yml:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/.github/workflows/frontend.yml:1>) | b0f1216da2217ad95dfc7d992dd8c3e725124c5eb125dc6ec172a76be0932511 |
| [db.yml:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/.github/workflows/db.yml:1>) | 0e63b1d16c9fa402cea45f50c5ffed68d5d45468dfc96c2d27448a8bca3527d6 |
| [pull_request_template.md:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/.github/pull_request_template.md:1>) | 756c08d272ed9ff92ecb971ba680dd8ac91df10603d1552de145cd39784ddb55 |
| [README.md:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/README.md:1>) | ec2fc9e49d7c062285edf729d5ac0589406bb345b3b850c9f2994172edd686eb |
| [README.md:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/README.md:1>) | 3649fcde40ad6c03137443a9774abe85b86aae7745038de680fbaedd0baa9e9c |
| [README.md:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/README.md:1>) | 58bf227589d68dc10d37c9367c3f3c9854a531a82d376028bb0f45c85b366061 |
| [README.md:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/README.md:1>) | 9cefa5b05e62c29744bec8e1c84f2a473aee611e335b4d61d18752bc48cdbb96 |
| [requirement-v1.3.md:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/requirements/requirement-v1.3.md:1>) | f41419f93e01da6ec9f19e3dd780e618d119835abce86d459baa68f5c9d0287b |
| [data-model.md:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/specs/001-database/data-model.md:1>) | 841ff946f4a3ffcc65bd2381a9d97832ec156119a32ced61f1dc020e97d0db77 |
| [public-kana.md:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/specs/005-api-bf02/public-kana.md:1>) | d4e0ba46a6de72fc38b8efe5b0dc4491cf6eea1af0ab9bc9a1f2514cbfd715ef |
| [spec-core.md:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/process/templates/spec-core.md:1>) | de39b2d0daf6a35335bac2187c2fdb13aaf9db171c3035743263b1d130b0bfd7 |
| [spec-screens.md:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/process/templates/spec-screens.md:1>) | 2966f8bb1d6fb986ae5f3c4b4ee56aa6c805f66c6dbd344f51652890cb80b470 |
| [V001__init.sql:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/db/migration/V001__init.sql:1>) | 74b9e55100fe5764dc5a8d723bc6ec678e5ababe240b6977d5156b333a2bfb3a |
| [V002__seed_kana.sql:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/db/migration/V002__seed_kana.sql:1>) | e70659d9be6465edcd1b65c5c79c9edf21e6f894a4a5bb8208a3eef28a567e0e |
| [Komorebi_SQLServer_Local.sql:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/db/migration/Komorebi_SQLServer_Local.sql:1>) | 27ebd69bbd45d6a7d3c39203f7d238072bcdcadf604de1e059a0caecc9ebc207 |
| [Program.cs:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Program.cs:1>) | c6361c661177ca2c138979f29c7604cb61117593827a9e349908676b9151c8fb |
| [AccountSession.cs:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Accounts/AccountSession.cs:1>) | 6d394116fe3fdfaec45fdba0ed31476119d157c8913d1666bb3ce58a10f5e1a0 |
| [Komorebi.Infrastructure.csproj:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Infrastructure/Komorebi.Infrastructure.csproj:1>) | fb66151caeaa6ede4cea1d55c043c9ba7143ac5d87a1399e8d58ca1a103ca387 |
| [KanaRegistration.cs:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Infrastructure/Practice/KanaRegistration.cs:1>) | b63f69c06914c0dce6e74ccee89bbc7415c3ba145bfdbad8c257728448ee3bd3 |
| [PostgresStudyProgress.cs:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Infrastructure/Practice/PostgresStudyProgress.cs:16>) | 78da02416ac0b1112d375645e4e1bc3046ae0c5f11d7f21683912e5596b59c1e |
| [PostgresKanaQuizStore.cs:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Infrastructure/Practice/PostgresKanaQuizStore.cs:1>) | f74c97fe10815fd934c2afb8cfca2a424d2afb4cbc86d495dbe97ec252ec33ad |
| [PostgresPracticeMastery.cs:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Infrastructure/Practice/PostgresPracticeMastery.cs:1>) | cedeef8da1cc9f3980dbe024a85584c270fe134b7e4a6a7025b7603a7bb13324 |
| [PostgresGrammarExercises.cs:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Infrastructure/Curriculum/PostgresGrammarExercises.cs:1>) | a89ca69a1ddcf377eee674e740f43ff0d5800f55a58b58abeb923a16e4146a4f |
| [StudyAssignmentCompletion.cs:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Infrastructure/Classes/StudyAssignmentCompletion.cs:1>) | 0cfedf0b2adac4d36d2aec8b5a6ef37612c9f127ddaa16afa08634e2c1341e5e |
| [kana-public.openapi.yaml:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/kana-public.openapi.yaml:1>) | baa4bdf907caf33fbf743f9feef3491e9f94134af60a378666c4fd21d7179b0c |
| [bf02-study.openapi.yaml:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf02-study.openapi.yaml:1>) | 1bcf3c091d78aec4bd00e48c27a7685223cfc77e00d724453e7aaa29b3aae19f |
| [bf02-kana-quiz.openapi.yaml:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf02-kana-quiz.openapi.yaml:1>) | f9e7f2ff70afbb14f63380d91f76064b667703382bc00ea97abb5d6cccfc8f3a |
| [bf02-vocabulary-quiz.openapi.yaml:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf02-vocabulary-quiz.openapi.yaml:1>) | b7fb236190e0a1a1be1c394250280b6a10d7f7e67661d4326a786edc915a4bc3 |
| [bf04-content.openapi.yaml:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf04-content.openapi.yaml:1>) | 684ecb30137d4a4d5fbce5c8901d816025d0e326f8d4ece6e2ca738fa5de8500 |
| [bf04-grammar-exercises.openapi.yaml:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf04-grammar-exercises.openapi.yaml:1>) | 1fa5cbaf4ddee3cfc093c62a99d5f439a9e74076bca14569832b265dd47235bb |
| [bf03-catalog.openapi.yaml:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf03-catalog.openapi.yaml:1>) | 17476e6f2adbbd6a7e04d8a5b138ec3cc77de1e2be66fef5b532b01890622f6e |
| [bf01-account.openapi.yaml:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf01-account.openapi.yaml:1>) | cfd039f5035e837c7fe6942d03ca31121e3956eaada1d598fd2cc40b86bc2cf3 |
| [bf01-password-reset.openapi.yaml:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf01-password-reset.openapi.yaml:1>) | f03b5113a12602a0cae4391d8d66ed77c3d0574d49b6529a5b73c71bb16c2c42 |
| [bf05-assignments.openapi.yaml:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf05-assignments.openapi.yaml:1>) | 9858161d90a37d636fcc657cd0e1bc48e011581ee65a06d8b79072ef94988493 |
| [bf05-gradebook.openapi.yaml:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf05-gradebook.openapi.yaml:1>) | 94d8664a8ad6d991cf71954ca395bd8f92c9eeae956801fdeb6947ee282951c2 |
| [bf04-exam-attempts.openapi.yaml:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf04-exam-attempts.openapi.yaml:1>) | 7687eee4f7fefad5b73ad6ee5e0d9296f2f38458f0e5e44d5c1d615696ce4fd3 |
| [kanaApi.js:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/api/kanaApi.js:1>) | bd42927aca8f95ada78338b642377e2dfaaa8b798d4ae01d2a72288991db9c1b |
| [kanaQuizApi.js:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/api/kanaQuizApi.js:1>) | a37a4e59500afe55e7ec91f4a1d418a1d1452b522d753d572f0a20b4ec5a3bd2 |
| [publishedGrammarApi.js:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/api/publishedGrammarApi.js:1>) | 42ab0b6a62d774cb3bfc2788a272a3a05bfa5c0d52fe1b236c6a7ffbd697f62d |
| [studyApi.js:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/api/studyApi.js:1>) | 3c0f1c642a2b122e1d93305f1f4ee82f2d84a06585978e97bc19ca9a8a795cc3 |
| [AudioCue.jsx:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/components/AudioCue.jsx:1>) | b01735ed7724449876724207bafbc91b2b086a3484c193a086583981765b1b27 |
| [ReturnToWork.jsx:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/components/ReturnToWork.jsx:1>) | a60b89a72374eb80ad265e960ed3d78f08d7e0d9439363e0fa72e98ba5626153 |
| [index.js:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/index.js:1>) | 63e3c07a3ca32fd8885054d0a666a2bd9289992fb7893329cc844d2e1d6c6df2 |
| [audio.js:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/audio.js:1>) | 8cb2b94e4beb3ccdb2a3fd66f65408b86c8cc97bdac357d96b0c01663a73bcdc |
| [furigana.js:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/furigana.js:1>) | b664618f7a6e4d29c708db7631760227f63467d230803c1c87188400e1cfce60 |
| [kanaGrid.js:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/kanaGrid.js:1>) | b04a25c32668ca1352d87e32bc5d2cc77b09bfab21abc27a6daf9b6d92316156 |
| [library.js:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/library.js:1>) | a91a528e5b00d802270a115a3796f829a9c2805f34bedfa937baaeecc9a03e27 |
| [paths.js:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/paths.js:1>) | 4468fa2c31d94ffacf130b2a29dc36825be17242e77b5669dcdbcfb22bbd8372 |
| [progress.js:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/progress.js:1>) | 8b27c2e8d1a933489bc901d53f2b19f5312d5ccba64ece8c8e60811c57edb795 |
| [quiz.js:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/quiz.js:1>) | 263458d32c4396cf558e65829253527f67562fd5fd4d117621820ed61c873df3 |
| [quizSettings.js:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/quizSettings.js:1>) | 41a29cba56f31e781be7d87a7b2cb154f13bab47f2ff08f5f8736bcbd8059f45 |
| [useGrammarExercises.js:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/useGrammarExercises.js:1>) | 299698fc89f12ff65958878f44d224cd6e61cdc0038df3afd50f41db11c8a0fa |
| [useKanaQuiz.js:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/useKanaQuiz.js:1>) | 1ff7140fa66b423413a1c9eef27d3df5a558227d944fb817b61d626c82bd6273 |
| [usePracticePage.js:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/usePracticePage.js:1>) | fc4ca484d7c303d290b1d9c3ed5a330a2e856aa1db59150038af11ae8716bf88 |
| [usePublicKana.js:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/usePublicKana.js:1>) | bd98f9c90406048240558a86170746216d5cfd058f4309a52576ec96dcc0cd03 |
| [usePublishedGrammar.js:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/usePublishedGrammar.js:1>) | 652852d5db9ce7327a1a0311a50a06049735abe2568de367ea6d029e97b4bae7 |
| [useStudyProgress.js:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/useStudyProgress.js:1>) | c31968e408ac1ca9179f5a57539f10ea82338c100daea20200b75b13bd61bb94 |
| [GrammarExercises.jsx:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/pages/GrammarExercises.jsx:1>) | 5b33475a31c0426c016ff584e29b4f0f3f01893adfcd81658c5cafb737a6e1f4 |
| [KanaQuizPage.jsx:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/pages/KanaQuizPage.jsx:1>) | f8a8391d5f600f4a2462ebdac96fd3e2a0125d76643c9063cce9345a60c43a9f |
| [PracticeFlowPage.jsx:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/pages/PracticeFlowPage.jsx:1>) | 7594c2b4f1b562fb9af661791544c1485e4f9014c0be6c3f050f6cef38340df1 |
| [PublicKanaPage.jsx:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/pages/PublicKanaPage.jsx:1>) | 9fd5e3aa38a2b8aab7cf5fc1c5db9b3648e38e2cf4a08d7ed25bcb8259d0641d |
| [PublicKanaPage.module.css:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/pages/PublicKanaPage.module.css:1>) | 65b12ab5a24e09dfe6e4b50904d121a34f6489e4f02b7ff8cdbae12eebdebeee |
| [PublishedGrammarPage.jsx:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/pages/PublishedGrammarPage.jsx:1>) | 2eccae0a24e97d37a53dfe4d9cc4cc7b408cbe3983c21b2f88a175534ac15b82 |
| [StudyProgressPage.jsx:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/pages/StudyProgressPage.jsx:1>) | 154080aff9313f8c9363960bf0aa07a9686154f40b405d7fa033098550aa313e |
| [Practice.module.css:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/Practice.module.css:1>) | c4bdf59cc5f9b1a15e776e8ccace36975806ac21660a7f2c64fdb431432b8503 |
| [KanaController.cs:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Practice/KanaController.cs:1>) | 5d5c64f4aa09f0f704697feb4387c5cc67d915b71df5808c481d3da9bbc66de9 |
| [StudyProgressController.cs:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Practice/StudyProgressController.cs:1>) | db4501036247a0ca1268d08856f27018d21bbcbf7de2c2dbe867100e768ba9d2 |
| [KanaQuizController.cs:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Practice/KanaQuizController.cs:1>) | 6ef230c9b542f40342c4ab6ef499d04017b73660e538c57f8ef2c90803b36641 |
| [CurriculumController.cs:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Curriculum/CurriculumController.cs:1>) | 59207fd4bac50c40af9f46dd2eaaa58f1be18a30c7aa02c2b1cff741816ce3d7 |
| [GrammarExercisesController.cs:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Curriculum/GrammarExercisesController.cs:1>) | 06f7e1ac78b24315186b27a59d937ed57019d82a305a370e34c93a6c86dffa13 |
| [DictionaryController.cs:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Dictionary/DictionaryController.cs:1>) | 0df8ec7ef7da6336d106412d1a2340c3a3437fc1f94668be441d9f82642f8939 |
| [AccountController.cs:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Accounts/AccountController.cs:1>) | ab7a82ee5bffe53274a7e4e782277025043283ce219818befa5d06da0afad48a |
| [PasswordResetController.cs:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Accounts/PasswordResetController.cs:1>) | 9310debea930b7b0ccda64f2ef0c1c9448f4ac82af235772a23cbe7568be805e |
| [AssignmentsController.cs:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Classes/AssignmentsController.cs:1>) | 6e2f3cb26c8bd3641b11f64168ff007b6e5d4d186f9d35aecb42e6224812cb07 |
| [GradebookController.cs:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Classes/GradebookController.cs:1>) | c5875b9288d06965c94fa6721dcb65835480742303986dd72175772047edb4ce |
| [ExamAttemptsController.cs:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Curriculum/ExamAttemptsController.cs:1>) | 8cad530f8b6e7e46e5181714cf9c0a80d553a8f426662c1188a8b3284b46ab16 |
| [index.js:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/account/index.js:1>) | 084e3111757c8130b0d6a015acd6247d2da54e850c0f1d4936f24ce87fddadf6 |
| [useLiveAccount.js:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/account/model/useLiveAccount.js:1>) | f843903ee1468d86014be32f0429db00d28fb229ab8ae3cde03d8131b40c8d84 |
| [index.js:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/dictionary/index.js:1>) | 407b5ec082e758e660ccbf800c925b0642aa24859b862508d58a134f6c930629 |
| [PublicDictionaryDetail.jsx:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/dictionary/pages/PublicDictionaryDetail.jsx:1>) | 46a6d826f69c91e7715fc4832a5381d5fa0c95677be411b96e00a73a121de7b9 |
| [index.js:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/classes/index.js:1>) | 1b1975ec22b3e2e79a19c927bf114a847fbd7946ab9cceb40895b86aacc445b4 |
| [assignmentsApi.js:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/classes/api/assignmentsApi.js:1>) | 0d268ef51e900acf104e8b887f18b7950988cdd594a38ffa6b5f80b665160ee2 |
| [quiz-navigation.test.js:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/tests/quiz-navigation.test.js:1>) | a1e02fe693ad6572607ec0ddfa1d67fd3a77b23a5abf6853fa73c65f48b055ca |

Hồ sơ kế thừa (không thay current source/approval):

- [SCHEMA_COMPATIBILITY.md:1](<C:/Users/ADMIN/Documents/ChatGPT/SWP_BL5 2/BF-02_REVISED_PLAN_2026-12-14/SCHEMA_COMPATIBILITY.md:1>)
- [CORE_SPEC_STROKE_EVALUATION.md:1](<C:/Users/ADMIN/Documents/ChatGPT/SWP_BL5 2/BF-02_REVISED_PLAN_2026-12-14/CORE_SPEC_STROKE_EVALUATION.md:1>)
- [TECHNICAL_SPIKE.md:1](<C:/Users/ADMIN/Documents/ChatGPT/SWP_BL5 2/BF-02_REVISED_PLAN_2026-12-14/TECHNICAL_SPIKE.md:1>)
- [PROPOSED_API_CONTRACTS.md:1](<C:/Users/ADMIN/Documents/ChatGPT/SWP_BL5 2/BF-02_REVISED_PLAN_2026-12-14/PROPOSED_API_CONTRACTS.md:1>)
- [REVISED_ROADMAP.md:1](<C:/Users/ADMIN/Documents/ChatGPT/SWP_BL5 2/BF-02_REVISED_PLAN_2026-12-14/REVISED_ROADMAP.md:1>)
- [FIRST_TASK_IMPLEMENTATION_PROMPT.md:1](<C:/Users/ADMIN/Documents/ChatGPT/SWP_BL5 2/BF-02_REVISED_PLAN_2026-12-14/FIRST_TASK_IMPLEMENTATION_PROMPT.md:1>)
- [A01_SHELL_SPEC.md:1](<C:/Users/ADMIN/Documents/ChatGPT/SWP_BL5 2/BF-02_A00_REVIEW_2026-12-14/A01_SHELL_SPEC.md:1>)
- [A01_IMPLEMENTATION_PLAN.md:1](<C:/Users/ADMIN/Documents/ChatGPT/SWP_BL5 2/BF-02_A00_REVIEW_2026-12-14/A01_IMPLEMENTATION_PLAN.md:1>)
- [A01_TEST_PLAN.md:1](<C:/Users/ADMIN/Documents/ChatGPT/SWP_BL5 2/BF-02_A00_REVIEW_2026-12-14/A01_TEST_PLAN.md:1>)
- [A01_IMPLEMENTATION_PROMPT.md:1](<C:/Users/ADMIN/Documents/ChatGPT/SWP_BL5 2/BF-02_A00_REVIEW_2026-12-14/A01_IMPLEMENTATION_PROMPT.md:1>)
- [C02_C01_REVIEW_AGENDA.md:1](<C:/Users/ADMIN/Documents/ChatGPT/SWP_BL5 2/BF-02_A00_REVIEW_2026-12-14/C02_C01_REVIEW_AGENDA.md:1>)
- [REPORT.md:1](<C:/Users/ADMIN/Documents/ChatGPT/SWP_BL5 2/BF-02_A01_IMPLEMENTATION_2026-12-14/REPORT.md:1>)

| Evidence | Finding |
|---|---|
| [usePublicKana.js:49](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/usePublicKana.js:49>) | Silent mastery failure / effect dependency |
| [StudyProgressPage.jsx:78](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/pages/StudyProgressPage.jsx:78>) | Current live dashboard; thiếu composition |
| [StudyProgressPage.jsx:24](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/pages/StudyProgressPage.jsx:24>) | TOPIC filtered |
| [useGrammarExercises.js:49](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/useGrammarExercises.js:49>) | Grammar list không refresh trong submit |
| [usePracticePage.js:107](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/usePracticePage.js:107>) | Local writer/game result |
| [audio.js:16](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/audio.js:16>) | Device voice fallback |
| [V001__init.sql:510](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/db/migration/V001__init.sql:510>) | Canonical attempt constraints |
| [Komorebi_SQLServer_Local.sql:483](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/db/migration/Komorebi_SQLServer_Local.sql:483>) | SQL Server matching aggregates |
| [db.yml:27](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/.github/workflows/db.yml:27>) | PG wildcard migration risk |
| [PostgresStudyProgress.cs:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Infrastructure/Practice/PostgresStudyProgress.cs:16>) | Daily goal query (case-sensitive search; inspect GetAsync) |
| [StudyAssignmentCompletion.cs:7](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Infrastructure/Classes/StudyAssignmentCompletion.cs:7>) | Grammar-only assignment callback |

## Appendix B — Current OpenAPI full details

Các operation ở Appendix D resolve request/response/shared components/security tại chính các contract dưới đây. Không chép proposed writing endpoints vào current inventory.

### docs/api/kana-public.openapi.yaml

[kana-public.openapi.yaml:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/kana-public.openapi.yaml:1>)

```yaml
openapi: 3.0.3
info:
  title: Komorebi · Bảng Kana công khai
  version: 1.0.0
  description: API chỉ đọc cho phần công khai của FR-201. Không trả mức thuộc hoặc dữ liệu tài khoản.
servers:
  - url: http://localhost:5182
    description: Backend local qua profile Komorebi.Api
tags:
  - name: Kana
paths:
  /api/v1/kana:
    get:
      tags: [Kana]
      operationId: listPublicKana
      summary: Xem bảng Kana theo bảng chữ và nhóm âm
      description: >
        Mỗi bộ lọc xuất hiện đúng một lần, phân biệt chữ hoa và chữ thường.
        Kết quả sắp theo hàng, cột rồi ID tăng dần. Nhóm rỗng trả items rỗng.
        Bộ lọc khác được bỏ qua. Endpoint công khai, không cần đăng nhập.
      security: []
      parameters:
        - in: query
          name: script
          required: true
          schema:
            $ref: '#/components/schemas/KanaScript'
        - in: query
          name: group
          required: true
          schema:
            $ref: '#/components/schemas/KanaGroup'
      responses:
        '200':
          description: Danh sách Kana đã lọc.
          content:
            application/json:
              schema:
                type: object
                required: [items]
                properties:
                  items:
                    type: array
                    items:
                      $ref: '#/components/schemas/PublicKanaItem'
        '400':
          description: Thiếu bộ lọc, lặp bộ lọc hoặc giá trị sai.
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ApiError'
              example:
                error_code: INVALID_KANA_FILTER
                message: Chọn một bảng chữ và một nhóm âm Kana hợp lệ.
                request_id: 0HNEXAMPLE:00000001
        '503':
          description: PostgreSQL chưa được cấu hình hoặc không đọc được dữ liệu.
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ApiError'
              example:
                error_code: KANA_UNAVAILABLE
                message: Chưa thể tải bảng Kana. Vui lòng thử lại sau.
                request_id: 0HNEXAMPLE:00000002
components:
  schemas:
    KanaScript:
      type: string
      enum: [HIRAGANA, KATAKANA]
    KanaGroup:
      type: string
      enum: [BASIC, VOICED, COMBO]
    PublicKanaItem:
      type: object
      required: [id, glyph, script, group, romaji, row_no, col_no, stroke_svg_key, audio_key]
      properties:
        id:
          type: string
          pattern: '^[1-9][0-9]*$'
          example: '1'
        glyph:
          type: string
          example: あ
        script:
          $ref: '#/components/schemas/KanaScript'
        group:
          $ref: '#/components/schemas/KanaGroup'
        romaji:
          type: string
          example: a
        row_no:
          type: integer
          minimum: 1
          example: 1
        col_no:
          type: integer
          minimum: 1
          maximum: 5
          example: 1
        stroke_svg_key:
          type: string
          nullable: true
          description: Khóa tài nguyên nét chữ; null cho âm ghép.
          example: kanjivg/03042.svg
        audio_key:
          type: string
          nullable: true
          description: Khóa tài nguyên âm thanh nếu đã lưu trong cơ sở dữ liệu.
    ApiError:
      type: object
      required: [error_code, message, request_id]
      properties:
        error_code:
          type: string
          enum: [INVALID_KANA_FILTER, KANA_UNAVAILABLE]
        message:
          type: string
          minLength: 1
        request_id:
          type: string
          minLength: 1
```

### docs/api/bf02-study.openapi.yaml

[bf02-study.openapi.yaml:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf02-study.openapi.yaml:1>)

```yaml
openapi: 3.0.3
info:
  title: Komorebi - Tiến độ và hàng đợi ôn
  version: 1.0.0
  description: BF-02 · FR-403 và FR-404 (đọc tiến độ), BR-16 đến BR-18.
servers:
  - url: /
security:
  - Session: []
paths:
  /api/v1/study/progress:
    get:
      operationId: getStudyProgress
      responses:
        '200':
          description: Tiến độ của người học đang đăng nhập, theo ngày Việt Nam.
          content:
            application/json:
              schema:
                type: object
                required: [today, daily_goal, passed_today, due_count, total_xp, learner_level, current_streak, best_streak, scopes]
                properties:
                  today: { type: string, format: date }
                  daily_goal: { type: integer }
                  passed_today: { type: integer }
                  due_count: { type: integer }
                  total_xp: { type: integer }
                  learner_level: { type: integer }
                  current_streak: { type: integer }
                  best_streak: { type: integer }
                  scopes:
                    type: array
                    items:
                      type: object
                      required: [scope_type, scope_key, item_count, mastered_count, percent]
                      properties:
                        scope_type: { type: string, enum: [LEVEL, TOPIC, KANA_TABLE] }
                        scope_key: { type: string }
                        item_count: { type: integer }
                        mastered_count: { type: integer }
                        percent: { type: integer, minimum: 0, maximum: 100 }
        '401': { $ref: '#/components/responses/Error' }
        '403': { $ref: '#/components/responses/Error' }
        '503': { $ref: '#/components/responses/Error' }
  /api/v1/study/items/{item_id}/mastery:
    get:
      operationId: getStudyItemMastery
      parameters:
        - { name: item_id, in: path, required: true, schema: { type: string, pattern: '^[1-9][0-9]*$' } }
      responses:
        '200':
          description: Mức thuộc và hạn ôn của mục thuộc người đang đăng nhập. Mục mới có mức 0 và hạn rỗng.
          content:
            application/json:
              schema:
                type: object
                required: [mastery_level, due_on]
                properties:
                  mastery_level: { type: integer, minimum: 0, maximum: 5 }
                  due_on: { type: string, format: date, nullable: true }
        '400': { $ref: '#/components/responses/Error' }
        '401': { $ref: '#/components/responses/Error' }
        '403': { $ref: '#/components/responses/Error' }
        '404': { $ref: '#/components/responses/Error' }
        '503': { $ref: '#/components/responses/Error' }
  /api/v1/study/review:
    get:
      operationId: getStudyReview
      responses:
        '200':
          description: Tối đa 100 mục của người học đến hạn theo thời gian và thứ tự ID.
          content:
            application/json:
              schema:
                type: object
                required: [items]
                properties:
                  items:
                    type: array
                    items:
                      type: object
                      required: [item_id, item_type, item_text, level_code, mastery_level, due_on]
                      properties:
                        item_id: { type: string }
                        item_type: { type: string, enum: [KANA, KANJI, WORD, GRAMMAR] }
                        item_text: { type: string }
                        level_code: { type: string, enum: [INTRO, N5, N4] }
                        mastery_level: { type: integer, minimum: 0, maximum: 5 }
                        due_on: { type: string, format: date }
        '401': { $ref: '#/components/responses/Error' }
        '403': { $ref: '#/components/responses/Error' }
        '503': { $ref: '#/components/responses/Error' }
components:
  securitySchemes:
    Session: { type: apiKey, in: cookie, name: komorebi_session }
  responses:
    Error:
      description: Lỗi xác thực, quyền truy cập hoặc dịch vụ.
      content:
        application/json:
          schema:
            type: object
            required: [error_code, message, request_id]
            properties:
              error_code: { type: string }
              message: { type: string }
              request_id: { type: string }
```

### docs/api/bf02-kana-quiz.openapi.yaml

[bf02-kana-quiz.openapi.yaml:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf02-kana-quiz.openapi.yaml:1>)

```yaml
openapi: 3.0.3
info:
  title: Komorebi - Quiz Kana
  version: 1.0.0
  description: FR-401 và các quy tắc BR-13, BR-15, BR-17, BR-35.
servers:
  - url: /
security:
  - Session: []
paths:
  /api/v1/study/kana-quiz:
    post:
      operationId: startKanaQuiz
      parameters: [{ $ref: '#/components/parameters/RequestMarker' }]
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [script, mode, count]
              properties:
                script: { type: string, enum: [HIRAGANA, KATAKANA] }
                mode: { type: string, enum: [READ, LISTEN] }
                count: { type: integer, enum: [5, 10, 20] }
      responses:
        '200':
          description: Câu hỏi và bốn lựa chọn, không có chỉ số đáp án trước khi nộp.
          content:
            application/json:
              schema:
                type: object
                required: [questions]
                properties:
                  questions:
                    type: array
                    items:
                      type: object
                      required: [token, prompt, audio_glyph, options]
                      properties:
                        token: { type: string, description: 'Mã câu đánh giá riêng của người dùng, hiệu lực 20 phút.' }
                        prompt: { type: string, nullable: true }
                        audio_glyph: { type: string, nullable: true, description: Ký tự tham chiếu âm thanh ở chế độ nghe. }
                        options:
                          type: array
                          items: { type: string }
                          minItems: 4
                          maxItems: 4
        '400': { $ref: '#/components/responses/Error' }
        '401': { $ref: '#/components/responses/Error' }
        '403': { $ref: '#/components/responses/Error' }
        '409': { $ref: '#/components/responses/Error' }
        '503': { $ref: '#/components/responses/Error' }
  /api/v1/study/kana-quiz/answer:
    post:
      operationId: submitKanaQuizAnswer
      parameters: [{ $ref: '#/components/parameters/RequestMarker' }]
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [token, option_index]
              properties:
                token: { type: string, maxLength: 2048 }
                option_index: { type: integer, minimum: 0, maximum: 3 }
      responses:
        '200':
          description: Điểm của lần nộp đầu tiên. Gửi lặp trả lại kết quả chấm của lần đầu.
          content:
            application/json:
              schema:
                type: object
                required: [passed, correct_index, xp_awarded]
                properties:
                  passed: { type: boolean }
                  correct_index: { type: integer, minimum: 0, maximum: 3 }
                  xp_awarded: { type: integer, enum: [0, 10] }
        '400': { $ref: '#/components/responses/Error' }
        '401': { $ref: '#/components/responses/Error' }
        '403': { $ref: '#/components/responses/Error' }
        '409': { $ref: '#/components/responses/Error' }
        '503': { $ref: '#/components/responses/Error' }
components:
  securitySchemes:
    Session: { type: apiKey, in: cookie, name: komorebi_session }
  parameters:
    RequestMarker: { name: X-Komorebi-Request, in: header, required: true, schema: { type: string, enum: ['1'] } }
  responses:
    Error:
      description: Lỗi xác thực, đầu vào, dữ liệu hoặc dịch vụ.
      content:
        application/json:
          schema:
            type: object
            required: [error_code, message, request_id]
            properties:
              error_code: { type: string }
              message: { type: string }
              request_id: { type: string }
```

### docs/api/bf02-vocabulary-quiz.openapi.yaml

[bf02-vocabulary-quiz.openapi.yaml:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf02-vocabulary-quiz.openapi.yaml:1>)

```yaml
openapi: 3.0.3
info:
  title: Komorebi - Quiz Kanji và từ vựng
  version: 1.0.0
  description: FR-402, FR-405, BR-13, BR-15, BR-17 và BR-35. Phương án nhiễu cùng cấp và loại cách đọc hoặc nghĩa hợp lệ khác.
servers:
  - url: /
security:
  - Session: []
paths:
  /api/v1/study/vocabulary-quiz:
    post:
      operationId: startVocabularyQuiz
      parameters: [{ $ref: '#/components/parameters/RequestMarker' }]
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [level, mode, count]
              properties:
                level: { type: string, enum: [N5, N4] }
                mode: { type: string, enum: [KANJI_MEANING, WORD_READING, WORD_MEANING, MEANING_WORD, LISTEN_WORD] }
                count: { type: integer, enum: [5, 10, 20] }
      responses:
        '200':
          description: Câu hỏi và bốn phương án mỗi câu, gửi đáp án qua endpoint chấm.
          content:
            application/json:
              schema:
                type: object
                required: [questions]
                properties:
                  questions:
                    type: array
                    items:
                      type: object
                      required: [token, prompt, audio_glyph, audio_reading, options]
                      properties:
                        token: { type: string }
                        prompt: { type: string, nullable: true }
                        audio_glyph: { type: string, nullable: true }
                        audio_reading: { type: string, nullable: true }
                        options: { type: array, items: { type: string }, minItems: 4, maxItems: 4 }
        '400': { $ref: '#/components/responses/Error' }
        '401': { $ref: '#/components/responses/Error' }
        '403': { $ref: '#/components/responses/Error' }
        '409': { $ref: '#/components/responses/Error' }
        '503': { $ref: '#/components/responses/Error' }
  /api/v1/study/vocabulary-quiz/answer:
    post:
      operationId: submitVocabularyQuizAnswer
      parameters: [{ $ref: '#/components/parameters/RequestMarker' }]
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [token, option_index]
              properties:
                token: { type: string, maxLength: 2048 }
                option_index: { type: integer, minimum: 0, maximum: 3 }
      responses:
        '200':
          description: Điểm của lần nộp đầu tiên. Gửi lặp không tạo thêm lượt.
          content:
            application/json:
              schema:
                type: object
                required: [passed, correct_index, xp_awarded]
                properties:
                  passed: { type: boolean }
                  correct_index: { type: integer, minimum: 0, maximum: 3 }
                  xp_awarded: { type: integer, enum: [0, 10] }
        '400': { $ref: '#/components/responses/Error' }
        '401': { $ref: '#/components/responses/Error' }
        '403': { $ref: '#/components/responses/Error' }
        '409': { $ref: '#/components/responses/Error' }
        '503': { $ref: '#/components/responses/Error' }
components:
  securitySchemes:
    Session: { type: apiKey, in: cookie, name: komorebi_session }
  parameters:
    RequestMarker: { name: X-Komorebi-Request, in: header, required: true, schema: { type: string, enum: ['1'] } }
  responses:
    Error:
      description: Lỗi xác thực, đầu vào, dữ liệu hoặc dịch vụ.
      content:
        application/json:
          schema:
            type: object
            required: [error_code, message, request_id]
            properties:
              error_code: { type: string }
              message: { type: string }
              request_id: { type: string }
```

### docs/api/bf04-content.openapi.yaml

[bf04-content.openapi.yaml:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf04-content.openapi.yaml:1>)

```yaml
openapi: 3.0.3
info:
  title: Komorebi · Kho đề và ngữ pháp đã đăng
  version: 1.0.0
  description: Danh mục theo FR-503 và FR-607. Chỉ trả mục đang đăng. Dữ liệu làm bài và chấm điểm có hợp đồng riêng.
servers:
  - url: http://localhost:5182
tags:
  - name: Exams
  - name: Grammar
security:
  - learnerSession: []
paths:
  /api/v1/exams:
    get:
      operationId: listPublishedExams
      tags: [Exams]
      summary: Liệt kê đề đầy đủ và rút gọn đang đăng
      description: Dành cho Learner và Teacher. Đề tự sinh dành riêng cho bài giao. Danh sách trả số câu và thời gian theo phần.
      parameters:
        - $ref: '#/components/parameters/Level'
        - name: exam_type
          in: query
          schema: { type: string, enum: [FULL, SHORT] }
      responses:
        '200':
          description: Danh sách theo cấp, thời điểm đăng giảm dần và ID giảm dần.
          content:
            application/json:
              schema:
                type: object
                required: [items]
                properties:
                  items:
                    type: array
                    items: { $ref: '#/components/schemas/Exam' }
        '400': { $ref: '#/components/responses/InvalidInput' }
        '401': { $ref: '#/components/responses/Unauthenticated' }
        '403': { $ref: '#/components/responses/Forbidden' }
        '503': { $ref: '#/components/responses/Unavailable' }
  /api/v1/grammar:
    get:
      operationId: listPublishedGrammar
      tags: [Grammar]
      summary: Liệt kê điểm ngữ pháp có phiên bản đang đăng
      parameters:
        - $ref: '#/components/parameters/Level'
        - name: status
          in: query
          description: DUE lọc điểm đến hạn ôn theo ngày Việt Nam. MASTERED lọc điểm có mức thuộc từ 4. Bỏ tham số để xem tất cả điểm đang đăng.
          schema: { type: string, enum: [DUE, MASTERED] }
      responses:
        '200':
          description: Danh sách theo cấp N5 rồi N4 và số thứ tự trong cấp.
          content:
            application/json:
              schema:
                type: object
                required: [items]
                properties:
                  items:
                    type: array
                    items: { $ref: '#/components/schemas/GrammarPoint' }
        '400': { $ref: '#/components/responses/InvalidInput' }
        '401': { $ref: '#/components/responses/Unauthenticated' }
        '403': { $ref: '#/components/responses/Forbidden' }
        '503': { $ref: '#/components/responses/Unavailable' }
  /api/v1/grammar/{id}:
    get:
      operationId: getPublishedGrammar
      tags: [Grammar]
      summary: Xem cấu trúc, giải thích và ví dụ ở phiên bản đang đăng
      parameters:
        - name: id
          in: path
          required: true
          schema: { $ref: '#/components/schemas/Id' }
      responses:
        '200':
          description: Nội dung và ví dụ theo thứ tự trong phiên bản công bố hiện hành.
          content:
            application/json:
              schema: { $ref: '#/components/schemas/GrammarDetail' }
        '400': { $ref: '#/components/responses/InvalidInput' }
        '401': { $ref: '#/components/responses/Unauthenticated' }
        '403': { $ref: '#/components/responses/Forbidden' }
        '404':
          description: ID không thuộc điểm ngữ pháp đang đăng.
          content:
            application/json:
              schema: { $ref: '#/components/schemas/ApiError' }
        '503': { $ref: '#/components/responses/Unavailable' }
components:
  securitySchemes:
    learnerSession:
      type: apiKey
      in: cookie
      name: komorebi_session
  parameters:
    Level:
      name: level
      in: query
      description: Bỏ trống tham số để xem cả hai cấp.
      schema: { type: string, enum: [N5, N4] }
  responses:
    InvalidInput:
      description: Bộ lọc hoặc ID không hợp lệ.
      content:
        application/json:
          schema: { $ref: '#/components/schemas/ApiError' }
    Unauthenticated:
      description: Cần đăng nhập.
    Forbidden:
      description: Tài khoản không có quyền Learner hoặc Teacher.
    Unavailable:
      description: Tạm thời không đọc được dữ liệu.
      content:
        application/json:
          schema: { $ref: '#/components/schemas/ApiError' }
  schemas:
    Id:
      type: string
      pattern: '^[1-9][0-9]{0,18}$'
      description: Số nguyên dương trong miền PostgreSQL BIGINT, biểu diễn dạng chuỗi.
    Exam:
      type: object
      required: [id, title, level, exam_type, reviewed, sections]
      properties:
        id: { $ref: '#/components/schemas/Id' }
        title: { type: string }
        level: { type: string, enum: [N5, N4] }
        exam_type: { type: string, enum: [FULL, SHORT] }
        reviewed: { type: boolean }
        sections:
          type: array
          minItems: 3
          maxItems: 3
          items:
            type: object
            required: [code, minutes, question_count]
            properties:
              code: { type: string, enum: [VOCABULARY, GRAMMAR_READING, LISTENING] }
              minutes: { type: integer, minimum: 1 }
              question_count: { type: integer, minimum: 0 }
    GrammarPoint:
      type: object
      required: [id, point_code, title, level, lesson_no, reviewed]
      properties:
        id: { $ref: '#/components/schemas/Id' }
        point_code: { type: string }
        title: { type: string }
        level: { type: string, enum: [N5, N4] }
        lesson_no: { type: integer, minimum: 1 }
        reviewed: { type: boolean }
    GrammarDetail:
      allOf:
        - $ref: '#/components/schemas/GrammarPoint'
        - type: object
          required: [version_no, structure, explanation, source, source_note, examples]
          properties:
            version_no: { type: integer, minimum: 1 }
            structure: { type: string }
            explanation: { type: string }
            source: { type: string, enum: [SELF, AI_ASSISTED, REFERENCE] }
            source_note: { type: string, nullable: true }
            examples:
              type: array
              items:
                type: object
                required: [id, sentence_ja, meaning_vi, source, source_ref]
                properties:
                  id: { $ref: '#/components/schemas/Id' }
                  sentence_ja:
                    type: string
                    description: 'Câu tiếng Nhật. Furigana theo định dạng {漢字|かんじ}.'
                  meaning_vi: { type: string, nullable: true }
                  source: { type: string, enum: [SELF, AI_ASSISTED, TATOEBA] }
                  source_ref: { type: string, nullable: true }
    ApiError:
      type: object
      required: [error_code, message, request_id]
      properties:
        error_code: { type: string }
        message: { type: string }
        request_id: { type: string }
```

### docs/api/bf04-grammar-exercises.openapi.yaml

[bf04-grammar-exercises.openapi.yaml:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf04-grammar-exercises.openapi.yaml:1>)

```yaml
openapi: 3.0.3
info:
  title: Komorebi · Bài tập ngữ pháp
  version: 1.0.0
  description: Bài tập của phiên bản đang công bố theo FR-503, BR-13, BR-17, BR-27 và BR-35. Mỗi lượt phải trả lời mọi câu.
servers:
  - url: http://localhost:5182
security:
  - learnerSession: []
paths:
  /api/v1/grammar/{id}/exercises:
    parameters:
      - $ref: '#/components/parameters/GrammarId'
    get:
      operationId: getGrammarExercises
      summary: Đọc câu hỏi và lựa chọn của điểm ngữ pháp đang công bố
      responses:
        '200':
          description: Phiên bản và câu hỏi đang công bố, thứ tự theo bài học. Không có đáp án đúng hoặc giải thích.
          content:
            application/json:
              schema:
                type: object
                required: [version_no, questions]
                properties:
                  version_no: { type: integer, minimum: 1, maximum: 32767 }
                  questions:
                    type: array
                    items: { $ref: '#/components/schemas/Question' }
        '400': { $ref: '#/components/responses/Error' }
        '401': { $ref: '#/components/responses/Error' }
        '403': { $ref: '#/components/responses/Error' }
        '404': { $ref: '#/components/responses/Error' }
        '409': { $ref: '#/components/responses/Error' }
        '503': { $ref: '#/components/responses/Error' }
  /api/v1/grammar/{id}/exercises/submit:
    parameters:
      - $ref: '#/components/parameters/GrammarId'
    post:
      operationId: submitGrammarExercises
      summary: Chấm toàn bộ lượt và cập nhật lịch ôn
      description: Mã lượt UUID do trình duyệt sinh. Gửi lại cùng mã cho cùng điểm và phiên bản đang công bố trả kết quả đã lưu và mức thuộc hiện tại, kể cả khi gửi khác lựa chọn. Mã đã dùng không thể chấm lại hoặc dùng cho điểm khác.
      parameters:
        - name: X-Komorebi-Request
          in: header
          required: true
          schema: { type: string, enum: ['1'] }
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [client_attempt_id, version_no, answers]
              properties:
                client_attempt_id: { type: string, format: uuid }
                version_no: { type: integer, minimum: 1, maximum: 32767 }
                answers:
                  type: array
                  minItems: 2
                  items:
                    type: object
                    required: [question_id, option_no]
                    properties:
                      question_id: { $ref: '#/components/schemas/Id' }
                      option_no: { type: integer, minimum: 1, maximum: 4 }
      responses:
        '200':
          description: Kết quả lượt đã lưu, mức thuộc hiện tại và lời giải của phiên bản vừa nộp.
          content:
            application/json:
              schema:
                type: object
                required: [attempt_id, passed, xp_awarded, mastery_level, due_on, corrections]
                properties:
                  attempt_id: { $ref: '#/components/schemas/Id' }
                  passed: { type: boolean }
                  xp_awarded: { type: integer, enum: [0, 5] }
                  mastery_level: { type: integer, minimum: 0, maximum: 5 }
                  due_on: { type: string, format: date, nullable: true }
                  corrections:
                    type: array
                    items:
                      type: object
                      required: [question_id, correct_option_no, explanation]
                      properties:
                        question_id: { $ref: '#/components/schemas/Id' }
                        correct_option_no: { type: integer, minimum: 1, maximum: 4 }
                        explanation: { type: string, nullable: true }
        '400': { $ref: '#/components/responses/Error' }
        '401': { $ref: '#/components/responses/Error' }
        '403': { $ref: '#/components/responses/Error' }
        '404': { $ref: '#/components/responses/Error' }
        '409': { $ref: '#/components/responses/Error' }
        '503': { $ref: '#/components/responses/Error' }
components:
  securitySchemes:
    learnerSession:
      type: apiKey
      in: cookie
      name: komorebi_session
  parameters:
    GrammarId:
      name: id
      in: path
      required: true
      schema: { $ref: '#/components/schemas/Id' }
  responses:
    Error:
      description: Lỗi quyền, nội dung, phiên bản, dữ liệu nộp hoặc máy chủ.
      content:
        application/json:
          schema:
            type: object
            required: [error_code, message, request_id]
            properties:
              error_code: { type: string }
              message: { type: string }
              request_id: { type: string }
  schemas:
    Id:
      type: string
      pattern: '^[1-9][0-9]{0,18}$'
    Question:
      type: object
      required: [id, type, prompt, options]
      properties:
        id: { $ref: '#/components/schemas/Id' }
        type: { type: string, enum: [SINGLE_CHOICE, STAR_ORDER] }
        prompt: { type: string }
        options:
          type: array
          minItems: 4
          maxItems: 4
          items:
            type: object
            required: [option_no, content]
            properties:
              option_no: { type: integer, minimum: 1, maximum: 4 }
              content: { type: string }
```

### docs/api/bf03-catalog.openapi.yaml

[bf03-catalog.openapi.yaml:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf03-catalog.openapi.yaml:1>)

```yaml
openapi: 3.0.3
info:
  title: Komorebi · Từ điển Kanji và từ vựng
  version: 1.0.0
  description: Tra cứu công khai theo FR-202 đến FR-204 và danh mục chủ đề của FR-205 trong requirement v1.3.
servers:
  - url: http://localhost:5182
tags:
  - name: Catalog
paths:
  /api/v1/dictionary/items:
    get:
      tags: [Catalog]
      operationId: searchDictionaryItems
      summary: Tra cứu Kanji và từ vựng
      description: >
        Tìm theo chuỗi con của chữ Nhật, kana, romaji Hepburn, nghĩa tiếng Việt hoặc âm Hán-Việt.
        Nghĩa tiếng Việt và âm Hán-Việt có thể nhập không dấu. Khớp nguyên chữ Nhật đứng trước
        các kết quả còn lại. Sau đó sắp theo cấp N5 rồi N4, chữ Nhật và ID. Bỏ từ khóa để duyệt danh sách.
        Bộ lọc có mặt tối đa một lần. Danh sách rỗng trả về items rỗng.
      security: []
      parameters:
        - in: query
          name: q
          schema: { type: string, maxLength: 100 }
        - in: query
          name: kind
          schema: { $ref: '#/components/schemas/ItemKind' }
        - $ref: '#/components/parameters/Level'
        - in: query
          name: topic_id
          schema: { $ref: '#/components/schemas/Id' }
        - in: query
          name: limit
          schema: { type: integer, minimum: 1, maximum: 100, default: 30 }
        - in: query
          name: offset
          schema: { type: integer, minimum: 0, maximum: 2147483647, default: 0 }
      responses:
        '200':
          description: Các mục khớp và cờ còn kết quả.
          content:
            application/json:
              schema:
                type: object
                required: [items, has_more]
                properties:
                  items: { type: array, items: { $ref: '#/components/schemas/Item' } }
                  has_more: { type: boolean }
        '400': { $ref: '#/components/responses/InvalidFilter' }
        '503': { $ref: '#/components/responses/CatalogUnavailable' }
  /api/v1/dictionary/items/{item_id}:
    get:
      tags: [Catalog]
      operationId: getDictionaryItem
      summary: Xem nghĩa, cách đọc và chi tiết một mục
      description: Kanji có danh sách tối đa tám từ chứa chữ đó, ưu tiên từ cùng chủ đề, rồi đến cấp N5. Câu ví dụ thuộc mục từ được sắp theo thứ tự CSDL.
      security: []
      parameters:
        - in: path
          name: item_id
          required: true
          schema: { $ref: '#/components/schemas/Id' }
      responses:
        '200':
          description: Chi tiết nội dung công khai.
          content:
            application/json:
              schema: { $ref: '#/components/schemas/ItemDetail' }
        '400': { $ref: '#/components/responses/InvalidFilter' }
        '404':
          description: DICTIONARY_ITEM_NOT_FOUND. ID không trỏ đến một mục Kanji hoặc từ vựng.
          content:
            application/json:
              schema: { $ref: '#/components/schemas/Error' }
        '503': { $ref: '#/components/responses/CatalogUnavailable' }
  /api/v1/dictionary/topics:
    get:
      tags: [Catalog]
      operationId: listDictionaryTopics
      summary: Xem danh mục chủ đề
      description: Danh mục công khai sắp theo N5 rồi N4, sau đó theo thứ tự của chủ đề trong cấp. Có thể lọc kết quả tra cứu theo topic_id. Mức thuộc và gợi ý cá nhân dùng API học tập riêng.
      security: []
      parameters:
        - $ref: '#/components/parameters/Level'
      responses:
        '200':
          description: Danh mục và số mục học mỗi chủ đề.
          content:
            application/json:
              schema:
                type: object
                required: [items]
                properties:
                  items: { type: array, items: { $ref: '#/components/schemas/Topic' } }
        '400': { $ref: '#/components/responses/InvalidFilter' }
        '503': { $ref: '#/components/responses/CatalogUnavailable' }
components:
  parameters:
    Level:
      in: query
      name: level
      schema: { $ref: '#/components/schemas/Level' }
  schemas:
    Id: { type: string, pattern: '^[1-9][0-9]{0,18}$', example: '209' }
    Level: { type: string, enum: [N5, N4] }
    ItemKind: { type: string, enum: [KANJI, WORD] }
    Item:
      type: object
      required: [id, kind, text, level, reading, meaning_vi, meaning_vi_verified]
      properties:
        id: { $ref: '#/components/schemas/Id' }
        kind: { $ref: '#/components/schemas/ItemKind' }
        text: { type: string, example: 学校 }
        level: { $ref: '#/components/schemas/Level' }
        reading: { type: string, nullable: true, example: がっこう }
        meaning_vi: { type: string, nullable: true, example: trường học }
        meaning_vi_verified: { type: boolean }
    ItemDetail:
      type: object
      required: [item, meanings_vi, meaning_en, topic, onyomi, kunyomi, han_viet, radical, stroke_count, stroke_svg_key, furigana, part_of_speech, audio_key, examples, related_words]
      properties:
        item: { $ref: '#/components/schemas/Item' }
        meanings_vi: { type: array, items: { type: string } }
        meaning_en: { type: string, nullable: true }
        topic:
          nullable: true
          allOf:
            - $ref: '#/components/schemas/TopicSummary'
        onyomi: { type: string, nullable: true }
        kunyomi: { type: string, nullable: true }
        han_viet: { type: string, nullable: true }
        radical: { type: string, nullable: true }
        stroke_count: { type: integer, nullable: true }
        stroke_svg_key: { type: string, nullable: true }
        furigana: { type: string, nullable: true, example: '{学|がっ}{校|こう}' }
        part_of_speech: { type: string, nullable: true }
        audio_key: { type: string, nullable: true }
        examples: { type: array, items: { $ref: '#/components/schemas/Example' } }
        related_words: { type: array, maxItems: 8, items: { $ref: '#/components/schemas/Item' } }
    Example:
      type: object
      required: [sentence_ja, meaning_vi, source, source_ref]
      properties:
        sentence_ja: { type: string, example: '{学|がっ}{校|こう}へ行きます。' }
        meaning_vi: { type: string, nullable: true }
        source: { type: string, enum: [TATOEBA, SELF, AI_ASSISTED] }
        source_ref: { type: string, nullable: true }
    TopicSummary:
      type: object
      nullable: true
      required: [id, name]
      properties:
        id: { $ref: '#/components/schemas/Id' }
        name: { type: string }
    Topic:
      type: object
      required: [id, name, level, sort_order, item_count]
      properties:
        id: { $ref: '#/components/schemas/Id' }
        name: { type: string }
        level: { $ref: '#/components/schemas/Level' }
        sort_order: { type: integer, minimum: 1 }
        item_count: { type: integer, minimum: 0 }
    Error:
      type: object
      required: [error_code, message, request_id]
      properties:
        error_code: { type: string }
        message: { type: string }
        request_id: { type: string }
  responses:
    InvalidFilter:
      description: INVALID_DICTIONARY_FILTER. ID hoặc bộ lọc sai hay xuất hiện lặp.
      content:
        application/json:
          schema: { $ref: '#/components/schemas/Error' }
    CatalogUnavailable:
      description: DICTIONARY_UNAVAILABLE. Chưa thể đọc dữ liệu từ điển.
      content:
        application/json:
          schema: { $ref: '#/components/schemas/Error' }
```

### docs/api/bf01-account.openapi.yaml

[bf01-account.openapi.yaml:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf01-account.openapi.yaml:1>)

```yaml
openapi: 3.0.3
info:
  title: Komorebi - Tài khoản và thông báo
  version: 1.0.0
  description: BF-01 · FR-101, FR-102, FR-104, FR-106, FR-107 (hồ sơ và cài đặt), FR-809 (đọc thông báo).
servers:
  - url: /
paths:
  /api/v1/auth/register:
    post:
      operationId: registerAccount
      parameters: [{ $ref: '#/components/parameters/RequestMarker' }]
      requestBody:
        required: true
        content:
          application/json:
            schema:
              allOf:
                - $ref: '#/components/schemas/Credentials'
                - type: object
                  required: [full_name]
                  properties:
                    full_name: { type: string, minLength: 1, maxLength: 100 }
      responses:
        '201':
          description: Đã tạo Learner, chuyển sang đăng nhập
          content:
            application/json:
              schema: { type: object, maxProperties: 0 }
        '400': { $ref: '#/components/responses/Error' }
        '409': { $ref: '#/components/responses/Error' }
        '503': { $ref: '#/components/responses/Error' }
  /api/v1/auth/login:
    post:
      operationId: loginAccount
      parameters: [{ $ref: '#/components/parameters/RequestMarker' }]
      requestBody:
        required: true
        content:
          application/json:
            schema: { $ref: '#/components/schemas/Credentials' }
      responses:
        '200': { $ref: '#/components/responses/Account' }
        '400': { $ref: '#/components/responses/Error' }
        '401': { $ref: '#/components/responses/Error' }
        '503': { $ref: '#/components/responses/Error' }
  /api/v1/auth/logout:
    post:
      operationId: logoutAccount
      parameters: [{ $ref: '#/components/parameters/RequestMarker' }]
      responses:
        '204': { description: Phiên trình duyệt đã đóng }
        '400': { $ref: '#/components/responses/Error' }
  /api/v1/account/me:
    get:
      operationId: getAccount
      security: [{ Session: [] }]
      responses:
        '200': { $ref: '#/components/responses/Account' }
        '401': { $ref: '#/components/responses/Error' }
        '503': { $ref: '#/components/responses/Error' }
    patch:
      operationId: updateAccount
      parameters: [{ $ref: '#/components/parameters/RequestMarker' }]
      security: [{ Session: [] }]
      requestBody:
        required: true
        content:
          application/json:
            schema: { $ref: '#/components/schemas/Settings' }
      responses:
        '200': { $ref: '#/components/responses/Account' }
        '400': { $ref: '#/components/responses/Error' }
        '401': { $ref: '#/components/responses/Error' }
        '403': { $ref: '#/components/responses/Error' }
        '503': { $ref: '#/components/responses/Error' }
  /api/v1/account/password:
    post:
      operationId: changeAccountPassword
      parameters: [{ $ref: '#/components/parameters/RequestMarker' }]
      security: [{ Session: [] }]
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [current_password, new_password]
              properties:
                current_password: { type: string, format: password }
                new_password: { type: string, format: password, minLength: 8, maxLength: 72 }
      responses:
        '200': { $ref: '#/components/responses/Account' }
        '400': { $ref: '#/components/responses/Error' }
        '401': { $ref: '#/components/responses/Error' }
        '503': { $ref: '#/components/responses/Error' }
  /api/v1/notifications:
    get:
      operationId: listNotifications
      security: [{ Session: [] }]
      responses:
        '200':
          description: 50 thông báo mới nhất của người đăng nhập
          content:
            application/json:
              schema: { type: array, items: { $ref: '#/components/schemas/Notification' } }
        '401': { $ref: '#/components/responses/Error' }
        '403': { $ref: '#/components/responses/Error' }
        '503': { $ref: '#/components/responses/Error' }
  /api/v1/notifications/{notification_id}/read:
    patch:
      operationId: readNotification
      security: [{ Session: [] }]
      parameters:
        - $ref: '#/components/parameters/RequestMarker'
        - { name: notification_id, in: path, required: true, schema: { type: string, pattern: '^[1-9][0-9]*$' } }
      responses:
        '204': { description: Đã đánh dấu đã đọc }
        '400': { $ref: '#/components/responses/Error' }
        '401': { $ref: '#/components/responses/Error' }
        '403': { $ref: '#/components/responses/Error' }
        '404': { $ref: '#/components/responses/Error' }
        '503': { $ref: '#/components/responses/Error' }
components:
  securitySchemes:
    Session:
      type: apiKey
      in: cookie
      name: komorebi_session
      description: Cookie HttpOnly, SameSite Strict và hết hạn sau 15 phút.
  parameters:
    RequestMarker: { name: X-Komorebi-Request, in: header, required: true, schema: { type: string, enum: ['1'] } }
  responses:
    Account:
      description: Tài khoản hiện tại
      content:
        application/json:
          schema: { $ref: '#/components/schemas/Account' }
    Error:
      description: Lỗi yêu cầu, phiên đăng nhập, quyền truy cập hoặc dịch vụ.
      content:
        application/json:
          schema: { $ref: '#/components/schemas/Error' }
  schemas:
    Settings:
      type: object
      required: [full_name, current_level, daily_goal, show_furigana, show_han_viet, writing_grid, show_stroke_hint, sound_enabled]
      properties:
        full_name: { type: string, minLength: 1, maxLength: 100 }
        current_level: { type: string, nullable: true, enum: [INTRO, N5, N4, null] }
        daily_goal: { type: integer, minimum: 1, maximum: 20 }
        show_furigana: { type: boolean }
        show_han_viet: { type: boolean }
        writing_grid: { type: string, enum: [CROSS, PLAIN] }
        show_stroke_hint: { type: boolean }
        sound_enabled: { type: boolean }
    Account:
      allOf:
        - $ref: '#/components/schemas/Settings'
        - type: object
          required: [user_id, email, role, email_verified, must_change_password]
          properties:
            user_id: { type: string }
            email: { type: string, format: email }
            role: { type: string, enum: [LEARNER, TEACHER, CONTENT_MANAGER, ADMIN] }
            email_verified: { type: boolean }
            must_change_password: { type: boolean }
    Credentials:
      type: object
      required: [email, password]
      properties:
        email: { type: string, format: email, maxLength: 254 }
        password: { type: string, format: password, minLength: 8, maxLength: 72 }
    Notification:
      type: object
      required: [notification_id, event_type, message, link_path, created_at, read_at]
      properties:
        notification_id: { type: string }
        event_type: { type: string }
        message: { type: string }
        link_path: { type: string, nullable: true }
        created_at: { type: string, format: date-time }
        read_at: { type: string, format: date-time, nullable: true }
    Error:
      type: object
      required: [error_code, message, request_id]
      properties:
        error_code: { type: string }
        message: { type: string }
        request_id: { type: string }
```

### docs/api/bf01-password-reset.openapi.yaml

[bf01-password-reset.openapi.yaml:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf01-password-reset.openapi.yaml:1>)

```yaml
openapi: 3.0.3
info:
  title: Komorebi - Đặt lại mật khẩu
  version: 1.0.0
  description: FR-105 · BR-05, BR-06, BR-07. Mã OTP có sáu chữ số và thời hạn mười phút.
servers:
  - url: /
paths:
  /api/v1/auth/password-reset/request:
    post:
      operationId: requestPasswordReset
      parameters: [{ $ref: '#/components/parameters/RequestMarker' }]
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [email]
              properties:
                email: { type: string, format: email, maxLength: 254 }
      responses:
        '202':
          description: Đã nhận yêu cầu. Phản hồi giống nhau với email có thực và email chưa đăng ký.
          content:
            application/json:
              schema:
                type: object
                required: [message]
                properties:
                  message: { type: string }
        '400': { $ref: '#/components/responses/Error' }
        '429': { $ref: '#/components/responses/Error' }
        '503': { $ref: '#/components/responses/Error' }
  /api/v1/auth/password-reset/confirm:
    post:
      operationId: confirmPasswordReset
      parameters: [{ $ref: '#/components/parameters/RequestMarker' }]
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [email, otp, new_password]
              properties:
                email: { type: string, format: email, maxLength: 254 }
                otp: { type: string, pattern: '^[0-9]{6}$' }
                new_password: { type: string, format: password, minLength: 8, maxLength: 72 }
      responses:
        '204': { description: Đã đổi mật khẩu và xác minh email. }
        '400': { $ref: '#/components/responses/Error' }
        '429': { $ref: '#/components/responses/Error' }
        '503': { $ref: '#/components/responses/Error' }
components:
  parameters:
    RequestMarker: { name: X-Komorebi-Request, in: header, required: true, schema: { type: string, enum: ['1'] } }
  responses:
    Error:
      description: Lỗi dạng chuẩn của API.
      content:
        application/json:
          schema:
            type: object
            required: [error_code, message, request_id]
            properties:
              error_code: { type: string }
              message: { type: string }
              request_id: { type: string }
```

### docs/api/bf05-assignments.openapi.yaml

[bf05-assignments.openapi.yaml:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf05-assignments.openapi.yaml:1>)

```yaml
openapi: 3.0.3
info:
  title: Komorebi BF-05 Assignment API
  version: 0.1.0
  description: Giáo viên giao bài, sửa hạn và đóng bài. Học viên xem bài của thành viên đang hoạt động. FR-706, FR-708, FR-809, BR-30, BR-31 và BR-33.
security:
  - sessionCookie: []
paths:
  /api/v1/classes/assignment-content:
    get:
      operationId: listAssignableContent
      summary: Teacher tìm tối đa 100 mục đủ điều kiện giao của một loại.
      parameters:
        - { name: type, in: query, required: true, schema: { $ref: '#/components/schemas/CreateType' } }
        - { name: q, in: query, schema: { type: string, maxLength: 100 } }
      responses:
        '200':
          description: Danh sách bài nguồn. Loại EXAM chỉ có đề đã công bố; bộ chữ chỉ có chữ có dữ liệu viết; điểm ngữ pháp phải có phiên bản đang công bố.
          content:
            application/json:
              schema:
                type: object
                required: [items]
                properties:
                  items: { type: array, items: { $ref: '#/components/schemas/Content' } }
        '400': { $ref: '#/components/responses/Error' }
        '401': { $ref: '#/components/responses/Error' }
        '403': { $ref: '#/components/responses/Error' }
        '503': { $ref: '#/components/responses/Error' }
  /api/v1/classes/teaching/assignments:
    get:
      operationId: listTeachingAssignments
      summary: Teacher xem bài của các lớp mình quản lý, gồm cả lớp đã lưu trữ.
      responses:
        '200': { $ref: '#/components/responses/TeacherAssignments' }
        '401': { $ref: '#/components/responses/Error' }
        '403': { $ref: '#/components/responses/Error' }
        '503': { $ref: '#/components/responses/Error' }
  /api/v1/classes/my-assignments:
    get:
      operationId: listMyAssignments
      summary: Learner xem các bài của lớp mình còn tham gia và trạng thái bài làm của mình.
      description: Bộ ngữ pháp được nộp tự động khi người học hoàn tất mọi điểm còn công bố sau lúc giao.
      responses:
        '200':
          description: Bài giao và trạng thái riêng của người đang đăng nhập.
          content:
            application/json:
              schema:
                type: object
                required: [items]
                properties:
                  items: { type: array, items: { $ref: '#/components/schemas/LearnerAssignment' } }
        '401': { $ref: '#/components/responses/Error' }
        '403': { $ref: '#/components/responses/Error' }
        '503': { $ref: '#/components/responses/Error' }
  /api/v1/classes/{class_id}/assignments:
    parameters:
      - $ref: '#/components/parameters/ClassId'
    post:
      operationId: createClassAssignment
      summary: Teacher giao bài cho lớp đang mở của mình, tạo bài làm ban đầu và gửi thông báo.
      description: Với EXAM, gửi exam_id. Với bộ chữ hoặc ngữ pháp, gửi 1–100 mã mục học khác nhau và không gửi exam_id.
      parameters:
        - $ref: '#/components/parameters/RequestMarker'
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [type, title, due_at]
              properties:
                type: { $ref: '#/components/schemas/CreateType' }
                title: { type: string, minLength: 1, maxLength: 200 }
                due_at: { type: string, format: date-time }
                exam_id: { $ref: '#/components/schemas/Id' }
                item_ids:
                  type: array
                  minItems: 1
                  maxItems: 100
                  uniqueItems: true
                  items: { $ref: '#/components/schemas/Id' }
      responses:
        '201': { $ref: '#/components/responses/TeacherAssignment' }
        '400': { $ref: '#/components/responses/Error' }
        '401': { $ref: '#/components/responses/Error' }
        '403': { $ref: '#/components/responses/Error' }
        '404': { $ref: '#/components/responses/Error' }
        '409': { $ref: '#/components/responses/Error' }
        '503': { $ref: '#/components/responses/Error' }
  /api/v1/classes/{class_id}/assignments/{assignment_id}:
    parameters:
      - $ref: '#/components/parameters/ClassId'
      - $ref: '#/components/parameters/AssignmentId'
    patch:
      operationId: changeClassAssignmentDeadline
      summary: Teacher đổi hạn của bài còn mở sang một thời điểm trong tương lai.
      parameters:
        - $ref: '#/components/parameters/RequestMarker'
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [due_at]
              properties:
                due_at: { type: string, format: date-time }
      responses:
        '200': { $ref: '#/components/responses/TeacherAssignment' }
        '400': { $ref: '#/components/responses/Error' }
        '401': { $ref: '#/components/responses/Error' }
        '403': { $ref: '#/components/responses/Error' }
        '404': { $ref: '#/components/responses/Error' }
        '409': { $ref: '#/components/responses/Error' }
        '503': { $ref: '#/components/responses/Error' }
  /api/v1/classes/{class_id}/assignments/{assignment_id}/close:
    parameters:
      - $ref: '#/components/parameters/ClassId'
      - $ref: '#/components/parameters/AssignmentId'
    post:
      operationId: closeClassAssignment
      summary: Teacher đóng bài, chuyển bài chưa làm hoặc đang làm sang bỏ lỡ.
      description: Hệ thống ghi nhận các lượt Thi thử tự nộp đã đến hạn rồi mới đóng bài.
      parameters:
        - $ref: '#/components/parameters/RequestMarker'
      responses:
        '200': { $ref: '#/components/responses/TeacherAssignment' }
        '400': { $ref: '#/components/responses/Error' }
        '401': { $ref: '#/components/responses/Error' }
        '403': { $ref: '#/components/responses/Error' }
        '404': { $ref: '#/components/responses/Error' }
        '409': { $ref: '#/components/responses/Error' }
        '503': { $ref: '#/components/responses/Error' }
components:
  securitySchemes:
    sessionCookie: { type: apiKey, in: cookie, name: komorebi_session }
  parameters:
    ClassId:
      name: class_id
      in: path
      required: true
      schema: { $ref: '#/components/schemas/Id' }
    AssignmentId:
      name: assignment_id
      in: path
      required: true
      schema: { $ref: '#/components/schemas/Id' }
    RequestMarker: { name: X-Komorebi-Request, in: header, required: true, schema: { type: string, enum: ['1'] } }
  responses:
    TeacherAssignments:
      description: Bài giao thuộc lớp của Teacher hiện tại.
      content:
        application/json:
          schema:
            type: object
            required: [items]
            properties:
              items: { type: array, items: { $ref: '#/components/schemas/TeacherAssignment' } }
    TeacherAssignment:
      description: Bài giao và số bài làm chưa nộp của thành viên hiện tại.
      content:
        application/json:
          schema: { $ref: '#/components/schemas/TeacherAssignment' }
    Error:
      description: Thiếu quyền, bản ghi không tồn tại, dữ liệu không hợp lệ, trạng thái không phù hợp hoặc hệ thống đang bận.
      content:
        application/json:
          schema:
            type: object
            required: [error_code, message, request_id]
            properties:
              error_code: { type: string }
              message: { type: string }
              request_id: { type: string }
  schemas:
    Id: { type: string, pattern: '^[1-9][0-9]{0,18}$' }
    CreateType: { type: string, enum: [KANA_SET, KANJI_SET, GRAMMAR_SET, EXAM] }
    Content:
      type: object
      required: [id, title, level]
      properties:
        id: { $ref: '#/components/schemas/Id' }
        title: { type: string }
        level: { type: string, enum: [INTRO, N5, N4] }
    Assignment:
      type: object
      required: [id, class_id, class_name, type, title, status, due_at, assigned_at, closed_at, exam_id, exam_title, items]
      properties:
        id: { $ref: '#/components/schemas/Id' }
        class_id: { $ref: '#/components/schemas/Id' }
        class_name: { type: string }
        type: { type: string, enum: [KANA_SET, KANJI_SET, GRAMMAR_SET, EXAM, GENERATED_EXAM] }
        title: { type: string }
        status: { type: string, enum: [OPEN, CLOSED] }
        due_at: { type: string, format: date-time }
        assigned_at: { type: string, format: date-time }
        closed_at: { type: string, format: date-time, nullable: true }
        exam_id: { type: string, nullable: true }
        exam_title: { type: string, nullable: true }
        items: { type: array, items: { $ref: '#/components/schemas/Content' } }
    TeacherAssignment:
      allOf:
        - $ref: '#/components/schemas/Assignment'
        - type: object
          required: [pending_count]
          properties:
            pending_count: { type: integer, minimum: 0 }
    LearnerAssignment:
      allOf:
        - $ref: '#/components/schemas/Assignment'
        - type: object
          required: [submission_status, started_at, submitted_at, is_late, exam_score]
          properties:
            submission_status: { type: string, enum: [NOT_STARTED, IN_PROGRESS, SUBMITTED, MISSED] }
            started_at: { type: string, format: date-time, nullable: true }
            submitted_at: { type: string, format: date-time, nullable: true }
            is_late: { type: boolean }
            exam_score: { type: integer, nullable: true, minimum: 0, maximum: 180 }
```

### docs/api/bf05-gradebook.openapi.yaml

[bf05-gradebook.openapi.yaml:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf05-gradebook.openapi.yaml:1>)

```yaml
openapi: 3.0.3
info:
  title: Komorebi BF-05 Gradebook API
  version: 0.1.0
  description: Giáo viên xem bài làm, tiến độ khái quát và ghi nhận xét trong lớp mình theo FR-709, BR-10, BR-31 và BR-33.
security:
  - sessionCookie: []
paths:
  /api/v1/classes/{class_id}/assignments/{assignment_id}/gradebook:
    parameters:
      - $ref: '#/components/parameters/ClassId'
      - $ref: '#/components/parameters/AssignmentId'
    get:
      operationId: readTeacherGradebook
      summary: Teacher xem bảng điểm của một bài giao trong lớp mình.
      description: Trả trạng thái, cờ trễ, điểm Thi thử đã liên kết và nhận xét. Giữ bài làm cũ khi thành viên rời lớp hoặc xóa tài khoản. Chỉ thành viên hiện tại có tài khoản ACTIVE xuất hiện với tiến độ học hiện thời.
      responses:
        '200':
          description: Bảng điểm, kể cả khi danh sách bài làm rỗng.
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Gradebook'
        '400': { $ref: '#/components/responses/Error' }
        '401': { $ref: '#/components/responses/Error' }
        '403': { $ref: '#/components/responses/Error' }
        '404': { $ref: '#/components/responses/Error' }
        '503': { $ref: '#/components/responses/Error' }
  /api/v1/classes/{class_id}/assignments/{assignment_id}/gradebook/{learner_id}:
    parameters:
      - $ref: '#/components/parameters/ClassId'
      - $ref: '#/components/parameters/AssignmentId'
      - name: learner_id
        in: path
        required: true
        schema: { $ref: '#/components/schemas/Id' }
    patch:
      operationId: updateSubmissionComment
      summary: Teacher lưu hoặc xóa nhận xét của một bài làm trong lớp mình.
      parameters:
        - name: X-Komorebi-Request
          in: header
          required: true
          schema: { type: string, enum: ['1'] }
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [comment]
              properties:
                comment:
                  type: string
                  minLength: 1
                  maxLength: 1000
                  nullable: true
                  description: Gửi null để xóa nhận xét cùng thời điểm nhận xét.
      responses:
        '200':
          description: Nhận xét hiện tại của bài làm.
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/SubmissionComment'
        '400': { $ref: '#/components/responses/Error' }
        '401': { $ref: '#/components/responses/Error' }
        '403': { $ref: '#/components/responses/Error' }
        '404': { $ref: '#/components/responses/Error' }
        '503': { $ref: '#/components/responses/Error' }
components:
  securitySchemes:
    sessionCookie: { type: apiKey, in: cookie, name: komorebi_session }
  parameters:
    ClassId:
      name: class_id
      in: path
      required: true
      schema: { $ref: '#/components/schemas/Id' }
    AssignmentId:
      name: assignment_id
      in: path
      required: true
      schema: { $ref: '#/components/schemas/Id' }
  responses:
    Error:
      description: Yêu cầu không hợp lệ, thiếu quyền, không tìm thấy dữ liệu hoặc dịch vụ gián đoạn.
      content:
        application/json:
          schema:
            type: object
            required: [error_code, message, request_id]
            properties:
              error_code: { type: string }
              message: { type: string }
              request_id: { type: string }
  schemas:
    Id: { type: string, pattern: '^[1-9][0-9]{0,18}$' }
    Gradebook:
      type: object
      required: [assignment_id, class_id, title, due_at, items]
      properties:
        assignment_id: { $ref: '#/components/schemas/Id' }
        class_id: { $ref: '#/components/schemas/Id' }
        title: { type: string }
        due_at: { type: string, format: date-time }
        items:
          type: array
          items: { $ref: '#/components/schemas/GradeEntry' }
    SubmissionComment:
      type: object
      required: [comment, commented_at]
      properties:
        comment: { type: string, nullable: true }
        commented_at: { type: string, format: date-time, nullable: true }
    GradeEntry:
      type: object
      required: [learner_id, learner_name, membership_status, submission_status, is_late, started_at, submitted_at, exam_score, progress, feedback]
      properties:
        learner_id: { $ref: '#/components/schemas/Id' }
        learner_name: { type: string }
        membership_status: { type: string, enum: [ACTIVE, LEFT, REMOVED] }
        submission_status: { type: string, enum: [NOT_STARTED, IN_PROGRESS, SUBMITTED, MISSED] }
        is_late: { type: boolean }
        started_at: { type: string, format: date-time, nullable: true }
        submitted_at: { type: string, format: date-time, nullable: true }
        exam_score: { type: integer, minimum: 0, maximum: 180, nullable: true }
        progress:
          type: object
          nullable: true
          required: [current_streak, n5_percent, n4_percent]
          properties:
            current_streak: { type: integer, minimum: 0 }
            n5_percent: { type: integer, minimum: 0, maximum: 100, nullable: true }
            n4_percent: { type: integer, minimum: 0, maximum: 100, nullable: true }
        feedback: { $ref: '#/components/schemas/SubmissionComment' }
```

### docs/api/bf04-exam-attempts.openapi.yaml

[bf04-exam-attempts.openapi.yaml:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf04-exam-attempts.openapi.yaml:1>)

```yaml
openapi: 3.0.3
info:
  title: Komorebi · Lượt làm đề JLPT
  version: 1.0.0
  description: Lượt Luyện và Thi thử của người học theo FR-607 đến FR-609, BR-24, BR-25, BR-26 và BR-31. Thi thử tính cho bài giao cùng đề nếu người học còn trong lớp, bài giao còn mở và lượt bắt đầu sau khi giao. Đề HIDDEN chỉ mở lượt mới ở chế độ Thi thử cho học viên đang có bài giao OPEN của đề đó. API xử lý các hạn đã qua trước khi đọc hoặc sửa và ghi mốc hết giờ theo hạn của phần.
servers:
  - url: http://localhost:5182
security:
  - learnerSession: []
paths:
  /api/v1/exam-attempts:
    get:
      operationId: listMyExamAttempts
      summary: Xem 50 lượt gần nhất và điểm cao nhất của đề
      responses:
        '200':
          description: Lịch sử của người đăng nhập; lượt bỏ không có kết quả.
          content:
            application/json:
              schema:
                type: object
                required: [items]
                properties:
                  items:
                    type: array
                    maxItems: 50
                    items: { $ref: '#/components/schemas/Attempt' }
        '401': { $ref: '#/components/responses/Unauthenticated' }
        '403': { $ref: '#/components/responses/Forbidden' }
        '503': { $ref: '#/components/responses/Unavailable' }
    post:
      operationId: startExamAttempt
      summary: Bắt đầu hoặc tiếp tục lượt đang làm cho cùng đề và chế độ
      parameters:
        - $ref: '#/components/parameters/Origin'
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [exam_id, mode]
              properties:
                exam_id: { $ref: '#/components/schemas/Id' }
                mode: { type: string, enum: [PRACTICE, MOCK] }
      responses:
        '200': { $ref: '#/components/responses/State' }
        '400': { $ref: '#/components/responses/InvalidInput' }
        '401': { $ref: '#/components/responses/Unauthenticated' }
        '403': { $ref: '#/components/responses/Forbidden' }
        '404': { $ref: '#/components/responses/NotFound' }
        '409': { $ref: '#/components/responses/Conflict' }
        '503': { $ref: '#/components/responses/Unavailable' }
  /api/v1/exam-attempts/{id}:
    parameters:
      - $ref: '#/components/parameters/AttemptId'
    get:
      operationId: getMyExamAttempt
      summary: Xem phần đang làm hoặc kết quả lượt của mình
      responses:
        '200': { $ref: '#/components/responses/State' }
        '400': { $ref: '#/components/responses/InvalidInput' }
        '401': { $ref: '#/components/responses/Unauthenticated' }
        '403': { $ref: '#/components/responses/Forbidden' }
        '404': { $ref: '#/components/responses/NotFound' }
        '503': { $ref: '#/components/responses/Unavailable' }
  /api/v1/exam-attempts/{id}/answers/{questionId}:
    parameters:
      - $ref: '#/components/parameters/AttemptId'
      - name: questionId
        in: path
        required: true
        schema: { $ref: '#/components/schemas/Id' }
    put:
      operationId: saveExamAnswer
      summary: Lưu đúng một lựa chọn cho câu hỏi
      description: Với Thi thử, chỉ cập nhật câu thuộc phần đang chạy. Với Luyện, lần chọn đầu tiên mở đáp án và giải thích; đáp án đó được giữ để tính kết quả.
      parameters:
        - $ref: '#/components/parameters/Origin'
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [option_no]
              properties:
                option_no: { type: integer, minimum: 1, maximum: 4 }
      responses:
        '200': { $ref: '#/components/responses/State' }
        '400': { $ref: '#/components/responses/InvalidInput' }
        '401': { $ref: '#/components/responses/Unauthenticated' }
        '403': { $ref: '#/components/responses/Forbidden' }
        '404': { $ref: '#/components/responses/NotFound' }
        '409': { $ref: '#/components/responses/Conflict' }
        '503': { $ref: '#/components/responses/Unavailable' }
  /api/v1/exam-attempts/{id}/submit:
    parameters:
      - $ref: '#/components/parameters/AttemptId'
    post:
      operationId: submitExamSection
      summary: Nộp phần đang làm hoặc nộp cả lượt Luyện
      description: Gửi mã phần đang mở trong Thi thử để một yêu cầu nộp bị gửi lặp không thể nộp nhầm phần kế tiếp. Lượt Luyện gửi PRACTICE.
      parameters:
        - $ref: '#/components/parameters/Origin'
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [section]
              properties:
                section: { type: string, enum: [PRACTICE, VOCABULARY, GRAMMAR_READING, LISTENING] }
      responses:
        '200': { $ref: '#/components/responses/State' }
        '400': { $ref: '#/components/responses/InvalidInput' }
        '401': { $ref: '#/components/responses/Unauthenticated' }
        '403': { $ref: '#/components/responses/Forbidden' }
        '404': { $ref: '#/components/responses/NotFound' }
        '409': { $ref: '#/components/responses/Conflict' }
        '503': { $ref: '#/components/responses/Unavailable' }
  /api/v1/exam-attempts/{id}/abandon:
    parameters:
      - $ref: '#/components/parameters/AttemptId'
    post:
      operationId: abandonExamAttempt
      summary: Bỏ lượt của mình
      description: Bỏ lượt đang làm, kết quả không được tính điểm và không được cộng XP. Gửi lại yêu cầu bỏ một lượt đã bỏ trả trạng thái hiện tại.
      parameters:
        - $ref: '#/components/parameters/Origin'
      responses:
        '200': { $ref: '#/components/responses/State' }
        '400': { $ref: '#/components/responses/InvalidInput' }
        '401': { $ref: '#/components/responses/Unauthenticated' }
        '403': { $ref: '#/components/responses/Forbidden' }
        '404': { $ref: '#/components/responses/NotFound' }
        '409': { $ref: '#/components/responses/Conflict' }
        '503': { $ref: '#/components/responses/Unavailable' }
components:
  securitySchemes:
    learnerSession: { type: apiKey, in: cookie, name: komorebi_session }
  parameters:
    AttemptId:
      name: id
      in: path
      required: true
      schema: { $ref: '#/components/schemas/Id' }
    Origin:
      name: X-Komorebi-Request
      in: header
      required: true
      schema: { type: string, enum: ['1'] }
  responses:
    State:
      description: Trạng thái lượt và dữ liệu phần đang mở. Khi nộp xong, hiển thị toàn bộ câu và kết quả để xem lại.
      content:
        application/json:
          schema: { $ref: '#/components/schemas/AttemptState' }
    InvalidInput:
      description: ID, chế độ hoặc lựa chọn không hợp lệ.
      content:
        application/json:
          schema: { $ref: './bf04-content.openapi.yaml#/components/schemas/ApiError' }
    Unauthenticated:
      description: Cần đăng nhập.
    Forbidden:
      description: Cần quyền Learner hoặc Teacher.
    NotFound:
      description: Đề không thể bắt đầu, câu hỏi không thuộc lượt, hoặc lượt không tồn tại với người dùng hiện tại.
      content:
        application/json:
          schema: { $ref: './bf04-content.openapi.yaml#/components/schemas/ApiError' }
    Conflict:
      description: Hết giờ hoặc phần không còn mở; đề thiếu dữ liệu; lượt không còn ở trạng thái phù hợp.
      content:
        application/json:
          schema: { $ref: './bf04-content.openapi.yaml#/components/schemas/ApiError' }
    Unavailable:
      description: Tạm thời không đọc hoặc ghi được dữ liệu.
      content:
        application/json:
          schema: { $ref: './bf04-content.openapi.yaml#/components/schemas/ApiError' }
  schemas:
    Id:
      $ref: './bf04-content.openapi.yaml#/components/schemas/Id'
    Attempt:
      type: object
      required: [id, exam_id, exam_title, exam_type, level, mode, status, started_at, finished_at, xp_awarded, total_score, best_score]
      properties:
        id: { $ref: '#/components/schemas/Id' }
        exam_id: { $ref: '#/components/schemas/Id' }
        exam_title: { type: string }
        exam_type: { type: string, enum: [FULL, SHORT, GENERATED] }
        level: { type: string, enum: [N5, N4] }
        mode: { type: string, enum: [PRACTICE, MOCK] }
        status: { type: string, enum: [IN_PROGRESS, SUBMITTED, ABANDONED] }
        started_at: { type: string, format: date-time }
        finished_at: { type: string, format: date-time, nullable: true }
        xp_awarded: { type: integer }
        total_score: { type: integer, nullable: true }
        best_score: { type: integer, nullable: true }
    AttemptState:
      type: object
      required: [attempt, active_section, server_now, deadline_at, questions, result]
      properties:
        attempt: { $ref: '#/components/schemas/Attempt' }
        active_section: { type: string, nullable: true, enum: [PRACTICE, VOCABULARY, GRAMMAR_READING, LISTENING, null] }
        server_now: { type: string, format: date-time }
        deadline_at: { type: string, format: date-time, nullable: true }
        questions:
          type: array
          items: { $ref: '#/components/schemas/Question' }
        result:
          type: object
          nullable: true
          properties:
            language_score: { type: integer, nullable: true }
            listening_score: { type: integer, nullable: true }
            total_score: { type: integer, nullable: true }
            is_passed: { type: boolean, nullable: true }
            is_provisional: { type: boolean }
    Question:
      type: object
      required: [id, section, type, prompt, audio_key, image_key, group, options, selected_option]
      properties:
        id: { $ref: '#/components/schemas/Id' }
        section: { type: string, enum: [VOCABULARY, GRAMMAR_READING, LISTENING] }
        type: { type: string, enum: [SINGLE_CHOICE, STAR_ORDER] }
        prompt: { type: string }
        audio_key: { type: string, nullable: true }
        image_key: { type: string, nullable: true }
        group:
          type: object
          nullable: true
          properties:
            passage: { type: string, nullable: true }
            audio_key: { type: string, nullable: true }
            image_key: { type: string, nullable: true }
        options:
          type: array
          items:
            type: object
            properties:
              option_no: { type: integer }
              content: { type: string }
        selected_option: { type: integer, nullable: true }
        feedback:
          type: object
          description: Chỉ xuất hiện sau khi chọn trong chế độ Luyện hoặc sau khi nộp toàn bộ lượt. Không có trong Thi thử đang làm.
          properties:
            correct_option: { type: integer, nullable: true }
            explanation: { type: string, nullable: true }
```

## Appendix C — Requirement matrix 21 FR

Implementation status là static review; toàn bộ official authenticated business E2E ở snapshot này UNVERIFIED. Không dùng GAP về hardening đơn lẻ để phủ nhận live pipeline đã có; PARTIAL còn bao gồm evidence gaps.

| STT | Requirement / priority / evidence | Current implementation | File/class/method và dòng | Status | Vấn đề | Severity | Readiness / cải thiện |
|---|---|---|---|---|---|---|---|
| 1 | FR-201 Must: Bảng hiragana và katakana theo hàng, gồm âm cơ bản, âm có dấu, âm ghép; bấm vào chữ để nghe, xem cách viết và mức thuộc; [requirement-v1.3.md:764](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/requirements/requirement-v1.3.md:764>) | API có, đã nối | [PublicKanaPage.jsx:22](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/pages/PublicKanaPage.jsx:22>); [usePublicKana.js:49](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/usePublicKana.js:49>) | PARTIALLY COMPLETED | Kana có list/filter/detail và responsive dialog mới. Vẫn dùng img SVG tĩnh, chưa hoạt ảnh thứ tự nét; mastery lỗi bị nuốt và không có retry riêng. | P1 | B; A mastery states/media; A03/A08/A10/B07 |
| 2 | FR-301 Must: Viết kana hoặc kanji ở chế độ Tô: hiện nét mờ, viết theo từng nét; [requirement-v1.3.md:779](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/requirements/requirement-v1.3.md:779>) | Thiếu pipeline writing thật | [PracticeFlowPage.jsx:25](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/pages/PracticeFlowPage.jsx:25>); [usePracticePage.js:99](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/usePracticePage.js:99>) | PARTIALLY COMPLETED | TRACE có guide/canvas nhưng chỉ ghi nét mẫu, không đánh giá từng nét theo template và chưa lưu server. | P0 | C; A unsupported guard/B shell; A02/B01/B05/C02/C03/C04/C05/C06 |
| 3 | FR-302 Must: Viết kana hoặc kanji ở chế độ Nhớ viết: không hiện nét, chấm từng nét; [requirement-v1.3.md:780](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/requirements/requirement-v1.3.md:780>) | Thiếu evaluator và API ghi lượt viết thật | [usePracticePage.js:88](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/usePracticePage.js:88>); [usePracticePage.js:99](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/usePracticePage.js:99>) | INCORRECT | RECALL dùng đủ một path và rejected≤2, không kiểm đúng chữ/đủ nét/order/direction/shape. Đây là logic demo, chưa đáp ứng nghiệp vụ. | P0 | C; B demo UI; A02/C02/C03/C04/C05/C06/C11 |
| 4 | FR-303 Should: Viết ở chế độ Thử thách, có giới hạn thời gian; [requirement-v1.3.md:781](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/requirements/requirement-v1.3.md:781>) | Phụ thuộc writing core/API | [usePracticePage.js:99](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/usePracticePage.js:99>) | PARTIALLY COMPLETED | Có UI30giây theo clock client, chưa có quyết định duration từ requirement/spec hoặc server verification. | P2 | C; B timer shell; C10 |
| 5 | FR-305 Must: Phản hồi từng nét: báo đúng hay sai, hiện gợi ý sau 3 lần sai cùng một nét, đếm lỗi; [requirement-v1.3.md:783](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/requirements/requirement-v1.3.md:783>) | Thiếu CORE evaluator; không chỉ thiếu endpoint | [usePracticePage.js:88](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/usePracticePage.js:88>); [PracticeFlowPage.jsx:25](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/pages/PracticeFlowPage.jsx:25>) | INCORRECT | rejected là số nét quá ngắn toàn lượt; showGuide sau3 lỗi tổng, không theo từng nét và không lưu used_hint cho BR14. | P0 | C; B feedback shell; C02/C03/C04/C05/C11 |
| 6 | FR-306 Must: Ghi kết quả lượt viết; cập nhật mức thuộc, hạn ôn và XP; [requirement-v1.3.md:784](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/requirements/requirement-v1.3.md:784>) | Chưa có writing save contract/controller/store | [usePracticePage.js:99](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/usePracticePage.js:99>); [progress.js:106](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/progress.js:106>) | NOT IMPLEMENTED | Writer chỉ gọi stored.record/localStorage. Chưa có transaction attempt/mastery/XP và idempotency thật cho viết. | P0 | C; aggregate schema feasible; C01/C06/C11/BE-WRITE |
| 7 | FR-307 Could: Chế độ Nghe rồi viết: nghe phát âm, viết chữ tương ứng; [requirement-v1.3.md:785](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/requirements/requirement-v1.3.md:785>) | Phụ thuộc writing core/API; audio không nhất thiết cần endpoint mới | [AudioCue.jsx:9](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/components/AudioCue.jsx:9>); [usePracticePage.js:99](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/usePracticePage.js:99>) | PARTIALLY COMPLETED | Có Listen UI nhưng chấm/lưu vẫn demo và fallback giọng máy khi không có file. | P2 | C; media dependency; C10 |
| 8 | FR-401 Must: Quiz kana gồm 5, 10 hoặc 20 câu: xem kana chọn romaji; nghe chọn kana; [requirement-v1.3.md:791](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/requirements/requirement-v1.3.md:791>) | API start/answer có, đã nối | [useKanaQuiz.js:37](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/useKanaQuiz.js:37>) | PARTIALLY COMPLETED | Quiz Kana dùng API thật; thiếu response guards, expiry recovery và cancellation/state cleanup phù hợp; chưa authenticated E2E ở HEAD mới. | P1 | A hardening/B full E2E; A04/A05/A10/A11/B06/D06 |
| 9 | FR-402 Must: Quiz kanji gồm 5, 10 hoặc 20 câu: xem kanji chọn nghĩa; xem từ có kanji chọn cách đọc; [requirement-v1.3.md:792](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/requirements/requirement-v1.3.md:792>) | API start/answer có, đã nối | [quizSettings.js:9](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/quizSettings.js:9>); [KanaQuizPage.jsx:22](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/pages/KanaQuizPage.jsx:22>) | PARTIALLY COMPLETED | A01 resolver còn nguyên,21tests vẫn PASS. Chưa đủ bằng chứng E2E grading/distractors; UI count đổi thànhradio cần browser regression mới. | P1 | A hardening/B full E2E; A01/A04/A05/B06/D06 |
| 10 | FR-403 Must: Hàng đợi ôn hôm nay: gom mọi mục đến hạn (kana, kanji, từ, ngữ pháp), ôn bằng viết hoặc quiz; [requirement-v1.3.md:793](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/requirements/requirement-v1.3.md:793>) | API có nhưng contract chưa continuation | [StudyProgressPage.jsx:35](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/pages/StudyProgressPage.jsx:35>); [PostgresStudyProgress.cs:66](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Infrastructure/Practice/PostgresStudyProgress.cs:66>) | PARTIALLY COMPLETED | Mới thêm lọc loại tại FE; vẫn tối đa100items, không cursor/load-more; từng Kana/Kanji/WORD chưa có nút ôn đúng mục; global quiz không target item. | P1 | B; C continuation/context; A07/C07/BE-REVIEW/C06 |
| 11 | FR-404 Must: Xem mức thuộc từng mục và % thuộc của mỗi cấp; [requirement-v1.3.md:794](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/requirements/requirement-v1.3.md:794>) | API mastery/progress có; consumer chưa đủ | [usePublicKana.js:49](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/usePublicKana.js:49>); [StudyProgressPage.jsx:24](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/pages/StudyProgressPage.jsx:24>) | PARTIALLY COMPLETED | Kana đọc mastery; Kanji/WORD detail chưa dùng readItemMastery; progress hiện LEVEL/KANA, TOPIC bị lọc. Cần phối hợp public interfaces đúng owner. | P1 | B; A Kana states/owner other consumers; A03/B03/D02/D03 |
| 12 | FR-405 Must: Quiz từ vựng gồm 5, 10 hoặc 20 câu: từ chọn nghĩa, nghĩa chọn từ, nghe chọn từ; [requirement-v1.3.md:795](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/requirements/requirement-v1.3.md:795>) | API có, đã nối | [useKanaQuiz.js:37](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/useKanaQuiz.js:37>); [AudioCue.jsx:9](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/components/AudioCue.jsx:9>) | PARTIALLY COMPLETED | Ba WORD modes trong vocabulary quiz đã có source integration; chưa verified authenticated path; audio/expiry/schema guards còn thiếu. | P1 | A hardening/B audio E2E; A01/A04/A05/A10/D06 |
| 13 | FR-503 Must: Learner xem điểm ngữ pháp theo cấp, lọc theo đến hạn hoặc đã thuộc, học, làm bài tập và ôn theo lịch Leitner; [requirement-v1.3.md:803](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/requirements/requirement-v1.3.md:803>) | API grammar/list/detail/exercises/submit có, đã nối | [useGrammarExercises.js:49](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/useGrammarExercises.js:49>); [usePublishedGrammar.js:9](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/usePublishedGrammar.js:9>) | PARTIALLY COMPLETED | UI catalogue/detail tốt hơn; submit chỉ setResult, chưa invalidatelist nên DUE/MASTERED có thể stale; current detail mastery chỉ hiển thị sau submit result. | P1 | A filter/refresh/B runtime; A06/D03/D06 |
| 14 | FR-801 Must: Hiện streak hiện tại và kỷ lục; [requirement-v1.3.md:841](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/requirements/requirement-v1.3.md:841>) | API có, đã nối | [StudyProgressPage.jsx:78](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/pages/StudyProgressPage.jsx:78>); [progress.js:106](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/progress.js:106>) | PARTIALLY COMPLETED | Current/best streak có trên progress và dashboard. Chưa kiểm ngày VN/auth/DB thật ở HEAD này; writing demo chưa đóng góp serverstreak. | P1 | B; A summary/C writer contribution; D06/BE-WRITE |
| 15 | FR-802 Should: Hiện XP và cấp người học; [requirement-v1.3.md:842](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/requirements/requirement-v1.3.md:842>) | API có, đã nối | [StudyProgressPage.jsx:78](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/pages/StudyProgressPage.jsx:78>); [usePracticePage.js:113](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/usePracticePage.js:113>) | PARTIALLY COMPLETED | XP/cấp đã hiển thị trên dashboard/progress; writing/game local không đồng bộ serverXP; E2E chưa verified. | P2 | B; A display/C writer contribution; B04/D06/BE-WRITE |
| 16 | FR-803 Could: Huy hiệu theo mốc: streak 7 ngày, xong bảng hiragana, xong bảng katakana, xong một chủ đề, hoàn thành N5; giữ vĩnh viễn. Xong một bảng = mọi kana của bảng có mức ≥ 4; xong một chủ đề hay một cấp = mọi kanji và từ trong đó có mức ≥ 4 (ngữ pháp không tính, giống BR-18); [requirement-v1.3.md:843](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/requirements/requirement-v1.3.md:843>) | Chưa có Badge API/service/award ledger phù hợp | [data-model.md:72](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/specs/001-database/data-model.md:72>) | NOT IMPLEMENTED | Không thấy UI huy hiệu thật; permanent awards không được chứng minh bằng current mastery. Giữ backlog dưới Schema Freeze, không dùng localStorage. | P2 / BLOCKED | D permanent awards; C09/BE-BADGE |
| 17 | FR-804 Should: Thống kê hoạt động 7, 30 và 90 ngày: số lượt, số mục mới thuộc; [requirement-v1.3.md:844](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/requirements/requirement-v1.3.md:844>) | Chưa có Statistics API | [PracticeFlowPage.jsx:126](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/pages/PracticeFlowPage.jsx:126>); [PracticeFlowPage.jsx:141](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/pages/PracticeFlowPage.jsx:141>) | NOT IMPLEMENTED | Không có statistics trên normal progress route; component demo7/30/90 bị dispatcher bỏ qua và đọc localdata. Lịch sử mục mới thuộc còn blocker dữ liệu. | P2 / BLOCKED | C attempts API/D newly-mastered history; C08/BE-STATS |
| 18 | FR-805 Must: Dashboard Learner: streak, mục tiêu ngày, số mục đến hạn, % thuộc cấp đang học, chủ đề đang học (chủ đề đầu tiên theo thứ tự có % thuộc dưới 100), bài giao sắp hết hạn; [requirement-v1.3.md:845](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/requirements/requirement-v1.3.md:845>) | Có thể compose APIs hiện có; không cần Dashboard API mới | [StudyProgressPage.jsx:78](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/pages/StudyProgressPage.jsx:78>); [StudyProgressPage.jsx:106](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/pages/StudyProgressPage.jsx:106>) | PARTIALLY COMPLETED | Dashboard Learner thật mới đã nối study/progress cho streak/goal/due/XP. Chưa %cấp hiện tại, chủ đề đầu tiên chưa100%, hoặc danh sách bài gần deadline; hai card chỉ là nội dung/link. | P1 | B owner exports/C COMBO goal; B04/D01/D02/D04/BE-GOAL |
| 19 | FR-901 Should: Hướng dẫn phát âm: trường âm, âm ngắt (っ), âm mũi (ん), kèm ví dụ nghe được; [requirement-v1.3.md:855](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/requirements/requirement-v1.3.md:855>) | Không bắt buộc thêm API nếu audio hợp lệ đã có | [PracticeFlowPage.jsx:133](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/pages/PracticeFlowPage.jsx:133>); [audio.js:18](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/audio.js:18>) | PARTIALLY COMPLETED | Có3nhóm ví dụ tĩnh; cần map audio đúngfile, xử lý playback error và bỏ phụ thuộc voice thiết bị theo NFR05. | P2 | B correct media; A09/A10 |
| 20 | FR-902 Could: Bài nghe phân biệt cặp dễ nhầm (ví dụ おばさん và おばあさん), chọn đáp án đúng; [requirement-v1.3.md:856](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/requirements/requirement-v1.3.md:856>) | Có thể làm FE với media đúng; chưa chứng minh cần API mới | [PracticeFlowPage.jsx:133](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/pages/PracticeFlowPage.jsx:133>) | NOT IMPLEMENTED | Chưa có bộ câu nghe phân biệt cặp, lựa chọn/grade/feedback riêng. Các ví dụ phát âm không tương đương bài nghe. | P2 | B paired dataset/media; A12 |
| 21 | FR-904 Could: Một trò chơi ngắn ôn kana, kết quả tính như quiz; [requirement-v1.3.md:858](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/requirements/requirement-v1.3.md:858>) | API quiz hiện có đủ để tái sử dụng | [PracticeFlowPage.jsx:141](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/pages/PracticeFlowPage.jsx:141>); [usePracticePage.js:113](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/usePracticePage.js:113>) | PARTIALLY COMPLETED | Game đi DemoPracticePage→makeQuiz→stored.record, không dùng server quiz/XP pipeline. | P2 | A existing quiz API/B E2E; B02 |

## Appendix D — API compliance matrix 40 operations

Owner lấy BF trong contract, public Kana thuộc BF02. Parameters/request/response/required/nullable/enums được liên kết full contract ở Appendix B; status/paging tóm tắt dưới đây không thay raw schema. Required mutation marker đọc shared httpClient/Program, không suy từ schema DB.

| # / owner / FR | Method path / operation | AuthN/AuthZ/headers | Input / response / paging / errors | BE class.method:line | FE consumer / mismatch |
|---|---|---|---|---|---|
| 1 / BF02 / FR-201 | GET /api/v1/kana / listPublicKana | Public; không cần cookie theo route/contract; Không policy Learner; payload nội dung công khai; Accept application/json qua shared httpClient | [kana-public.openapi.yaml:13](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/kana-public.openapi.yaml:13>); path: none; Không có requestBody khai báo trong operation; response: shared schemas Appendix B; HTTP 200/400/503; Không có pagination chung khai báo trong operation; xem response/description nguồn | [KanaController.cs.List:19](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Practice/KanaController.cs:19>) | frontend/src/features/practice/api/kanaApi.js → usePublicKana → PublicKanaPage; Adapter drops audio_key/script/group; không có evidence extra audio_reading trong public Kana response |
| 2 / bf02 / FR-403/404/801/802/805, BR-12/16/17/18 | GET /api/v1/study/progress / getStudyProgress | Cookie komorebi_session, HttpOnly, SameSite Strict, expiry15min theo AccountSession; LearnerAccess: LEARNER/TEACHER + password_ready; ACTIVE và credential stamp được kiểm mỗi request; Accept application/json qua shared httpClient | [bf02-study.openapi.yaml:12](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf02-study.openapi.yaml:12>); path: none; Không có requestBody khai báo trong operation; response: shared schemas Appendix B; HTTP 200/401/403/503; Không có pagination chung khai báo trong operation; xem response/description nguồn | [StudyProgressController.cs.Progress:20](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Practice/StudyProgressController.cs:20>) | frontend/src/features/practice/api/studyApi.js → useStudyProgress/ usePublicKana → StudyProgressPage/PublicKanaPage; Live dashboard đã nối summary; composition chưa đủ; passed_today includes COMBO |
| 3 / bf02 / FR-403/404/801/802/805, BR-12/16/17/18 | GET /api/v1/study/items/{item_id}/mastery / getStudyItemMastery | Cookie komorebi_session, HttpOnly, SameSite Strict, expiry15min theo AccountSession; LearnerAccess: LEARNER/TEACHER + password_ready; ACTIVE và credential stamp được kiểm mỗi request; Accept application/json qua shared httpClient | [bf02-study.openapi.yaml:46](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf02-study.openapi.yaml:46>); path: ["item_id"]; Không có requestBody khai báo trong operation; response: shared schemas Appendix B; HTTP 200/400/401/403/404/503; Không có pagination chung khai báo trong operation; xem response/description nguồn | [StudyProgressController.cs.Item:28](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Practice/StudyProgressController.cs:28>) | frontend/src/features/practice/api/studyApi.js → useStudyProgress/ usePublicKana → StudyProgressPage/PublicKanaPage; Kana connected, errors swallowed; Kanji/WORD consumers thiếu |
| 4 / bf02 / FR-403/404/801/802/805, BR-12/16/17/18 | GET /api/v1/study/review / getStudyReview | Cookie komorebi_session, HttpOnly, SameSite Strict, expiry15min theo AccountSession; LearnerAccess: LEARNER/TEACHER + password_ready; ACTIVE và credential stamp được kiểm mỗi request; Accept application/json qua shared httpClient | [bf02-study.openapi.yaml:67](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf02-study.openapi.yaml:67>); path: none; Không có requestBody khai báo trong operation; response: shared schemas Appendix B; HTTP 200/401/403/503; Tối đa 100, không paging metadata | [StudyProgressController.cs.Review:24](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Practice/StudyProgressController.cs:24>) | frontend/src/features/practice/api/studyApi.js → useStudyProgress/ usePublicKana → StudyProgressPage/PublicKanaPage; Max100/no continuation/script; UI filter local, no targeted quiz |
| 5 / bf02 / FR-401/904, BR-13/15/17/35 | POST /api/v1/study/kana-quiz / startKanaQuiz | Cookie komorebi_session, HttpOnly, SameSite Strict, expiry15min theo AccountSession; LearnerAccess: LEARNER/TEACHER + password_ready; ACTIVE và credential stamp được kiểm mỗi request; X-Komorebi-Request: 1; JSON Content-Type khi có body; middleware còn chặn Sec-Fetch-Site=cross-site; X-Komorebi-Request:1 | [bf02-kana-quiz.openapi.yaml:12](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf02-kana-quiz.openapi.yaml:12>); path: none; Xem nguyên văn operation và components trong API_DETAILS.md; response: shared schemas Appendix B; HTTP 200/400/401/403/409/503; Không có pagination chung khai báo trong operation; xem response/description nguồn | [KanaQuizController.cs.Start:25](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Practice/KanaQuizController.cs:25>) | frontend/src/features/practice/api/kanaQuizApi.js → useKanaQuiz → KanaQuizPage; game chưa dùng; A01 implemented, response guards/expiry/cancel/audio/E2E pending |
| 6 / bf02 / FR-401/904, BR-13/15/17/35 | POST /api/v1/study/kana-quiz/answer / submitKanaQuizAnswer | Cookie komorebi_session, HttpOnly, SameSite Strict, expiry15min theo AccountSession; LearnerAccess: LEARNER/TEACHER + password_ready; ACTIVE và credential stamp được kiểm mỗi request; X-Komorebi-Request: 1; JSON Content-Type khi có body; middleware còn chặn Sec-Fetch-Site=cross-site; X-Komorebi-Request:1 | [bf02-kana-quiz.openapi.yaml:55](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf02-kana-quiz.openapi.yaml:55>); path: none; Xem nguyên văn operation và components trong API_DETAILS.md; response: shared schemas Appendix B; HTTP 200/400/401/403/409/503; Không có pagination chung khai báo trong operation; xem response/description nguồn | [KanaQuizController.cs.Answer:54](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Practice/KanaQuizController.cs:54>) | frontend/src/features/practice/api/kanaQuizApi.js → useKanaQuiz → KanaQuizPage; game chưa dùng; A01 implemented, response guards/expiry/cancel/audio/E2E pending |
| 7 / bf02 / FR-402/405, BR-13/15/17/35 | POST /api/v1/study/vocabulary-quiz / startVocabularyQuiz | Cookie komorebi_session, HttpOnly, SameSite Strict, expiry15min theo AccountSession; LearnerAccess: LEARNER/TEACHER + password_ready; ACTIVE và credential stamp được kiểm mỗi request; X-Komorebi-Request: 1; JSON Content-Type khi có body; middleware còn chặn Sec-Fetch-Site=cross-site; X-Komorebi-Request:1 | [bf02-vocabulary-quiz.openapi.yaml:12](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf02-vocabulary-quiz.openapi.yaml:12>); path: none; Xem nguyên văn operation và components trong API_DETAILS.md; response: shared schemas Appendix B; HTTP 200/400/401/403/409/503; Không có pagination chung khai báo trong operation; xem response/description nguồn | [KanaQuizController.cs.StartVocabulary:57](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Practice/KanaQuizController.cs:57>) | frontend/src/features/practice/api/kanaQuizApi.js → useKanaQuiz → KanaQuizPage; A01 implemented, response guards/expiry/cancel/audio/E2E pending |
| 8 / bf02 / FR-402/405, BR-13/15/17/35 | POST /api/v1/study/vocabulary-quiz/answer / submitVocabularyQuizAnswer | Cookie komorebi_session, HttpOnly, SameSite Strict, expiry15min theo AccountSession; LearnerAccess: LEARNER/TEACHER + password_ready; ACTIVE và credential stamp được kiểm mỗi request; X-Komorebi-Request: 1; JSON Content-Type khi có body; middleware còn chặn Sec-Fetch-Site=cross-site; X-Komorebi-Request:1 | [bf02-vocabulary-quiz.openapi.yaml:52](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf02-vocabulary-quiz.openapi.yaml:52>); path: none; Xem nguyên văn operation và components trong API_DETAILS.md; response: shared schemas Appendix B; HTTP 200/400/401/403/409/503; Không có pagination chung khai báo trong operation; xem response/description nguồn | [KanaQuizController.cs.AnswerVocabulary:80](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Practice/KanaQuizController.cs:80>) | frontend/src/features/practice/api/kanaQuizApi.js → useKanaQuiz → KanaQuizPage; A01 implemented, response guards/expiry/cancel/audio/E2E pending |
| 9 / bf04 / FR-503; FR-607 hỗ trợ ngoài BF-02 | GET /api/v1/exams / listPublishedExams | Cookie komorebi_session, HttpOnly, SameSite Strict, expiry15min theo AccountSession; LearnerAccess: LEARNER/TEACHER + password_ready; ACTIVE và credential stamp được kiểm mỗi request; Accept application/json qua shared httpClient | [bf04-content.openapi.yaml:15](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf04-content.openapi.yaml:15>); path: none; Không có requestBody khai báo trong operation; response: shared schemas Appendix B; HTTP 200/400/401/403/503; Không có pagination chung khai báo trong operation; xem response/description nguồn | [CurriculumController.cs.ListExams:24](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Curriculum/CurriculumController.cs:24>) | frontend/src/features/exams/api/publishedExamsApi.js → usePublishedExams → PublishedExamCatalogPage (ngoài scoring BF02); Supporting contract/source, không kết luận full BF khác; runtime UNVERIFIED |
| 10 / bf04 / FR-503; FR-607 hỗ trợ ngoài BF-02 | GET /api/v1/grammar / listPublishedGrammar | Cookie komorebi_session, HttpOnly, SameSite Strict, expiry15min theo AccountSession; LearnerAccess: LEARNER/TEACHER + password_ready; ACTIVE và credential stamp được kiểm mỗi request; Accept application/json qua shared httpClient | [bf04-content.openapi.yaml:42](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf04-content.openapi.yaml:42>); path: none; Không có requestBody khai báo trong operation; response: shared schemas Appendix B; HTTP 200/400/401/403/503; Không có pagination chung khai báo trong operation; xem response/description nguồn | [CurriculumController.cs.ListGrammar:47](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Curriculum/CurriculumController.cs:47>) | frontend/src/features/practice/api/publishedGrammarApi.js → usePublishedGrammar → PublishedGrammarPage; exams/catalog dùng phần exams; Published content live; no writer endpoint |
| 11 / bf04 / FR-503; FR-607 hỗ trợ ngoài BF-02 | GET /api/v1/grammar/{id} / getPublishedGrammar | Cookie komorebi_session, HttpOnly, SameSite Strict, expiry15min theo AccountSession; LearnerAccess: LEARNER/TEACHER + password_ready; ACTIVE và credential stamp được kiểm mỗi request; Accept application/json qua shared httpClient | [bf04-content.openapi.yaml:69](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf04-content.openapi.yaml:69>); path: ["id"]; Không có requestBody khai báo trong operation; response: shared schemas Appendix B; HTTP 200/400/401/403/404/503; Không có pagination chung khai báo trong operation; xem response/description nguồn | [CurriculumController.cs.GetGrammar:71](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Curriculum/CurriculumController.cs:71>) | frontend/src/features/practice/api/publishedGrammarApi.js → usePublishedGrammar → PublishedGrammarPage; exams/catalog dùng phần exams; Published content live; no writer endpoint |
| 12 / bf04 / FR-503, BR-13/17/27/35 | GET /api/v1/grammar/{id}/exercises / getGrammarExercises | Cookie komorebi_session, HttpOnly, SameSite Strict, expiry15min theo AccountSession; LearnerAccess: LEARNER/TEACHER + password_ready; ACTIVE và credential stamp được kiểm mỗi request; Accept application/json qua shared httpClient | [bf04-grammar-exercises.openapi.yaml:14](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf04-grammar-exercises.openapi.yaml:14>); path: ["id"]; Không có requestBody khai báo trong operation; response: shared schemas Appendix B; HTTP 200/400/401/403/404/409/503; Không có pagination chung khai báo trong operation; xem response/description nguồn | [GrammarExercisesController.cs.Get:18](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Curriculum/GrammarExercisesController.cs:18>) | frontend/src/features/practice/api/publishedGrammarApi.js → useGrammarExercises → GrammarExercises; Exercises/submit live; grammar list stale after result |
| 13 / bf04 / FR-503, BR-13/17/27/35 | POST /api/v1/grammar/{id}/exercises/submit / submitGrammarExercises | Cookie komorebi_session, HttpOnly, SameSite Strict, expiry15min theo AccountSession; LearnerAccess: LEARNER/TEACHER + password_ready; ACTIVE và credential stamp được kiểm mỗi request; X-Komorebi-Request: 1; JSON Content-Type khi có body; middleware còn chặn Sec-Fetch-Site=cross-site; X-Komorebi-Request:1 | [bf04-grammar-exercises.openapi.yaml:39](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf04-grammar-exercises.openapi.yaml:39>); path: ["id"]; Xem nguyên văn operation và components trong API_DETAILS.md; response: shared schemas Appendix B; HTTP 200/400/401/403/404/409/503; Không có pagination chung khai báo trong operation; xem response/description nguồn | [GrammarExercisesController.cs.Submit:25](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Curriculum/GrammarExercisesController.cs:25>) | frontend/src/features/practice/api/publishedGrammarApi.js → useGrammarExercises → GrammarExercises; Exercises/submit live; grammar list stale after result |
| 14 / bf03 / FR-203/204/205 (integration), FR-404/805 | GET /api/v1/dictionary/items / searchDictionaryItems | Public; không cần cookie theo route/contract; Không policy Learner; payload nội dung công khai; Accept application/json qua shared httpClient | [bf03-catalog.openapi.yaml:12](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf03-catalog.openapi.yaml:12>); path: none; Không có requestBody khai báo trong operation; response: shared schemas Appendix B; HTTP 200/400/503; limit/offset/has_more theo catalog contract | [DictionaryController.cs.Search:20](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Dictionary/DictionaryController.cs:20>) | frontend/src/features/dictionary/api/catalogApi.js → useCatalogRequest → PublicDictionaryPage/PublicDictionaryDetail; practice/dashboard chưa consume catalog; Catalog/topic source đủ, public reader exports thiếu |
| 15 / bf03 / FR-203/204/205 (integration), FR-404/805 | GET /api/v1/dictionary/items/{item_id} / getDictionaryItem | Public; không cần cookie theo route/contract; Không policy Learner; payload nội dung công khai; Accept application/json qua shared httpClient | [bf03-catalog.openapi.yaml:53](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf03-catalog.openapi.yaml:53>); path: ["item_id"]; Không có requestBody khai báo trong operation; response: shared schemas Appendix B; HTTP 200/400/404/503; Không có pagination chung khai báo trong operation; xem response/description nguồn | [DictionaryController.cs.Get:45](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Dictionary/DictionaryController.cs:45>) | frontend/src/features/dictionary/api/catalogApi.js → useCatalogRequest → PublicDictionaryPage/PublicDictionaryDetail; practice/dashboard chưa consume catalog; Catalog/topic source đủ, public reader exports thiếu |
| 16 / bf03 / FR-203/204/205 (integration), FR-404/805 | GET /api/v1/dictionary/topics / listDictionaryTopics | Public; không cần cookie theo route/contract; Không policy Learner; payload nội dung công khai; Accept application/json qua shared httpClient | [bf03-catalog.openapi.yaml:78](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf03-catalog.openapi.yaml:78>); path: none; Không có requestBody khai báo trong operation; response: shared schemas Appendix B; HTTP 200/400/503; Không có pagination chung khai báo trong operation; xem response/description nguồn | [DictionaryController.cs.ListTopics:61](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Dictionary/DictionaryController.cs:61>) | frontend/src/features/dictionary/api/catalogApi.js → useCatalogRequest → PublicDictionaryPage/PublicDictionaryDetail; practice/dashboard chưa consume catalog; Catalog/topic source đủ, public reader exports thiếu |
| 17 / bf01 / FR-101/102/104/106/107/809 supporting; FR-805 | POST /api/v1/auth/register / registerAccount | Public; không cần cookie theo route/contract; Public route; login/store kiểm tài khoản; X-Komorebi-Request: 1; JSON Content-Type khi có body; middleware còn chặn Sec-Fetch-Site=cross-site; X-Komorebi-Request:1 | [bf01-account.openapi.yaml:10](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf01-account.openapi.yaml:10>); path: none; Xem nguyên văn operation và components trong API_DETAILS.md; response: shared schemas Appendix B; HTTP 201/400/409/503; Không có pagination chung khai báo trong operation; xem response/description nguồn | [AccountController.cs.Register:19](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Accounts/AccountController.cs:19>) | frontend/src/features/account/api/accountApi.js → useLiveAccount → LiveAccountPage/AuthPage; practice chưa consume settings/session public export; Supporting contract/source, không kết luận full BF khác; runtime UNVERIFIED |
| 18 / bf01 / FR-101/102/104/106/107/809 supporting; FR-805 | POST /api/v1/auth/login / loginAccount | Public; không cần cookie theo route/contract; Public route; login/store kiểm tài khoản; X-Komorebi-Request: 1; JSON Content-Type khi có body; middleware còn chặn Sec-Fetch-Site=cross-site; X-Komorebi-Request:1 | [bf01-account.openapi.yaml:34](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf01-account.openapi.yaml:34>); path: none; Xem nguyên văn operation và components trong API_DETAILS.md; response: shared schemas Appendix B; HTTP 200/400/401/503; Không có pagination chung khai báo trong operation; xem response/description nguồn | [AccountController.cs.Login:30](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Accounts/AccountController.cs:30>) | frontend/src/features/account/api/accountApi.js → useLiveAccount → LiveAccountPage/AuthPage; practice chưa consume settings/session public export; Supporting contract/source, không kết luận full BF khác; runtime UNVERIFIED |
| 19 / bf01 / FR-101/102/104/106/107/809 supporting; FR-805 | POST /api/v1/auth/logout / logoutAccount | Public; không cần cookie theo route/contract; Public route; login/store kiểm tài khoản; X-Komorebi-Request: 1; JSON Content-Type khi có body; middleware còn chặn Sec-Fetch-Site=cross-site; X-Komorebi-Request:1 | [bf01-account.openapi.yaml:48](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf01-account.openapi.yaml:48>); path: none; Không có requestBody khai báo trong operation; response: shared schemas Appendix B; HTTP 204/400; Không có pagination chung khai báo trong operation; xem response/description nguồn | [AccountController.cs.Logout:43](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Accounts/AccountController.cs:43>) | frontend/src/features/account/api/accountApi.js → useLiveAccount → LiveAccountPage/AuthPage; practice chưa consume settings/session public export; Supporting contract/source, không kết luận full BF khác; runtime UNVERIFIED |
| 20 / bf01 / FR-101/102/104/106/107/809 supporting; FR-805 | GET /api/v1/account/me / getAccount | Cookie komorebi_session, HttpOnly, SameSite Strict, expiry15min theo AccountSession; Authorize; account theo claim, middleware xác nhận ACTIVE; Accept application/json qua shared httpClient | [bf01-account.openapi.yaml:55](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf01-account.openapi.yaml:55>); path: none; Không có requestBody khai báo trong operation; response: shared schemas Appendix B; HTTP 200/401/503; Không có pagination chung khai báo trong operation; xem response/description nguồn | [AccountController.cs.GetAccount:51](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Accounts/AccountController.cs:51>) | frontend/src/features/account/api/accountApi.js → useLiveAccount → LiveAccountPage/AuthPage; practice chưa consume settings/session public export; Settings saved, BF02 public consumer thiếu |
| 21 / bf01 / FR-101/102/104/106/107/809 supporting; FR-805 | PATCH /api/v1/account/me / updateAccount | Cookie komorebi_session, HttpOnly, SameSite Strict, expiry15min theo AccountSession; ActiveAccount + password_ready; cập nhật đúng user claim; X-Komorebi-Request: 1; JSON Content-Type khi có body; middleware còn chặn Sec-Fetch-Site=cross-site; X-Komorebi-Request:1 | [bf01-account.openapi.yaml:62](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf01-account.openapi.yaml:62>); path: none; Xem nguyên văn operation và components trong API_DETAILS.md; response: shared schemas Appendix B; HTTP 200/400/401/403/503; Không có pagination chung khai báo trong operation; xem response/description nguồn | [AccountController.cs.Update:56](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Accounts/AccountController.cs:56>) | frontend/src/features/account/api/accountApi.js → useLiveAccount → LiveAccountPage/AuthPage; practice chưa consume settings/session public export; Settings saved, BF02 public consumer thiếu |
| 22 / bf01 / FR-101/102/104/106/107/809 supporting; FR-805 | POST /api/v1/account/password / changeAccountPassword | Cookie komorebi_session, HttpOnly, SameSite Strict, expiry15min theo AccountSession; Authorize; account theo claim; X-Komorebi-Request: 1; JSON Content-Type khi có body; middleware còn chặn Sec-Fetch-Site=cross-site; X-Komorebi-Request:1 | [bf01-account.openapi.yaml:78](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf01-account.openapi.yaml:78>); path: none; Xem nguyên văn operation và components trong API_DETAILS.md; response: shared schemas Appendix B; HTTP 200/400/401/503; Không có pagination chung khai báo trong operation; xem response/description nguồn | [AccountController.cs.ChangePassword:69](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Accounts/AccountController.cs:69>) | frontend/src/features/account/api/accountApi.js → useLiveAccount → LiveAccountPage/AuthPage; practice chưa consume settings/session public export; Supporting contract/source, không kết luận full BF khác; runtime UNVERIFIED |
| 23 / bf01 / FR-101/102/104/106/107/809 supporting; FR-805 | GET /api/v1/notifications / listNotifications | Cookie komorebi_session, HttpOnly, SameSite Strict, expiry15min theo AccountSession; ActiveAccount + password_ready; recipient theo user claim; Accept application/json qua shared httpClient | [bf01-account.openapi.yaml:98](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf01-account.openapi.yaml:98>); path: none; Không có requestBody khai báo trong operation; response: shared schemas Appendix B; HTTP 200/401/403/503; Không có pagination chung khai báo trong operation; xem response/description nguồn | [AccountController.cs.Notifications:85](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Accounts/AccountController.cs:85>) | frontend/src/features/account/api/accountApi.js → useLiveAccount → LiveAccountPage/AuthPage; practice chưa consume settings/session public export; Supporting contract/source, không kết luận full BF khác; runtime UNVERIFIED |
| 24 / bf01 / FR-101/102/104/106/107/809 supporting; FR-805 | PATCH /api/v1/notifications/{notification_id}/read / readNotification | Cookie komorebi_session, HttpOnly, SameSite Strict, expiry15min theo AccountSession; ActiveAccount + password_ready; recipient theo user claim; X-Komorebi-Request: 1; JSON Content-Type khi có body; middleware còn chặn Sec-Fetch-Site=cross-site; X-Komorebi-Request:1 | [bf01-account.openapi.yaml:111](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf01-account.openapi.yaml:111>); path: ["notification_id"]; Không có requestBody khai báo trong operation; response: shared schemas Appendix B; HTTP 204/400/401/403/404/503; Không có pagination chung khai báo trong operation; xem response/description nguồn | [AccountController.cs.ReadNotification:97](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Accounts/AccountController.cs:97>) | frontend/src/features/account/api/accountApi.js → useLiveAccount → LiveAccountPage/AuthPage; practice chưa consume settings/session public export; Supporting contract/source, không kết luận full BF khác; runtime UNVERIFIED |
| 25 / bf01 / FR-105 hỗ trợ session recovery | POST /api/v1/auth/password-reset/request / requestPasswordReset | Public; không cần cookie theo route/contract; Public; RateLimiter PasswordReset theo Program/Controller; dữ liệu OTP do BF01 xử lý; X-Komorebi-Request: 1; JSON Content-Type khi có body; middleware còn chặn Sec-Fetch-Site=cross-site; X-Komorebi-Request:1 | [bf01-password-reset.openapi.yaml:10](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf01-password-reset.openapi.yaml:10>); path: none; Xem nguyên văn operation và components trong API_DETAILS.md; response: shared schemas Appendix B; HTTP 202/400/429/503; Không có pagination chung khai báo trong operation; xem response/description nguồn | [PasswordResetController.cs.RequestCode:24](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Accounts/PasswordResetController.cs:24>) | frontend/src/features/account/api/accountApi.js → usePasswordReset → PasswordResetPage; Supporting contract/source, không kết luận full BF khác; runtime UNVERIFIED |
| 26 / bf01 / FR-105 hỗ trợ session recovery | POST /api/v1/auth/password-reset/confirm / confirmPasswordReset | Public; không cần cookie theo route/contract; Public; RateLimiter PasswordReset theo Program/Controller; dữ liệu OTP do BF01 xử lý; X-Komorebi-Request: 1; JSON Content-Type khi có body; middleware còn chặn Sec-Fetch-Site=cross-site; X-Komorebi-Request:1 | [bf01-password-reset.openapi.yaml:36](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf01-password-reset.openapi.yaml:36>); path: none; Xem nguyên văn operation và components trong API_DETAILS.md; response: shared schemas Appendix B; HTTP 204/400/429/503; Không có pagination chung khai báo trong operation; xem response/description nguồn | [PasswordResetController.cs.Confirm:58](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Accounts/PasswordResetController.cs:58>) | frontend/src/features/account/api/accountApi.js → usePasswordReset → PasswordResetPage; Supporting contract/source, không kết luận full BF khác; runtime UNVERIFIED |
| 27 / bf05 / FR-706/708 (integration), FR-805, BR-31 | GET /api/v1/classes/assignment-content / listAssignableContent | Cookie komorebi_session, HttpOnly, SameSite Strict, expiry15min theo AccountSession; TeacherAccess + ownership lớp ở store; Accept application/json qua shared httpClient | [bf05-assignments.openapi.yaml:10](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf05-assignments.openapi.yaml:10>); path: none; Không có requestBody khai báo trong operation; response: shared schemas Appendix B; HTTP 200/400/401/403/503; Không có pagination chung khai báo trong operation; xem response/description nguồn | [AssignmentsController.cs.Content:20](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Classes/AssignmentsController.cs:20>) | frontend/src/features/classes/api/assignmentsApi.js → useAssignmentList/actions → LiveAssignmentsPage; dashboard/writer chưa consume; Supporting contract/source, không kết luận full BF khác; runtime UNVERIFIED |
| 28 / bf05 / FR-706/708 (integration), FR-805, BR-31 | GET /api/v1/classes/teaching/assignments / listTeachingAssignments | Cookie komorebi_session, HttpOnly, SameSite Strict, expiry15min theo AccountSession; TeacherAccess + ownership lớp ở store; Accept application/json qua shared httpClient | [bf05-assignments.openapi.yaml:31](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf05-assignments.openapi.yaml:31>); path: none; Không có requestBody khai báo trong operation; response: shared schemas Appendix B; HTTP 200/401/403/503; Không có pagination chung khai báo trong operation; xem response/description nguồn | [AssignmentsController.cs.Teaching:29](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Classes/AssignmentsController.cs:29>) | frontend/src/features/classes/api/assignmentsApi.js → useAssignmentList/actions → LiveAssignmentsPage; dashboard/writer chưa consume; Supporting contract/source, không kết luận full BF khác; runtime UNVERIFIED |
| 29 / bf05 / FR-706/708 (integration), FR-805, BR-31 | GET /api/v1/classes/my-assignments / listMyAssignments | Cookie komorebi_session, HttpOnly, SameSite Strict, expiry15min theo AccountSession; LearnerAccess: LEARNER hoặc TEACHER + password_ready; chỉ bài của learner claim; Accept application/json qua shared httpClient | [bf05-assignments.openapi.yaml:40](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf05-assignments.openapi.yaml:40>); path: none; Không có requestBody khai báo trong operation; response: shared schemas Appendix B; HTTP 200/401/403/503; Không có pagination chung khai báo trong operation; xem response/description nguồn | [AssignmentsController.cs.Mine:34](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Classes/AssignmentsController.cs:34>) | frontend/src/features/classes/api/assignmentsApi.js → useAssignmentList/actions → LiveAssignmentsPage; dashboard/writer chưa consume; Existing API sufficient, BF05 public export thiếu |
| 30 / bf05 / FR-706/708 (integration), FR-805, BR-31 | POST /api/v1/classes/{class_id}/assignments / createClassAssignment | Cookie komorebi_session, HttpOnly, SameSite Strict, expiry15min theo AccountSession; TeacherAccess + ownership lớp ở store; X-Komorebi-Request: 1; JSON Content-Type khi có body; middleware còn chặn Sec-Fetch-Site=cross-site; X-Komorebi-Request:1 | [bf05-assignments.openapi.yaml:60](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf05-assignments.openapi.yaml:60>); path: ["class_id"]; Xem nguyên văn operation và components trong API_DETAILS.md; response: shared schemas Appendix B; HTTP 201/400/401/403/404/409/503; Không có pagination chung khai báo trong operation; xem response/description nguồn | [AssignmentsController.cs.Create:39](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Classes/AssignmentsController.cs:39>) | frontend/src/features/classes/api/assignmentsApi.js → useAssignmentList/actions → LiveAssignmentsPage; dashboard/writer chưa consume; Supporting contract/source, không kết luận full BF khác; runtime UNVERIFIED |
| 31 / bf05 / FR-706/708 (integration), FR-805, BR-31 | PATCH /api/v1/classes/{class_id}/assignments/{assignment_id} / changeClassAssignmentDeadline | Cookie komorebi_session, HttpOnly, SameSite Strict, expiry15min theo AccountSession; TeacherAccess + ownership lớp ở store; X-Komorebi-Request: 1; JSON Content-Type khi có body; middleware còn chặn Sec-Fetch-Site=cross-site; X-Komorebi-Request:1 | [bf05-assignments.openapi.yaml:96](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf05-assignments.openapi.yaml:96>); path: ["class_id","assignment_id"]; Xem nguyên văn operation và components trong API_DETAILS.md; response: shared schemas Appendix B; HTTP 200/400/401/403/404/409/503; Không có pagination chung khai báo trong operation; xem response/description nguồn | [AssignmentsController.cs.ChangeDeadline:69](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Classes/AssignmentsController.cs:69>) | frontend/src/features/classes/api/assignmentsApi.js → useAssignmentList/actions → LiveAssignmentsPage; dashboard/writer chưa consume; Supporting contract/source, không kết luận full BF khác; runtime UNVERIFIED |
| 32 / bf05 / FR-706/708 (integration), FR-805, BR-31 | POST /api/v1/classes/{class_id}/assignments/{assignment_id}/close / closeClassAssignment | Cookie komorebi_session, HttpOnly, SameSite Strict, expiry15min theo AccountSession; TeacherAccess + ownership lớp ở store; X-Komorebi-Request: 1; JSON Content-Type khi có body; middleware còn chặn Sec-Fetch-Site=cross-site; X-Komorebi-Request:1 | [bf05-assignments.openapi.yaml:122](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf05-assignments.openapi.yaml:122>); path: ["class_id","assignment_id"]; Không có requestBody khai báo trong operation; response: shared schemas Appendix B; HTTP 200/400/401/403/404/409/503; Không có pagination chung khai báo trong operation; xem response/description nguồn | [AssignmentsController.cs.Close:76](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Classes/AssignmentsController.cs:76>) | frontend/src/features/classes/api/assignmentsApi.js → useAssignmentList/actions → LiveAssignmentsPage; dashboard/writer chưa consume; Supporting contract/source, không kết luận full BF khác; runtime UNVERIFIED |
| 33 / bf05 / FR-709 supporting; BR-33 progress export | GET /api/v1/classes/{class_id}/assignments/{assignment_id}/gradebook / readTeacherGradebook | Cookie komorebi_session, HttpOnly, SameSite Strict, expiry15min theo AccountSession; TeacherAccess + ownership lớp ở store; Accept application/json qua shared httpClient | [bf05-gradebook.openapi.yaml:13](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf05-gradebook.openapi.yaml:13>); path: ["class_id","assignment_id"]; Không có requestBody khai báo trong operation; response: shared schemas Appendix B; HTTP 200/400/401/403/404/503; Không có pagination chung khai báo trong operation; xem response/description nguồn | [GradebookController.cs.Read:19](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Classes/GradebookController.cs:19>) | frontend/src/features/classes/api/gradebookApi.js → model/useGradebook.js → pages/LiveGradebookPage.jsx; Supporting contract/source, không kết luận full BF khác; runtime UNVERIFIED |
| 34 / bf05 / FR-709 supporting; BR-33 progress export | PATCH /api/v1/classes/{class_id}/assignments/{assignment_id}/gradebook/{learner_id} / updateSubmissionComment | Cookie komorebi_session, HttpOnly, SameSite Strict, expiry15min theo AccountSession; TeacherAccess + ownership lớp ở store; X-Komorebi-Request: 1; JSON Content-Type khi có body; middleware còn chặn Sec-Fetch-Site=cross-site; X-Komorebi-Request:1 | [bf05-gradebook.openapi.yaml:37](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf05-gradebook.openapi.yaml:37>); path: ["class_id","assignment_id","learner_id"]; Xem nguyên văn operation và components trong API_DETAILS.md; response: shared schemas Appendix B; HTTP 200/400/401/403/404/503; Không có pagination chung khai báo trong operation; xem response/description nguồn | [GradebookController.cs.SaveComment:24](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Classes/GradebookController.cs:24>) | frontend/src/features/classes/api/gradebookApi.js → model/useGradebook.js → pages/LiveGradebookPage.jsx; Supporting contract/source, không kết luận full BF khác; runtime UNVERIFIED |
| 35 / bf04 / BR-17 XP đề/BR-16 streak nguồn hỗ trợ BF-04 | GET /api/v1/exam-attempts / listMyExamAttempts | Cookie komorebi_session, HttpOnly, SameSite Strict, expiry15min theo AccountSession; LearnerAccess: LEARNER/TEACHER + password_ready; ACTIVE và credential stamp được kiểm mỗi request; Accept application/json qua shared httpClient | [bf04-exam-attempts.openapi.yaml:12](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf04-exam-attempts.openapi.yaml:12>); path: none; Không có requestBody khai báo trong operation; response: shared schemas Appendix B; HTTP 200/401/403/503; Không có pagination chung khai báo trong operation; xem response/description nguồn | [ExamAttemptsController.cs.List:19](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Curriculum/ExamAttemptsController.cs:19>) | frontend/src/features/exams/api/examAttemptsApi.js → model/useExamAttempt.js, model/useExamStart.js và pages/LiveExamHistoryPage.jsx; không gọi qua hook không tồn tại; Supporting contract/source, không kết luận full BF khác; runtime UNVERIFIED |
| 36 / bf04 / BR-17 XP đề/BR-16 streak nguồn hỗ trợ BF-04 | POST /api/v1/exam-attempts / startExamAttempt | Cookie komorebi_session, HttpOnly, SameSite Strict, expiry15min theo AccountSession; LearnerAccess: LEARNER/TEACHER + password_ready; ACTIVE và credential stamp được kiểm mỗi request; X-Komorebi-Request: 1; JSON Content-Type khi có body; middleware còn chặn Sec-Fetch-Site=cross-site; X-Komorebi-Request:1 | [bf04-exam-attempts.openapi.yaml:31](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf04-exam-attempts.openapi.yaml:31>); path: none; Xem nguyên văn operation và components trong API_DETAILS.md; response: shared schemas Appendix B; HTTP 200/400/401/403/404/409/503; Không có pagination chung khai báo trong operation; xem response/description nguồn | [ExamAttemptsController.cs.Start:24](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Curriculum/ExamAttemptsController.cs:24>) | frontend/src/features/exams/api/examAttemptsApi.js → model/useExamAttempt.js, model/useExamStart.js và pages/LiveExamHistoryPage.jsx; không gọi qua hook không tồn tại; Supporting contract/source, không kết luận full BF khác; runtime UNVERIFIED |
| 37 / bf04 / BR-17 XP đề/BR-16 streak nguồn hỗ trợ BF-04 | GET /api/v1/exam-attempts/{id} / getMyExamAttempt | Cookie komorebi_session, HttpOnly, SameSite Strict, expiry15min theo AccountSession; LearnerAccess: LEARNER/TEACHER + password_ready; ACTIVE và credential stamp được kiểm mỗi request; Accept application/json qua shared httpClient | [bf04-exam-attempts.openapi.yaml:57](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf04-exam-attempts.openapi.yaml:57>); path: ["id"]; Không có requestBody khai báo trong operation; response: shared schemas Appendix B; HTTP 200/400/401/403/404/503; Không có pagination chung khai báo trong operation; xem response/description nguồn | [ExamAttemptsController.cs.Find:33](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Curriculum/ExamAttemptsController.cs:33>) | frontend/src/features/exams/api/examAttemptsApi.js → model/useExamAttempt.js, model/useExamStart.js và pages/LiveExamHistoryPage.jsx; không gọi qua hook không tồn tại; Supporting contract/source, không kết luận full BF khác; runtime UNVERIFIED |
| 38 / bf04 / BR-17 XP đề/BR-16 streak nguồn hỗ trợ BF-04 | PUT /api/v1/exam-attempts/{id}/answers/{questionId} / saveExamAnswer | Cookie komorebi_session, HttpOnly, SameSite Strict, expiry15min theo AccountSession; LearnerAccess: LEARNER/TEACHER + password_ready; ACTIVE và credential stamp được kiểm mỗi request; X-Komorebi-Request: 1; JSON Content-Type khi có body; middleware còn chặn Sec-Fetch-Site=cross-site; X-Komorebi-Request:1 | [bf04-exam-attempts.openapi.yaml:74](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf04-exam-attempts.openapi.yaml:74>); path: ["id","questionId"]; Xem nguyên văn operation và components trong API_DETAILS.md; response: shared schemas Appendix B; HTTP 200/400/401/403/404/409/503; Không có pagination chung khai báo trong operation; xem response/description nguồn | [ExamAttemptsController.cs.Save:38](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Curriculum/ExamAttemptsController.cs:38>) | frontend/src/features/exams/api/examAttemptsApi.js → model/useExamAttempt.js, model/useExamStart.js và pages/LiveExamHistoryPage.jsx; không gọi qua hook không tồn tại; Supporting contract/source, không kết luận full BF khác; runtime UNVERIFIED |
| 39 / bf04 / BR-17 XP đề/BR-16 streak nguồn hỗ trợ BF-04 | POST /api/v1/exam-attempts/{id}/submit / submitExamSection | Cookie komorebi_session, HttpOnly, SameSite Strict, expiry15min theo AccountSession; LearnerAccess: LEARNER/TEACHER + password_ready; ACTIVE và credential stamp được kiểm mỗi request; X-Komorebi-Request: 1; JSON Content-Type khi có body; middleware còn chặn Sec-Fetch-Site=cross-site; X-Komorebi-Request:1 | [bf04-exam-attempts.openapi.yaml:100](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf04-exam-attempts.openapi.yaml:100>); path: ["id"]; Xem nguyên văn operation và components trong API_DETAILS.md; response: shared schemas Appendix B; HTTP 200/400/401/403/404/409/503; Không có pagination chung khai báo trong operation; xem response/description nguồn | [ExamAttemptsController.cs.Submit:47](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Curriculum/ExamAttemptsController.cs:47>) | frontend/src/features/exams/api/examAttemptsApi.js → model/useExamAttempt.js, model/useExamStart.js và pages/LiveExamHistoryPage.jsx; không gọi qua hook không tồn tại; Supporting contract/source, không kết luận full BF khác; runtime UNVERIFIED |
| 40 / bf04 / BR-17 XP đề/BR-16 streak nguồn hỗ trợ BF-04 | POST /api/v1/exam-attempts/{id}/abandon / abandonExamAttempt | Cookie komorebi_session, HttpOnly, SameSite Strict, expiry15min theo AccountSession; LearnerAccess: LEARNER/TEACHER + password_ready; ACTIVE và credential stamp được kiểm mỗi request; X-Komorebi-Request: 1; JSON Content-Type khi có body; middleware còn chặn Sec-Fetch-Site=cross-site; X-Komorebi-Request:1 | [bf04-exam-attempts.openapi.yaml:126](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf04-exam-attempts.openapi.yaml:126>); path: ["id"]; Không có requestBody khai báo trong operation; response: shared schemas Appendix B; HTTP 200/400/401/403/404/409/503; Không có pagination chung khai báo trong operation; xem response/description nguồn | [ExamAttemptsController.cs.Abandon:57](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Curriculum/ExamAttemptsController.cs:57>) | frontend/src/features/exams/api/examAttemptsApi.js → model/useExamAttempt.js, model/useExamStart.js và pages/LiveExamHistoryPage.jsx; không gọi qua hook không tồn tại; Supporting contract/source, không kết luận full BF khác; runtime UNVERIFIED |

## Appendix E — Roadmap chi tiết

Danh sách là proposal, không batch approval. Không claim READY_FOR_IMPLEMENTATION cho task chưa được user duyệt. Existing file plan cũ được giữ làm candidate; exact new CORE paths chỉ chốt sau technical review. A01 file scope cập nhật theo implementation thật; B04 reuse dashboard hiện có, không tạo song song.

### A00 — Chốt SHELL spec, phạm vi Must/Should/Could và plan từng lát cắt


| Trường | Nội dung |
|---|---|
| Priority / FR / owner | P0 / Toàn BF-02 / FE owner + reviewer |
| Root cause / current | Gate A01 đạt; full BF02 approvals pending, không mark complete; thiếu approved scope/dependency cho Chốt SHELL spec, phạm vi Must/Should/Could và plan từng lát cắt |
| Status | Gate A01 đạt; full BF02 approvals pending, không mark complete |
| Expected / solution | Scope ghi đủ 13 Must; đường học thật/preview phân biệt; task ≤4h; duyệt trước implementation; không đổi requirement/contract; reuse current implementation trước khi thêm mới |
| Contract | Chỉ tham chiếu docs/api hiện có; C01 ba operations là conditional proposal, chưa approved |
| Database | NO SCHEMA/DATA CHANGE; không migration/seed/provider change |
| Backend / owner dependency | Duyệt lát cắt SHELL/plan; hồ sơ này là đầu vào, chưa đánh dấu A00 done |
| Files dự kiến | specs/<BF02-FE-spec đã thống nhất>/spec.md, plan.md, tasks.md (đề xuất, chưa tạo) |
| Dependencies / blockers | Không; Cần owner duyệt plan/spec theo AGENTS; audit này không tạo spec trong repo |
| Acceptance criteria | Scope ghi đủ 13 Must; đường học thật/preview phân biệt; task ≤4h; duyệt trước implementation; không đổi requirement/contract |
| Tests | Review traceability 21 FR; relevant repo checks; runtime chưa chạy ghi UNVERIFIED |
| Effort | 2–3h |
| Risk | Cần owner duyệt plan/spec theo AGENTS; audit này không tạo spec trong repo; không đóng FR bằng UI/technical signature |
| Start | Sau approval task + dependencies/gates trên, không calendar commitment |
| End | AC có evidence + relevant checks + diff/owner/Freeze self-review; case chưa verified giữ pending |

### A01 — Sửa receiver nhận query quiz cũ và canonical type/mode/level


| Trường | Nội dung |
|---|---|
| Priority / FR / owner | P0 / FR-402/405 / FE BF-02 |
| Root cause / current | FR-402: A01 resolver còn nguyên,21tests vẫn PASS. Chưa đủ bằng chứng E2E grading/distractors; UI count đổi thànhradio cần browser regression mới. |
| Status | IMPLEMENTED — PARTIALLY VERIFIED;21unit PASS, fullDoD pending |
| Expected / solution | URL mode=kanji-meaning/word-meaning từ dictionary mở vocabulary với mode tương ứng; type=vocabulary cũ vẫn đúng; default Kana giữ nguyên; không gửi item_id tự đặt và không hứa quiz đúng riêng item; reuse current implementation trước khi thêm mới |
| Contract | bf02-kana-quiz; bf02-vocabulary-quiz; C01 ba operations là conditional proposal, chưa approved |
| Database | NO SCHEMA/DATA CHANGE; không migration/seed/provider change |
| Backend / owner dependency | Không phụ thuộc CORE mới/BE; chỉ thực thi sau owner duyệt plan lát cắt A00 |
| Files dự kiến | quizSettings.js;useKanaQuiz.js;KanaQuizPage.jsx;quiz-navigation.test.js (đã có) |
| Dependencies / blockers | A00; Không cần Backend hoặc sửa dictionary owner cho compatibility patch |
| Acceptance criteria | URL mode=kanji-meaning/word-meaning từ dictionary mở vocabulary với mode tương ứng; type=vocabulary cũ vẫn đúng; default Kana giữ nguyên; không gửi item_id tự đặt và không hứa quiz đúng riêng item |
| Tests | Q01–Q04: old/new/default/invalid query; relevant repo checks; runtime chưa chạy ghi UNVERIFIED |
| Effort | 2–3h |
| Risk | Không cần Backend hoặc sửa dictionary owner cho compatibility patch; không đóng FR bằng UI/technical signature |
| Start | Sau approval task + dependencies/gates trên, không calendar commitment |
| End | AC có evidence + relevant checks + diff/owner/Freeze self-review; case chưa verified giữ pending |

### A02 — Chặn writer âm thầm fallback mục không hỗ trợ


| Trường | Nội dung |
|---|---|
| Priority / FR / owner | P0 / FR-301/302/306; integration FR-304 / FE BF-02 |
| Root cause / current | FR-301: TRACE có guide/canvas nhưng chỉ ghi nét mẫu, không đánh giá từng nét theo template và chưa lưu server. |
| Status | PROPOSED, chưa triển khai trong phiên |
| Expected / solution | item query không tìm thấy hiển thị unsupported + đường về; không pass/ghi mục đầu khác; reset wordIndex khi lượt từ kết thúc; ghi rõ vẫn demo; reuse current implementation trước khi thêm mới |
| Contract | Không tạo contract mới; C01 ba operations là conditional proposal, chưa approved |
| Database | NO SCHEMA/DATA CHANGE; không migration/seed/provider change |
| Backend / owner dependency | Guard demo; không biến thành evaluator thật; gate A00 |
| Files dự kiến | practice/model/usePracticePage.js; practice/pages/PracticeFlowPage.jsx; frontend/tests/writing-selection.test.js |
| Dependencies / blockers | A00; Không biến task này thành triển khai evaluator hoặc writer thật |
| Acceptance criteria | item query không tìm thấy hiển thị unsupported + đường về; không pass/ghi mục đầu khác; reset wordIndex khi lượt từ kết thúc; ghi rõ vẫn demo |
| Tests | W01–W03: valid/unknown/repeat-word; relevant repo checks; runtime chưa chạy ghi UNVERIFIED |
| Effort | 2–3h |
| Risk | Không biến task này thành triển khai evaluator hoặc writer thật; không đóng FR bằng UI/technical signature |
| Start | Sau approval task + dependencies/gates trên, không calendar commitment |
| End | AC có evidence + relevant checks + diff/owner/Freeze self-review; case chưa verified giữ pending |

### A03 — Hiện riêng lỗi tải mastery và retry theo item


| Trường | Nội dung |
|---|---|
| Priority / FR / owner | P1 / FR-201/404 / FE BF-02 |
| Root cause / current | FR-201: Kana có list/filter/detail và responsive dialog mới. Vẫn dùng img SVG tĩnh, chưa hoạt ảnh thứ tự nét; mastery lỗi bị nuốt và không có retry riêng. |
| Status | PROPOSED, chưa triển khai trong phiên |
| Expected / solution | Phân biệt level0 với chưa tải/lỗi/401; Guest/COMBO không request mastery; stale item không hiển thị lỗi/kết quả sai; reuse current implementation trước khi thêm mới |
| Contract | bf02-study item mastery; C01 ba operations là conditional proposal, chưa approved |
| Database | NO SCHEMA/DATA CHANGE; không migration/seed/provider change |
| Backend / owner dependency | API mastery hiện có; gate A00 |
| Files dự kiến | practice/model/usePublicKana.js;practice/pages/PublicKanaPage.jsx;practice/api/studyApi.js;frontend/tests/kana-mastery.test.js |
| Dependencies / blockers | A00; Không cần BE |
| Acceptance criteria | Phân biệt level0 với chưa tải/lỗi/401; Guest/COMBO không request mastery; stale item không hiển thị lỗi/kết quả sai |
| Tests | K01–K04: guest/combo/401/503/stale; relevant repo checks; runtime chưa chạy ghi UNVERIFIED |
| Effort | 2–3h, cũ1–2h thêm boundary validation/tests |
| Risk | Không cần BE; không đóng FR bằng UI/technical signature |
| Start | Sau approval task + dependencies/gates trên, không calendar commitment |
| End | AC có evidence + relevant checks + diff/owner/Freeze self-review; case chưa verified giữ pending |

### A04 — Kiểm response quiz tại API adapter


| Trường | Nội dung |
|---|---|
| Priority / FR / owner | P1 / FR-401/402/405 / FE BF-02 |
| Root cause / current | FR-401: Quiz Kana dùng API thật; thiếu response guards, expiry recovery và cancellation/state cleanup phù hợp; chưa authenticated E2E ở HEAD mới. |
| Status | PROPOSED, chưa triển khai trong phiên |
| Expected / solution | Validate questions array, token, 4 options, nullable prompt/audio, grade range theo contract; lỗi schema dùng Error UI; không tự cấp token/grade; reuse current implementation trước khi thêm mới |
| Contract | Hai quiz OpenAPI hiện có; C01 ba operations là conditional proposal, chưa approved |
| Database | NO SCHEMA/DATA CHANGE; không migration/seed/provider change |
| Backend / owner dependency | Hai quiz contracts hiện có; gate A00 |
| Files dự kiến | practice/api/kanaQuizApi.js; practice/model/useKanaQuiz.js; tests |
| Dependencies / blockers | A00; Không sửa shared httpClient hoặc contract |
| Acceptance criteria | Validate questions array, token, 4 options, nullable prompt/audio, grade range theo contract; lỗi schema dùng Error UI; không tự cấp token/grade |
| Tests | Q05–Q08: invalid success payload/count/options/grade; relevant repo checks; runtime chưa chạy ghi UNVERIFIED |
| Effort | 2–3h |
| Risk | Không sửa shared httpClient hoặc contract; không đóng FR bằng UI/technical signature |
| Start | Sau approval task + dependencies/gates trên, không calendar commitment |
| End | AC có evidence + relevant checks + diff/owner/Freeze self-review; case chưa verified giữ pending |

### A05 — Hoàn thiện UX 400/401/403/409/500/503 và token hết hạn


| Trường | Nội dung |
|---|---|
| Priority / FR / owner | P1 / FR-401/402/405; NFR-07 / FE BF-02 |
| Root cause / current | FR-401: Quiz Kana dùng API thật; thiếu response guards, expiry recovery và cancellation/state cleanup phù hợp; chưa authenticated E2E ở HEAD mới. |
| Status | PROPOSED, chưa triển khai trong phiên |
| Expected / solution | 401 có login; 403 có đường về; expired/invalid ticket cho bắt đầu lại; 409 thiếu nội dung không render phiên thiếu; 500/503 retry giữ ticket nếu đang answer; không auto restart gây lượt mới; reuse current implementation trước khi thêm mới |
| Contract | Quiz errors + current API codes; C01 ba operations là conditional proposal, chưa approved |
| Database | NO SCHEMA/DATA CHANGE; không migration/seed/provider change |
| Backend / owner dependency | Sau A04; gate A00; xử lý code hiện có |
| Files dự kiến | practice/pages/KanaQuizPage.jsx; practice/model/useKanaQuiz.js; tests |
| Dependencies / blockers | A04; Không sửa quyền Backend; không coi mọi 400 là hết hạn nếu message nói khác |
| Acceptance criteria | 401 có login; 403 có đường về; expired/invalid ticket cho bắt đầu lại; 409 thiếu nội dung không render phiên thiếu; 500/503 retry giữ ticket nếu đang answer; không auto restart gây lượt mới |
| Tests | Q09–Q14 error scenarios; relevant repo checks; runtime chưa chạy ghi UNVERIFIED |
| Effort | 2–3h |
| Risk | Không sửa quyền Backend; không coi mọi 400 là hết hạn nếu message nói khác; không đóng FR bằng UI/technical signature |
| Start | Sau approval task + dependencies/gates trên, không calendar commitment |
| End | AC có evidence + relevant checks + diff/owner/Freeze self-review; case chưa verified giữ pending |

### A06 — Invalidate grammar list sau submit và quản lý selection


| Trường | Nội dung |
|---|---|
| Priority / FR / owner | P1 / FR-503 / FE BF-02 |
| Root cause / current | FR-503: UI catalogue/detail tốt hơn; submit chỉ setResult, chưa invalidatelist nên DUE/MASTERED có thể stale; current detail mastery chỉ hiển thị sau submit result. |
| Status | PROPOSED, chưa triển khai trong phiên |
| Expected / solution | Kết quả submit thật cập nhật list DUE/MASTERED; không mất result trước khi người học đọc; version409 reload; retry giữ UUID/payload; reuse current implementation trước khi thêm mới |
| Contract | bf04-content; grammar-exercises; C01 ba operations là conditional proposal, chưa approved |
| Database | NO SCHEMA/DATA CHANGE; không migration/seed/provider change |
| Backend / owner dependency | Grammar contracts hiện có; gate A00 |
| Files dự kiến | practice/pages/PublishedGrammarPage.jsx; pages/GrammarExercises.jsx; model/usePublishedGrammar.js; tests |
| Dependencies / blockers | A00; Không thay luật PUBLISHED/grade phía BE |
| Acceptance criteria | Kết quả submit thật cập nhật list DUE/MASTERED; không mất result trước khi người học đọc; version409 reload; retry giữ UUID/payload |
| Tests | G01–G05 due/mastered/version/error; relevant repo checks; runtime chưa chạy ghi UNVERIFIED |
| Effort | 2–3h |
| Risk | Không thay luật PUBLISHED/grade phía BE; không đóng FR bằng UI/technical signature |
| Start | Sau approval task + dependencies/gates trên, không calendar commitment |
| End | AC có evidence + relevant checks + diff/owner/Freeze self-review; case chưa verified giữ pending |

### A07 — Hoàn thiện link ôn theo type/cấp với contract review hiện có


| Trường | Nội dung |
|---|---|
| Priority / FR / owner | P1 / FR-403 / FE BF-02 |
| Root cause / current | FR-403: Mới thêm lọc loại tại FE; vẫn tối đa100items, không cursor/load-more; từng Kana/Kanji/WORD chưa có nút ôn đúng mục; global quiz không target item. |
| Status | PROPOSED, chưa triển khai trong phiên |
| Expected / solution | Kanji chọn KANJI_MEANING; WORD chọn mode WORD; N4 không bị ép N5; Kana cho lựa chọn hai bảng khi script chưa có metadata; grammar truyền đúng ID/status; thông báo giới hạn, không tạo paging giả; reuse current implementation trước khi thêm mới |
| Contract | bf02-study hiện chỉ100; quiz hiện có; C01 ba operations là conditional proposal, chưa approved |
| Database | NO SCHEMA/DATA CHANGE; không migration/seed/provider change |
| Backend / owner dependency | Sau A01; chỉ context/link hiện có, không targetedquiz giả |
| Files dự kiến | practice/pages/StudyProgressPage.jsx; model/paths.js; pages/KanaQuizPage.jsx; tests |
| Dependencies / blockers | A01; Chưa thể claim mọi mục >100; điểm đó đợi C07 |
| Acceptance criteria | Kanji chọn KANJI_MEANING; WORD chọn mode WORD; N4 không bị ép N5; Kana cho lựa chọn hai bảng khi script chưa có metadata; grammar truyền đúng ID/status; thông báo giới hạn, không tạo paging giả |
| Tests | R01–R05 mixed queue/empty/levels/scripts; relevant repo checks; runtime chưa chạy ghi UNVERIFIED |
| Effort | 2–3h |
| Risk | Chưa thể claim mọi mục >100; điểm đó đợi C07; không đóng FR bằng UI/technical signature |
| Start | Sau approval task + dependencies/gates trên, không calendar commitment |
| End | AC có evidence + relevant checks + diff/owner/Freeze self-review; case chưa verified giữ pending |

### A08 — Thêm hoạt ảnh minh họa nét Kana dùng SVG hiện có


| Trường | Nội dung |
|---|---|
| Priority / FR / owner | P1 / FR-201 / FE BF-02 |
| Root cause / current | FR-201: Kana có list/filter/detail và responsive dialog mới. Vẫn dùng img SVG tĩnh, chưa hoạt ảnh thứ tự nét; mastery lỗi bị nuốt và không có retry riêng. |
| Status | PROPOSED, chưa triển khai trong phiên |
| Expected / solution | 142 Kana học có thể xem nét lần lượt từ KanjiVG; điều khiển play/reset; reduced-motion hiển thị đầy đủ; COMBO không có nét không lỗi; không sao chép private parser của dictionary trái ARCH-06; reuse current implementation trước khi thêm mới |
| Contract | kana-public stroke_svg_key; không API mới; C01 ba operations là conditional proposal, chưa approved |
| Database | NO SCHEMA/DATA CHANGE; không migration/seed/provider change |
| Backend / owner dependency | D02 nếu reuse parser BF03; instructional animation cần review DESIGN |
| Files dự kiến | practice/pages/PublicKanaPage.jsx; practice/model/*stroke* nếu cần; practice/Practice.module.css; tests |
| Dependencies / blockers | A00; Nếu dùng parser của dictionary thì phối hợp D02 export, không import sâu |
| Acceptance criteria | 142 Kana học có thể xem nét lần lượt từ KanjiVG; điều khiển play/reset; reduced-motion hiển thị đầy đủ; COMBO không có nét không lỗi; không sao chép private parser của dictionary trái ARCH-06 |
| Tests | K05–K08 SVG/COMBO/reduced motion/missing; relevant repo checks; runtime chưa chạy ghi UNVERIFIED |
| Effort | 3–4h |
| Risk | Nếu dùng parser của dictionary thì phối hợp D02 export, không import sâu; không đóng FR bằng UI/technical signature |
| Start | Sau approval task + dependencies/gates trên, không calendar commitment |
| End | AC có evidence + relevant checks + diff/owner/Freeze self-review; case chưa verified giữ pending |

### A09 — Map ví dụ phát âm sang file lesson có sẵn


| Trường | Nội dung |
|---|---|
| Priority / FR / owner | P2 / FR-901 / FE BF-02 + media owner xác nhận |
| Root cause / current | FR-901: Có3nhóm ví dụ tĩnh; cần map audio đúngfile, xử lý playback error và bỏ phụ thuộc voice thiết bị theo NFR05. |
| Status | PROPOSED, chưa triển khai trong phiên |
| Expected / solution | Mỗi ví dụ có file đúng nghĩa/cách đọc và nguồn; test mapping có file; chưa đủ file thì báo thiếu, không khẳng định giọng máy đáp ứng NFR05; reuse current implementation trước khi thêm mới |
| Contract | Không cần REST mới cho nội dung tĩnh; C01 ba operations là conditional proposal, chưa approved |
| Database | NO SCHEMA/DATA CHANGE; không migration/seed/provider change |
| Backend / owner dependency | Should FR901; giữ backlog, sau duyệt A00 và media |
| Files dự kiến | practice/model/audio.js; model/library.js; components/AudioCue.jsx; tests |
| Dependencies / blockers | A00; scope Should được chốt; Một số ví dụ phải chọn lại nguồn audio hợp lệ với owner |
| Acceptance criteria | Mỗi ví dụ có file đúng nghĩa/cách đọc và nguồn; test mapping có file; chưa đủ file thì báo thiếu, không khẳng định giọng máy đáp ứng NFR05 |
| Tests | M01–M03 file mapping/meaning/no voice; relevant repo checks; runtime chưa chạy ghi UNVERIFIED |
| Effort | 1–2h |
| Risk | Một số ví dụ phải chọn lại nguồn audio hợp lệ với owner; không đóng FR bằng UI/technical signature |
| Start | Sau approval task + dependencies/gates trên, không calendar commitment |
| End | AC có evidence + relevant checks + diff/owner/Freeze self-review; case chưa verified giữ pending |

### A10 — Hiện lỗi playback/media và đường thử lại


| Trường | Nội dung |
|---|---|
| Priority / FR / owner | P1 / NFR-05; FR-201/405/901 / FE BF-02 |
| Root cause / current | FR-201: Kana có list/filter/detail và responsive dialog mới. Vẫn dùng img SVG tĩnh, chưa hoạt ảnh thứ tự nét; mastery lỗi bị nuốt và không có retry riêng. |
| Status | PROPOSED, chưa triển khai trong phiên |
| Expected / solution | audio 404/decode error không im lặng; lỗi có text/aria-live; thử lại hoặc chọn nội dung khác; không tự đổi giọng đọc sai reading; reuse current implementation trước khi thêm mới |
| Contract | Media fields hiện có; không field mới; C01 ba operations là conditional proposal, chưa approved |
| Database | NO SCHEMA/DATA CHANGE; không migration/seed/provider change |
| Backend / owner dependency | Media error tại practice; gate A00 |
| Files dự kiến | practice/components/AudioCue.jsx; model/audio.js; tests |
| Dependencies / blockers | A00; Không giải quyết toàn bộ nội dung ngoài bộ assets nếu chưa có media |
| Acceptance criteria | audio 404/decode error không im lặng; lỗi có text/aria-live; thử lại hoặc chọn nội dung khác; không tự đổi giọng đọc sai reading |
| Tests | M04–M06 file404/decode/missing; relevant repo checks; runtime chưa chạy ghi UNVERIFIED |
| Effort | 1–2h |
| Risk | Không giải quyết toàn bộ nội dung ngoài bộ assets nếu chưa có media; không đóng FR bằng UI/technical signature |
| Start | Sau approval task + dependencies/gates trên, không calendar commitment |
| End | AC có evidence + relevant checks + diff/owner/Freeze self-review; case chưa verified giữ pending |

### A11 — Củng cố request cleanup và state trước retry


| Trường | Nội dung |
|---|---|
| Priority / FR / owner | P1 / FR-401/403/503; state / FE BF-02 |
| Root cause / current | FR-401: Quiz Kana dùng API thật; thiếu response guards, expiry recovery và cancellation/state cleanup phù hợp; chưa authenticated E2E ở HEAD mới. |
| Status | PROPOSED, chưa triển khai trong phiên |
| Expected / solution | Unmount/route switch không apply response cũ; retry clear lỗi/loading đúng, không có old payload render sai screen; giữ token/UUID cho retry mutation; reuse current implementation trước khi thêm mới |
| Contract | Không đổi API; C01 ba operations là conditional proposal, chưa approved |
| Database | NO SCHEMA/DATA CHANGE; không migration/seed/provider change |
| Backend / owner dependency | Cleanup request; gate A00 |
| Files dự kiến | practice/model/useKanaQuiz.js; useStudyProgress.js; tests |
| Dependencies / blockers | A00; Không tạo query framework hoặc dependency mới |
| Acceptance criteria | Unmount/route switch không apply response cũ; retry clear lỗi/loading đúng, không có old payload render sai screen; giữ token/UUID cho retry mutation |
| Tests | S01–S04 delayed response/abort/double click; relevant repo checks; runtime chưa chạy ghi UNVERIFIED |
| Effort | 1–2h |
| Risk | Không tạo query framework hoặc dependency mới; không đóng FR bằng UI/technical signature |
| Start | Sau approval task + dependencies/gates trên, không calendar commitment |
| End | AC có evidence + relevant checks + diff/owner/Freeze self-review; case chưa verified giữ pending |

### A12 — Bài nghe phân biệt cặp với lựa chọn và feedback


| Trường | Nội dung |
|---|---|
| Priority / FR / owner | P2 / FR-902 / FE BF-02 + media owner |
| Root cause / current | FR-902: Chưa có bộ câu nghe phân biệt cặp, lựa chọn/grade/feedback riêng. Các ví dụ phát âm không tương đương bài nghe. |
| Status | PROPOSED, chưa triển khai trong phiên |
| Expected / solution | Có nghe một prompt, bốn lựa chọn/một đúng theo BR-15; feedback/next/restart/exit; không tiết lộ đáp án trước lựa chọn; audio file không phụ thuộc voice máy; tách khỏi hướng dẫn chỉ có ví dụ; reuse current implementation trước khi thêm mới |
| Contract | Không bắt buộc REST mới cho bài tĩnh theo FR-902; không tự gán kết quả vào progress nếu chưa có contract; C01 ba operations là conditional proposal, chưa approved |
| Database | NO SCHEMA/DATA CHANGE; không migration/seed/provider change |
| Backend / owner dependency | Could FR902 giữ nguyên, sau A09/A10/audio |
| Files dự kiến | practice pronunciation page/model/audio; frontend/tests/listening-pairs.test.js; assets chỉ dùng nguồn hợp lệ |
| Dependencies / blockers | A00; A09; A10; scope Could được chốt; audio cặp hợp lệ; Nếu scope Could chưa được nhận thì task vẫn pending, không tự xóa FR khỏi Full Scope |
| Acceptance criteria | Có nghe một prompt, bốn lựa chọn/một đúng theo BR-15; feedback/next/restart/exit; không tiết lộ đáp án trước lựa chọn; audio file không phụ thuộc voice máy; tách khỏi hướng dẫn chỉ có ví dụ |
| Tests | PAIR01–PAIR05 single-correct/audio/no-voice/restart/exit; relevant repo checks; runtime chưa chạy ghi UNVERIFIED |
| Effort | 3–4h |
| Risk | Nếu scope Could chưa được nhận thì task vẫn pending, không tự xóa FR khỏi Full Scope; không đóng FR bằng UI/technical signature |
| Start | Sau approval task + dependencies/gates trên, không calendar commitment |
| End | AC có evidence + relevant checks + diff/owner/Freeze self-review; case chưa verified giữ pending |

### B01 — Nối nguồn đọc mục viết thật theo contract hiện có


| Trường | Nội dung |
|---|---|
| Priority / FR / owner | P1 / FR-301/302/306 / FE BF-02 + BF03 owner |
| Root cause / current | FR-301: TRACE có guide/canvas nhưng chỉ ghi nét mẫu, không đánh giá từng nét theo template và chưa lưu server. |
| Status | PROPOSED, chưa triển khai trong phiên |
| Expected / solution | Kana lấy ID thật; Kanji/WORD theo catalog ID; mục ngoài library vẫn chọn đúng; chỉ thay nguồn đọc, chưa báo đã lưu thật; reuse current implementation trước khi thêm mới |
| Contract | kana-public + bf03-catalog qua public export; C01 ba operations là conditional proposal, chưa approved |
| Database | NO SCHEMA/DATA CHANGE; không migration/seed/provider change |
| Backend / owner dependency | D02 public content/media; A02; không sửa private BF03 |
| Files dự kiến | practice/model/writer catalog (vị trí theo spec); practice/pages/PracticeFlowPage.jsx |
| Dependencies / blockers | A02; D02; Cần public export BF03; không cần tạo endpoint writing catalog mới |
| Acceptance criteria | Kana lấy ID thật; Kanji/WORD theo catalog ID; mục ngoài library vẫn chọn đúng; chỉ thay nguồn đọc, chưa báo đã lưu thật |
| Tests | W04–W06 DB ID/unknown/media; relevant repo checks; runtime chưa chạy ghi UNVERIFIED |
| Effort | 3–4h |
| Risk | Cần public export BF03; không cần tạo endpoint writing catalog mới; không đóng FR bằng UI/technical signature |
| Start | Sau approval task + dependencies/gates trên, không calendar commitment |
| End | AC có evidence + relevant checks + diff/owner/Freeze self-review; case chưa verified giữ pending |

### B02 — Cho game Kana dùng pipeline quiz thật


| Trường | Nội dung |
|---|---|
| Priority / FR / owner | P2 / FR-904 / FE BF-02 |
| Root cause / current | FR-904: Game đi DemoPracticePage→makeQuiz→stored.record, không dùng server quiz/XP pipeline. |
| Status | PROPOSED, chưa triển khai trong phiên |
| Expected / solution | Game 5 câu, answer bằng ticket, XP/grade từ server; không client-grade/local progress; exit không tạo lượt extra; reuse current implementation trước khi thêm mới |
| Contract | bf02-kana-quiz đã implemented; C01 ba operations là conditional proposal, chưa approved |
| Database | NO SCHEMA/DATA CHANGE; không migration/seed/provider change |
| Backend / owner dependency | Could game, A04/A05; không Game API mới |
| Files dự kiến | practice/pages/PracticeFlowPage.jsx; model/usePracticePage.js; model/useKanaQuiz.js; tests |
| Dependencies / blockers | A04; A05; scope Could được chốt; Runtime DB cần môi trường riêng; không thiếu API game riêng |
| Acceptance criteria | Game 5 câu, answer bằng ticket, XP/grade từ server; không client-grade/local progress; exit không tạo lượt extra |
| Tests | Q15–Q18 game/normal quiz/XP/error; relevant repo checks; runtime chưa chạy ghi UNVERIFIED |
| Effort | 3–4h |
| Risk | Runtime DB cần môi trường riêng; không thiếu API game riêng; không đóng FR bằng UI/technical signature |
| Start | Sau approval task + dependencies/gates trên, không calendar commitment |
| End | AC có evidence + relevant checks + diff/owner/Freeze self-review; case chưa verified giữ pending |

### B03 — Cung cấp public mastery consumer và hiển thị từng loại mục


| Trường | Nội dung |
|---|---|
| Priority / FR / owner | P1 / FR-404; integration FR-203/204/503 / FE BF-02; owner BF03/04 thay consumer |
| Root cause / current | FR-404: Kana đọc mastery; Kanji/WORD detail chưa dùng readItemMastery; progress hiện LEVEL/KANA, TOPIC bị lọc. Cần phối hợp public interfaces đúng owner. |
| Status | PROPOSED, chưa triển khai trong phiên |
| Expected / solution | Hook công khai ID string; Guest không request; Kanji/WORD/grammar mới level0, đang học≥1; lỗi/refresh đúng; BF khác import chỉ qua index.js; reuse current implementation trước khi thêm mới |
| Contract | bf02-study item mastery đã implemented; C01 ba operations là conditional proposal, chưa approved |
| Database | NO SCHEMA/DATA CHANGE; không migration/seed/provider change |
| Backend / owner dependency | D02/D03 public consumers; A03 |
| Files dự kiến | practice/index.js; hook mastery công khai; consumer dictionary/grammar theo owner |
| Dependencies / blockers | A03; D02; D03; Owner khác sửa file của họ, không tự chỉnh ngoài scope |
| Acceptance criteria | Hook công khai ID string; Guest không request; Kanji/WORD/grammar mới level0, đang học≥1; lỗi/refresh đúng; BF khác import chỉ qua index.js |
| Tests | P01–P04 four types/isolation; relevant repo checks; runtime chưa chạy ghi UNVERIFIED |
| Effort | 3–4h |
| Risk | Owner khác sửa file của họ, không tự chỉnh ngoài scope; không đóng FR bằng UI/technical signature |
| Start | Sau approval task + dependencies/gates trên, không calendar commitment |
| End | AC có evidence + relevant checks + diff/owner/Freeze self-review; case chưa verified giữ pending |

### B04 — Compose Dashboard Learner từ API nguồn hiện có


| Trường | Nội dung |
|---|---|
| Priority / FR / owner | P1 / FR-805 / FE BF-02 + người giữ app frame |
| Root cause / current | FR-805: Dashboard Learner thật mới đã nối study/progress cho streak/goal/due/XP. Chưa %cấp hiện tại, chủ đề đầu tiên chưa100%, hoặc danh sách bài gần deadline; hai card chỉ là nội dung/link. |
| Status | PROPOSED, chưa triển khai trong phiên |
| Expected / solution | Đủ sáu nhóm; topic current_level sort đầu có %<100; topic chưa mastery coi0 khi scope chưa có; assignment gần hạn dựa due_at/status, không dùng Teacher gradebook; mỗi nguồn có loading/error/empty; reuse current implementation trước khi thêm mới |
| Contract | study/progress + account/me + dictionary/topics + classes/my-assignments; C01 ba operations là conditional proposal, chưa approved |
| Database | NO SCHEMA/DATA CHANGE; không migration/seed/provider change |
| Backend / owner dependency | D01/D02/D04 và owner khung; A11 |
| Files dự kiến | practice/pages/StudyProgressPage.jsx (LearnerDashboardPage hiện có); practice/model dashboard composition theo approved plan; public exports do từng owner |
| Dependencies / blockers | D01; D02; D04; A11; Public interfaces/owner approval, không cần endpoint dashboard mới; lỗi COMBO BE vẫn upstream |
| Acceptance criteria | Đủ sáu nhóm; topic current_level sort đầu có %<100; topic chưa mastery coi0 khi scope chưa có; assignment gần hạn dựa due_at/status, không dùng Teacher gradebook; mỗi nguồn có loading/error/empty |
| Tests | DASH01–DASH06 all states/current level/topic; relevant repo checks; runtime chưa chạy ghi UNVERIFIED |
| Effort | 3–4h |
| Risk | Public interfaces/owner approval, không cần endpoint dashboard mới; lỗi COMBO BE vẫn upstream; không đóng FR bằng UI/technical signature |
| Start | Sau approval task + dependencies/gates trên, không calendar commitment |
| End | AC có evidence + relevant checks + diff/owner/Freeze self-review; case chưa verified giữ pending |

### B05 — Áp settings vào writer/grammar/audio hiện có


| Trường | Nội dung |
|---|---|
| Priority / FR / owner | P1 / FR-107 liên quan BF-02 / FE BF-02 + account/shared owner |
| Root cause / current | PROPOSED, chưa triển khai trong phiên; thiếu approved scope/dependency cho Áp settings vào writer/grammar/audio hiện có |
| Status | PROPOSED, chưa triển khai trong phiên |
| Expected / solution | PLAIN/CROSS thật sự đổi lưới; furigana/hint/sound theo setting; Guest fallback có spec; Không ghi PATCH chỉ để render; không thay logic tự fail khi đã dùng hint; reuse current implementation trước khi thêm mới |
| Contract | bf01-account GET/PATCH đã implemented; C01 ba operations là conditional proposal, chưa approved |
| Database | NO SCHEMA/DATA CHANGE; không migration/seed/provider change |
| Backend / owner dependency | D01 public settings; BR14 hint bắt buộc không bị setting tắt |
| Files dự kiến | practice consumer pages/components; Furigana public props chỉ owner shared chỉnh |
| Dependencies / blockers | D01; Public account state và shared UI owner; không phụ thuộc API mới |
| Acceptance criteria | PLAIN/CROSS thật sự đổi lưới; furigana/hint/sound theo setting; Guest fallback có spec; Không ghi PATCH chỉ để render; không thay logic tự fail khi đã dùng hint |
| Tests | SET01–SET05 toggles/refresh/guest; relevant repo checks; runtime chưa chạy ghi UNVERIFIED |
| Effort | 2–3h |
| Risk | Public account state và shared UI owner; không phụ thuộc API mới; không đóng FR bằng UI/technical signature |
| Start | Sau approval task + dependencies/gates trên, không calendar commitment |
| End | AC có evidence + relevant checks + diff/owner/Freeze self-review; case chưa verified giữ pending |

### B06 — Thêm adapter/model contract tests bằng công cụ đã cài


| Trường | Nội dung |
|---|---|
| Priority / FR / owner | P1 / Toàn API hiện có BF-02 / FE BF-02 |
| Root cause / current | PROPOSED, chưa triển khai trong phiên; thiếu approved scope/dependency cho Thêm adapter/model contract tests bằng công cụ đã cài |
| Status | PROPOSED, chưa triển khai trong phiên |
| Expected / solution | Tests request snake_case/enum/ID string, error shape/abort/retry đúng schema; fixture rõ test-only; không dùng fixture làm kết quả production; đủ negative cases; reuse current implementation trước khi thêm mới |
| Contract | 12 operation core hiện có; C01 ba operations là conditional proposal, chưa approved |
| Database | NO SCHEMA/DATA CHANGE; không migration/seed/provider change |
| Backend / owner dependency | Sau A04/A05/A06/A07/A11, node existing; không thêm dependency |
| Files dự kiến | frontend/tests/*practice*.test.js; fixtures trong phạm vi được spec cho phép |
| Dependencies / blockers | A04; A05; A06; A07; A11; Không thêm test library; JSX tests cần phương án từ Vite hiện có hoặc manual, không ép node --test đọc JSX trực tiếp |
| Acceptance criteria | Tests request snake_case/enum/ID string, error shape/abort/retry đúng schema; fixture rõ test-only; không dùng fixture làm kết quả production; đủ negative cases |
| Tests | Q/K/G/R/S/P tests; không tuyên bố E2E từ mock; relevant repo checks; runtime chưa chạy ghi UNVERIFIED |
| Effort | 3–4h |
| Risk | Không thêm test library; JSX tests cần phương án từ Vite hiện có hoặc manual, không ép node --test đọc JSX trực tiếp; không đóng FR bằng UI/technical signature |
| Start | Sau approval task + dependencies/gates trên, không calendar commitment |
| End | AC có evidence + relevant checks + diff/owner/Freeze self-review; case chưa verified giữ pending |

### B07 — Kiểm browser/keyboard/360px và UI states theo contract


| Trường | Nội dung |
|---|---|
| Priority / FR / owner | P1 / NFR-05; DESIGN / FE + QA |
| Root cause / current | PROPOSED, chưa triển khai trong phiên; thiếu approved scope/dependency cho Kiểm browser/keyboard/360px và UI states theo contract |
| Status | PROPOSED, chưa triển khai trong phiên |
| Expected / solution | Ghi browser/version/viewport; Chrome/Edge/Safari, touch/pen khi có thiết bị; kiểm native labels/focus/exit/error; mục chưa có môi trường giữ UNVERIFIED; reuse current implementation trước khi thêm mới |
| Contract | Contracts hiện có; C01 ba operations là conditional proposal, chưa approved |
| Database | NO SCHEMA/DATA CHANGE; không migration/seed/provider change |
| Backend / owner dependency | Sau FE fixes, thiết bị/browser thật; tách evidence runtime |
| Files dự kiến | Không sửa source trừ bug task tách riêng; ghi test evidence trong docs/specs |
| Dependencies / blockers | A03–A11; B06; Thiếu thiết bị/DB phải ghi blocker, không tự thêm dependency |
| Acceptance criteria | Ghi browser/version/viewport; Chrome/Edge/Safari, touch/pen khi có thiết bị; kiểm native labels/focus/exit/error; mục chưa có môi trường giữ UNVERIFIED |
| Tests | UI01–UI08; relevant repo checks; runtime chưa chạy ghi UNVERIFIED |
| Effort | 3–4h |
| Risk | Thiếu thiết bị/DB phải ghi blocker, không tự thêm dependency; không đóng FR bằng UI/technical signature |
| Start | Sau approval task + dependencies/gates trên, không calendar commitment |
| End | AC có evidence + relevant checks + diff/owner/Freeze self-review; case chưa verified giữ pending |

### C01 — Gửi và chốt yêu cầu contract ghi lượt viết với Backend


| Trường | Nội dung |
|---|---|
| Priority / FR / owner | P0 / FR-306; BR-14/35 / FE phối hợp Backend BF-02/core |
| Root cause / current | FR-306: Writer chỉ gọi stored.record/localStorage. Chưa có transaction attempt/mastery/XP và idempotency thật cho viết. |
| Status | PROPOSED, chưa triển khai trong phiên |
| Expected / solution | Owner chốt request/response/activity/ID/UUID/grade/used_hint/errors/expiry/status/retry; Backend giao BE-WRITE và test trước khi consumer nối; reuse current implementation trước khi thêm mới |
| Contract | MISSING_API — chưa đặt endpoint; C01 ba operations là conditional proposal, chưa approved |
| Database | NO SCHEMA/DATA CHANGE; không migration/seed/provider change |
| Backend / owner dependency | Contract đềxuất3ops cần review; chưa OpenAPI chính thức |
| Files dự kiến | Bản đề xuất trong specs do owner; không sửa API trong audit |
| Dependencies / blockers | A00; Implementation BE-WRITE do Backend ước lượng riêng, không nằm effort FE |
| Acceptance criteria | Owner chốt request/response/activity/ID/UUID/grade/used_hint/errors/expiry/status/retry; Backend giao BE-WRITE và test trước khi consumer nối |
| Tests | Contract review; replay/ownership test yêu cầu; relevant repo checks; runtime chưa chạy ghi UNVERIFIED |
| Effort | 2–3h |
| Risk | Implementation BE-WRITE do Backend ước lượng riêng, không nằm effort FE; không đóng FR bằng UI/technical signature |
| Start | Sau approval task + dependencies/gates trên, không calendar commitment |
| End | AC có evidence + relevant checks + diff/owner/Freeze self-review; case chưa verified giữ pending |

### C02 — Chốt boundary evaluator và tiêu chí spike


| Trường | Nội dung |
|---|---|
| Priority / FR / owner | P0 / FR-302/305; BR-14 / BF-02 core owner + FE + reviewer |
| Root cause / current | FR-302: RECALL dùng đủ một path và rejected≤2, không kiểm đúng chữ/đủ nét/order/direction/shape. Đây là logic demo, chưa đáp ứng nghiệp vụ. |
| Status | PROPOSED, chưa triển khai trong phiên |
| Expected / solution | Xác định evaluator client/server/module public; metrics/đủ nét/index/hint/timer; tập chữ kiểm; fallback chỉ qua thay requirement hợp lệ; approval trước code; reuse current implementation trước khi thêm mới |
| Contract | Chưa có hợp đồng module/grade; không mặc định phải là REST; C01 ba operations là conditional proposal, chưa approved |
| Database | NO SCHEMA/DATA CHANGE; không migration/seed/provider change |
| Backend / owner dependency | CORE draft/threshold/session responsibility chưa duyệt |
| Files dự kiến | Spec CORE evaluator, nguồn KanjiVG; chưa code trong audit |
| Dependencies / blockers | A00; CORE chưa duyệt; không tự quy chấm là backend-only hoặc frontend-only |
| Acceptance criteria | Xác định evaluator client/server/module public; metrics/đủ nét/index/hint/timer; tập chữ kiểm; fallback chỉ qua thay requirement hợp lệ; approval trước code |
| Tests | Writing acceptance matrix BR14; relevant repo checks; runtime chưa chạy ghi UNVERIFIED |
| Effort | 2–3h |
| Risk | CORE chưa duyệt; không tự quy chấm là backend-only hoặc frontend-only; không đóng FR bằng UI/technical signature |
| Start | Sau approval task + dependencies/gates trên, không calendar commitment |
| End | AC có evidence + relevant checks + diff/owner/Freeze self-review; case chưa verified giữ pending |

### C03 — Spike evaluator trên tập chữ được chốt


| Trường | Nội dung |
|---|---|
| Priority / FR / owner | P0 / FR-302/305 / Owner evaluator + FE/QA |
| Root cause / current | FR-302: RECALL dùng đủ một path và rejected≤2, không kiểm đúng chữ/đủ nét/order/direction/shape. Đây là logic demo, chưa đáp ứng nghiệp vụ. |
| Status | PROPOSED, chưa triển khai trong phiên |
| Expected / solution | Chạy bộ chữ đúng/sai, ghi false accept/reject; không báo production complete chỉ vì spike chạy; nếu không đạt tách lại backlog/đổi requirement theo quy trình; reuse current implementation trước khi thêm mới |
| Contract | C02 approved; C01 ba operations là conditional proposal, chưa approved |
| Database | NO SCHEMA/DATA CHANGE; không migration/seed/provider change |
| Backend / owner dependency | C02 approved; C03.1 chỉ feasibility, có work packages bổ sung |
| Files dự kiến | Phạm vi spike riêng theo CORE plan |
| Dependencies / blockers | C02; Ước lượng chỉ spike, không cam kết đủ thuật toán cho mọi chữ trong4h |
| Acceptance criteria | Chạy bộ chữ đúng/sai, ghi false accept/reject; không báo production complete chỉ vì spike chạy; nếu không đạt tách lại backlog/đổi requirement theo quy trình |
| Tests | W07–W10 representative strokes; relevant repo checks; runtime chưa chạy ghi UNVERIFIED |
| Effort | 3–4h |
| Risk | Ước lượng chỉ spike, không cam kết đủ thuật toán cho mọi chữ trong4h; không đóng FR bằng UI/technical signature |
| Start | Sau approval task + dependencies/gates trên, không calendar commitment |
| End | AC có evidence + relevant checks + diff/owner/Freeze self-review; case chưa verified giữ pending |

### C04 — State machine nét: index, per-stroke errors, hint


| Trường | Nội dung |
|---|---|
| Priority / FR / owner | P0 / FR-301/302/305 / FE BF-02 |
| Root cause / current | FR-301: TRACE có guide/canvas nhưng chỉ ghi nét mẫu, không đánh giá từng nét theo template và chưa lưu server. |
| Status | PROPOSED, chưa triển khai trong phiên |
| Expected / solution | Mỗi nét có index/errors; tổng lỗi/used_hint không reset sai; pointer cancel không hoàn thành nét; clear/restart state phân biệt; reuse current implementation trước khi thêm mới |
| Contract | Evaluator module contract sau C02/C03; C01 ba operations là conditional proposal, chưa approved |
| Database | NO SCHEMA/DATA CHANGE; không migration/seed/provider change |
| Backend / owner dependency | C03 go + C02.1/.2 FE template/evaluator + B01; không cần Backend production trước FE state |
| Files dự kiến | practice/model writer theo spec; components/board; tests |
| Dependencies / blockers | B01; C02; C03; Evaluator phải được owner xác nhận đủ dùng |
| Acceptance criteria | Mỗi nét có index/errors; tổng lỗi/used_hint không reset sai; pointer cancel không hoàn thành nét; clear/restart state phân biệt |
| Tests | W11–W15 perstroke/cancel/reset; relevant repo checks; runtime chưa chạy ghi UNVERIFIED |
| Effort | 3–4h |
| Risk | Evaluator phải được owner xác nhận đủ dùng; không đóng FR bằng UI/technical signature |
| Start | Sau approval task + dependencies/gates trên, không calendar commitment |
| End | AC có evidence + relevant checks + diff/owner/Freeze self-review; case chưa verified giữ pending |

### C05 — Feedback guide và pass/fail theo BR-14


| Trường | Nội dung |
|---|---|
| Priority / FR / owner | P0 / FR-301/302/305 / FE BF-02 |
| Root cause / current | FR-301: TRACE có guide/canvas nhưng chỉ ghi nét mẫu, không đánh giá từng nét theo template và chưa lưu server. |
| Status | PROPOSED, chưa triển khai trong phiên |
| Expected / solution | Guide chỉ hiện theo mode/hint; 3 sai cùng nét hiện gợi ý và fail; xong mọi nét ≤2 lỗi/nohint mới pass; không đọc bộ mẫu như dữ liệu account; reuse current implementation trước khi thêm mới |
| Contract | Evaluator contract được duyệt; C01 ba operations là conditional proposal, chưa approved |
| Database | NO SCHEMA/DATA CHANGE; không migration/seed/provider change |
| Backend / owner dependency | C04; BR14/trace/recall feedback |
| Files dự kiến | practice board/status/controls; model; tests |
| Dependencies / blockers | C04; Không chỉ kiểm độ dài |
| Acceptance criteria | Guide chỉ hiện theo mode/hint; 3 sai cùng nét hiện gợi ý và fail; xong mọi nét ≤2 lỗi/nohint mới pass; không đọc bộ mẫu như dữ liệu account |
| Tests | W16–W20 thresholds/hints/complete; relevant repo checks; runtime chưa chạy ghi UNVERIFIED |
| Effort | 3–4h |
| Risk | Không chỉ kiểm độ dài; không đóng FR bằng UI/technical signature |
| Start | Sau approval task + dependencies/gates trên, không calendar commitment |
| End | AC có evidence + relevant checks + diff/owner/Freeze self-review; case chưa verified giữ pending |

### C06 — Nối writer ghi lượt thật, result và retry


| Trường | Nội dung |
|---|---|
| Priority / FR / owner | P0 / FR-306 / FE BF-02 |
| Root cause / current | FR-306: Writer chỉ gọi stored.record/localStorage. Chưa có transaction attempt/mastery/XP và idempotency thật cho viết. |
| Status | PROPOSED, chưa triển khai trong phiên |
| Expected / solution | Submit payload/UUID đúng contract, giữ retry; pending/401/403/409/503; dùng grade/result server; progress real refresh; không ghi local demo; reuse current implementation trước khi thêm mới |
| Contract | C01 contract + BE-WRITE đã implemented; C01 ba operations là conditional proposal, chưa approved |
| Database | NO SCHEMA/DATA CHANGE; không migration/seed/provider change |
| Backend / owner dependency | C01 approved + C02.3/.4 Backend evaluator/parity + BE-WRITE + C05/B01; FE preparation trước, integration sau Backend |
| Files dự kiến | practice/api/writing adapter tên theo contract sau duyệt; hook/page/index |
| Dependencies / blockers | C01; BE-WRITE; B01; C05; Blocked Backend/API delivery; không sinh endpoint/body trước duyệt |
| Acceptance criteria | Submit payload/UUID đúng contract, giữ retry; pending/401/403/409/503; dùng grade/result server; progress real refresh; không ghi local demo |
| Tests | W21–W26 save/lost response/expiry/isolation; relevant repo checks; runtime chưa chạy ghi UNVERIFIED |
| Effort | 3–4h |
| Risk | Blocked Backend/API delivery; không sinh endpoint/body trước duyệt; không đóng FR bằng UI/technical signature |
| Start | Sau approval task + dependencies/gates trên, không calendar commitment |
| End | AC có evidence + relevant checks + diff/owner/Freeze self-review; case chưa verified giữ pending |

### C07 — Nối continuation review sau khi contract được mở rộng


| Trường | Nội dung |
|---|---|
| Priority / FR / owner | P1 / FR-403 / FE BF-02 + Backend owner |
| Root cause / current | FR-403: Mới thêm lọc loại tại FE; vẫn tối đa100items, không cursor/load-more; từng Kana/Kanji/WORD chưa có nút ôn đúng mục; global quiz không target item. |
| Status | PROPOSED, chưa triển khai trong phiên |
| Expected / solution | 101+ mục truy cập hết; total/has_more/cursor theo contract mới; reset/retry không trùng hay mất items; reuse current implementation trước khi thêm mới |
| Contract | Cần owner sửa bf02-study; không có page/offset hiện tại; C01 ba operations là conditional proposal, chưa approved |
| Database | NO SCHEMA/DATA CHANGE; không migration/seed/provider change |
| Backend / owner dependency | C01 review extension riêng + BE-REVIEW + A07 |
| Files dự kiến | practice/api/studyApi.js; useStudyProgress; StudyProgressPage; tests |
| Dependencies / blockers | A07; BE-REVIEW; BE-REVIEW: contract+implementation paging do Backend xử lý |
| Acceptance criteria | 101+ mục truy cập hết; total/has_more/cursor theo contract mới; reset/retry không trùng hay mất items |
| Tests | R06–R09 pagination/retry/sort; relevant repo checks; runtime chưa chạy ghi UNVERIFIED |
| Effort | 2–3h |
| Risk | BE-REVIEW: contract+implementation paging do Backend xử lý; không đóng FR bằng UI/technical signature |
| Start | Sau approval task + dependencies/gates trên, không calendar commitment |
| End | AC có evidence + relevant checks + diff/owner/Freeze self-review; case chưa verified giữ pending |

### C08 — Statistics thật sau contract chốt


| Trường | Nội dung |
|---|---|
| Priority / FR / owner | P2 / FR-804 / FE + Backend BF-02 |
| Root cause / current | FR-804: Không có statistics trên normal progress route; component demo7/30/90 bị dispatcher bỏ qua và đọc localdata. Lịch sử mục mới thuộc còn blocker dữ liệu. |
| Status | PROPOSED, chưa triển khai trong phiên |
| Expected / solution | 7/30/90, số lượt/mục mới thuộc đúng định nghĩa owner; account/period/empty/error/retry; không dùng demo days; reuse current implementation trước khi thêm mới |
| Contract | MISSING_API statistics; C01 ba operations là conditional proposal, chưa approved |
| Database | NO SCHEMA/DATA CHANGE; không migration/seed/provider change |
| Backend / owner dependency | Should thống kê mới thuộc blocked history; cần data feasibility+contract+BE-STATS |
| Files dự kiến | practice statistics adapter/model/page theo approved spec |
| Dependencies / blockers | BE-STATS; scope Should; Backend chốt semantics và cung cấp query/history; effort BE riêng |
| Acceptance criteria | 7/30/90, số lượt/mục mới thuộc đúng định nghĩa owner; account/period/empty/error/retry; không dùng demo days |
| Tests | STAT01–STAT04 boundaries/transition; relevant repo checks; runtime chưa chạy ghi UNVERIFIED |
| Effort | 3–4h |
| Risk | Backend chốt semantics và cung cấp query/history; effort BE riêng; không đóng FR bằng UI/technical signature |
| Start | Sau approval task + dependencies/gates trên, không calendar commitment |
| End | AC có evidence + relevant checks + diff/owner/Freeze self-review; case chưa verified giữ pending |

### C09 — Badge UI sau contract award/read chốt


| Trường | Nội dung |
|---|---|
| Priority / FR / owner | P2 / FR-803 / FE + Backend BF-02 |
| Root cause / current | FR-803: Không thấy UI huy hiệu thật; permanent awards không được chứng minh bằng current mastery. Giữ backlog dưới Schema Freeze, không dùng localStorage. |
| Status | PROPOSED, chưa triển khai trong phiên |
| Expected / solution | Hiện acquired/pending/mốc theo nguồn thật; giữ badge khi mastery/streak giảm; không tính lại award từ snapshot; reuse current implementation trước khi thêm mới |
| Contract | MISSING_API badge; C01 ba operations là conditional proposal, chưa approved |
| Database | NO SCHEMA/DATA CHANGE; không migration/seed/provider change |
| Backend / owner dependency | Could permanent badge blocked; không tự loại scope |
| Files dự kiến | practice badge consumer theo approved spec |
| Dependencies / blockers | BE-BADGE; scope Could; Backend persist award và contract; effort BE riêng |
| Acceptance criteria | Hiện acquired/pending/mốc theo nguồn thật; giữ badge khi mastery/streak giảm; không tính lại award từ snapshot |
| Tests | BADGE01–BADGE04 permanent/duplicate; relevant repo checks; runtime chưa chạy ghi UNVERIFIED |
| Effort | 3–4h |
| Risk | Backend persist award và contract; effort BE riêng; không đóng FR bằng UI/technical signature |
| Start | Sau approval task + dependencies/gates trên, không calendar commitment |
| End | AC có evidence + relevant checks + diff/owner/Freeze self-review; case chưa verified giữ pending |

### C10 — Hoàn thiện challenge/listen state trên writer thật


| Trường | Nội dung |
|---|---|
| Priority / FR / owner | P2 / FR-303/307; hỗ trợ FR-304 / FE + evaluator/media owner |
| Root cause / current | FR-303: Có UI30giây theo clock client, chưa có quyết định duration từ requirement/spec hoặc server verification. |
| Status | PROPOSED, chưa triển khai trong phiên |
| Expected / solution | Countdown/hết giờ/finish nhất quán; listen không lộ prompt qua Select; mode đúng activity; reset toàn lượt; không claim WORD_WRITE hoàn thiện nếu BF03 chưa chốt; reuse current implementation trước khi thêm mới |
| Contract | Writing/evaluator contract sau duyệt; C01 ba operations là conditional proposal, chưa approved |
| Database | NO SCHEMA/DATA CHANGE; không migration/seed/provider change |
| Backend / owner dependency | Should challenge/Could listen chưa duration/scope; C05/C06/audio |
| Files dự kiến | practice writer mode/timer/audio; tests |
| Dependencies / blockers | C05; C06; media hợp lệ; scope Should/Could; Hỗ trợ FR304 tách riêng với BF03 nếu vượt4h |
| Acceptance criteria | Countdown/hết giờ/finish nhất quán; listen không lộ prompt qua Select; mode đúng activity; reset toàn lượt; không claim WORD_WRITE hoàn thiện nếu BF03 chưa chốt |
| Tests | MODE01–MODE05 timer/listen/restart; relevant repo checks; runtime chưa chạy ghi UNVERIFIED |
| Effort | 3–4h |
| Risk | Hỗ trợ FR304 tách riêng với BF03 nếu vượt4h; không đóng FR bằng UI/technical signature |
| Start | Sau approval task + dependencies/gates trên, không calendar commitment |
| End | AC có evidence + relevant checks + diff/owner/Freeze self-review; case chưa verified giữ pending |

### C11 — Nghiệm thu E2E writer thật và regression


| Trường | Nội dung |
|---|---|
| Priority / FR / owner | P0 / FR-301/302/305/306 / FE + QA + Backend owner |
| Root cause / current | FR-301: TRACE có guide/canvas nhưng chỉ ghi nét mẫu, không đánh giá từng nét theo template và chưa lưu server. |
| Status | PROPOSED, chưa triển khai trong phiên |
| Expected / solution | Viết đúng/sai, mất response, lặp, account A/B, refresh; chấm sai không pass; DB effects do Backend test/inspect; mọi case chưa chạy ghi UNVERIFIED; reuse current implementation trước khi thêm mới |
| Contract | Writing + progress contracts; C01 ba operations là conditional proposal, chưa approved |
| Database | NO SCHEMA/DATA CHANGE; không migration/seed/provider change |
| Backend / owner dependency | Writer BE/C06 + D06/thiếtbị; không local mock thay E2E |
| Files dự kiến | Test evidence; bug sửa bằng task riêng |
| Dependencies / blockers | C06; D06; Run đầu tiên trên môi trường riêng; nếu lỗi phân rã task mới |
| Acceptance criteria | Viết đúng/sai, mất response, lặp, account A/B, refresh; chấm sai không pass; DB effects do Backend test/inspect; mọi case chưa chạy ghi UNVERIFIED |
| Tests | W01–W26 chosen acceptance suite; relevant repo checks; runtime chưa chạy ghi UNVERIFIED |
| Effort | 3–4h |
| Risk | Run đầu tiên trên môi trường riêng; nếu lỗi phân rã task mới; không đóng FR bằng UI/technical signature |
| Start | Sau approval task + dependencies/gates trên, không calendar commitment |
| End | AC có evidence + relevant checks + diff/owner/Freeze self-review; case chưa verified giữ pending |

### D01 — BF-01 public account/session/settings interface


| Trường | Nội dung |
|---|---|
| Priority / FR / owner | P1 / FR-107/805; session / BF01 owner + FE + frame owner |
| Root cause / current | PROPOSED, chưa triển khai trong phiên; thiếu approved scope/dependency cho BF-01 public account/session/settings interface |
| Status | PROPOSED, chưa triển khai trong phiên |
| Expected / solution | Export interface tối thiểu có loading/401/error/settings; không export private API để lách kiến trúc; không tự thêm shared auth framework; owner duyệt; reuse current implementation trước khi thêm mới |
| Contract | bf01-account đã implemented; C01 ba operations là conditional proposal, chưa approved |
| Database | NO SCHEMA/DATA CHANGE; không migration/seed/provider change |
| Backend / owner dependency | BF01 public session/settings |
| Files dự kiến | account/index.js; public model; app integration do owner |
| Dependencies / blockers | A00; Phải phối hợp file của người khác; không cần đổi Backend |
| Acceptance criteria | Export interface tối thiểu có loading/401/error/settings; không export private API để lách kiến trúc; không tự thêm shared auth framework; owner duyệt |
| Tests | AUTH01–AUTH04 expiry/role/settings; relevant repo checks; runtime chưa chạy ghi UNVERIFIED |
| Effort | 2–3h |
| Risk | Phải phối hợp file của người khác; không cần đổi Backend; không đóng FR bằng UI/technical signature |
| Start | Sau approval task + dependencies/gates trên, không calendar commitment |
| End | AC có evidence + relevant checks + diff/owner/Freeze self-review; case chưa verified giữ pending |

### D02 — BF-03 public catalog/media interface và links canonical


| Trường | Nội dung |
|---|---|
| Priority / FR / owner | P1 / FR-402/404/805; FR-304 integration / BF03 owner + FE BF02 |
| Root cause / current | FR-402: A01 resolver còn nguyên,21tests vẫn PASS. Chưa đủ bằng chứng E2E grading/distractors; UI count đổi thànhradio cần browser regression mới. |
| Status | PROPOSED, chưa triển khai trong phiên |
| Expected / solution | Expose read/catalog/topic/media tối thiểu; link vocabulary canonical; ID string giữ nguyên; nguồn SVG dùng một owner/parser, không import private api; reuse current implementation trước khi thêm mới |
| Contract | bf03-catalog đã implemented; C01 ba operations là conditional proposal, chưa approved |
| Database | NO SCHEMA/DATA CHANGE; không migration/seed/provider change |
| Backend / owner dependency | BF03 catalog/media/export; A01 compatibility không cần sửa owner |
| Files dự kiến | dictionary/index.js; PublicDictionaryDetail; public catalog/media helpers do owner |
| Dependencies / blockers | A00; A01; Owner consent theo ARCH06; không cần API catalog mới |
| Acceptance criteria | Expose read/catalog/topic/media tối thiểu; link vocabulary canonical; ID string giữ nguyên; nguồn SVG dùng một owner/parser, không import private api |
| Tests | X01–X05 item/media/link/topic; relevant repo checks; runtime chưa chạy ghi UNVERIFIED |
| Effort | 2–4h |
| Risk | Owner consent theo ARCH06; không cần API catalog mới; không đóng FR bằng UI/technical signature |
| Start | Sau approval task + dependencies/gates trên, không calendar commitment |
| End | AC có evidence + relevant checks + diff/owner/Freeze self-review; case chưa verified giữ pending |

### D03 — BF-04 phối hợp content/version và fixture grammar


| Trường | Nội dung |
|---|---|
| Priority / FR / owner | P1 / FR-503/404 / BF04 owner + FE BF02 + QA |
| Root cause / current | FR-503: UI catalogue/detail tốt hơn; submit chỉ setResult, chưa invalidatelist nên DUE/MASTERED có thể stale; current detail mastery chỉ hiển thị sau submit result. |
| Status | PROPOSED, chưa triển khai trong phiên |
| Expected / solution | Fixture đủ2dạng/2phiên bản/hidden; xác minh behavior409/404 và result; mastery theo item giữ; không sửa content management scope; reuse current implementation trước khi thêm mới |
| Contract | bf04-content + grammar-exercises đã implemented; C01 ba operations là conditional proposal, chưa approved |
| Database | NO SCHEMA/DATA CHANGE; không migration/seed/provider change |
| Backend / owner dependency | BF04 content/version fixtures và env; sauA06 |
| Files dự kiến | Fixture/test spec của owner; grammar consumer practice |
| Dependencies / blockers | A06; môi trường riêng; Không mutation DB chung; fixtures do owner trên môi trường riêng |
| Acceptance criteria | Fixture đủ2dạng/2phiên bản/hidden; xác minh behavior409/404 và result; mastery theo item giữ; không sửa content management scope |
| Tests | G06–G10 version/hide/restore; relevant repo checks; runtime chưa chạy ghi UNVERIFIED |
| Effort | 2–3h |
| Risk | Không mutation DB chung; fixtures do owner trên môi trường riêng; không đóng FR bằng UI/technical signature |
| Start | Sau approval task + dependencies/gates trên, không calendar commitment |
| End | AC có evidence + relevant checks + diff/owner/Freeze self-review; case chưa verified giữ pending |

### D04 — BF-05 public learner assignment read interface


| Trường | Nội dung |
|---|---|
| Priority / FR / owner | P1 / FR-805; BF-05 / BF05 owner + frame/FE BF02 |
| Root cause / current | FR-805: Dashboard Learner thật mới đã nối study/progress cho streak/goal/due/XP. Chưa %cấp hiện tại, chủ đề đầu tiên chưa100%, hoặc danh sách bài gần deadline; hai card chỉ là nội dung/link. |
| Status | PROPOSED, chưa triển khai trong phiên |
| Expected / solution | Dashboard đọc qua public interface đúng user; sort/filter due_at/status, có error/empty; không dùng teacher gradebook thay learner API; reuse current implementation trước khi thêm mới |
| Contract | bf05-assignments my-assignments đã implemented; C01 ba operations là conditional proposal, chưa approved |
| Database | NO SCHEMA/DATA CHANGE; không migration/seed/provider change |
| Backend / owner dependency | BF05 public learner assignment reader |
| Files dự kiến | classes/index.js; public learner read interface |
| Dependencies / blockers | A00; Owner consent; không đổi Backend |
| Acceptance criteria | Dashboard đọc qua public interface đúng user; sort/filter due_at/status, có error/empty; không dùng teacher gradebook thay learner API |
| Tests | DASH05–DASH06 due/closed/late; relevant repo checks; runtime chưa chạy ghi UNVERIFIED |
| Effort | 2–3h |
| Risk | Owner consent; không đổi Backend; không đóng FR bằng UI/technical signature |
| Start | Sau approval task + dependencies/gates trên, không calendar commitment |
| End | AC có evidence + relevant checks + diff/owner/Freeze self-review; case chưa verified giữ pending |

### D05 — Nối bộ chữ thật sang writer và xem tự hoàn tất


| Trường | Nội dung |
|---|---|
| Priority / FR / owner | P1 / BR-31 bộ chữ; FR-306 integration / BF05 owner + FE BF02 + Backend BF02/BF05 |
| Root cause / current | FR-306: Writer chỉ gọi stored.record/localStorage. Chưa có transaction attempt/mastery/XP và idempotency thật cho viết. |
| Status | PROPOSED, chưa triển khai trong phiên |
| Expected / solution | Bộ chữ theo item_ids thật; không dùng writingTargets3chữ; Backend tự xét pass sau assigned_at và OPEN; frontend chỉ refetch status, không fake SUBMITTED; reuse current implementation trước khi thêm mới |
| Contract | assignment read + writing sau C01; C01 ba operations là conditional proposal, chưa approved |
| Database | NO SCHEMA/DATA CHANGE; không migration/seed/provider change |
| Backend / owner dependency | C06/D04 + BE-ASSIGN-WRITE, owner BF05 |
| Files dự kiến | LiveAssignmentsPage; writer public entry; class callback theo owner |
| Dependencies / blockers | D04; C06; BE-ASSIGN-WRITE; Backend thiếu completion chữ, phải delivery trước nghiệm thu |
| Acceptance criteria | Bộ chữ theo item_ids thật; không dùng writingTargets3chữ; Backend tự xét pass sau assigned_at và OPEN; frontend chỉ refetch status, không fake SUBMITTED |
| Tests | ASSIGN01–ASSIGN05 exact set/closed/before time; relevant repo checks; runtime chưa chạy ghi UNVERIFIED |
| Effort | 3–4h |
| Risk | Backend thiếu completion chữ, phải delivery trước nghiệm thu; không đóng FR bằng UI/technical signature |
| Start | Sau approval task + dependencies/gates trên, không calendar commitment |
| End | AC có evidence + relevant checks + diff/owner/Freeze self-review; case chưa verified giữ pending |

### D06 — Chuẩn bị môi trường riêng và chạy authenticated regression


| Trường | Nội dung |
|---|---|
| Priority / FR / owner | P1 / Testing/security/integration / QA + Backend + FE owners |
| Root cause / current | PROPOSED, chưa triển khai trong phiên; thiếu approved scope/dependency cho Chuẩn bị môi trường riêng và chạy authenticated regression |
| Status | PROPOSED, chưa triển khai trong phiên |
| Expected / solution | Tài khoản A/B/Teacher/staff, seedKana/catalog/grammar/classes; chạy API/browser, không dùng role dropdown làm auth; ghi failures/envblocker; Không cài package tự phát; reuse current implementation trước khi thêm mới |
| Contract | Contracts hiện có + mới đã duyệt nếu dùng; C01 ba operations là conditional proposal, chưa approved |
| Database | NO SCHEMA/DATA CHANGE; không migration/seed/provider change |
| Backend / owner dependency | Backend/local DB/auth/fixtures; không mặc định cloud |
| Files dự kiến | Chỉ fixture/docs/test env theo approval; không DB chung |
| Dependencies / blockers | B06; QA/Backend cấp môi trường riêng; Hiện backend local5182 không chạy; chưa có login+DB test env riêng |
| Acceptance criteria | Tài khoản A/B/Teacher/staff, seedKana/catalog/grammar/classes; chạy API/browser, không dùng role dropdown làm auth; ghi failures/envblocker; Không cài package tự phát |
| Tests | AUTH/Q/G/R/DASH full run; relevant repo checks; runtime chưa chạy ghi UNVERIFIED |
| Effort | 3–4h |
| Risk | Hiện backend local5182 không chạy; chưa có login+DB test env riêng; không đóng FR bằng UI/technical signature |
| Start | Sau approval task + dependencies/gates trên, không calendar commitment |
| End | AC có evidence + relevant checks + diff/owner/Freeze self-review; case chưa verified giữ pending |

### D07 — Writer toàn từ dùng evaluator/pipeline BF-02 đã duyệt


| Trường | Nội dung |
|---|---|
| Priority / FR / owner | P2 / FR-304 do BF-03 sở hữu; BR-14/35 / BF-03 owner + FE BF-02 + API owner |
| Root cause / current | PROPOSED, chưa triển khai trong phiên; thiếu approved scope/dependency cho Writer toàn từ dùng evaluator/pipeline BF-02 đã duyệt |
| Status | PROPOSED, chưa triển khai trong phiên |
| Expected / solution | Đúng từ theo ID/cách viết thật; lần lượt mọi glyph; tổng lỗi và hint hợp nhất đúng theo CORE; reset wordIndex ở lượt mới; chỉ cả từ đạt mới báo đạt; lưu WORD item, không tự tăng mọi Kanji; reuse current implementation trước khi thêm mới |
| Contract | Writing contract sau C01 phải chốt WORD_WRITE; catalog WORD hiện có; C01 ba operations là conditional proposal, chưa approved |
| Database | NO SCHEMA/DATA CHANGE; không migration/seed/provider change |
| Backend / owner dependency | FR304 Should BF03 ngoài21FR, WORD contract+evaluator |
| Files dự kiến | practice writer word state/public interface và consumer dictionary do owner; tests |
| Dependencies / blockers | D02; C05; C06; scope Should; WORD_WRITE contract approved; Tích hợp ngoài21FR scoring; evaluator/WORD_WRITE có thể cần chia thêm task khi spike chốt |
| Acceptance criteria | Đúng từ theo ID/cách viết thật; lần lượt mọi glyph; tổng lỗi và hint hợp nhất đúng theo CORE; reset wordIndex ở lượt mới; chỉ cả từ đạt mới báo đạt; lưu WORD item, không tự tăng mọi Kanji |
| Tests | WORD01–WORD06 unknown/full-word/middle-fail/hint/repeat/persist; relevant repo checks; runtime chưa chạy ghi UNVERIFIED |
| Effort | 3–4h |
| Risk | Tích hợp ngoài21FR scoring; evaluator/WORD_WRITE có thể cần chia thêm task khi spike chốt; không đóng FR bằng UI/technical signature |
| Start | Sau approval task + dependencies/gates trên, không calendar commitment |
| End | AC có evidence + relevant checks + diff/owner/Freeze self-review; case chưa verified giữ pending |

## Appendix F — Test cases bổ sung theo business rules

Các nhóm dưới đây PROPOSED / NOT EXECUTED trong phiên, trừ A01 unit21 và full frontend39 đã báo. Expected outcomes là tiêu chí, không là observed PASS.

| Test group | Cases | Expected / gate |
|---|---|---|
| Quiz BR15 | READ/LISTEN, 5/10/20; due→low→new;4distinct/onecorrect; altvalidreading/meaning excluded; samelevel; confusablepriority | Server selection/grade theo rule; real fixtures/auth required |
| Vocabulary BR35 | KANJI_MEANING; WORD_READING chứa kanji; WORD_MEANING/MEANING_WORD/LISTEN_WORD | Word reading chỉ updateWORD, không cácKANJI; audiofile đúng, servergrade |
| A01 routing regression | Canonical/legacy/default/explicit type/conflict/first duplicate/case/invalid; user đổi trước submit; unknown item ignored | 21unit PASS; browser actual result/auth/count-radio mới chưa verified |
| Auth/security | Guest401;403 role/password-ready;inactive/stamprevoked;otherlearner ticket/item;crosssite/missingmarker;forged/expiredticket | Own server state only; existingerrorcodes/envelope, khôngfakegrade |
| Idempotency/transactions | DuplicateUUID/token, lostresponse retry, concurrent answer, sameUUID changeditem/version/activity, crossactivityXPcap3, faultrollback | Oneofficialattempt/reward; atomic mastery/assignment; approvedconflictsemantics |
| Leitner | Level0 pass/fail;1–5 duepass;earlypass;failanytime;cap5/16days; grammarremoved/replaced | BR13 đúng level/dateVN, no-row0; replacement giữ masteryitem |
| Writer grade | Arbitraryline/wrongletter/missing/extra/reverse/swapped/shape/noisy/tap; correctly drawn human corpus | Approved CORE + spike/holdout/parity; không length-only acceptance |
| Writer hint/errors | Three same stroke vs three different; manualhint; totalerrors acrossstrokes/word; eventretry; TRACEcomplete/incomplete | Per-strokeautohint, nohintpass, TRACE null/no mastery/2XPcap; semanticsreview |
| Writer input/device | Mouse/touch/pen; multi-touch/cancel/lostcapture/resize/letterbox/DPI/scroll; keyboard controls | Không tính cancelled path sai; normalizedtrustedcoordinates; realdevices |
| Writer lifecycle | Auth/sessionexpiry; serverrestart/multiinstance; interrupted/lostresponse; forgedgrade/omittedhistory/fork; clientclockchallenge | Approvedarchitecture/trustlimitations, stableUUID/no extrareward |
| Review FR403 | 4types; onlyKATAKANAdue;101+due; dayrollover; grammarhidden; itemcontext; refreshafterpass | Allreachable/validaction; contractextension trước cursor/targetparameter |
| Grammar FR503 | DUE/MASTERED query/filter; versions;hidden;2+questions/4options;allcorrect; retry UUID; refreshlist/selection | Correct publishedversion/allcorrectpass/atomic result, no stale filters |
| Mastery FR404 | Guest/COMBO/no-row0/errors; IDs above JSsafeinteger; fourtypes; floorpercentage/zero denominator | Own IDs strings, statefailure≠0, correctsources |
| Streak/goal/XP | UTC16:59:59 vs17:00 (VNmidnight);fail/TRACEactivity;gap/best;distinctpassed;COMBOexcluded;499/500XP | VNday, no incorrectstreak/goal, floorXP/500+1 |
| Dashboard FR805 | current_levelINTRO/N5/N4/null; firsttopic ordered<100;all100/empty; own assignments nearestdeadline/open/closed | All6fields, clearempty/error; no duplicateDashboardAPI |
| Assignments BR31 | Writepasses afterassign, beforeclosed;allletters;quiz/TRACE notcompletion;late;joinOPEN;close/archive races | BF05approvedtransaction, ownmembership, correctsubmission |
| Settings/media | Grid CROSS/PLAIN;furigana/hanviet/hint/sound;mandatoryautohint;file404/decode/playerror;noJapanesevoice | Settings from publicaccount interface; audiofile across browsers NFR05 |
| Statistics | 7/30/90 boundaries/countdefinition;submittedexam vsabandoned;firstmastered recross/import/missinglogs | No currentmastered relabel; fullhistoryproof gate |
| Badge | Award then masteryfall/catalogchange;streak7;scopecompletion no grammar/COMBO denominator | Permanentcorrectawards proof; fullFRblockedunderFreeze |
| NFR/UI | 360px/Chrome/Edge/Safari;Tab/ShiftTab/Enter/focus/44px/aria;stroke-load<300ms;pagep95/loadworkload | Measuredrealenv, not userAgent or buildPASS; reduced-motion guidance reviewed |

## Appendix G — Decision table D1–D9

| Decision | Status | Scope | Pending |
|---|---|---|---|
| D1 | APPROVED_DIRECTION | Frontend First, Backend Second, API/CORE First, Schema Freeze,13 Must, Plan A-CORE; giữ Should/Could | Nhân lực và giờ thực tế cần xác nhận khi thực thi; không bảo đảm lịch15/12 |
| D2 | PENDING_TECHNICAL_REVIEW | CORE scope/semantics TRACE/RECALL, errors/hint, incomplete finalize và keyboard | BA/BF02/reviewer xem trong C02; Must-first không duyệt cụ thể counters |
| D3 | PENDING_TECHNICAL_REVIEW | Spike 20 chữ/corpus/thresholds/metrics/go-no-go | C02/C03 protocol chưaapproved; không chọn fallback hoặc khẳng địnhalgorithmxong |
| D4 | PENDING_TECHNICAL_REVIEW | WritingArchitecture: submit replay vs ordered events/stateful vs alternative | Stateful 3 ops rõ ràng chưaapproved; cần comparison ở C02/C01 |
| D5 | PENDING_TECHNICAL_REVIEW | Candidate API fields/errors/idempotency/review cursor/targeted quiz | Owner API duyệt sau architecture; không dùng proposed contracts làm APIchínhthức |
| D6 | PENDING_OWNER_APPROVAL | BF01/03/04/05 public exports và Dashboard frame | Từng owner chưa duyệt; không chặn A01 chỉđọc BF03 |
| D7 | PENDING_TECHNICAL_REVIEW | Challenge duration, Listen/WORD extensions, sequencing Should/Could | Giữ Should/Could đã APPROVED_DIRECTION; tham số/scope extension cụthể chưaapproved |
| D8 | BLOCKED | Full statistics mới thuộc và permanent badge theo Freeze | Direction không đổi Schema, giữbacklog đãapproved; chưa có phương ánđúngnghiệp vụ được chứng minh |
| D9 | READY_FOR_IMPLEMENTATION | A01 SHELL Spec 0.2/query policy/AC/testplan/4 fileplan | User đã phê duyệt D9 và4file scope trước implementation. A01 hiện đãimplemented nhưng chưafullDoD; trạngthái approval khôngphải completion. |

D9 giữ A01-only approval; completion không đồng nghĩa READY_FOR_IMPLEMENTATION approval label. A03 vẫn PENDING_OWNER_APPROVAL trong hồ sơ mới; không sửa file decision table cũ. D6 owners không tự approve.

## Kết luận bắt buộc — 26 câu trả lời

1. Chưa FR nào đủ bằng chứng COMPLETED full business. Live Kana/quiz/grammar/progress và A01 routing đã có source/partial tests; xem 21FR matrix.

2. Cả13Must còn gap/evidence:201,301,302,305,306,401,402,403,404,405,503,801,805. Writer và official persistence là blocker lớn.

3. 4Should303/802/804/901 và4Could307/803/902/904 chưa hoàn thành đầy đủ, giữ scope.

4. A03/A04/A05/A06/A07 phần bounded/A10/A11 dùng API hiện có; A08 có assets nhưng cần design/media review.

5. Own mastery đa loại, dashboard/settings, toàn review, ordered illustration/media chỉ ready một phần do owners/context/verification.

6. Writing grade/save/assignment, continuation review, COMBO daily goal, Statistics/Badge phụ thuộc Backend hoặc data feasibility.

7. Writing/Statistics/Badge chưa current contract; review continuation và targeted-item quiz chưa được OpenAPI hỗ trợ.

8. Có khác provider/types/syntax/collation/FK/index/functions.25tables/7views cùng intent, chưa runtime equivalent. SQL reference untracked.

9. Không thay payload FE theo SQL local; FE theo OAS. Provider migration là việc khác. Vị trí SQL reference ảnh hưởng migration workflow, không trực tiếp UI.

10. Aggregate Writing Attempt dùng schema hiện tại có điều kiện; evaluator/API/trust/lifecycle còn thiếu, không phải đã implemented.

11. TRACE pass null/no mastery/2XP cap; RECALL đủ nét<=2errors/nohint;3wrong cùng nét auto-hint/fail; FE không tự cấp official result.

12. COMBO hiển thị/nghe/quiz được, không mastery/%/singleletterwriting; exclude khỏi dailygoal ở Backend.

13. Mastery đọc server0–5/due theo own ID với distinct states; account settings qua public interface; hint setting không vô hiệu BR14.

14. Count attempts7/30/90 và XP derive khả thi; newly-mastered history cần proof; current mastered không thay metric đó.

15. Chưa full permanent Badge đúng nghiệp vụ; streak7 suy ra được có điều kiện không đủ các scope awards vĩnh viễn.

16. Statistics newly-mastered/Badge full giữ blocked backlog; Should/Could khác giữ pending gates, không loại.

17. Reuse study APIs, quiz tickets/store/mastery transaction, grammar pipeline, dashboard hiện có, sharedUI/assets/Node tests.

18. Writing CORE/evaluator/state/save adapter và missing consumer/tests cần logic mới sau approval; không cần Dashboard/Game API mới.

19. General store/framework/Redis/newdeps/generatedSDK/duplicate callers chưa có evidence cần. Stateful session chỉ chọn nếu comparison/trust model chứng minh, không vì ít API/nhanh.

20. Rules/spec/contracts liệt kê mục3–5/AppendixA; tuân DB/API/owner/approval/minimal/a11y; runtime chưa kiểm không claim PASS.

21. Ponytail5.4.0 full: scope/callsites/reuse/stdlib/minimal/noearlycode/self-review, không đổi plugin configuration.

22. Must existing-contract hardening→consumers/dashboard sau owners→approved CORE/spike→writer FE preparation→BE integration→Should/Could theo gates.

23. Task đầu tiên A03 own mastery loading/error/retry, không chờ writer API.

24. 4files: usePublicKana.js, PublicKanaPage.jsx, studyApi.js, frontend/tests/kana-mastery.test.js.

25. 8AC và16testcases A03 ở mục32; state/contract/stale/cancel/GuestCOMBO/retry/a11y/regression/Freeze.

26. User duyệt A03 scope/4files/AC/tests/2–3h; writer architecture/CORE/threshold/API/owner interfaces/StatsBadge feasibility duyệt riêng. SQL reference location do user/DBowner quyết định ngoài A03.

**GO để đề nghị approval A03; BF-02 chưa đủ điều kiện hoàn thành. Dừng Checkpoint8, không code trước khi user duyệt task cụ thể.**

### Correct specification path manifest


| Source | SHA256 |
|---|---|
| [specs/002-backend-skeleton/spec.md](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/specs/002-backend-skeleton/spec.md:1>) | 3c494ea16abcf90d33a9389459dd5537d0ef71e2c6ecca1e2744097a717ff70c |
| [specs/002-backend-skeleton/tasks.md](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/specs/002-backend-skeleton/tasks.md:1>) | 5c2b59ac4745fa56911e0e874f694475db0ebe907b5f12bee1dba3888865b9d5 |
| [specs/009-fe-skeleton/spec.md](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/specs/009-fe-skeleton/spec.md:1>) | fcc088992cc9e5ffb4c534228cba7b739d416622c2cf5c186705c6316e4c9434 |
| [specs/009-fe-skeleton/plan.md](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/specs/009-fe-skeleton/plan.md:1>) | 533e070d2fbcae2194e7ae70d475995d3b62337045492836564a1d3a00b00b0c |
| [specs/009-fe-skeleton/tasks.md](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/specs/009-fe-skeleton/tasks.md:1>) | cb60ff035f1b7e4219af33cb9e548e8e1a0f25472895478129a9cea43850027f |

## Final verification của báo cáo

Read-only probe sau khi tổng hợp: PostgreSQL và SQL Server reference cùng 25 table names và cùng tập column names sau khi chuẩn hóa escaping `[action]`; không phát hiện column-name differences trong phép so này. Điều này không chứng minh constraint/index/collation/query behavior tương đương giữa hai engine.

Báo cáo có 32 mục bắt buộc, matrix21FR,40operations/12contracts,38parenttasks; kiểm269local links không phát hiện broken path. Đây là kiểm tính toàn vẹn tài liệu, không phải business test. Final HEAD vẫn2822105; tracked diff ở frontend/backend/db/contracts/requirements/Constitution/specs rỗng. Git status chỉ có SQL reference untracked của user và report untracked của agent. Không commit/push.

Clarification scope: FR201 ghi “xem cách viết”, không nói rõ bắt buộc animation như FR203. Ordered instructional illustration/animation ở A08 là phương án SHELL đề xuất để chứng minh cách viết, cần review/approval; không tự nâng thành requirement animation mới hoặc tự làm ở A03. Các gap mastery/error/media vẫn có evidence độc lập.
