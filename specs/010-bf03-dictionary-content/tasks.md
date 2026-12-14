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
- [ ] T004. Chủ đề (R-14 đến R-16): tạo, đổi tên, sắp thứ tự (đổi `sort_order` trong một giao dịch, tránh vướng `uq_topic_sort`), gán mục cùng cấp. ~1 giờ.
- [ ] T005. Kiểm quyền (R-17): mỗi endpoint quản lý một ca không đăng nhập (401) và một ca tài khoản Learner (403). ~30 phút.
- [ ] T011. Mức thuộc (R-02, R-03, R-04): chi tiết và danh sách chủ đề trả mức thuộc của Learner đang đăng nhập (đọc `mastery`), % thuộc chủ đề, chủ đề gợi ý; Guest không xem chi tiết từ. ~1 giờ. Cập nhật `bf03-catalog.openapi.yaml`.
- [ ] T012. Báo lỗi mọi loại nội dung (R-05, R-06): nhận báo lỗi điểm ngữ pháp, câu hỏi, đề; hàng chờ và xử lý cho Admin, có thông báo. Bỏ bắt buộc nhập nghĩa đã sửa khi chọn RESOLVED. ~1,5 giờ. Cập nhật `bf03-content-reports.openapi.yaml`.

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

## Escape Hatch

| Task | Lý do sửa tay | File:dòng | Bài học |
|---|---|---|---|
| | | | |
