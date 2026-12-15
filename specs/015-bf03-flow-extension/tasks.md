# Tasks: 015 BF-03 mở rộng luồng

Mỗi task là **một lát dọc theo một bước của luồng** (spec mục 3): OpenAPI → backend → test → giao diện của bước đó. Làm đúng thứ tự, một task một phiên Codex. Hướng dẫn cho Codex: `codex-brief.md`.

Sau mỗi task: Codex commit trên nhánh `015-bf03-flow-extension` (không push) và in báo cáo theo mẫu ở `codex-brief.md` mục 6. Claude Code kiểm lại (review diff, chạy test) rồi mới sang task sau.

## Bước 1 · Nạp dữ liệu (S62)

- [x] T001. X01 kiểm thử tệp, X02 lịch sử các lần nhập, X03 chi tiết một lần nhập, X04 xuất CSV.
  - Backend: `DictionaryManageController.cs`, `PostgresDictionaryStore.Import.cs`; interface trong `Komorebi.Application/Dictionary/`.
  - Test: X01 CSDL không đổi sau khi gọi; X03 trả đúng các dòng của lần nhập; X04 xuất rồi `DictionaryImportFile.Parse` đọc lại đúng; 401/403 cho 3 endpoint mới.
  - Giao diện `DictionaryImportPage.jsx`: nút "Kiểm thử tệp" cạnh "Nhập tệp" (cùng biểu mẫu, cùng báo cáo, ghi rõ "Chưa ghi gì vào từ điển"); bảng "Các lần nhập" bấm một dòng để xem chi tiết; khối "Xuất CSV" chọn cấp và chủ đề.

## Bước 2 · Kiểm và sửa (S37, S38)

- [x] T002. X05 lọc chưa kiểm, X06 lọc ví dụ AI hỗ trợ, X07 tạo mục bằng tay, X08 xác nhận nhiều mục, X09 đổi cấp.
  - Backend: tham số `verified`, `example_source` trong tìm kiếm (`PostgresDictionaryStore.cs`, `IPublicDictionaryReader.cs`, `DictionaryController.cs`); `POST /manage/items`, `POST /manage/items/verify`, trường `level` trong PATCH (`DictionaryItemEdit.cs`, `PostgresDictionaryStore.Edit.cs`). X07 dùng lại luật kiểm dòng và hàm tạo mục của nhập tệp.
  - Test: X07 trùng → 409 `ITEM_EXISTS`, tạo xong có lịch sử `MANUAL`; X08 chỉ đổi mục chưa kiểm; X09 đổi cấp bỏ chủ đề khác cấp và ghi `LEVEL`, `TOPIC`.
  - Giao diện `DictionaryEditorPage.jsx`: hai ô lọc; nút "Thêm mục" mở biểu mẫu tạo; ô chọn nhiều mục + "Xác nhận nghĩa các mục đã chọn"; ô chọn cấp trong biểu mẫu sửa.
- [x] T003. X10 lọc lịch sử, X11 hoàn tác.
  - Backend: tham số `source`, `field` cho `GET /manage/items/{id}/changes`; `POST .../changes/{change_id}/revert`.
  - Test: hoàn tác đúng; `CHANGE_OUTDATED`; `REVERT_NOT_SUPPORTED` với `EXAMPLE`; hoàn tác `TOPIC` khác cấp → `TOPIC_LEVEL_MISMATCH`.
  - Giao diện: bộ lọc trên bảng lịch sử; nút "Hoàn tác" ở mỗi dòng có thể hoàn tác, hỏi xác nhận trước khi gửi.

## Bước 3 · Chia chủ đề (S39)

- [x] T004. X12 mục chưa có chủ đề, X13 gán nhiều mục, X14 gỡ mục, X15 xóa chủ đề rỗng, X16 thống kê chủ đề.
  - Backend: tham số `without_topic`; `DELETE /manage/topics/{id}/items/{item_id}`; `DELETE /manage/topics/{id}`; `GET /manage/topics/stats` (`PostgresDictionaryStore.Topics.cs`).
  - Test: gỡ ghi lịch sử `TOPIC`; xóa chủ đề còn mục → 409 `TOPIC_NOT_EMPTY`; xóa xong thứ tự còn liền 1, 2, 3.
  - Giao diện `DictionaryTopicManagePage.jsx`: khối "Mục chưa có chủ đề" có ô chọn nhiều và "Gán các mục đã chọn"; nút "Gỡ" ở bảng mục; nút "Xóa" chỉ bật khi chủ đề 0 mục, hỏi xác nhận; số kanji, từ, chưa kiểm cạnh tên chủ đề.

## Bước 4 · Tra cứu (S08 đến S10)

- [x] T005. X17 bộ thủ, X18 số nét, X19 kanji trong từ, X20 lọc theo trạng thái thuộc.
  - Backend: tham số `radical`, `stroke_count`, `mastery`; trường `kanji_parts` ở chi tiết từ.
  - Test: `mastery` khi chưa đăng nhập → 401; `NEW`, `LEARNING`, `MASTERED` đúng ngưỡng; `kanji_parts` đúng thứ tự.
  - Giao diện `PublicDictionaryPage.jsx`, `PublicDictionaryDetail.jsx`: ô bộ thủ, ô số nét; ô trạng thái thuộc chỉ hiện khi đã đăng nhập; danh sách "Kanji trong từ này" bấm mở chi tiết kanji.

## Bước 5 · Học theo chủ đề (S11)

- [x] T006. X21 mục đến hạn ôn trong chủ đề, X22 tiến độ theo cấp.
  - Backend: tham số `due`; `GET /dictionary/progress`.
  - Test: đến hạn tính theo ngày giờ Việt Nam; phần trăm làm tròn xuống; Guest → 401.
  - Giao diện trang chủ đề trong `PublicDictionaryPage.jsx`: thanh tiến độ N5, N4 ở đầu trang; nút "Chỉ mục đến hạn ôn" trong danh sách mục của chủ đề.

## Bước 6 · Báo lỗi (S57)

- [x] T007. X23 lọc theo trạng thái, X24 sửa mô tả, X25 rút báo lỗi.
  - Backend: `DictionaryReportsController.cs`, `PostgresDictionaryStore.Reports.cs`.
  - Test: chỉ người gửi; chỉ khi `OPEN`; người khác → 404; đã xử lý → 409.
  - Giao diện `DictionaryReportsPage.jsx`: ô lọc trạng thái; nút "Sửa" và "Rút" chỉ ở báo lỗi `OPEN`, "Rút" hỏi xác nhận.

## Bước 7 · Xử lý báo lỗi (S46)

- [x] T008. X26 lọc theo loại, X27 đã xử lý, X28 báo lỗi khác cùng nội dung.
  - Backend: tham số `kind`, `status`, `item_id`, `question_id`, `exam_id` cho `GET /dictionary/reports/review` (`PostgresDictionaryStore.ReportReview.cs`).
  - Test: vẫn chỉ thấy loại của vai trò; `status=ALL` lấy mọi trạng thái.
  - Giao diện `DictionaryReportReviewPage.jsx`: ô lọc loại và trạng thái; ở chi tiết báo lỗi có liên kết "Các báo lỗi khác của nội dung này".

## Bước 8 · Tổng quan biên tập (S63, màn mới)

- [x] T009. X29 số liệu tổng quan, X30 thay đổi gần đây của tôi, X31 nội dung của tôi bị gỡ.
  - Backend: `GET /manage/dashboard`, `GET /manage/changes/mine`, `GET /manage/taken-down`.
  - Test: số liệu đúng trên dữ liệu thử; 401/403.
  - Giao diện: trang mới `DictionaryDashboardPage.jsx`, thêm `dashboard` vào bảng `pages` của `DictionaryFlowPage.jsx`, thêm mục "Tổng quan" vào menu Content Manager trong `frontend/src/app/portalRoutes.js`. Mỗi thẻ là liên kết sang màn ở bước 2, 3, 7 với bộ lọc trong URL.

## Kiểm và nộp

- [x] T010. Claude Code kiểm cuối: chạy trọn luồng mục 3 trên máy, chụp ảnh vào `evidence/`, đối chiếu code với spec (cổng L2), đếm lại 50 transaction.

## Bằng chứng (điền khi làm)

| Task | Commit | Đã kiểm | Ghi chú |
|---|---|---|---|
| T001 | Commit chứa dòng này: `feat(bf03): complete dictionary import preview history and export` | Ponytail review: không có Must fix/Should fix; lint PASS (142 tệp); check:architecture PASS (124 module); npm test PASS (86/86); vite build PASS; git diff --check PASS | Đã viết 3 DatabaseFact: rollback và báo cáo tương đương; thời điểm lịch sử trả đúng thay đổi; CSV đọc lại đúng, loại GRAMMAR. Thêm kiểm metadata 401/403 và đầu vào API. Chưa chạy dotnet test, không chạy dotnet build theo yêu cầu; chưa kiểm tay giao diện. Vite cảnh báo bundle chính 573 kB. |
| T002 | Commit chứa dòng này: `feat(bf03): extend dictionary editing and bulk verification` | Ponytail review: đã sửa Must fix mất bản sửa dở khi xác nhận hàng loạt và Should fix thiếu kiểm HTTP status; lượt review lại không còn phát hiện. lint PASS (142 tệp); check:architecture PASS (124 module); npm test PASS (89/89); vite build PASS; git diff --check PASS | Đã viết 5 DatabaseFact: tạo tay/khóa nét/409 không ghi; xác nhận chỉ mục chưa kiểm và không lặp lịch sử; biên 99/100 mã; đổi cấp/chủ đề; bộ lọc kết hợp. Có test giá trị bộ lọc lạ, rỗng/quá 100 mã trả 400 và metadata 12 endpoint. Chưa chạy dotnet test, không chạy dotnet build theo yêu cầu; chưa kiểm tay giao diện. Vite cảnh báo bundle chính 578 kB. |
| T003 | Commit chứa dòng này: `feat(bf03): filter dictionary history and revert changes` | Ponytail review: đã sửa Must fix snapshot nghĩa cũ khi hai yêu cầu hoàn tác chờ khóa; review lại không còn phát hiện. lint PASS (142 tệp); check:architecture PASS (124 module); npm test PASS (91/91); vite build PASS; git diff --check PASS | 6 DatabaseFact mới: nghĩa đúng thứ tự/lịch sử MANUAL; hoàn tác đồng thời; CHANGE_OUTDATED/404; REVERT_NOT_SUPPORTED; cấp/chủ đề; lọc lịch sử. Có test 400 cho bộ lọc lạ/rỗng/lặp, metadata 13 endpoint và ẩn nút không hỗ trợ. Fixture có lịch sử dùng tên cố định, kiểm theo ID mới; chủ đề tạm dọn trong finally. Chưa chạy dotnet test, không chạy dotnet build theo yêu cầu; chưa kiểm tay giao diện và chạy lặp CSDL. Vite cảnh báo bundle chính 581 kB. |
| T004 | Commit chứa dòng này: `feat(bf03): extend topic assignment removal and statistics` | Ponytail review: đã sửa Must fix point_code fixture vượt 20 ký tự và Should fix thiếu test thao tác thứ tự đồng thời; review lại không còn phát hiện. lint PASS (142 tệp); check:architecture PASS (124 module); npm test PASS (92/92); vite build PASS; git diff --check PASS | 4 DatabaseFact mới: thống kê/chủ đề rỗng/lọc AND và loại GRAMMAR; gán nguyên tử/gỡ có lịch sử MANUAL/404/409 không ghi; xóa giữa dãy bằng hai bước; tạo/xóa đồng thời giữ thứ tự liền. Fixture nền chèn SQL và dọn finally, mục có lịch sử dùng 2 tên cố định; chủ đề thử đều dọn finally. Có test without_topic lạ/rỗng/lặp trả 400 và metadata 16 endpoint. Chưa chạy dotnet test, không chạy dotnet build theo yêu cầu; chưa kiểm tay giao diện và chạy lặp CSDL. Vite cảnh báo bundle chính 584 kB. |
| T005 | Commit chứa dòng này: `feat(bf03): filter dictionary learning and show word kanji` | Ponytail review: không có Must fix/Should fix; lỗi đóng JSX do lint/build phát hiện đã sửa và chạy lại PASS. lint PASS (142 tệp); architecture PASS (124 module); npm test PASS (93/93); vite build PASS; git diff --check PASS | 2 DatabaseFact: ngưỡng mastery 1/3/4/5, NEW, cách ly hai người, lọc AND/bộ thủ chính xác/số nét; kanji_parts bỏ trùng, thứ tự đầu, ngoài BMP, không có phần ở chi tiết kanji. Test 400 các biên/lặp/rỗng và Guest mastery 401. Fixture SQL xóa mastery và mục trong finally, tham số mới ghi rõ NpgsqlParameter. Chưa chạy dotnet test, không chạy dotnet build; chưa kiểm tay giao diện/CSDL. Bundle 585 kB. |
| T006 | Commit chứa dòng này: `feat(bf03): show due topic items and personal level progress` | Ponytail review: đã sửa Should fix test ngày chưa chứng minh truy vấn độc lập múi giờ phiên; thêm kết nối có ngày khác Việt Nam, review lại không còn phát hiện. lint PASS (142 tệp); architecture PASS (124 module); npm test PASS (94/94); vite build PASS; git diff --check PASS | 2 DatabaseFact: due hôm qua/hôm nay/ngày mai, mốc 17:00 UTC, phiên khác ngày Việt Nam, cách ly hai người và lọc AND; tiến độ đủ N5/N4, làm tròn xuống, không mastery là 0%. Unit Guest progress/due 401, due khác true 400, ID cá nhân và hợp đồng hai cấp rỗng 0%. SQL dùng nullif/coalesce cho cấp không mục; chưa thực thi ca CSDL có cấp hoàn toàn rỗng. Fixture SQL dọn mastery/mục/chủ đề trong finally, tham số mới rõ NpgsqlParameter. Chưa chạy dotnet test, không chạy dotnet build; chưa kiểm tay giao diện/CSDL. Bundle 587 kB. |
| T007 | Commit chứa dòng này: `feat(bf03): let report owners filter edit and withdraw` | Ponytail review: đã sửa Must fix mất bản nhập sửa khi gửi báo lỗi mới làm tải lại danh sách; review lại không còn phát hiện. lint PASS (142 tệp); architecture PASS (124 module); npm test PASS (95/95); vite build PASS; git diff --check PASS | 2 DatabaseFact: chủ sở hữu/OPEN/404/409 và lọc status; sửa/rút đồng thời xử lý, thông báo không lặp. Unit tạo/sửa dùng cùng luật mô tả, biên 1/1000/1001, status lạ/rỗng/lặp/ALL 400, mã sai và metadata 401/403. Fixture SQL dọn báo lỗi/thông báo/mục trong finally, params rõ NpgsqlParameter. Chưa chạy dotnet test, không chạy dotnet build; chưa kiểm tay giao diện/CSDL. Bundle 589 kB. |
| T008 | Commit chứa dòng này: `feat(bf03): filter report review by status kind and target` | Ponytail review: không có Must fix/Should fix; lỗi đóng JSX do lint/build phát hiện đã sửa và chạy lại PASS. lint PASS (142 tệp); architecture PASS (124 module); npm test PASS (96/96); vite build PASS; git diff --check PASS | 1 DatabaseFact mới: năm loại nội dung, ALL/OPEN/RESOLVED/DISMISSED, lọc trước LIMIT, phạm vi vai trò và nối controller. Unit nhiều mã/mã sai/rỗng/lặp/enum lạ 400; truyền bộ lọc không mở rộng vai trò. Frontend test liên kết đúng một mã theo năm loại, giữ chuỗi ID lớn. Fixture SQL dọn báo lỗi/mục/câu hỏi/đề trong finally, params rõ NpgsqlParameter; không tạo lịch sử hay thông báo. Giữ bản xử lý dở khi đổi filter/liên kết. Chưa chạy dotnet test, không chạy dotnet build; chưa kiểm tay giao diện/CSDL. Bundle 592 kB. |
| T009 | Commit chứa dòng này: `feat(bf03): add content manager dictionary dashboard` | Ponytail review: sửa Must fix URL mở lại mục cũ sau tìm kiếm/chọn mục khác; sửa Should fix nhãn trường bằng map tiếng Việt dùng chung; review lại không còn phát hiện. lint PASS (144 tệp); architecture PASS (126 module); npm test PASS (101/101); vite build PASS; git diff --check PASS | 3 DatabaseFact: số liệu đủ N5/N4, chỉ báo lỗi OPEN KANJI/WORD, sáu nhóm câu hỏi; lịch sử tự tạo 24 dòng của mình và dòng người khác, mốc ID mới, thứ tự thời gian/ID và giới hạn 20; thông báo cá nhân/loại/20 dòng/không đổi read_at. Fixture nền SQL dọn finally; lịch sử dùng một mục tên cố định theo yêu cầu, không xóa item_change. Metadata 19 endpoint có 401/403. 5 test frontend gồm thẻ đúng bước/bộ lọc, mở đúng ID lớn, menu/route, SSR chặn vai trò khác và regression URL. Dashboard dùng một SQL, hai danh sách mỗi khối một SQL. Chỉ sửa một dòng portalRoutes.js, không sửa file chung khác. Chưa chạy dotnet test, không chạy dotnet build; chưa kiểm tay giao diện/CSDL. Bundle 596 kB. |
| T010 | Commit chứa dòng này: `docs(bf03): record final flow evidence` | Test BF-03 với CSDL thật 201/201, chạy hai lượt, số mục không tăng. Toàn bộ backend 225/232: 7 test BF-01 (`AdminFlowTests`, `Bf01HttpSecurityTests`) lỗi `permission denied for table audit_log`, có từ trước nhánh này, không thuộc BF-03. Frontend: lint, kiến trúc, 101/101 test, vite build đều đạt. `git diff origin/main -- db/` rỗng. Đủ 31 endpoint và tham số mới trong OpenAPI và controller | Đi trọn luồng trên máy, ảnh trong `evidence/`: S63 N5 chưa kiểm 18 (01) → bấm thẻ mở S37 đã lọc, xác nhận 鳩 (02) → S63 còn 17 (03); kiểm thử tệp không ghi, lịch sử nhập (04); hoàn tác trong lịch sử, đưa 鳩 về như cũ (05); thống kê chủ đề (06); tra theo bộ thủ 子 ra 学 (07); tiến độ N5/N4, lọc đến hạn (08); báo lỗi của tôi có Sửa/Rút (09); thẻ Kanji báo lỗi mở hàng chờ đã lọc (10). Học viên gọi 3 API S63 bị 403, khách bị 401. Báo lỗi thử đã rút; cuối cùng 363 mục, 0 báo lỗi. Số liệu còn tính mục rác từ test cũ, nên tạo lại CSDL trước demo. 19 + 31 = 50 transaction trên 9 màn. |

## Escape Hatch

| Task | Lý do | File và dòng sửa tay | Bài học |
|---|---|---|---|
