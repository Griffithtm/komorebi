# A04 — Quiz Response Guards: Technical Review & Implementation Plan

Ngày 14/12/2026 · Spec/Plan v0.1 · **PROPOSED — PENDING OWNER APPROVAL**.

Phiên này chỉ review và planning. Không code A04, không sửa A03 hoặc task khác. Tài liệu này là báo cáo, không phải approval hoặc OpenAPI mới.

## 1. Executive Summary

**GO để trình duyệt plan 3 file. Chưa được implementation trước approval của user.** Có đủ bằng chứng xác định trust boundary và phương án tối thiểu; không cần Backend/Database delivery để viết response guards theo current contracts.

Đề xuất MODIFY kanaQuizApi.js, MODIFY useKanaQuiz.js, CREATE frontend/tests/quiz-response.test.js. Không cần MODIFY KanaQuizPage.jsx, shared httpClient hoặc A03. Hai điều kiện UI bổ sung U01/U02 phải được owner duyệt rõ: số câu khớp lựa chọn và dữ liệu đủ cho nhánh render. Chúng không phải constraint đã khai trong response schema.

VERIFIED_EXECUTED: npm test hiện tại **50/50 PASS**. Bốn adapter probes dùng test fixtures xác nhận các operations hiện nhận payload sai schema; HTTP401 probe vẫn giữ envelope. Không chạy Backend, Database hoặc browser A04 trong phiên review. Không có A04 test nào được đánh PASS như implementation đã tồn tại.

## 2. Git Status và Baseline

VERIFIED: branch ThanhHTHE194166; HEAD 282210506e66dd9174ed456819b7264cfceab22c. Baseline trùng tham chiếu của user.

Trước A04 review có 3 tracked files A03 modified: studyApi.js, usePublicKana.js, PublicKanaPage.jsx; diff55 insertions/11 deletions. Untracked: kana-mastery.test.js, readiness report và SQL Server reference. Chúng là baseline, không phải A04 changes.

Không reset/revert/stash/delete/checkout/pull/merge/rebase/commit/push hoặc stage. A03 và SQL reference giữ nguyên. Report mới này là file duy nhất tạo trong phiên review; không có source/config/dependency change. Hash baseline phục vụ bảo vệ được ghi tại Appendix A. Độ mới so với remote UNVERIFIED, không fetch.

## 3. Rules đã đọc lại và tác động trực tiếp

| Rule/source | Tác động A04 |
|---|---|
| AGENTS.md, CLAUDE.md | BF02 owner; scope/call sites trước; plan phải được duyệt; docs được phép ghi; không code owner khác |
| Constitution1.0.0 API-01/ARCH-09 | Existing OpenAPI là chuẩn; không tự đặt field/enum/errorcode/endpoint |
| DATA-01/02 | PostgreSQL SQL là schema truth; no migrations/schema edits; user Freeze còn cấm SQL execution |
| ARCH-06/08 | Feature API adapter gọi HTTP; không sửa shared client/duplicate caller/deep import |
| ARCH-01/ENG-04 | Giữ error metadata; snake_case và opaque string; không ép kiểu payload để qua guard |
| ENG-05/06 | Tests theo AC/BR; JavaScript, existing Node/React/Vite, no dependency |
| Workflow | Review→plan→approval→implement, mỗi task<=4h; independent review trước merge |
| Frontend Architecture1.0.0 | Mapping tập trung adapter; hook quản lý state; page trình bày |
| DESIGN1.0.0 | Reuse error/status/keyboard/focus hiện có; không redesign/CSS/animation |
| Ponytail/process ai-tools | Reuse patterns, local guards, không validation framework/global store |

Đã tìm instruction theo thư mục: chỉ AGENTS.md root trong scope source, không thấy child AGENTS. Không thấy bộ Rules riêng khác với các nguồn trên. Foundation approval history không kiểm remote; instructions hiện hành vẫn được tuân thủ. User chỉ cho planning A04, approval A01/A03 không mở rộng sang A04.

## 4. Specifications và API Contracts đã đọc

Đọc lại Requirement v1.3 phần BF02, FR401/402/405, BR12/13/15/16/17/35, NFR02/03/05/07; Database data-model phần practice/mastery/service rules và V001 phần study/progress; hai quiz OpenAPI1.0.0 và study OpenAPI1.0.0 phần own mastery; readiness report/A04/A05/A11 roadmap.

Đọc A01 SHELL v0.2, implementation report/test results và D9 decision record trong workspace tài liệu. Header spec cũ PROPOSED phải đọc cùng user approval và implementation evidence sau đó; không suy thành writing/A04 approval. A03 implementation hiện tại được đọc trực tiếp trong4files; status được user xác nhận trong yêu cầu phiên này, không invent một A03 filesystem report chưa có.

Current quiz schemas đều inline; refs đã resolve: RequestMarker→required header X-Komorebi-Request string enum['1']; Session→cookie komorebi_session; Error→object required error_code/message/request_id, đều string. Không có ref ẩn sang DB entity hoặc generic result schema. Study API chỉ dependency đọc progress/mastery, không là quiz result schema.

Các đường dẫn và line evidence tại Appendix A/B. Không audit lại toàn BF02/40supporting operations.

## 5. Ponytail Status

VERIFIED: Ponytail5.4.0 vẫn khả dụng, active flag full. Đã đọc Ponytail và Ponytail Review, áp dụng KISS/YAGNI/DRY/reuse/minimal/evidence-first. Không cài hoặc đổi config.

Review tập trung adapter→hook→component→audio→server source và tests. Đề xuất ít nhất có thể mà vẫn ngăn payload sai đi vào state. Không tạo shared schema engine, validation framework, global store hoặc wrapper HTTP mới. Self-review không thay independent review.

## 6. A03 Status và Pending Verification

Giữ **IMPLEMENTED — FRONTEND VERIFIED — E2E PENDING** theo user review. Baseline report:50Node tests và15browser component cases PASS; phiên này chạy lại50Node PASS, không chạy lại15browser cases. Không biến evidence browser lịch sử thành fresh run.

Authenticated Backend E2E, Database integration, Safari/physical devices UNVERIFIED; independent review PENDING. Bốn file A03 KEEP. Không đánh FR201/404/BF02 complete. Không import A03 test module làm framework chung vì nó tự đăng ký Node tests/server mode và gắn với Kana mastery.

## 7. A04 Requirement Mapping

| Nguồn | Phần A04 | Ngoài phạm vi |
|---|---|---|
| FR401 Must | Guard Kana READ/LISTEN start và answer | Server question selection/audio delivery đầy đủ |
| FR402 Must | Guard KANJI_MEANING/WORD_READING qua vocabulary operations | Nội dung/nghĩa/cách đọc đúng, đạt mastery WORD thay vì KANJI là server |
| FR405 Must | Guard WORD_MEANING/MEANING_WORD/LISTEN_WORD | Media quality/semantic distractors/server ownership |
| BR15 | 4 options theo OAS; U01 so count với form nếu duyệt | Kiểm nghĩa hợp lệ khác/same-level/confusable không làm ở client guard |
| BR13/35 | Chỉ tiêu thụ validated server grade | Không tự update mastery/due hoặc thêm quiz response fields |
| BR17 | xp_awarded đúng enum[0,10], chỉ cộng số server trả vào session display | Không tự quyết XP/cap/global persistence |
| NFR03/07 | Boundary validation và errors không che giấu | No new idempotency/recovery protocol |

FR403/404/801 và A03 là regression/dependency context, không mở implementation scope. Should/Could/Statistics/Badge vẫn backlog/gates cũ, không bị loại hoặc đổi schema.

## 8. Current Quiz Flow

Entry: dictionary/progress/quiz link→router/PracticeFlowPage live dispatch→KanaQuizPage. Page resolve query một lần bằng A01 quizSettings: first duplicate value, case-sensitive, explicit type precedence, legacy aliases, invalid fallback. Form cho chọn script/level/mode/count hiện tại, không dùng query để ép lại khi submit. [A01 resolver][resolver]

Start: form→useKanaQuiz.start FormData/count Number→startQuiz(kind,settings)→post→shared httpClient→POST Kana hoặc vocabulary→KanaQuizController.Start/StartVocabulary→IKanaQuizStore/GetItems/GetVocabulary→study_item/mastery/item_meaning→server questions/tickets→adapter trả raw JSON→setMode/index/grade/score/xp/questions. [adapter][hook-start][be-start]

Question: hook chọn questions[index]; page đọc prompt hoặc AudioCue(audio_glyph/audio_reading), options.map; click option→answerQuiz(token,option_index)→controller decrypt owner/scope/expiry→RecordAsync transaction insert attempt/XP/mastery→passed/correct_index/xp_awarded→hook setGrade và cộng session totals. [question-ui][hook-answer][be-answer][store]

Finish: **không có finish request/endpoint** trong hai contracts. Sau Next cuối, index hết array thì page hiện kết quả; score là số server-passed answers và XP là tổng xp_awarded đã nhận. Đây là FE session display, không phải FE chấm/persist official reward. Không có quiz_id/item_id/question_id/attempt_id/mastery/due_on trong response. Token là opaque string, không parse JWT/UUID hoặc lấy ID từ nó. [result-ui]

Error: run catch setError, finally unlock/pendingfalse; page401 có login, lỗi khác role=alert/message. httpClient lo transport/HTTP/JSON, chưa validate success schema. Không có cancellation/reset-generation guard trong hook; đó là A11. [runner][http][error-ui]

## 9. API Response Compliance Matrix

### 9.1 Bốn operations và request/security đã resolve

| Operation | Method / endpoint | Request |200response / error | Backend / FE |
|---|---|---|---|---|
| K-START startKanaQuiz | POST /api/v1/study/kana-quiz | Object required script:string HIRAGANA/KATAKANA, mode:string READ/LISTEN, count:integer5/10/20 | Object questions;400/401/403/409/503 Error | KanaQuizController.Start:25 → startQuiz/useKanaQuiz.start |
| V-START startVocabularyQuiz | POST /api/v1/study/vocabulary-quiz | Object required level:string N5/N4, mode:string5 vocabulary enums, count:integer5/10/20 | Object questions;400/401/403/409/503 Error | StartVocabulary:57 → startQuiz/useKanaQuiz.start |
| K-ANSWER submitKanaQuizAnswer | POST /api/v1/study/kana-quiz/answer | Object required token:string maxLength2048, option_index:integer0..3 | Object grade;400/401/403/409/503 Error | Answer:54→AnswerAsync:82 → answerQuiz/useKanaQuiz.answer |
| V-ANSWER submitVocabularyQuizAnswer | POST /api/v1/study/vocabulary-quiz/answer | Cùng request schema K-ANSWER | Cùng grade schema;400/401/403/409/503 Error | AnswerVocabulary:80→AnswerAsync → answerQuiz/useKanaQuiz.answer |

Tất cả: Session cookie; required marker header'1'; JSON request. Response schemas không có ID format/ID field. Answer token không phải bearer auth token. Các error refs cùng ba string fields; không enum error_code được khai.500/network là lỗi transport/operational có thể gặp, không tự thêm vào OAS. Không paging ở quiz.

### 9.2 Field-level response matrix

| API Operation | Contract Source | Response Field | Constraint | Current Validation | Gap | Proposed Action |
|---|---|---|---|---|---|---|
| K-START |[Kana:29–48][kana-start]|root|object, non-null; required questions|httpClient parse JSON only|null/array/object sai vẫn qua adapter|Local start guard, reject whole payload |
| K-START |[Kana:33][kana-start]|questions|array, items object; không minItems/maxItems|Không|[null]/wrong container vào hook|Check array/all items, không filter/drop bad item |
| K-START |[Kana:39][kana-start]|questions[].token|required string, non-null; không minLength/maxLength/format|Không|Number/missing không bị chặn|Strict string; không tự ép JWT/nonempty/2048 response rule |
| K-START |[Kana:42][kana-start]|questions[].prompt|required string hoặc null|Không|Missing/object đi vào JSX|Nullable string, không đồng nhất missing với null |
| K-START |[Kana:43][kana-start]|questions[].audio_glyph|required string hoặc null|Không|Wrong type/null branch có thể crash audio|Nullable string guard; U02 riêng cho render safety |
| K-START |[Kana:44–48][kana-start]|questions[].options|required array chính xác4strings; strings không minLength, không uniqueItems|Không|map crash/wrong cardinality|Check length4/every string, không tự trim/dedup/coerce |
| K-START |[Kana contract][kana]|audio_reading/extra fields|Không declare; additionalProperties không bị cấm|BE gửi audio_reading, page đọc extra|Không nên tin extra như field có contract|Accept extras nhưng project chỉ declared fields cho Kana; không coi extra là violation |
| V-START |[Vocabulary:29–45][vocab-start]|root/questions|object required array questions, items object; không min/max|Không|Tương tự Kana|Dùng cùng local start guard, branch kind hiện có |
| V-START |[Vocabulary:39–44][vocab-start]|token/prompt/audio_glyph|Required; token string; prompt/audio string hoặc null|Không|Missing/types không bị chặn|Cùng constraints Kana |
| V-START |[Vocabulary:44][vocab-start]|audio_reading|required string hoặc null|Không|Thiếu field hiện vẫn accepted|Validate required nullable; giữ null, không default empty/string |
| V-START |[Vocabulary:45][vocab-start]|options|required array4strings|Không|Wrong cardinality/types|Cùng guard4strings |
| K-ANSWER |[Kana:71–79][kana-answer]|root|required object; passed/correct_index/xp_awarded|Không|null/emptyobject được nhận|Local answer guard; không state change khi reject |
| K-ANSWER |[Kana:77][kana-answer]|passed|required boolean non-null|Number(result.passed) sau khi nhận|String/number gây fake display/NaN|typeof boolean, không Boolean/Number coercion để validate |
| K-ANSWER |[Kana:78][kana-answer]|correct_index|required integer0..3|Không|Out-of-range làm đáp án undefined|Integer + inclusive0..3 |
| K-ANSWER |[Kana:79][kana-answer]|xp_awarded|required integer enum[0,10]|Không|String concat/negative/arbitraryXP|Exact integer enum; không tính thay server |
| V-ANSWER |[Vocabulary:68–76][vocab-answer]|root/three grade fields|Cùng toàn bộ K-ANSWER constraints|Không|Tương tự|Reuse cùng local answer guard cho hai operations |
| Cả4 errors |components.responses.Error ở mỗi contract|required error_code/message/request_id|3strings, không nullable/minLength/enum|httpClient normalize HTTP error/fallback|Không cần success guard chạy lên error object|Giữ nguyên transport/error behavior, không đổi envelope/servercodes |

Không có enum response cho mode/script/level: đó là request enums, A01 giữ nguyên. Response enum duy nhất trong scope là xp_awarded[0,10]. Nullable không có nghĩa optional. Unknown properties được phép, không reject theo additionalProperties=false tưởng tượng.

### 9.3 Schema constraints, BR và UI invariant là ba lớp khác nhau

| Điều kiện | Nguồn | Policy đề xuất |
|---|---|---|
| Questions array, token string, nullable fields, four string options, grade types/ranges | OAS | Enforce adapter, bắt buộc A04 |
| Count đúng lượt5/10/20 đã chọn | BR15 + request count enum; BE trả đủ hoặc409 | U01 ở hook trước state, **chờ owner duyệt**, không giả OAS có minItems5 |
| Nhánh prompt truthy phải nonblank; nếu không thì audio_glyph phải string nonblank | UI renderer→AudioCue requirement an toàn, OAS chưa có union/cross-field rule | U02 hook trước state, **chờ owner duyệt**; chỉ kiểm usable display branch, không thay mode semantics |
| Token response không rỗng/<=2048; options không rỗng/unique; mode-specific prompt/audio relation | Một phần BE/BR hoặc chưa được response OAS ràng buộc | Không tự enforce như response schema trong A04; ghi owner contract review, không trim/default/decode token |
| passed phải bằng option vừa gửi==correct_index | Không đúng với idempotent first result | **Không thêm guard này** |
| passed=true buộc XP10 | Sai với capXP, true/0 hợp lệ | **Không thêm**; không tự suy cross-field XP rules |

Ví dụ retry cùng ticket với lựa chọn khác có thể trả grade của lần đầu theo contract. False/correct_index trùng lựa chọn retry không chứng minh response sai. Schema vẫn cho một số combinations không đúng business logic (ví dụ false/10); A04 không tự recompute official outcome để chữa Backend. Semantic accuracy cần Backend tests riêng.

## 10. Root Cause Analysis và Evidence

| Finding | Evidence | Case / hậu quả | Mức bằng chứng |
|---|---|---|---|
| Adapter trả raw JSON, không success guard |[adapter:3–11][adapter]|Bốn probes dưới được accepted|VERIFIED_STATIC + VERIFIED_EXECUTED adapter |
| Start đưa result.questions trực tiếp vào state |[hook:37–43][hook-start]|questions:[null] có thể dẫn kết quả0/1;questions:{} kết quả length undefined;options missing/wrongtype crash map|INFERRED render/state consequences từ source, chưa browser A04 |
| Grade dùng trước type/range checks |[hook:50–53][hook-answer]|passed:'false'→Number NaN;xp:'10'→0+'10'='010';index9→undefined feedback|INFERRED UI arithmetic, adapter acceptance EXECUTED |
| Contract-valid nullable pair không render được |[question:36–38][question-ui], [audio:9][audio], [AudioCue:9][audio-cue]|prompt:null/audio_glyph:null→Array.from(null) khi render audio|VERIFIED_STATIC chain, runtime component A04 UNVERIFIED |
| [] hợp lệ theo OAS nhưng UI báo finish0/0 |[result:64–65][result-ui]|Không phải official completed quiz; cần U01, không sửa schema ngầm|INFERRED từ condition/array truthiness |
| Kana page đọc undeclared audio_reading |[question-ui], [BE:165][be-question]|Unknown extra có thể sai type; strict response guard không được giả field đó required|VERIFIED_STATIC; projection declared fields là proposal |
| Không có fake official grade generator trong live quiz |[hook-answer], [store]|FE tổng hợp server responses; malformed data có thể làm display sai, khác với tự chấm server|VERIFIED_STATIC, persistence runtime UNVERIFIED |

Probes thực thi trong phiên, dùng global fetch fixture trong Node tạm, restore sau probe, không network/DB và không sửa file:

1. K-START `{questions:[null]}`: accepted.
2. V-START question thiếu required audio_reading: accepted.
3. K-ANSWER `{passed:'false',correct_index:9,xp_awarded:'10'}`: accepted.
4. V-ANSWER `null`: accepted.
5. HTTP401 Error fixture: status/error_code/message/request_id giữ đúng.

Không gọi các probe này là test A04 đã PASS; chúng xác minh gap của baseline. Không khẳng định Backend thật đang trả các fixtures sai này. Source Backend hiện tạo required fields và đúng types/ranges theo path đã đọc; runtime compliance chưa xác minh.

httpClient đã xử lý: path safety, Accept/JSON parsing, non-2xx normalization, HTML/JSON hỏng, network, abort reason,204/205/nullbody semantics. Nó không biết endpoint success schema; không cần sửa shared client. Pattern A03 useful: validate sau await, throw Error tiếng Việt, không defaults. Reuse cách làm, không copy date/mastery validators sang quiz. [http][a03-api]

## 11. Proposed Minimal Solution

### 11.1 Adapter: chỉ current OpenAPI

Giữ post/request selection và signatures startQuiz(kind,settings), answerQuiz(kind,token,option). Thêm local start/answer guards trong kanaQuizApi.js; cùng answer schema dùng chung cho hai operations. Có thể reuse predicate nullable-string/object nhỏ ngay trong file nếu thật sự giảm lặp, không export schema engine/helper dùng toàn app.

Start guard kiểm root object, questions array, mọi question object, required types,4options, vocabulary audio_reading. Reject cả batch nếu bất kỳ question sai; không filter/drop/repair. Answer guard kiểm exact required types/ranges/enum, không correlation inference hoặc tự chấm.

Sau guard thành công, **project declared fields** cho feature consumer: Kana chỉ token/prompt/audio_glyph/options; vocabulary thêm audio_reading. Unknown properties vẫn accepted ở input, chỉ không được consumer dùng làm trusted field. Điều này loại nhu cầu sửa Page để không tin Kana extra audio_reading. Không tạo null/default field giả cho Kana. Không ép kiểu/trim nội dung/token hoặc thay values hợp lệ. Grade project đúng3fields; signatures/known data semantics giữ nguyên. Tests phải chứng minh extra properties không làm reject.

Plain Error tiếng Việt cho schema mismatch; không gắn error_code/status/request_id giả như Backend đã trả. HTTP/network/JSON errors từ httpClient vẫn propagate nguyên behavior vì validation chỉ chạy sau successful await. Guard failures vào run.catch hiện có, page role=alert hiện có. [adapter][runner][error-ui]

### 11.2 Hook: hai điều kiện riêng chờ duyệt

**U01**: sau validated start response, trước mọi setMode/index/grade/score/xp/questions, so questions.length với Number(count) của form vừa submit. Sai/zero→throw local Error; không vào fake result0/0, không tự rút/nhân câu hỏi. Nguồn BR15/current request/BE exact count; không phải sửa OAS array constraint.

**U02**: trước mọi state change, kiểm mỗi question theo nhánh Page hiện tại: nếu prompt truthy thì prompt.trim() phải nonempty; nếu không thì audio_glyph phải string với trim nonempty. Chỉ dùng trim để kiểm usability, không sửa giá trị trả ra. Đây là UI safety invariant cần approval, không gọi nullable null là schema-invalid. Các câu có prompt:null/audio_glyph hợp lệ vẫn hoạt động; text prompt/audio_glyph:null vẫn hợp lệ; vocabulary audio_reading:null vẫn được chấp nhận.

U02 không xác nhận text/audio đúng mode, file tồn tại, phát âm đúng hoặc distractor đúng nghĩa. Không thêm token/option minLength hoặc dedup policy chưa có OAS. Những gap đó được ghi rõ thay vì hứa hoàn thành toàn FR.

Answer adapter reject trước hook setGrade/score/XP; giữ question/token và totals đã có, để Error UI hiện tại thông báo. Không auto retry/restart/next hoặc reset cả phiên khi response sai. Pending unlock dùng finally hiện có, không phải lifecycle redesign.

### 11.3 Vì sao không chọn các phương án khác

Adapter-only2files không đủ: OAS-valid null/null vẫn có thể crash và [] báo fake completion. Thêm generic schema engine/shared validator không có nhu cầu; mapping/guards nội bộ đủ. Sửa Page thay vì projection thêm file và chạm A01 presentation không cần thiết. Không copy API caller hoặc validation sang hook/page. Không sửa A03 để xuất shared validator hoặc harness chung.

## 12. Ranh giới A04 / A05 / A11

| Vấn đề | Task | Thuộc A04? | Lý do |
|---|---|---|---|
| Required/type/nullable/array/enum/range success response | A04 | Có | Trust boundary trực tiếp |
| U01/U02 trước state | A04 proposal | Có nếu owner duyệt | Tối thiểu tránh invalid/unrenderable quiz state, không recovery |
| Hiện local guard Error qua catch/alert hiện có | A04 | Có | Không thêm UX flow |
|401/403/409/503 giữ metadata | A04 | Có ở mức không regression | Không thiết kế lại auth/recovery |
| Hết ticket/invalid400, restart/resume/token recovery | A05 | Không | Contract errors recovery task |
| Retry UI mới, recovery sau ambiguous commit | A05 | Không | Không auto retry mutation trong A04 |
| Unmount/cancel/route switch/stale requests/reset generation | A11 | Không | Hook hiện thiếu nhưng không gộp task |
| New AbortController/session manager | A11/technical review | Không | Không đổi lifecycle trong response guards |
| Audio missing/playback/voice dependency | A10/media tasks | Không | U02 chỉ bảo đảm input render branch an toàn |
| Semantic distractors/mastery/XP rules/idempotent store | Backend/B06/D06 verification | Không sửa | FE không có dữ liệu/authority để chấm lại |

U01/U02 chạy đồng bộ sau await không chữa stale requests. Không claim A11 race/cancellation xong vì A04 có guard. A03 lifecycle tests là regression riêng, không chứng minh quiz lifecycle.

## 13. File-level Change Plan

| File Path | Action | Current Behavior | Proposed Change | Requirement | Risk |
|---|---|---|---|---|---|
| frontend/src/features/practice/api/kanaQuizApi.js | MODIFY | Raw successful JSON | Local guards cho4operations + declared-field projection; giữ requests/signatures/HTTP errors | FR401/402/405, OAS/NFR07 | Overrestrict nullable/extras/token hoặc đổi behavior; test từng field |
| frontend/src/features/practice/model/useKanaQuiz.js | MODIFY | Store start/answer trực tiếp | U01/U02 trước start state, nếu được duyệt; reuse catch/finally | BR15/UI safety | Chạm file từng tham gia A01; giữ re-export/mode/form/requests/next/reset nguyên |
| frontend/tests/quiz-response.test.js | CREATE | Chưa có operation response/quiz component tests | Node adapter matrix + explicit fixture-only real React component tests | A04 AC/Test Plan | Không import A03 test module hoặc tạo runtime mock/API |
| frontend/src/features/practice/pages/KanaQuizPage.jsx | KEEP | Settings/Question/result/Error UI | Dùng existing catch/alert/validated projection, không cần sửa | A01 regression | Nếu thực thi phát hiện cần sửa thì dừng xin scope update |
| frontend/src/features/practice/model/quizSettings.js | KEEP | A01 approved query policy | Không thay whitelist/precedence/default/modes | A01 | Bảo vệ cả code và behavior |
| frontend/tests/quiz-navigation.test.js | KEEP |21A01tests; T19/T20 fixture[] | Adapter chấp nhận[] theoOAS; count guard chỉhook nên không cần đổi fixture/test | A01 | Không sửa test cũ để làm guards PASS |
| frontend/src/features/practice/api/studyApi.js | KEEP | A03 response validation | Không copy/export shared quiz validator | A03 | No overlapping A03 edit |
| frontend/src/features/practice/model/usePublicKana.js | KEEP | A03 own request lifecycle/state | Không sửa | A03 | Hash bảo vệ |
| frontend/src/features/practice/pages/PublicKanaPage.jsx | KEEP | A03 UI/focus | Không sửa | A03 | Hash bảo vệ |
| frontend/tests/kana-mastery.test.js | KEEP | A03 Node/browser harness | Re-run riêng; chỉ reuse pattern/installed stack | A03 | Tránh test registration/server coupling |
| frontend/src/shared/api/httpClient.js; shared/ui; router; AudioCue/audio.js | KEEP | Existing shared/feature functionality | Không sửa/duplicate | ARCH06/08 | New behavior ở đây cần approval khác |
| Backend/db/contracts/requirements/Constitution/dependencies | KEEP | Existing source of truth | Không chỉnh sửa | Freeze/API first | Không phát sinh migration |

Create test file có lý do: quiz-navigation tests kiểm A01 URL/request và đang KEEP; kana-mastery tests gắn A03 và đang KEEP. Chưa có file operation-response/quiz component tests phù hợp. File mới chỉ dùng Node/React/ReactDOM/Vite đã cài. Reuse ý tưởng A03 explicit test-page runner nhỏ, không clone toàn bộ fixture/suite hoặc tạo generic framework; exact test plumbing phải giữ gọn khi implement. Không có file thứ4 dự kiến; nếu cần phải báo lý do và xin duyệt trước.

Đây là **3 file từ evidence**, không áp giới hạn4file A03. Không chồng lấn4files A03. useKanaQuiz.js đã thuộc A01 commit ở phần re-export; owner approval A04 sẽ chỉ cho phép thêm start checks, không sửa A01 logic. Report này không phải một file implementation được phê duyệt.

## 14. Acceptance Criteria đề xuất

Tất cả AC dưới đây PROPOSED / implementation NOT STARTED; chưa đánh PASS.

| AC | Điều kiện kiểm được | Evidence dự kiến |
|---|---|---|
| AC01 | Hai start operations chấp nhận mọi required field/type/nullable hợp lệ, vocabulary reading null đúng; unknown extras không bị reject, declared projection không đổi values | Adapter fixtures và real component happy paths |
| AC02 | Root/question không object, missing field, wrong type/null ngoài nullable, wrong4options bị reject cả payload trước consumer | Negative matrix cho cả kinds |
| AC03 | Hai answers required boolean/integer0..3/integer enum0,10; boundary values hợp lệ; strings/null/missing/out-of-range reject | Shared grade guard tests qua cả endpoints |
| AC04 | Không tạo response enum/min/max/ID/JWT rule ngoài OAS; nullable!=optional; empty array hợp lệ tại adapter, extra Kana audio_reading không trusted | Explicit permissive/extra-field tests |
| AC05 | Nếu U01/U02 approved: count mismatch/zero hoặc unrenderable branch bị chặn trước mọi quiz start state; không fake result0/0 hoặc crash | Actual React hook/page fixtures |
| AC06 | Malformed answer không setGrade hoặc đổi score/XP/index/question; không auto-next/restart/retry; valid answer giữ nguyên server returned grade/XP | Component state assertions |
| AC07 | HTTP/network/malformed JSON errors không bị success guard che; status/error_code/message/request_id theo existing httpClient | Error fixtures; no shared-client changes |
| AC08 | Guard Error hiển thị bằng existing role=alert/login behavior, pending unlock; keyboard/exit vẫn dùng được, không redesign | Browser component/native verification |
| AC09 | Giữ request methods/paths/body/header/current form choice, A01query/modes và A03behavior; no fake official grade/mastery/save | Full50 baseline +21A01 +15A03 component regression |
| AC10 | Chỉ3approved implementation files; no Backend/DB/OAS/requirement/rules/deps/shared changes; Ponytail self-review/diff/Freeze | Hash/diff + tests/lint/architecture/build |

Valid schema nhưng U01/U02 không cho mở lượt phải được gọi là business/UI readiness error, không gắn nhãn response schema invalid. Nếu owner không duyệt U01/U02, phải sửa lại scope/AC05 trước code; không âm thầm bỏ các crash/false-completion cases hoặc tự siết OAS.

## 15. Test Plan

Các cases dưới là **PROPOSED — NOT EXECUTED cho A04 implementation**. Node probes hiện tại chỉ evidence baseline ở mục10. Không thêm dependency hoặc mock production API.

### Node unit/API adapter

| Case | Operations / input | Expected |
|---|---|---|
| QG01 | K/V start valid5/10/20 fixtures; text/audio nullable combinations | Required known values giữ nguyên |
| QG02 | Missing từng required root/question field; vocabulary missing audio_reading; Kana không có audio_reading | Missing reject đúng kind; Kana absence accept |
| QG03 | root null/array/string; questions object/null; question null/array/scalar | Reject, không partial filtering |
| QG04 | token number/null/object; prompt/audio wrong types; options not array/missing | Reject exact schema errors |
| QG05 | options0/3/5; option number/null/object | Reject; exactly4strings accept |
| QG06 | Nullable strings null, empty strings; empty questions; duplicate/empty option strings; extra properties, extra Kana reading arbitrary type | Adapter accept theo OAS; projection ignore unknowns, không default/coerce; hook U01/U02 đánh giá riêng |
| QG07 | K/V answer booleans; correct_index0/3; xp0/10; true/0 cap case | Accept; không derive XP từ passed |
| QG08 | Answer missing từng field; null/array; passed string/0/1; index-1/4/1.5/'1'; XP-1/1/5/20/'10'/null | Reject trước state |
| QG09 | Idempotent first-grade response không khớp lựa chọn retry; unknown grade extras | Không tự regrade/reject vì cross-field inference; known fields giữ nguyên |
| QG10 | Cả4operations lỗi400/401/403/409/503; HTML/error JSON hỏng, network/malformed200JSON | Existing shared error metadata/fallback; no new codes |
| QG11 | Request capture cả4operations, marker, contenttype, body, token opaque; no finish endpoint | Không thêm field/request/retry hoặc đổi query behavior |

Trong QG06, token response empty/over2048 không tự bị response schema guard reject vì OAS không có giới hạn đó. Đây không phải khẳng định có thể submit token sai answer request; token usability/contract gap giữ riêng, không bịa response rule từ request.

### Real React component tests và browser

| Case | Scenario | Expected |
|---|---|---|
| QC01 | K/V valid start toàn modes qua current form5/10/20 | Render question/4options, đúng request form; không mutation state từ query preset |
| QC02 | Structurally invalid start cases | Catch/alert, pendingfalse, không Question/result/score NaN, không crash |
| QC03 | U01 count0/short/long/khác requested | Không session/result0/0; Error rõ, settings còn dùng được |
| QC04 | U02 null/null, empty audio branch, whitespace prompt; validnullable nghe/text | Unrenderable bị chặn; valid branch vẫn render, không thay nội dung |
| QC05 | Invalid answer sau một valid answer trước đó | Totals/grade/index/question/token không bị payload sai ghi đè; không NaN/concatXP |
| QC06 | Valid passed=true/xp0, passed=false/xp0; correct_index endpoints; whole quiz complete | Display tổng hợp đúng server fields; finish chỉ local navigation, không API mới |
| QC07 |401 và other guard/HTTP errors; keyboard start/answer/exit;360px và desktop | Existing login/alert/focus không crash; không thêm recovery/cancel |
| QC08 | Kana unknown audio_reading object extra; vocabulary audio_reading:null | Extra không đi vào trusted Kana audio input; vocabulary nullable vẫn đúng |

Reuse installed Node test runner cho unit/adapter. Component tests dùng ReactDOM/Vite thật trong explicit test-only page nếu cần, cùng pattern A03 nhưng runner/fixtures của quiz nằm trong file mới, không sửa/import test harness A03 làm production dependency. DOM/source-text assertions không thay React lifecycle/component execution. Browser fixture results luôn ghi rõ không authenticated Backend E2E.

### Authenticated E2E và Database integration

UNVERIFIED/PENDING môi trường riêng: start/answer thật, token owner/expiry, server first-grade idempotency, authoritative mastery/XP/cap và progress sau quiz. Không tự chạy Backend vào DB chung, không SQL/migration/fixtures DB trong A04. Chưa có runtime Backend trả sai contract được quan sát. Invalid answer response có thể xảy ra **sau server đã commit**; FE không đổi display totals không có nghĩa Database rollback. A05/idempotency xử lý uncertain outcome cần review riêng.

## 16. Regression Plan A01 và A03

A01: giữ quizSettings.js/KanaQuizPage settings code/quiz-navigation.test.js byte-for-byte. Re-export vocabularyModes trong hook KEEP. Chạy21tests cũ; browser legacy/canonical/typeconflict/firstduplicate/case/invalid/current form submit/no item targeting. T19/T20 có response fixture[] và vẫn phải PASS ở adapter, vì U01 đặt ở hook, không sửa fixture để qua test.

A03: giữ4files và recorded hashes; chạy11Node cases hiện có trong full suite và15browser component cases bằng test-only runner riêng. Không import/copy its mastery validators; không chỉnh cancellation/A→B→A/retry/HTTP validation hoặc refocus.

Baseline: phiên review này fresh50Node PASS,0fail/skip;15A03 browser cases theo evidence phiên trước/user confirmation, không rerun ở đây. Sau approved implementation chạy full tests/lint/architecture/build/gitdiff và ghi actual count/results, không hứa số tests sau khi chưa viết. Nếu không chạy browser/E2E ghi UNVERIFIED với lý do.

## 17. Backend Dependencies và Contract Gaps

Không có Backend delivery bắt buộc để triển khai strict current response guards. Source controller tạo đúng declared field types,4options và exactcount hoặc409; chưa thấy runtime schema violation. Kana extra audio_reading là drift tài liệu/shape mở, không phải violation đã chứng minh vì OAS cho extras. [be-question]

Contract owner nên review riêng: start array cardinality theo count; prompt/audio nullable union/mode rules; token usability/response limits so với answer max2048; option label nonempty/uniqueness và semantic requirements. A04 không tự sửa OpenAPI hoặc hợp thức hóa bad payload bằng coercion. Nếu real response thiếu required field thì ghi BE dependency và giữ error, không default field.

Server RecordAsync serializes learner lock, unique learner+UUID, returns first grade, applies mastery only khi new insert; A04 không được suy client selection hiện tại để phủ nhận first result. FE guards không bảo vệ server khỏi forged calls và không thay SEC03/server tests. [store][be-answer]

## 18. Database Schema Freeze Compliance

Chỉ đọc study_item/item_meaning/mastery/practice_attempt/V001/data-model để hiểu nguồn dữ liệu và authority. DB has storedmastery1–5/no-row0, unique learner+attempt UUID và xp>=0; không suy enumAPIxp[0,10] chỉ từ generic SQL constraint. Quiz response không có mastery fields, không lấy DB column làm response field. [sql][db-spec][study]

Không schema/migration/seed/view/function/provider/connection string/SQL execution hoặc shared DB test. SQL Server reference untracked giữ nguyên, không move/delete/stage/execute. Statistics/Badge giữ backlog dưới Freeze như direction user, không task nào trong A04 giải quyết chúng.

## 19. Risks và Blockers

| Risk/blocker | Cách kiểm soát |
|---|---|
| Overvalidate OAS nullable/extra/empty strings/token; đổi valid behavior | Separate schema vs U01/U02; explicit permissive tests; no invented response enums |
|[]/null-null OAS-valid nhưng UI fail | Owner approve hook U01/U02; không giả schema bắt buộc |
| First-result idempotency và XP cap bị client reinterpret | No response correlation/official recompute; true/xp0 test |
| A03 uncommitted bị ghi đè | Hash/file scope giữ nguyên; không Git mutation |
| A11 stale/reset/unmount bug vẫn còn | Ghi pending, không claim A04 giải quyết; không gộp cleanup |
| Bad response sau Backend đã commit | Không claim rollback; không auto mutation retry/restart; A05 riêng |
| Shared test harness extraction gây coupling/scope | Independent quiz test file, tiny explicit runner; giữ A03 unchanged |
| No authenticated testenv/physical browser evidence | UNVERIFIED tách khỏi fixturePASS; owner/QA cấp môi trường sau |

Approval A04/U01/U02 là gate trước implementation; không có blocker DB/schema cần thay để làm guard. Unknown extra projection là quyết định cần owner duyệt cùng plan vì thay adapter return shape ở phần undeclared fields; declared fields/signatures giữ nguyên.

## 20. Effort Estimate

PROPOSED **3–4 giờ**, mỗi task một phiên<=4h. Roadmap cũ2–3h; tăng phần verification real component và phân tách schema/UI, không âm thầm nhét thêm A05/A11.

| Phần | Estimate |
|---|---|
| Local response guards + projection, giữ request/error semantics |0.75–1h|
| U01/U02 và checks trước state |0.25–0.5h|
| Adapter negative/positive matrix và React component fixtures |1–1.25h|
| A01/A03 regression, repo checks, browser/Ponytail/diff report |1–1.25h|

Không gồm Backend delivery, authenticated isolated environment provisioning, full Safari/physical-device QA. Nếu test plumbing hoặc scope phát sinh vượt4h phải báo và xin split scope trước, không tự mở task khác. Estimate không phải deadline guarantee hoặc full BF02 forecast.

## 21. Decisions cần Owner Approval

| ID cục bộ | Proposal | Status |
|---|---|---|
| A04-P1 |3files MODIFY adapter/hook, CREATE quiz-response.test.js; KEEP page/shared/A01/A03 files còn lại |PENDING_OWNER_APPROVAL|
| A04-P2 |Current OAS-only guards; unknown extras accepted input, declared-field projection output; không field coercion/default |PENDING_OWNER_APPROVAL|
| A04-U01 |Count equals submitted form selection, hook condition theoBR15, không thêm OAS minItems |PENDING_OWNER_APPROVAL|
| A04-U02 |Presentation branch usable check trước state để null/null không crash |PENDING_OWNER_APPROVAL|
| A04-P3 |AC01–10/Test Plan/3–4h; fixtures chỉ test; existing error UI, không recovery/lifecycle redesign |PENDING_OWNER_APPROVAL|

IDs này thuộc plan A04, không ghi đè D1–D9/A00 cũ. User đã approve hướng Frontend-first/Must-first/Freeze, không đồng nghĩa các đề xuất ở bảng này đã được duyệt. No approval thay API/shared/DB owner; scope dự kiến không sửa source của họ. Không request lại approval A01/A03 đã có.

Constitution self-check cho review: DATA01/02 PASS scope; API01/ARCH09 PASS no new contract/integration; SEC01 PASS no secrets; ARCH06/08 PASS no source/shared edits; ENG05/06 dùng existing test tools, no deps; GIT01 PASS no Git mutation/push. Runtime security/E2E và independent review UNVERIFIED/PENDING. Không mark[x]A04 hoặcFRcomplete.

## 22. Implementation Prompt sau khi được duyệt

> Triển khai DUY NHẤT A04 theo report v0.1 và approval tương ứng. Đọc lại Rules/2quizOAS/BR15, kiểm Git và hashes A03. Chỉ sửa kanaQuizApi.js/useKanaQuiz.js và tạo frontend/tests/quiz-response.test.js. Validate4operations đúng required/types/nullable/4options/integer-range/XPenum; nhận unknown fields nhưng project declared fields, không coerce/default/decode token. Chỉ thêm U01/U02 tại hook trước state nếu đã được owner duyệt. Giữ existing requests, HTTP errors, A01 query/modes/form và A03 byte-for-byte. Không official grade/XP/mastery inference, không finish API, không A05 recovery/A11 cancellation. Tests theo AC/Test Plan bằng Node/React/Vite hiện có; fixtures chỉ test; chạy A01/A03 regression + tests/lint/architecture/build/diff/Freeze và Ponytail Review. Ghi riêng Node/component/browser/authE2E/DB actual results. Nếu cần thêm file hoặc thay invariant ngoài approval, dừng giải thích trước. Không commit/push; báo cáo rồi dừng chờ user review, không tự chuyển task.

**Kết luận: GO để trình owner duyệt plan; IMPLEMENTATION NOT AUTHORIZED trong phiên này.** Hai UI invariants và projection là proposal minh bạch, không tự phê duyệt và không sửa OAS. Dừng ở Technical Review & Implementation Planning.

Not checked: A04 implementation/browser/real Backend E2E/Database/Safari/physical devices. Existing A03 pending verification vẫn giữ nguyên.


## Appendix A — Evidence index và baseline hashes

Hashes chụp trước khi tạo report. A04 planning không sửa các files này.

| File | SHA256 |
|---|---|
| [frontend/src/features/practice/api/kanaQuizApi.js:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/api/kanaQuizApi.js:1>) | a37a4e59500afe55e7ec91f4a1d418a1d1452b522d753d572f0a20b4ec5a3bd2 |
| [frontend/src/features/practice/model/useKanaQuiz.js:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/useKanaQuiz.js:1>) | 1ff7140fa66b423413a1c9eef27d3df5a558227d944fb817b61d626c82bd6273 |
| [frontend/src/features/practice/pages/KanaQuizPage.jsx:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/pages/KanaQuizPage.jsx:1>) | f8a8391d5f600f4a2462ebdac96fd3e2a0125d76643c9063cce9345a60c43a9f |
| [frontend/src/features/practice/model/quizSettings.js:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/quizSettings.js:1>) | 41a29cba56f31e781be7d87a7b2cb154f13bab47f2ff08f5f8736bcbd8059f45 |
| [frontend/src/features/practice/api/studyApi.js:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/api/studyApi.js:1>) | 301a99ed5aadb6c30fefb002763e87050bab5d3893b992c18b732d7560fba96b |
| [frontend/src/features/practice/model/usePublicKana.js:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/usePublicKana.js:1>) | a9d85bcda5267cef32f1e44d97a8d7885758560c71aae4d71ce80958d562bf55 |
| [frontend/src/features/practice/pages/PublicKanaPage.jsx:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/pages/PublicKanaPage.jsx:1>) | 5748ea50bb0fc14e710e0d1fed5df1fa535c3164c19b9e6878f552f6a7830173 |
| [frontend/tests/kana-mastery.test.js:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/tests/kana-mastery.test.js:1>) | f445abe74990de864f11c40a4e296b49c5edded8f3a5e8e3d468e3a7b982e4f1 |
| [frontend/tests/quiz-navigation.test.js:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/tests/quiz-navigation.test.js:1>) | a1e02fe693ad6572607ec0ddfa1d67fd3a77b23a5abf6853fa73c65f48b055ca |
| [db/migration/Komorebi_SQLServer_Local.sql:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/db/migration/Komorebi_SQLServer_Local.sql:1>) | 27ebd69bbd45d6a7d3c39203f7d238072bcdcadf604de1e059a0caecc9ebc207 |
| [docs/reviews/bf02-frontend-first-readiness-2026-12-14.md:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/reviews/bf02-frontend-first-readiness-2026-12-14.md:1>) | e81577c420a11742f8c2ff6ae12a1794bd1076fe22a9ad4a5dedee5c46b9a77d |

Rules/specifications: [AGENTS.md:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/AGENTS.md:1>), [CLAUDE.md:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/CLAUDE.md:1>), [.specify/memory/constitution.md:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/.specify/memory/constitution.md:1>), [docs/process/workflow.md:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/process/workflow.md:1>), [docs/process/ai-tools.md:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/process/ai-tools.md:1>), [docs/frontend/architecture.md:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/frontend/architecture.md:1>), [docs/frontend/DESIGN.md:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/frontend/DESIGN.md:1>), [docs/requirements/requirement-v1.3.md:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/requirements/requirement-v1.3.md:1>), [specs/001-database/data-model.md:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/specs/001-database/data-model.md:1>), [docs/api/bf02-study.openapi.yaml:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf02-study.openapi.yaml:1>).

Hồ sơ kế thừa đã đọc:

- [C:/Users/ADMIN/Documents/ChatGPT/SWP_BL5 2/BF-02_REVISED_PLAN_2026-12-14/REVISED_ROADMAP.json:1](<C:/Users/ADMIN/Documents/ChatGPT/SWP_BL5 2/BF-02_REVISED_PLAN_2026-12-14/REVISED_ROADMAP.json:1>)
- [C:/Users/ADMIN/Documents/ChatGPT/SWP_BL5 2/BF-02_A00_REVIEW_2026-12-14/A01_SHELL_SPEC.md:1](<C:/Users/ADMIN/Documents/ChatGPT/SWP_BL5 2/BF-02_A00_REVIEW_2026-12-14/A01_SHELL_SPEC.md:1>)
- [C:/Users/ADMIN/Documents/ChatGPT/SWP_BL5 2/BF-02_A01_IMPLEMENTATION_2026-12-14/REPORT.md:1](<C:/Users/ADMIN/Documents/ChatGPT/SWP_BL5 2/BF-02_A01_IMPLEMENTATION_2026-12-14/REPORT.md:1>)
- [C:/Users/ADMIN/Documents/ChatGPT/SWP_BL5 2/BF-02_A01_IMPLEMENTATION_2026-12-14/TEST_RESULTS.json:1](<C:/Users/ADMIN/Documents/ChatGPT/SWP_BL5 2/BF-02_A01_IMPLEMENTATION_2026-12-14/TEST_RESULTS.json:1>)
- [C:/Users/ADMIN/Documents/ChatGPT/SWP_BL5 2/BF-02_A01_IMPLEMENTATION_2026-12-14/DECISIONS_D1_D9.json:1](<C:/Users/ADMIN/Documents/ChatGPT/SWP_BL5 2/BF-02_A01_IMPLEMENTATION_2026-12-14/DECISIONS_D1_D9.json:1>)

## Appendix B — Current quiz contracts nguyên bản

Các schema refs/security/header/error đã resolve trong mục9. Nội dung dưới đây là current local source, không phải proposal mới.

### docs/api/bf02-kana-quiz.openapi.yaml

[docs/api/bf02-kana-quiz.openapi.yaml:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf02-kana-quiz.openapi.yaml:1>)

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

[docs/api/bf02-vocabulary-quiz.openapi.yaml:1](<C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf02-vocabulary-quiz.openapi.yaml:1>)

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

[resolver]: <C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/quizSettings.js:9>
[adapter]: <C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/api/kanaQuizApi.js:3>
[hook-start]: <C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/useKanaQuiz.js:37>
[hook-answer]: <C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/useKanaQuiz.js:50>
[runner]: <C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/useKanaQuiz.js:18>
[question-ui]: <C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/pages/KanaQuizPage.jsx:34>
[result-ui]: <C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/pages/KanaQuizPage.jsx:64>
[error-ui]: <C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/pages/KanaQuizPage.jsx:61>
[http]: <C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/shared/api/httpClient.js:19>
[audio]: <C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/model/audio.js:9>
[audio-cue]: <C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/components/AudioCue.jsx:6>
[a03-api]: <C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/frontend/src/features/practice/api/studyApi.js:7>
[be-start]: <C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Practice/KanaQuizController.cs:25>
[be-answer]: <C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Practice/KanaQuizController.cs:82>
[be-question]: <C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Api/Practice/KanaQuizController.cs:154>
[store]: <C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/backend/src/Komorebi.Infrastructure/Practice/PostgresKanaQuizStore.cs:51>
[kana]: <C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf02-kana-quiz.openapi.yaml:1>
[kana-start]: <C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf02-kana-quiz.openapi.yaml:29>
[kana-answer]: <C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf02-kana-quiz.openapi.yaml:71>
[vocab-start]: <C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf02-vocabulary-quiz.openapi.yaml:29>
[vocab-answer]: <C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf02-vocabulary-quiz.openapi.yaml:68>
[sql]: <C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/db/migration/V001__init.sql:497>
[db-spec]: <C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/specs/001-database/data-model.md:199>
[study]: <C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/komorebi/docs/api/bf02-study.openapi.yaml:46>
