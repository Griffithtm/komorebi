# Writing — kiểm phần còn lại sau v2

Yêu cầu: tiếp tục phần còn lại, giữ rules/schema/contracts, không tự mở gate, không gán test fixture thành nghiệp vụ đã nghiệm thu. Giữ thay đổi trước phiên và file SQL Server local có sẵn.

## Đã thực hiện

Mở rộng test HTTP thật trên ASP.NET Core/Npgsql/PostgreSQL fixture tách biệt, không sửa production API/store:

- RECALL đủ nét: đọc lại progress thấy10XP, passed_today1; mastery1.
- TRACE: response201, is_passed null,2XP; mastery/due_on đọc trước/sau giống nhau.
- HINT + đủ nét: response201, không đạt, used_hint true,0XP.
- Tài khoản Teacher qua register/login/cookie và teacher_application APPROVED trong DB tạm. Teacher ban đầu0XP, ghi cùng client UUID của Learner thành bản ghi riêng; Teacher10XP, Learner12XP, không lẫn.
- Teacher đổi INACTIVE: session bị từ chối401, không có dòng Writing mới.
- Learner logout204 rồi gửi lại:401, không có dòng Writing mới.
- Các kiểm trước vẫn giữ: schema/unknown fields, payload size, Guest/auth, request marker, version conflict, idempotent replay, quota, transaction và row scope.

Fixture Admin ban đầu bị ràng buộc staff_login chặn do dùng google-only account. Đã sửa đúng cách hiện có: password_hash từ account test và google_sub null, không sửa constraint. Sau sửa suite44/44 PASS,0skip. Dọn0 DB fixture, PostgreSQL test dừng. Không ghi database ứng dụng. Các tài khoản/nét fixture chỉ dùng test phần mềm, không là người thật hoặc bằng chứng quality gate.

## Browser và dữ liệu thật

Browser chạy lại frontend/tools/verify-practice-ui.js với v2: **18 passed;0 failed**. Đây là fixture UI, không gọi backend; không tự gọi là browser→API→DB đã nghiệm thu tài khoản thật.

Rà dữ liệu ứng dụng thật bằng public GET, không ghi:

| Nội dung | Kết quả |
|---|---|
| Kana BASIC/VOICED hai bảng |142 mục,142/142 writing-reference200, không có unavailable|
| Kanji catalogue N5 |200,0 items,has_more false|
| Kanji catalogue N4 |200,0 items,has_more false|
| Word catalogue N5 |200,0 items,has_more false|
| Word catalogue N4 |200,0 items,has_more false|

Artifact bf02-live-writing-reference-audit.json lưu ngoài repo, gồm các ID/ref/grader v2. Không suy catalogue rỗng thành toàn DB không có dữ liệu; kết luận đúng là API công khai ở môi trường đang chạy chưa cung cấp Kanji/Word để nghiệm thu.

Repo chỉ có seed Kana V002; demo-bf03-import.csv nằm trong docs/reference và test_schema.sql có fixture. Không dùng các nguồn demo/test để nạp vào app rồi báo đủ nội dung thật. Bộ SVG212 có thể chấm Kanji nhưng không tự tạo canonical item ID/meaning/level cho catalogue. Cần bộ nội dung chính thức và đường nạp được chủ BF-03 xác nhận; không đổi schema/contract hoặc tạo API import riêng.

## Trạng thái còn lại

| Phần | Trạng thái |
|---|---|
| Logic ghi/lưu, quyền Teacher/Learner, retry, XP/mastery |IMPLEMENTED/VERIFIED qua HTTP/DB thử riêng|
| Reference Kana thật |VERIFIED read-only142/142|
| Browser UI v2 |VERIFIED18 ca fixture; chưa browser acceptance account thật|
| Kanji thật trên catalogue hiện tại |BLOCKED: chưa có nội dung public N5/N4|
| Quality gate |BLOCKED: v2 là development qualification sau khi đã xem/điều chỉnh tiêu chí/nhãn, không giả thành independent mới. FN#203 còn ghi nhận|
| Ghi Writing/XP ở ứng dụng thật |Chưa mở; không có approved version được cấu hình bởi đợt này|

Tiếp theo cần nội dung thật có nguồn, nghiệm thu chất lượng phù hợp và phê duyệt mở ghi trước browser account acceptance. Yêu cầu tiếp tục không đồng nghĩa bỏ các điều kiện này. Không chạy vào luồng thay đổi nội dung của BF-03 hay thực hiện bước mở XP trái gate.

## Self-check

DATA-01/02 PASS; API-01 PASS; SEC-01 PASS; SEC-03 VERIFIED test HTTP ownership/Teacher/logout/INACTIVE; ARCH-01/02/03/06/08/09 PASS. Không thay rules/schema/contracts/scorer/CSV/JSON gốc trong lượt này; không commit/push. Backend44/44 PASS và browser18/18 PASS là evidence mới; frontend127/lint/build từ lượt v2 trước, không giả chạy lại ở lượt chỉ thêm backend test.

Ponytail review: What this change does: Tests now cover account separation and session rejection across the real Writing HTTP pipeline. The live reference audit found no missing Kana resources but no public Kanji content. Verdict: Ship tests and evidence with writes locked. Not checked: live account browser acceptance and fresh independent quality acceptance.
