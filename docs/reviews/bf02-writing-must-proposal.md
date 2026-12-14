# BF-02 Writing Must — đề xuất spec và API contract

Ngày: 15/12/2026. Phiên bản đề xuất: 0.1.0. Trạng thái: DRAFT — CHỜ DUYỆT.

Đây là tài liệu thảo luận, không phải OpenAPI đã duyệt. Các endpoint, DTO, mã lỗi và thông số dưới đây CHƯA tồn tại. Không được triển khai endpoint trước khi nhóm duyệt hợp đồng và đưa vào docs/api theo quy trình. Tài liệu không sửa requirement, schema, migration hoặc nghiệp vụ BF-01.

## 1. Căn cứ và phạm vi

- Requirement v1.3: FR-301, FR-302, FR-305, FR-306 Must; BR-11/12/13/14/16/17/35; NFR-02/03/06/09.
- Requirement đầu file và mục 10.3: spike 10 Kana, 10 Kanji; nếu dùng cách chấm dự phòng phải đổi requirement qua v1.x. Chưa tìm thấy kết quả spike được duyệt.
- db/migration/V001__init.sql: study_item, mastery, practice_attempt; v_learner_xp, v_learner_streak, v_due_item, v_learner_progress.
- Tái sử dụng PostgresPracticeMastery.ApplyAsync; pattern khóa Learner/chống trùng của PostgresKanaQuizStore; policy LearnerAccess, cookie và request marker đã có.
- Màn frontend: /guest/practice/writing, /learner/practice/writing, /teacher/practice/writing. Guest chỉ thử, không ghi kết quả.
- Ngoài phạm vi: CHALLENGE/FR-303, LISTEN_WRITE/FR-307, WORD_WRITE/FR-304; thống kê/huy hiệu; thay đổi chức năng giao/nộp bài BF-05. Không dùng thời gian 30 giây trong demo làm requirement.

## 2. Spec nghiệp vụ

| Mã | Tiêu chí nghiệm thu |
|---|---|
| W01 — FR-301 | Tô hiện mẫu nét mờ, nhận pointer chuột/chạm/bút, đi từng nét theo thứ tự mẫu. Chỉ hoàn tất Tô khi mọi nét đã được chấp nhận. |
| W02 — FR-302 | Nhớ viết không hiện nét chuẩn ban đầu. Người học vẫn thấy ký tự đích; không đồng nhất việc thấy chữ in với xem gợi ý nét. |
| W03 — FR-305 | Sau mỗi nét, hiện đúng/sai; nét sai không chuyển sang nét tiếp theo. Đếm mỗi lần thử sai là một lỗi, giữ tổng lỗi toàn lượt và số lỗi tại nét hiện tại. |
| W04 — BR-14 | Ba lần sai cùng nét tự hiện gợi ý; used_hint=true và RECALL không đạt. Không tự xóa bộ đếm khi thử lại nét. |
| W05 — BR-14 | Nút xem gợi ý trong RECALL ghi sự kiện HINT; mọi lần dùng gợi ý khiến lượt không đạt. |
| W06 — FR-302/306 | RECALL đạt khi đã đúng mọi nét, tổng lỗi <=2, không gợi ý. Chủ động kết thúc khi chưa đủ nét tạo lượt không đạt nếu đã có đường bút hợp lệ. Không ghi lượt rỗng. |
| W07 — FR-301/306 | TRACE có is_passed=null, không thay mastery/hạn ôn; lượt hoàn tất nhận 2 XP nếu chưa chạm giới hạn. Mẫu mờ mặc định không tính là bấm gợi ý. TRACE chưa hoàn tất không nhận lưu hoàn tất. |
| W08 — FR-306 | RECALL đạt nhận 10 XP trong giới hạn; RECALL không đạt nhận 0 XP. Tô và viết dùng chung giới hạn 3 lượt có XP/mục/ngày với quiz/ngữ pháp. |
| W09 — BR-13 | Mức 0 sai vẫn 0; đạt lần đầu lên 1. Đạt khi đến hạn lên tối đa 5, hạn 1/2/4/8/16 ngày. Đạt trước hạn giữ mức/hạn. Sai khi đang 1–5 về 1 và hạn ngày mai. |
| W10 — BR-16 | Lượt được lưu thành công tạo hoạt động cho streak theo giờ Việt Nam, kể cả TRACE và RECALL không đạt. Mục tiêu ngày chỉ tính mục có lượt đạt. |
| W11 — BR-11 | Guest dùng cùng mẫu/phản hồi nhưng không gọi API ghi và không có XP/mastery được lưu. |
| W12 — NFR-03 | Retry cùng mã lượt không ghi/cộng XP/cập nhật mastery lần hai. Hai request đồng thời không vượt giới hạn XP. |
| W13 — UI | Có tải/rỗng/lỗi/không quyền/thử lại; có thoát. Khi đổi chữ/chế độ hoặc xóa để bắt đầu lượt mới, reset toàn lượt và sinh UUID mới. Retry mạng giữ nguyên UUID/body. Không chuyển tự động sang kết quả mẫu khi API lỗi. |

Các lựa chọn W06 (kết thúc thiếu nét), TRACE hoàn tất và chống gửi trống là phần làm rõ hành vi đề xuất, cần duyệt cùng spec; không trình bày như câu chữ đã có sẵn trong requirement.

## 3. Phân chia Frontend và Backend

Frontend: đọc mẫu; nhận/chuẩn hóa tọa độ; phản hồi ngay bằng thuật toán được duyệt; hiện nét mờ/gợi ý; giữ nguyên transcript trong bộ nhớ; gửi transcript khi hoàn tất. Kết quả trước response ghi rõ là phản hồi luyện tập, không tự cộng XP thật.

Backend: đọc mẫu chuẩn của đúng item; kiểm tra request; replay mọi đường bút và HINT theo thứ tự; tính tổng lỗi, tự suy gợi ý sau ba lần sai; quyết định hoàn tất/đạt; transaction lưu lượt và áp Leitner/XP. Không nhận is_passed, used_hint, error_count, xp hoặc learner_id do client tự quyết.

Frontend và backend dùng cùng bộ dữ liệu resample và thông số; cần bộ golden test chung để tránh lệch thuật toán JS/C#. Không thêm thư viện khi chưa duyệt.

## 4. Thuật toán ứng viên để spike — CHƯA CHỐT

- Nạp KanjiVG theo stroke_svg_key; chỉ chọn path trong nhóm StrokePaths, giữ thứ tự tài nguyên; không lấy nét số thứ tự.
- Parse SVG an toàn: cấm external entity/DTD resolution, không fetch URL bất kỳ từ client; bỏ phần khai báo DTD khi xử lý tài nguyên gốc theo cách an toàn. Thiếu/không parse được mẫu thì báo unavailable, không chấm đạt.
- Resample mỗi đường theo độ dài thành 32 điểm, đưa về hệ tọa độ viewBox chuẩn [0,1] x [0,1]; không tự co/di chuyển riêng từng nét làm mất vị trí tương đối.
- So với nét kế tiếp: kiểm tra vị trí đầu/cuối, độ dài và khoảng cách trung bình điểm theo chiều vẽ. Đường quá ngắn/đảo hướng/sai thứ tự phải bị loại.
- Ngưỡng thử nghiệm: trung bình khoảng cách <=0.10 đường chéo viewBox, đầu/cuối <=0.15 đường chéo, tỷ lệ chiều dài 0.5–1.8. Đây là ứng viên đo trong spike, không phải ngưỡng nghiệm thu đã chứng minh.
- Spike 10 Kana +10 Kanji: mỗi chữ có mẫu đúng bằng chuột/chạm/bút và mẫu sai vị trí/hướng/thứ tự, thiếu nét, nét ngẫu nhiên. Báo tỷ lệ nhận đúng/từ chối sai và lỗi theo chữ/thiết bị. Đề xuất cổng thử nghiệm >=90% nhận mẫu đúng, >=95% từ chối mẫu sai, không chấp nhận thiếu nét để đạt. Người duyệt quyết định tập mẫu và ngưỡng cuối.
- Nếu ứng viên không đạt, dừng chốt implementation; đề xuất điều chỉnh thuật toán hoặc quy trình sửa requirement cho fallback. Không tự bật fallback.

## 5. API A — mẫu luyện viết

GET /api/v1/study/writing-reference?item_id=1

FR-301/302/305, BF-02. Công khai; không ghi database. Một item_id chuỗi số nguyên dương, không lặp, không nhận chữ tùy ý thay ID.

Response 200, tất cả trường bắt buộc:

```json
{
  "item_id": "1",
  "item_type": "KANA",
  "glyph": "あ",
  "reference_version": "<opaque-content-version>",
  "grader_version": "<approved-grader-version>",
  "strokes": [
    { "index": 0, "points": [[0.10, 0.20], [0.25, 0.30]] }
  ]
}
```

Ví dụ rút gọn: thực tế mỗi stroke có đúng 32 điểm resample, index 0-based liên tiếp; points gồm cặp số hữu hạn trong [0,1]. reference_version là fingerprint của mẫu chuẩn hóa + cấu hình, grader_version trỏ thuật toán/cấu hình được duyệt. Không phải cột mới trong DB; backend sinh từ tài nguyên/cấu hình.

Mapping: study_item.item_id/item_type/item_text/stroke_svg_key và bộ KanjiVG có giấy phép trên server. Backend phải được cấp đúng tài nguyên cùng version với frontend; không giả định server có thể đọc thư mục source frontend sau deploy.

Chỉ KANA nhóm BASIC/VOICED hoặc KANJI được hỗ trợ. COMBO/WORD/GRAMMAR bị từ chối; chưa có contract viết cả từ trong scope này.

200 có mẫu; 400 INVALID_WRITING_INPUT; 404 WRITING_ITEM_NOT_FOUND; 409 WRITING_ITEM_UNSUPPORTED; 503 WRITING_REFERENCE_UNAVAILABLE. Error schema chung ở mục 8.

Test: Guest đọc được; đúng ID/type; COMBO không có mẫu tiến độ riêng; chữ thiếu tài nguyên báo lỗi; SVG không được gọi tài nguyên ngoài; đúng 32 điểm/nét và thứ tự; không có thao tác ghi.

## 6. API B — chấm và lưu lượt

POST /api/v1/study/writing-attempts

FR-306, BR-12/13/14/16/17/35, BF-02. Cookie komorebi_session, LearnerAccess (Learner/Teacher hoạt động, password_ready), X-Komorebi-Request: 1. Dùng cơ chế auth sẵn có của BF-01, không sửa nghiệp vụ đó.

Request JSON: mọi trường dưới đây bắt buộc, không nhận unknown fields để tránh client tưởng rằng trường điểm tự gửi có hiệu lực.

```json
{
  "client_attempt_id": "b12a3743-02e1-49c0-a805-245217b4ac01",
  "item_id": "1",
  "activity": "RECALL",
  "reference_version": "<opaque-content-version>",
  "grader_version": "<approved-grader-version>",
  "events": [
    { "type": "STROKE", "points": [[0.10, 0.20], [0.25, 0.30]] },
    { "type": "HINT" }
  ]
}
```

activity chỉ TRACE/RECALL. STROKE chứa 2–256 điểm thô chuẩn hóa hữu hạn trong [0,1], backend resample lại; HINT không có points. Mảng giữ cả nét sai và nét đúng, không chỉ đường cuối. Backend tự xác định nét đang làm; không nhận target_stroke_index từ client. Xóa/bắt đầu lại toàn bộ là lượt mới, không lược bỏ nét sai trong cùng transcript.

Giới hạn kỹ thuật đề xuất: body <=512 KiB; 1–256 events, tối đa 128 STROKE; ít nhất một STROKE; từ chối mẫu có số nét chuẩn vượt sức chứa phiên thay vì cắt dữ liệu. Không có giới hạn thời gian nghiệp vụ cho RECALL/TRACE. UUID không rỗng; item ID là chuỗi; version phải khớp mẫu/thuật toán đang hỗ trợ. Các giới hạn này cần duyệt và đo với spike.

Response 201 khi mới lưu; 200 khi replay đã lưu:

```json
{
  "practice_attempt_id": "123",
  "client_attempt_id": "b12a3743-02e1-49c0-a805-245217b4ac01",
  "item_id": "1",
  "activity": "RECALL",
  "is_passed": false,
  "stroke_error_count": 1,
  "used_hint": true,
  "xp_awarded": 0,
  "practiced_at": "2026-12-15T02:00:05Z"
}
```

Response chỉ trả các giá trị có thể lưu/đọc ổn định từ practice_attempt; không hứa trả snapshot mastery hoặc trace replay. TRACE is_passed=null. IDs là string, error count integer >=0, used_hint boolean, xp_awarded enum 0/2/10 tùy activity/kết quả; practiced_at UTC. FE đọc tiến độ qua API có sẵn sau khi lưu.

Luồng xử lý:

1. Auth/marker và validation kiểu/dung lượng; lấy learner ID từ phiên.
2. Mở transaction và khóa user_account theo pattern hiện có.
3. Kiểm tra client_attempt_id đã lưu: cùng item/activity thì trả kết quả đã lưu, không regrade/cộng XP. Khác item/activity thì 409. Không so khớp được nguyên transcript cũ vì schema không lưu transcript/hash; cùng UUID được định nghĩa là cùng lượt, kết quả đầu tiên có thẩm quyền.
4. Với lượt mới: kiểm tra mục/mẫu/version, replay và chấm. Nét sau khi đã hoàn tất phải bị từ chối, không dùng để tạo kết quả tùy ý. HINT sau hoàn tất không được chèn vào lượt đã chấm.
5. TRACE chưa đủ nét: 400 WRITING_TRACE_INCOMPLETE, không ghi/XP. RECALL đã có đường bút nhưng thiếu nét: lưu is_passed=false. Không cho lượt rỗng tạo streak.
6. Tính XP theo số lượt xp_awarded>0 của cùng learner/item trong ngày Việt Nam, dùng cận [đầu ngày, đầu ngày kế tiếp); không chỉ đếm activity viết.
7. INSERT practice_attempt với learner_id, UUID, activity, item_id, is_passed, stroke_error_count, used_hint, xp_awarded; grammar_version_id=NULL, practiced_at do DB/server cấp.
8. Chỉ RECALL gọi PostgresPracticeMastery.ApplyAsync, TRACE bỏ qua. Commit rồi trả kết quả. Bất kỳ lỗi nào rollback cả lượt và mastery.

Status: 201/200; 400 INVALID_WRITING_INPUT hoặc WRITING_TRACE_INCOMPLETE; 401 AUTHENTICATION_REQUIRED; 403 FORBIDDEN; 404 WRITING_ITEM_NOT_FOUND; 409 WRITING_ATTEMPT_REUSED / WRITING_REFERENCE_CHANGED / WRITING_ITEM_UNSUPPORTED; 413 WRITING_PAYLOAD_TOO_LARGE; 503 WRITING_REFERENCE_UNAVAILABLE / DATABASE_UNAVAILABLE; 500 INTERNAL_ERROR theo middleware chung. Mọi mã mới đều là đề xuất chưa được duyệt.

Test: request hợp lệ/lệch kiểu/NaN/quá điểm/quá body; giả điểm/learner_id bị từ chối; đủ nét 0/2 lỗi; >2 lỗi; ba sai cùng nét; HINT; thiếu nét; TRACE; retry sau mất response; UUID xung đột; request cạnh tranh; rollback; phiên hết hạn; hai Learner riêng; giờ Việt Nam; TRACE và quiz chia sẻ quota XP.

## 7. API tiến độ tái sử dụng nguyên trạng

- GET /api/v1/study/items/{item_id}/mastery: trả mastery_level 0–5, due_on date hoặc null; đọc sau POST, không dùng response cũ để đoán mức.
- GET /api/v1/study/progress: XP, streak, daily goal, scopes.
- GET /api/v1/study/review: danh sách đến hạn.
- KANA catalogue và dictionary detail hiện có cung cấp item IDs để mở writer; mẫu nét từ API A, không dùng ID là glyph trong luồng mới.
- Không dùng kana-quiz/answer hoặc grammar/exercises/submit để ghi writing.

## 8. Error schema chung

```json
{
  "error_code": "WRITING_REFERENCE_CHANGED",
  "message": "Mẫu nét đã thay đổi. Hãy tải lại mẫu và bắt đầu lượt mới.",
  "request_id": "<request-id>"
}
```

Không trả stack trace hoặc connection string. Frontend không tự đổi lỗi thành điểm 0 hoặc lượt đạt; retry mạng giữ body/UUID, lỗi version bắt đầu lượt mới sau khi người học xác nhận.

## 9. Giới hạn giữ nguyên schema và an toàn

- Kết quả cuối/Leitner/XP/streak được schema hỗ trợ: CONTRACT GAP, có thể triển khai sau duyệt.
- Chưa có log raw strokes, version bộ chấm và thời gian bắt đầu kết thúc bền vững: không hứa phát lại/đối soát lịch sử; BLOCKED nếu yêu cầu chức năng này.
- Server replay quyết định kết quả thay vì tin client score, nhưng client có thể giả transcript hoặc bỏ sự kiện gợi ý. Đây không phải hệ thống chống gian lận cấp kỳ thi. NEED APPROVAL chấp nhận giới hạn cho luyện tập; nếu không chấp nhận phải thiết kế phiên/chấm từng nét phía server và hạ tầng trạng thái riêng trước.
- Không có thay đổi BF-01; không thêm dependency; dùng policy/HTTP client/DI/lỗi hiện có.
- Bài giao bộ chữ BF-05 chưa tự hoàn tất chỉ nhờ endpoint này. Cần owner BF-05 duyệt integration backend dựa lượt viết đạt sau assigned_at theo BR-31. Không dùng callback local để báo nộp bài thật.

## 10. Kế hoạch sau khi được duyệt

1. Ghi quyết định và tạo spec/plan/tasks, đưa contract đã duyệt vào OpenAPI; bước này cần được cho phép cụ thể, không coi tài liệu này là contract chính thức.
2. Làm spike bộ chấm, không ghi XP/mastery. Duyệt bằng chứng trước nối API ghi.
3. Triển khai reference và POST theo contract, unit/integration test trên database local hiện có; không chạy migration/schema script.
4. Thay writer demo cho TRACE/RECALL bằng API thật, giữ Guest không lưu; chặn rõ các mode ngoài phạm vi.
5. Chạy lint/architecture/build/test và E2E hai tài khoản với PostgreSQL local, keyboard/touch/pen. Chỉ đánh dấu Must xong khi tiêu chí nghiệm thu đạt.

## 11. Các điểm cần người dùng duyệt

1. Phạm vi chỉ TRACE/RECALL và hai endpoint ở mục 5/6; giữ nguyên API tiến độ/schema.
2. Thuật toán ứng viên và cổng spike ở mục 4; không tự chọn fallback.
3. Hành vi thiếu nét/Tô chưa hoàn tất và giới hạn request ở mục 2/6.
4. Chấp nhận giới hạn chống giả transcript khi không có phiên tương tác server ở mục 9.
5. Cho phép tạo OpenAPI sau khi duyệt; triển khai code chỉ theo contract đã duyệt và sau cổng spike.
