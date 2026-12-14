# Tasks: 010 BF-03 nội dung từ điển

Spec: `spec.md` · OpenAPI: `docs/api/bf03-content-admin.openapi.yaml` · Người làm: Công Thành
Một task một phiên AI. Xong task nào đánh dấu `[x]`, ghi commit. Sửa tay thì ghi vào mục Escape Hatch.

## Đã làm trước spec này (ghi lại để truy vết)

- [x] T000. Tra cứu, chi tiết, chủ đề, báo lỗi kanji và từ (R-01; phần đã có của R-02 đến R-06): `DictionaryController`, `DictionaryReportsController`, `features/dictionary/pages/Public*`, `DictionaryReports*` — commit `ea9d5a7`, `07820b2`.

## Hợp đồng

- [x] T001. Duyệt `spec.md` và `bf03-content-admin.openapi.yaml`: tự duyệt 14/12 (bỏ bước Approve PR vì tiến độ); spec commit riêng trước mọi commit code.

## Backend (`backend/src`, test ở `backend/tests/Komorebi.Tests/Dictionary/`)

- [ ] T002. Nhập file (R-07 đến R-10): `POST /dictionary/manage/imports`. Đọc CSV/JSON, kiểm từng dòng, khớp mục đã có, bỏ trường đã sửa tay (tra `item_change` MANUAL) và nghĩa đã xác nhận, giữ N5, ghi `item_change` IMPORT, một giao dịch. Test bằng `import-sample.csv`. ~1,5 giờ.
- [ ] T003. Sửa mục và lịch sử (R-11 đến R-13): `PATCH /dictionary/manage/items/{id}`, `GET …/changes`. Ghi `item_change` MANUAL từng trường. ~1 giờ.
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
| | | | |

## Escape Hatch

| Task | Lý do sửa tay | File:dòng | Bài học |
|---|---|---|---|
| | | | |
