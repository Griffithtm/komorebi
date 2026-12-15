# Writing chỉ dùng chuột — kết quả 15/12/2026

Theo yêu cầu mới: bỏ hỗ trợ và nghiệm thu cảm ứng/bút. Không sửa rules (AGENTS/CLAUDE/constitution), SQL/schema hoặc API contracts; không thêm package. Thay đổi W01 có sẵn của người dùng được giữ. Các thay đổi ngoài Writing đã có từ trước được giữ nguyên.

## Phần đã triển khai

| FR | Code và hành vi hiện tại | Trạng thái nghiệm thu |
|---|---|---|
| FR-301 | MouseWritingPage: Tô nét mờ, đúng thứ tự; nhận chuột trái primary, bỏ nét hủy; chỉ kết thúc Tô khi đủ nét. Server kiểm đủ nét. | Code/test đạt; chờ gate chất lượng chuột |
| FR-302 | Nhớ viết không hiện mẫu ban đầu; chấm theo cùng mẫu 32 điểm/nét. Thiếu nét có thể kết thúc không đạt. | Code/test đạt; chờ gate chất lượng chuột |
| FR-305 | Đúng/sai từng nét, sai không chuyển nét; đếm lỗi toàn lượt/cùng nét; 3 lỗi tự hiện gợi ý; HINT thủ công khiến không đạt. | Code/test đạt; chờ gate chất lượng chuột |
| FR-306 | Replay ở server, không nhận điểm/XP từ client; transaction attempt/mastery, TRACE không tăng mastery; XP 2/10/0 và quota chung; UUID retry; refresh mức thuộc. | Code/test trên DB riêng đạt; **chưa bật ghi tại ứng dụng** |

Nguồn thật: 212 SVG KanjiVG đã có, 964 nét, chuyển thành 32 điểm/nét trong `backend/src/Komorebi.Infrastructure/Practice/writing-references.json`. Có script tái tạo `frontend/tools/writing-spike/pack.js` và thông báo nguồn/CC BY-SA 3.0 kèm backend. Backend chỉ lấy tài nguyên đóng gói theo `study_item.stroke_svg_key`; không đọc URL/XML do client gửi.

Bộ chấm JS hiện ở `frontend/src/features/practice/model/writingGrader.js`, spike re-export cùng mã; C# ở `backend/src/Komorebi.Domain/Practice/WritingGrader.cs`. Phiên bản `writing-mouse-v1-candidate`. Fixture parity 338 ca trên 10 Kana + 10 Kanji gồm Tô/Nhớ viết, 2/3 lỗi, hint, thiếu nét, đảo mọi nét và đổi mọi cặp thứ tự. Fixture này kiểm tính nhất quán code, không phải nhãn nét người thật.

Route Writing Must đọc API thật theo item ID, không dùng thư viện mock hoặc localStorage để tính tiến độ. Liên kết Kana/Kanji truyền đúng ID catalogue/dictionary. Viết cả từ và bài giao ngoài phạm vi 4 FR vẫn là preview được ghi rõ, không được đánh dấu hoàn thành.

## Kiểm thử

- `npm.cmd test --prefix frontend`: **117/117**, không skip. Có kiểm giới hạn đầu vào chuột, chuẩn hóa tọa độ, contract, response không hợp lệ, và parity production JS.
- `npm.cmd run lint --prefix frontend`: đạt 149 tệp. `check:architecture`: đạt 131 module. `build`: đạt; cảnh báo bundle >500 kB vẫn có (565.72 kB), không mở rộng sửa khung ứng dụng.
- `dotnet test backend/Komorebi.sln --configuration Release --verbosity minimal -p:UseAppHost=false` với `KOMOREBI_TEST_ADMIN` chỉ localhost: **42/42, 0 skip**. Khởi động PostgreSQL 16 tạm port 55432; mỗi fixture tạo DB riêng từ migration chuẩn và tự dọn. Sau chạy còn 0 DB tên `komorebi_bf02_test_%`, cluster tạm đã dừng.
- Các ca Writing backend: gate mặc định 503/0 attempt/0 mastery; GET chỉ đọc; TRACE null/2 XP/không mastery; RECALL 10 XP; UUID đồng thời chỉ tạo một dòng; retry giữ kết quả đầu dù phiên bản cũ/gate đóng; hai Learner tách biệt; quota đồng thời; gợi ý/lỗi/thiếu nét; unsupported/missing item. HTTP thật kiểm cookie/auth, unknown/duplicate fields, UUID và schema, malformed JSON, body >512 KiB, replay 200/201, extra event, marker và mã lỗi/envelope.
- Trình duyệt: `frontend/tools/verify-practice-ui.js` chạy **18 passed; 0 failed**. Đây là fixture giao diện có khai báo riêng, không ghi DB và không là bằng chứng nghiệp vụ đã nghiệm thu. Ca Writing kiểm bỏ touch/pen/cancel, Guest không POST, 3 lỗi tự gợi ý, 503 không thành công giả, retry nguyên UUID/body, refresh mastery sau response thật theo schema.
- Trang ứng dụng thật `http://localhost:5173/guest/practice/writing?item_id=93`, backend localhost thật: kéo chuột trái từng nét chữ ニ, chuyển 0/2 → 1/2 → 2/2, lỗi 0; chỉ bật hoàn tất khi đủ nét; Guest kết thúc nhận lời nhắc đăng nhập, không báo đã lưu. Console không error/warn. Đây là kiểm thao tác chuột qua automation, **không thay kiểm nhận dạng người thật**.
- `git diff --check`: đạt. Rules/schema/contracts không có diff. Không dùng mock API hoặc dữ liệu test để đánh dấu 4 FR đã nghiệm thu.

## Phần còn chờ và khóa ghi

Benchmark mới dùng chính mẫu 32 điểm như API: `docs/reviews/bf02-mouse-writing-benchmark-2026-12-15.json`.

- Tomoe: 28/29 calibration, 83/109 comparison; synthetic controls 322/322 đúng kỳ vọng. Đây không là tỷ lệ nhận dạng chuột đã nghiệm thu.
- JSON người dùng: 113 mẫu mouse, 20 chữ, toàn bộ calibration; nhận 17/42 mẫu theo yêu cầu natural, không nhận 71 mẫu theo yêu cầu sai. Có 7 mẫu natural không cùng số nét với tài nguyên chuẩn; các biến thể/số nét cần được xác minh. Dropdown thể hiện yêu cầu viết, không phải nhãn đúng/sai độc lập. Không tự đổi nhãn/split.
- Không cần mẫu touch/pen nữa. Cần xác minh mẫu đúng/sai trong phạm vi chuột, đánh giá và chấp thuận chất lượng/ngưỡng; ngưỡng 90%/95% trong spec vẫn chỉ là đề xuất. Chưa có kết quả đạt gate để duyệt.

`Writing:ApprovedGraderVersion` mặc định không thiết lập. Khi không khớp phiên bản trên, POST mới trả **503 WRITING_REFERENCE_UNAVAILABLE** và không ghi attempt, XP, mastery hay streak. GET reference và luyện tập phản hồi vẫn dùng được. Không chỉnh UserSecrets/appsettings/env của ứng dụng để mở khóa. Chỉ cấu hình matching version trong tiến trình test trên DB tạm để kiểm nhánh ghi; đây không là duyệt gate.

Sau khi người phụ trách chấp thuận chất lượng, mới cấu hình phiên bản đã được duyệt qua môi trường triển khai, rồi nghiệm thu Learner/Teacher end-to-end. Khi đổi mẫu, client gặp 409 WRITING_REFERENCE_CHANGED phải tải lại/bắt đầu lượt mới; khi mất response giữ nguyên request trong phiên và bấm gửi lại. Schema hiện không giữ transcript/version nên không cam kết retry xuyên lần reload hoặc khôi phục nét từ DB; UI không tự tạo lượt thay thế khi API lỗi.

## Ponytail review

What this change does: Mouse-only Writing now uses real KanjiVG references and the existing API contract. The server checks strokes and saves attempts once, with the quality gate closed by default.

Fixed during review: zero-motion long drags could reach resampling before a real stroke existed; now bounded without grading. Invalid numeric attempt IDs from the API could look valid; the response guard now requires string IDs. The benchmark now uses the same 32-point references as production.

Verdict: Ship. Keep writes locked. Quality approval and live account acceptance are still pending.

Not checked: independent human handwriting acceptance, all desktop/browser/hardware combinations, deployed HTTPS. No touch/pen acceptance is required by the new scope.

## Self-check theo hiến pháp 1.0.0

Lớp 1: DATA-01 PASS | DATA-02 PASS (không sửa SQL/schema) | API-01 PASS (chỉ GET/POST đã có; không sửa contract) | SEC-01 PASS | SEC-02 N/A deploy | SEC-03 PASS (policy/cookie, server-owned learner, tách hai Learner) | SEC-04 N/A | GIT-01 PASS (không push/merge) | GIT-02 PASS local, CI remote chưa chạy.

Lớp 2: ARCH-01/02/03 PASS (envelope, UTC/VN-day, idempotency) | ARCH-04 PASS | ARCH-05 N/A | ARCH-06 PASS (dùng lại mastery/session/HTTP/settings) | ARCH-07 PASS (nguồn/giấy phép KanjiVG/Tomoe) | ARCH-08 PASS | ARCH-09 PASS (contract đã duyệt trước code; giữ XP gate) | ARCH-10 PASS (shared UI/token).

Lớp 3: ENG-01/04/05/06/07 PASS | ENG-02/03 N/A thay đổi schema/xóa | ENG-08 N/A commit. Quyết định và thay đổi phạm vi ghi trong báo cáo BF-02 này; không sửa CLAUDE.md vì người dùng cấm sửa rules.

Chưa kiểm: gate chất lượng chuột và nghiệm thu tài khoản ở ứng dụng thật sau duyệt. Không báo cả 4 FR đã nghiệm thu hoàn toàn.
