# BF-02 Must ngoài Tô/Viết — kết quả triển khai

Ngày 15/12/2026, giờ Việt Nam. User đã duyệt kế hoạch và các trường API mới trước khi triển khai. Phạm vi gồm FR-201/401/402/403/404/405/503/801/805. Không thay Writing, Should/Could, requirement, schema hoặc migration; không commit/push.

## Kết quả theo Must

| Must | Triển khai và bằng chứng | Giới hạn |
|---|---|---|
| FR-201 — Kana | Bảng/chi tiết/mastery hiện có; test đủ 208 audio và 142 mẫu nét tương ứng seed | Chưa nghe từng MP3 |
| FR-401 — Quiz Kana | Controller kiểm READ/LISTEN, 5/10/20 câu; target đúng; HTTP thật kiểm chấm, retry, ownership | Chưa chạy mọi tổ hợp nghe trên mọi trình duyệt |
| FR-402 — Quiz Kanji | Kiểm Kanji meaning/WORD_READING; loại nghĩa/cách đọc hợp lệ khỏi nhiễu; ghi đúng item | Positive fixtures là N5, chưa nghiệm thu nội dung N4 |
| FR-405 — Quiz từ | HTTP thật chạy cả 5 vocabulary modes ở 5/10/20 câu; thiếu dữ liệu trả 409 | Chưa nghiệm thu toàn bộ nội dung/audio từ thật |
| FR-403 — Hàng ôn | Cursor theo due_on/item_id; đọc đủ 142 mục qua 100+42; giữ script/level/item; retry giữ danh sách | Không là snapshot cố định nếu dữ liệu/ngày thay đổi |
| FR-404 — Mastery/% | Kiểm mức 0–5, early/due/fail/cap; floor(3/40*100)=7%; mỗi bảng 71 mục; hai learner độc lập | Chưa kiểm dữ liệu môi trường deploy |
| FR-503 — Ngữ pháp | PostgreSQL thật: đủ mọi đáp án mới đạt, retry không ghi thêm, mastery/filter/archived; HTTP pass tự hoàn thành bài giao grammar | Biên tập/đăng nội dung BF-04 ngoài phạm vi |
| FR-801 — Streak | Lượt sai tạo hoạt động nhưng không tăng goal; current/best sau khoảng nghỉ; mốc 0h Việt Nam | Không thay clock hệ thống hoặc load test |
| FR-805 — Dashboard | Ghép public exports; HTTP kiểm nguồn account/topics/assignments có dữ liệu; browser render populated/empty/error | Browser fixtures và HTTP→DB là hai loại bằng chứng riêng |

## Thay đổi chính

- Ba OpenAPI BF-02 lên 1.1.0. Review thêm query cursor, response next_cursor và script; cursor sai trả 400 INVALID_REVIEW_CURSOR. Quiz thêm item_id tùy chọn, phải đúng script/level/mode, được hỏi đầu tiên; count vẫn 5/10/20.
- Daily goal đếm DISTINCT mục đạt trong ngày Việt Nam, loại COMBO. Quota XP quiz có cận đầu/cuối ngày.
- Hàng ôn đọc 101 dòng để quyết định còn trang sau, trả tối đa 100. Mọi query lọc learner từ phiên. Frontend giữ ID chuỗi.
- Frontend tải tiếp/dedupe/retry; 503 giữ trang trước, 401/403 xóa dữ liệu riêng; khôi phục bfcache tải lại hàng ôn.
- Quiz retry giữ token/option; phản hồi cũ không mở khóa request mới. Đổi phạm vi bỏ target không tương thích. Grammar retry giữ UUID/body.
- Response progress/review/grammar/dashboard không hợp lệ trở thành lỗi rõ ràng, không thành kết quả đạt/mức 0/dữ liệu rỗng giả.
- Thêm workflow backend chạy PostgreSQL 16 tests, kích hoạt khi đổi backend, canonical migration hoặc API contracts. Chưa push/chạy CI remote.

## Kiểm tra đã chạy

| Kiểm tra | Kết quả |
|---|---|
| npm.cmd test | 101/101 PASS, 0 skipped |
| npm.cmd run lint | PASS — 142 tệp nguồn |
| npm.cmd run check:architecture | PASS — 124 modules |
| npm.cmd run build | PASS — bundle 550.21 kB, còn cảnh báo trên 500 kB |
| node --check tools/verify-practice-ui.js | PASS |
| dotnet test — Release, có KOMOREBI_TEST_ADMIN | 35/35 PASS, 0 skipped; gồm 26 controller/architecture và 9 PostgreSQL/HTTP cases |
| Browser fixtures | 8 PASS, 0 FAIL |
| Viewport 360px | 8 cases vẫn PASS; content width 345 ≤ viewport 360 |
| Keyboard Tab | Từ đầu trang tới được link Làm Quiz; chưa là full keyboard audit |
| Browser console errors | Không ghi nhận error khi đọc log trang fixture |
| git diff --check | PASS; chỉ có thông báo chuẩn hóa CRLF |

Store tests kiểm cùng UUID gửi đồng thời, request cạnh tranh quota XP, kết quả đầu tiên có thẩm quyền và forced mastery failure rollback attempt/XP. HTTP test khởi động ASP.NET Core thật trên cổng loopback ngẫu nhiên; hai Learner đăng ký/đăng nhập qua API; chuẩn bị một hồ sơ Teacher đã duyệt trong DB test. Teacher có quyền học; Content Manager nhận 403; Guest/logout/inactive nhận 401; thiếu request marker nhận 400. Envelope có error_code/request_id. Ticket của A không dùng được bởi B; retry không thưởng thêm.

HTTP test chạy 5 vocabulary modes × 3 counts. Grammar PUBLISHED có 2 bài tập và ví dụ; submit tự đổi bài giao NOT_STARTED thành SUBMITTED. Có kiểm nguồn account cấp N5, chủ đề và bài giao qua API owner. Không sửa source owner.

## Môi trường và cách chạy lại

Tài khoản ứng dụng local không có quyền CREATE DATABASE. Đã dùng PostgreSQL 16 tạm, chỉ bind 127.0.0.1:55432. Mỗi run tạo DB UUID có tiền tố komorebi_bf02_test_, chạy V*.sql, thêm fixture integration-only rồi tự dọn. Đã xác nhận không còn DB test và dừng cluster tạm sau kiểm tra. Không dùng SQL Server reference hoặc seed/reset database ứng dụng.

Windows sandbox không giải mã được DPAPI cho cookie sign-in; full HTTP tests được chạy ngoài sandbox sau khi hệ thống cho phép. Không xóa key, đổi security config hoặc sửa BF-01.

    dotnet test backend/Komorebi.sln --configuration Release --verbosity minimal -p:UseAppHost=false

KOMOREBI_TEST_ADMIN phải trỏ PostgreSQL localhost thử nghiệm có quyền CREATE DATABASE. Không có biến này thì 9 integration cases được đánh dấu skipped; không báo 35 PASS cho lần chạy đó. CI service đã cấu hình môi trường thử nghiệm.

    node frontend/tools/verify-practice-ui.js

Mở http://127.0.0.1:5175/__bf02_tests. Fixtures chỉ tồn tại trong trang test, không can thiệp trang ứng dụng chính. Server fixture của phiên đã dừng.

API local 5182 trả public Kana HTTP 200. Không ép dừng tiến trình đang có của user. Nếu tiến trình dùng bản cũ, cần restart backend để nạp contract mới. Build Release tránh ghi đè DLL Debug đang dùng.

## Chưa nghiệm thu

- CI remote, deploy, p95 và load/performance.
- Safari/Edge, screen reader và toàn bộ chuỗi bàn phím. Viewport 360px không đại diện thiết bị cảm ứng thật.
- Nội dung N4 đã biên tập và nghe toàn bộ audio. Fixture words/meanings/stroke_count chỉ phục vụ tests, không dùng làm production content.
- Full browser→API→DB E2E có nội dung đầy đủ: đã có HTTP→DB thật và browser fixtures riêng, không đánh đồng hai loại bằng chứng.
- Writing và các tính năng Should/Could ngoài phạm vi task.

## Self-check theo hiến pháp 1.0.0

Lớp 1: DATA-01 PASS | DATA-02 PASS | API-01 PASS (user duyệt trước code) | SEC-01 PASS (không ghi credential/connection secret) | SEC-03 PASS trong các ca ownership/auth đã nêu. Không commit/push/merge; CI remote chưa kiểm.

Lớp 2: ARCH-01 PASS trong HTTP error cases | ARCH-02 PASS (mốc ngày Việt Nam) | ARCH-03 PASS (retry/concurrency) | ARCH-06 PASS (public exports, không sửa owner API) | ARCH-08 PASS | ARCH-09 PASS trong contract đã duyệt | ARCH-10 dùng UI/tokens hiện có.

Lớp 3: ENG-04 PASS | ENG-05 tests theo BR đã nêu, workflow backend đã thêm | ENG-06 PASS | ENG-07 PASS (.NET 8). Không thêm dependency; không tuyên bố PASS các ca chưa kiểm.

Self-review đã trace caller ReviewAsync/readStudyPage/quiz settings, cursor, learner filter, SQL parameters, retry body và response guards. Không còn phát hiện cần sửa trong phạm vi đã kiểm; giới hạn nghiệm thu giữ rõ ở trên.
