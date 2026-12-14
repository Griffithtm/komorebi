# Tasks: 010 BF-03 nội dung từ điển

Spec: `spec.md` · OpenAPI: `docs/api/bf03-content-admin.openapi.yaml` · Người làm: Công Thành
Một task một phiên AI. Xong task nào đánh dấu `[x]`, ghi commit. Sửa tay thì ghi vào mục Escape Hatch.

## Đã làm trước spec này (ghi lại để truy vết)

- [x] T000. Tra cứu, chi tiết, chủ đề, báo lỗi kanji và từ (R-01; phần đã có của R-02 đến R-06): `DictionaryController`, `DictionaryReportsController`, `features/dictionary/pages/Public*`, `DictionaryReports*` — commit `ea9d5a7`, `07820b2`.

## Hợp đồng

- [x] T001. Duyệt `spec.md` và `bf03-content-admin.openapi.yaml`: tự duyệt 14/12 (bỏ bước Approve PR vì tiến độ); spec commit riêng trước mọi commit code.

## Backend (`backend/src`, test ở `backend/tests/Komorebi.Tests/Dictionary/`)

- [x] T002. Nhập file (R-07 đến R-10): `POST /dictionary/manage/imports`. Đọc CSV/JSON, kiểm từng dòng, khớp mục đã có, bỏ trường đã sửa tay (tra `item_change` MANUAL) và nghĩa đã xác nhận, giữ N5, ghi `item_change` IMPORT, một giao dịch. Test bằng `import-sample.csv`. ~1,5 giờ.
- [x] T003. Sửa mục và lịch sử (R-11 đến R-13): `PATCH /dictionary/manage/items/{id}`, `GET …/changes`. Ghi `item_change` MANUAL từng trường. ~1 giờ.
- [x] T004. Chủ đề (R-14 đến R-16): tạo, đổi tên, sắp thứ tự (đổi `sort_order` trong một giao dịch, tránh vướng `uq_topic_sort`), gán mục cùng cấp. ~1 giờ.
- [x] T005. Kiểm quyền (R-17): mỗi endpoint quản lý một ca không đăng nhập (401) và một ca tài khoản Learner (403). ~30 phút.
- [x] T011. Mức thuộc (R-02, R-03, R-04): chi tiết và danh sách chủ đề trả mức thuộc của Learner đang đăng nhập (đọc `mastery`), % thuộc chủ đề, chủ đề gợi ý; Guest không xem chi tiết từ. ~1 giờ. Cập nhật `bf03-catalog.openapi.yaml`.
- [x] T012. Báo lỗi mọi loại nội dung (R-05, R-06): nhận báo lỗi điểm ngữ pháp, câu hỏi, đề; hàng chờ và xử lý cho Admin, có thông báo. Bỏ bắt buộc nhập nghĩa đã sửa khi chọn RESOLVED. ~1,5 giờ. Cập nhật `bf03-content-reports.openapi.yaml`.

## Frontend (`frontend/src/features/dictionary/`)

- [ ] T006. Thêm hàm gọi API vào `api/catalogApi.js` (hoặc `api/manageApi.js`), thay dữ liệu lưu trình duyệt ở màn Nhập dữ liệu bằng API; hiện báo cáo dòng lỗi. ~45 phút.
- [ ] T007. Nối màn Biên tập mục từ và Lịch sử sửa. ~45 phút.
- [ ] T008. Nối màn Chủ đề (tạo, đổi tên, lên/xuống, gán mục). ~45 phút.
- [ ] T013. Hiện mức thuộc, % chủ đề, gợi ý ở màn chi tiết và chủ đề; nút báo lỗi ở câu hỏi, đề, ngữ pháp; hàng chờ báo lỗi cho Admin. ~1 giờ.

## Kiểm và nộp

- [ ] T009. Cổng L2: chạy prompt P4 (`docs/process/workflow.md`) so code với `spec.md`, dán kết quả vào mục Bằng chứng. `/ponytail-review` nếu có. ~15 phút.
- [ ] T010. Chạy thật trên máy: nhập `import-sample.csv` → sửa một nghĩa → xem lịch sử → tạo và sắp chủ đề → tra cứu thấy dữ liệu mới. Chụp màn hình vào `specs/010-bf03-dictionary-content/evidence/`. ~20 phút.

## Bằng chứng (điền khi làm)

| Task | Commit / PR | Test | Ghi chú |
|---|---|---|---|
| T002 | commit "feat(bf03): import dictionary items from CSV or JSON" | `DictionaryImportFileTests` 15 ca (dotnet test 19/19 đạt). Chạy thật trên PostgreSQL 14/12: nhập `import-sample.csv` → `created 4`, dòng 3 `INVALID_LEVEL`, dòng 6 `MISSING_FIELD`; nhập lại → `created 0`; không đăng nhập → 401; file .txt → 400 `INVALID_IMPORT_FILE`; 山道 N4 → N5 (R-09), 学 file ghi N4 vẫn giữ N5; Hán-Việt sửa tay và nghĩa đã xác nhận không bị ghi đè (`protected_fields 1`, R-08); `item_change` có dòng IMPORT cho từng trường (R-10) | Thêm mã lỗi dòng `TEXT_TOO_LONG` (spec 0.2.1). Ca 403 (tài khoản Learner) làm ở T005 |
| T002 review | commit "fix(bf03): reject non-kanji text and test import rules on PostgreSQL" | `/ponytail-review` commit T002: 1 phải sửa, 2 nên sửa, đã sửa cả 3. Sau sửa: 22 test, `DictionaryImportDatabaseTests` đạt 2 lần liên tiếp trên PostgreSQL (đặt `KOMOREBI_TEST_DB`), không đặt thì Skipped | (1) KANJI phải đúng một chữ Hán — trước đó `学校` hoặc `あ` ghi KANJI làm sai khóa file nét hoặc hủy cả file; (2) test CSDL cho R-08/R-09/R-10; (3) danh sách cột còn 2 nơi thay vì 3 |
| T003 | commit "feat(bf03): edit dictionary items and show change history" | 33 test đạt (2 lần trên PostgreSQL với `KOMOREBI_TEST_DB`). Chạy qua HTTP với tài khoản Content Manager: không đăng nhập → 401; sửa nghĩa, bỏ xác nhận, Hán-Việt, câu ví dụ → 200; onyomi cho WORD → 400 `INVALID_DICTIONARY_EDIT`; mã không có → 404; lịch sử 学 mới nhất trước, có MANUAL và IMPORT, tên người sửa | PATCH trả cùng dạng `ItemDetail` của trang chi tiết thay cho `ManagedItem` (hợp đồng 0.2.0). Thêm 409 `DICTIONARY_ITEM_CONFLICT` khi đổi reading trùng từ khác. Test CSDL chứng minh sửa tay rồi nhập lại file thì giữ giá trị sửa tay (R-08) |
| T003 review | commit "fix(bf03): keep example translation in edit history and test edit writes" | `/ponytail-review` commit T003: 3 nên sửa, 1 có thì tốt; sửa 1–3. Sau sửa: 34 test, test CSDL đạt 2 lần liên tiếp | (1) lịch sử câu ví dụ lưu cả nghĩa và nguồn — trước đó sửa riêng bản dịch thì giá trị trước và sau giống nhau; (2) test CSDL cho ghi nghĩa, xác nhận nghĩa, câu ví dụ; (3) spec 0.2.2 đánh dấu R-07 đến R-13 Xong. Bỏ qua: hợp đồng chưa ghi mã `INVALID_INPUT` cho thân JSON hỏng |
| T004 | commit "feat(bf03): manage dictionary topics" | 35 test đạt (2 lần trên PostgreSQL). Qua HTTP: không đăng nhập → 401; tạo 2 chủ đề N5 → 201, `sort_order` 1 và 2, tên được cắt khoảng trắng; tên rỗng, cấp N3 → 400; đổi tên → 200, mã không có → 404; thứ tự thiếu chủ đề → 409 `TOPIC_ORDER_MISMATCH`, đảo thứ tự → 200 và `GET /dictionary/topics` trả thứ tự mới; gán 学, 学校 → `item_count` 2; gán 山道 cùng một kanji N4 → 409 và không mục nào được gán | Đổi thứ tự làm hai bước (đẩy lên trên max rồi hạ về 1, 2, 3) để không vướng `uq_topic_sort`. Hợp đồng 0.2.1: thêm 503 và 404 `DICTIONARY_ITEM_NOT_FOUND` khi gán |
| T004 review | commit "test(bf03): remove topics created by the topic database test" | `/ponytail-review` commit T004: 1 nên sửa, 1 có thì tốt; sửa 1. Test chủ đề tự xóa 2 chủ đề nó tạo và trả chủ đề N4 về thứ tự 1, 2, 3…; chạy 2 lần liên tiếp, bảng `topic` không còn chủ đề test | Trước đó mỗi lần chạy thêm 2 chủ đề "Test chủ đề" lên đầu N4 trên màn Learner. Điểm 2 (test 400 cho tên, mã trùng, quá 200 mục) gộp vào T005 |
| T005 | commit "test(bf03): check access and input rules of dictionary manage endpoints" | `DictionaryManageAccessTests`: controller có cả hai luật (phiên đang hoạt động, vai trò CONTENT_MANAGER), đủ 7 endpoint, không endpoint nào `[AllowAnonymous]`; 10 ca dữ liệu sai bị chặn trước CSDL (tên rỗng, tên 101 ký tự, cấp N3, thân rỗng, thứ tự rỗng, mã trùng, mã `05`, 201 mục, mã chủ đề `abc`, mã mục `0`). 46 test (42 đạt, 4 test CSDL Skipped khi không đặt `KOMOREBI_TEST_DB`). Qua HTTP, cả 7 endpoint: không đăng nhập → 401, tài khoản Learner → 403 | Không thêm gói test HTTP: quyền kiểm bằng thuộc tính controller cộng lần chạy HTTP này. Tài khoản Learner test lưu trong `.env.test-accounts` (git bỏ qua) |
| T011 | commit "feat(bf03): show learner mastery and topic progress in the dictionary" | 47 test đạt (2 lần trên PostgreSQL). Test CSDL: Learner thuộc 1 trong 2 mục (mức 4) → chủ đề 50%, chi tiết mục đó mức 4, mục kia 0, tìm trong chủ đề trả [0, 4]; không có người học → null. Qua HTTP: Guest xem chi tiết từ 学校 → 401 `AUTHENTICATION_REQUIRED`, kanji 学 → 200 `mastery_level` null; Learner xem từ → 200 mức 0; chủ đề của Learner có `mastered_percent` 0 và `suggested_topic_id` bỏ qua chủ đề rỗng; Content Manager xem từ → 200 mức null | Mức thuộc thêm vào `Item` (dùng chung tìm kiếm, chi tiết, từ liên quan) thay vì gọi riêng `/study/items/{id}/mastery`. Xóa `PostgresPublicDictionaryReader.cs`: bản sao không dùng của phần đọc trong `PostgresDictionaryStore.cs` (Công Thành duyệt xóa 14/12). Hợp đồng catalog 1.1.0 |
| T011 review | commit "fix(bf03): test catalog access rules and offer login on word detail" | `/ponytail-review` commit T011: 2 nên sửa, sửa cả 2. `DictionaryCatalogRulesTests` gọi thẳng controller với bộ đọc giả: Guest mở WORD → 401, KANJI → 200, Learner mở WORD → 200; gợi ý bỏ chủ đề rỗng và đã 100%, Guest không có gợi ý. Cố ý tắt luật chặn Guest và đổi luật gợi ý thành `?? 0` → 2 test hỏng, trả lại → đạt. 51 test (46 đạt, 5 test CSDL Skipped khi không đặt `KOMOREBI_TEST_DB`). Frontend: `npm run lint`, `check:architecture`, `npm test` (18/18) đạt; trên trình duyệt (giả API trả 401 vì backend 5182 đang chạy bản cũ) Guest bấm 学校 thấy "Đăng nhập để xem chi tiết từ vựng" và link `/guest/account/login`, không còn nút Thử lại | Trang chi tiết dùng lại cách xử lý 401 của `DictionaryReportsPage.jsx` |
| T012 | commit "feat(bf03): accept and route reports for grammar, questions and exams" | `DictionaryReportRulesTests` (không cần CSDL): mỗi vai trò chỉ mở báo lỗi loại của mình (403 với loại kia), hàng chờ và xử lý dùng đúng loại của vai trò, nghĩa sửa chỉ khi Content Manager chọn RESOLVED, gửi phải có đúng một nội dung. Test CSDL `QuestionAndExamReportsGoToAdminOnlyAndNotifyTheReporter`: kana → không nhận; câu hỏi và đề → OPEN, câu hỏi không bị gỡ; gửi lại → đã có OPEN; chỉ hàng chờ Admin có; Content Manager xử lý → lỗi vai trò; Admin RESOLVED không cần nghĩa → có thông báo. 63/63 với `KOMOREBI_TEST_DB`. Cố ý bỏ hai luật vai trò → 4 test hỏng, trả lại → đạt. HTTP trên 5183: đề 201, gửi lại 409, hai mã 400, kana 404; hàng chờ Content Manager không có báo lỗi đề, mở và xử lý nó → 403; Content Manager RESOLVED kanji 学 không gửi nghĩa → 200, nghĩa giữ nguyên, người gửi nhận "Báo lỗi của bạn về 学 đã được xử lý." | Chưa thử HTTP với tài khoản Admin (CSDL chưa có Admin); phía Admin được test ở tầng controller và CSDL. Dữ liệu thử đã xóa |
| T012 review | commit "fix(bf03): accept reports only for visible content and make the review meaning optional" | `/ponytail-review` commit T012: 1 phải sửa, 1 nên sửa, sửa cả 2. (1) Trước đây gửi `question_id` bất kỳ là nhận lại 100 ký tự đầu của câu hỏi, kể cả câu của đề nháp. Giờ chỉ nhận đề đã công bố hoặc đề người gửi đã làm, câu chưa gỡ thuộc đề đó hoặc phiên bản ngữ pháp đã công bố, điểm ngữ pháp có phiên bản đã công bố; test CSDL thêm ca đề nháp và câu chưa dùng → không nhận, công bố đề và gắn câu → nhận. 63/63 với `KOMOREBI_TEST_DB`. (2) Form xử lý: nghĩa không còn bắt buộc, ô nghĩa và việc tải chi tiết chỉ có với kanji, từ; tiêu đề "Hàng chờ báo lỗi". `npm run lint`, `check:architecture`, `npm test` (18/18) đạt; trên trình duyệt (iframe với API giả vì backend 5182 chạy bản cũ) báo lỗi đề không có ô nghĩa và không tải mục từ số 2, báo lỗi kanji có ô nghĩa không bắt buộc, cả hai gửi `corrected_meaning_vi: null` | Chưa test nhánh "đề người gửi đã làm" (cần dữ liệu lượt làm đề) |

## Escape Hatch

| Task | Lý do sửa tay | File:dòng | Bài học |
|---|---|---|---|
| | | | |
