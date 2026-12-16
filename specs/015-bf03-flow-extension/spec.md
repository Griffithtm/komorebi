# Spec màn hình: BF-03 mở rộng luồng từ điển lên khoảng 50 transaction

**Phiên bản:** 0.1.0 · **Trạng thái:** Approved · **Ngày:** 15/12/2026
**Người viết:** Công Thành · **Người duyệt:** Công Thành (chủ luồng)
**Tính năng:** `features/dictionary` · **FR:** FR-202 đến FR-208, FR-210, FR-807 · **BR:** BR-11, BR-12, BR-18, BR-19, BR-20, BR-21
**OpenAPI:** `docs/api/bf03-catalog.openapi.yaml`, `docs/api/bf03-content-admin.openapi.yaml`, `docs/api/bf03-content-reports.openapi.yaml`
**Nền:** spec `010-bf03-dictionary-content` (đã xong, đã merge vào `main`). Spec này chỉ thêm, không làm lại.

## 1. Mục tiêu

Luồng BF-03 hiện có 19 transaction trên 8 màn. Spec này thêm 31 transaction để đạt 50, **không đổi CSDL** (không thêm bảng, cột, migration) và chỉ thêm **1 màn** (Tổng quan biên tập, FR-807), tổng 9 màn.

Mọi chức năng thêm phải nằm trên một bước của luồng ở mục 3, để khi trình bày đi một mạch từ bước 1 đến bước 8.

Cách đếm (requirement v1.3 mục 5): mỗi lần đọc (kể cả lọc, tìm) tính 1; danh sách và chi tiết tính 2; mỗi thao tác ghi tính 1.

## 2. Màn hình

| Mã | Tên | Route | Vai trò | Có từ spec 010 |
|---|---|---|---|---|
| S08, S09, S10 | Tra cứu, chi tiết kanji và từ | `/<role>/dictionary/search` | Guest, Learner, Teacher | Có |
| S11 | Chủ đề học | `/<role>/dictionary/topics` | Learner, Teacher | Có |
| S57 | Báo lỗi của tôi | `/learner/dictionary/reports` | Learner | Có |
| S46 | Xử lý báo lỗi | `/content-manager/dictionary/reports`, `/admin/dictionary/reports` | Content Manager, Admin | Có |
| S62 | Nhập dữ liệu | `/content-manager/dictionary/import` | Content Manager | Có |
| S37, S38 | Biên tập mục từ và lịch sử | `/content-manager/dictionary/editor` | Content Manager | Có |
| S39 | Quản lý chủ đề | `/content-manager/dictionary/topics` | Content Manager | Có |
| S53 | Nguồn dữ liệu | `/<role>/dictionary/credits` | Mọi người | Có (trang tĩnh, không tính transaction) |
| **S63** | **Tổng quan biên tập** | `/content-manager/dictionary/dashboard` | Content Manager | **Mới** (FR-807) |

## 3. Luồng (đọc từ trên xuống khi trình bày)

```mermaid
flowchart TD
  B1[1. Nạp dữ liệu · S62] --> B2[2. Kiểm và sửa · S37/S38]
  B2 --> B3[3. Chia chủ đề · S39]
  B3 --> B4[4. Tra cứu · S08-S10]
  B4 --> B5[5. Học theo chủ đề · S11]
  B5 --> B6[6. Báo lỗi · S57]
  B6 --> B7[7. Xử lý báo lỗi · S46]
  B7 --> B2
  B8[8. Tổng quan · S63] -->|thẻ chưa kiểm| B2
  B8 -->|thẻ chưa có chủ đề| B3
  B8 -->|thẻ báo lỗi OPEN| B7
```

Tổng quan (bước 8) là điểm Content Manager bắt đầu mỗi ngày: mỗi thẻ số liệu mở thẳng màn ở bước tương ứng, đã lọc sẵn. Báo lỗi được chấp nhận ở bước 7 quay về bước 2 để sửa.

## 4. Transaction

### 4.1 Đã có (19, spec 010)

| Bước | Đọc | Ghi |
|---|---|---|
| 1 Nạp | | Nhập tệp |
| 2 Kiểm và sửa | Xem lịch sử sửa | Sửa mục; Xác nhận nghĩa |
| 3 Chia chủ đề | | Tạo chủ đề; Đổi tên; Sắp thứ tự; Gán mục |
| 4 Tra cứu | Tra cứu; Chi tiết kanji; Chi tiết từ | |
| 5 Học theo chủ đề | Danh sách chủ đề (mức thuộc, %); Mục trong chủ đề | |
| 6 Báo lỗi | Báo lỗi của tôi | Gửi báo lỗi |
| 7 Xử lý | Hàng chờ; Chi tiết báo lỗi | Chấp nhận (RESOLVED); Bác bỏ (DISMISSED) |

Đọc 9 + ghi 10 = 19.

### 4.2 Thêm (31)

Đ = đọc, G = ghi. Cột "API" là hợp đồng; tên tham số và trường phải ghi vào OpenAPI đúng như dưới (API-01).

| # | Bước · màn | Chức năng | Loại | API |
|---|---|---|---|---|
| X01 | 1 · S62 | Kiểm thử tệp: chạy đủ luật như nhập thật, trả báo cáo, **không ghi gì** | Đ | `POST /dictionary/manage/imports?dry_run=true` |
| X02 | 1 · S62 | Lịch sử các lần nhập (mới nhất trước, 20 lần) | Đ | `GET /dictionary/manage/imports` |
| X03 | 1 · S62 | Chi tiết một lần nhập: mục và trường đã đổi | Đ | `GET /dictionary/manage/imports/changes?at=<imported_at>` |
| X04 | 1 · S62 | Xuất CSV theo cấp (và chủ đề), cùng định dạng tệp nhập | Đ | `GET /dictionary/manage/exports?level=&topic_id=` |
| X05 | 2 · S37 | Lọc mục "chưa kiểm" | Đ | `GET /dictionary/items?verified=false` |
| X06 | 2 · S37 | Lọc mục có câu ví dụ "AI hỗ trợ" (ưu tiên hậu kiểm, D-08) | Đ | `GET /dictionary/items?example_source=AI_ASSISTED` |
| X07 | 2 · S37 | Tạo kanji hoặc từ bằng tay | G | `POST /dictionary/manage/items` |
| X08 | 2 · S37 | Xác nhận nghĩa nhiều mục một lần | G | `POST /dictionary/manage/items/verify` |
| X09 | 2 · S37 | Đổi cấp mục | G | `PATCH /dictionary/manage/items/{id}` thêm trường `level` |
| X10 | 2 · S38 | Lọc lịch sử theo nguồn và trường | Đ | `GET /dictionary/manage/items/{id}/changes?source=&field=` |
| X11 | 2 · S38 | Hoàn tác một thay đổi | G | `POST /dictionary/manage/items/{id}/changes/{change_id}/revert` |
| X12 | 3 · S39 | Mục chưa có chủ đề của cấp đang chọn | Đ | `GET /dictionary/items?level=&without_topic=true` |
| X13 | 3 · S39 | Gán nhiều mục một lần (chọn nhiều ô) | G | `POST /dictionary/manage/topics/{id}/items` (đã nhận mảng) |
| X14 | 3 · S39 | Gỡ mục khỏi chủ đề | G | `DELETE /dictionary/manage/topics/{id}/items/{item_id}` |
| X15 | 3 · S39 | Xóa chủ đề rỗng | G | `DELETE /dictionary/manage/topics/{id}` |
| X16 | 3 · S39 | Thống kê chủ đề: số kanji, số từ, số mục chưa kiểm | Đ | `GET /dictionary/manage/topics/stats?level=` |
| X17 | 4 · S08 | Tra theo bộ thủ | Đ | `GET /dictionary/items?radical=` |
| X18 | 4 · S08 | Lọc theo số nét | Đ | `GET /dictionary/items?stroke_count=` |
| X19 | 4 · S10 | Kanji có trong từ (mở được chi tiết từng kanji) | Đ | trường `kanji_parts` trong `GET /dictionary/items/{id}` |
| X20 | 4 · S08 | Learner lọc theo trạng thái thuộc | Đ | `GET /dictionary/items?mastery=NEW\|LEARNING\|MASTERED` |
| X21 | 5 · S11 | Mục đến hạn ôn trong chủ đề | Đ | `GET /dictionary/items?topic_id=&due=true` |
| X22 | 5 · S11 | Tiến độ theo cấp N5, N4 | Đ | `GET /dictionary/progress` |
| X23 | 6 · S57 | Lọc báo lỗi của tôi theo trạng thái | Đ | `GET /dictionary/reports?status=` |
| X24 | 6 · S57 | Sửa mô tả khi báo lỗi còn OPEN | G | `PATCH /dictionary/reports/{id}` |
| X25 | 6 · S57 | Rút báo lỗi còn OPEN | G | `DELETE /dictionary/reports/{id}` |
| X26 | 7 · S46 | Lọc hàng chờ theo loại nội dung | Đ | `GET /dictionary/reports/review?kind=` |
| X27 | 7 · S46 | Xem báo lỗi đã xử lý | Đ | `GET /dictionary/reports/review?status=RESOLVED\|DISMISSED` |
| X28 | 7 · S46 | Các báo lỗi khác của cùng nội dung | Đ | `GET /dictionary/reports/review?item_id=\|question_id=\|exam_id=&status=ALL` |
| X29 | 8 · S63 | Số liệu tổng quan | Đ | `GET /dictionary/manage/dashboard` |
| X30 | 8 · S63 | Thay đổi gần đây của tôi (20 dòng) | Đ | `GET /dictionary/manage/changes/mine` |
| X31 | 8 · S63 | Nội dung của tôi bị gỡ | Đ | `GET /dictionary/manage/taken-down` |

Đọc 23 + ghi 8 = 31. Tổng 19 + 31 = **50 transaction, 9 màn**.

## 5. Luật nghiệp vụ cho chức năng thêm

Chung:
- Không thêm bảng, cột, migration, ràng buộc. Chỉ dùng `study_item`, `item_meaning`, `item_change`, `example_sentence`, `topic`, `content_report`, `mastery` (chỉ đọc), `notification` (chỉ đọc), `question` (chỉ đọc).
- Mọi ghi vào `study_item`, `item_meaning`, `topic_id` ghi `item_change` nguồn `MANUAL`, chỉ khi giá trị thật sự đổi (giống PATCH hiện có). `item_change` chỉ thêm, không sửa, không xóa.
- Endpoint `/dictionary/manage/*` chỉ Content Manager (`[Authorize(Roles="CONTENT_MANAGER")]`), có ca test 401 và 403 như `DictionaryManageAccessTests`.
- Lọc mới trên `GET /dictionary/items` kết hợp được với lọc cũ (`q`, `kind`, `level`, `topic_id`) bằng AND.

Theo chức năng:
- **X01** Chạy đúng đường nhập hiện có trong một giao dịch rồi rollback. Báo cáo giống hệt nhập thật. Sau khi gọi, CSDL không đổi (test đếm `study_item` và `item_change` trước và sau).
- **X02, X03** Một lần nhập = các dòng `item_change` nguồn `IMPORT` cùng `changed_at` và `changed_by` (cả lần nhập chạy trong một giao dịch nên `now()` bằng nhau). X02 trả `imported_at`, tên người nhập, số mục, số trường. X03 trả từng dòng: mục, trường, giá trị cũ, mới.
- **X04** Cột và thứ tự cột đúng như dòng tiêu đề của `specs/010-bf03-dictionary-content/import-sample.csv`; nhiều nghĩa nối bằng `;`. Test: xuất rồi đọc lại bằng `DictionaryImportFile.Parse` ra đúng các dòng.
- **X07** Cùng luật kiểm dòng với nhập tệp (dùng lại, không viết lại): cấp N5/N4, độ dài, kanji cần `stroke_count`, từ cần `reading`, có ít nhất một nghĩa, chủ đề cùng cấp. Trùng mục đã có (kanji theo chữ; từ theo chữ và cách đọc) trả 409 `ITEM_EXISTS`. Khóa file nét tính như nhập tệp.
- **X08** Nhận tối đa 100 id. Chỉ mục đang chưa kiểm mới đổi và ghi lịch sử `MEANING_VI_VERIFIED`. Trả số mục đã đổi.
- **X09** Đổi cấp ghi lịch sử `LEVEL`. Nếu chủ đề hiện tại khác cấp mới thì bỏ chủ đề và ghi lịch sử `TOPIC` (BR-19, giống nhập tệp).
- **X11** Đặt trường về `old_value` của dòng lịch sử, ghi một dòng `MANUAL` mới. Trả 409 `CHANGE_OUTDATED` nếu giá trị hiện tại khác `new_value` của dòng đó (đã bị sửa tiếp). Trả 409 `REVERT_NOT_SUPPORTED` với trường `EXAMPLE`. Hoàn tác `TOPIC` vẫn phải cùng cấp, sai thì 409 `TOPIC_LEVEL_MISMATCH`.
- **X14** Mục không thuộc chủ đề đó trả 404.
- **X15** Chủ đề còn mục trả 409 `TOPIC_NOT_EMPTY`. Xóa xong, các chủ đề sau trong cùng cấp lùi thứ tự để vẫn liền 1, 2, 3 (ràng buộc `uq_topic_sort`).
- **X20, X21** Cần đăng nhập; Guest dùng tham số này trả 401. `NEW` = chưa có dòng `mastery`; `LEARNING` = mức 1–3; `MASTERED` = mức ≥ 4 (BR-18). Đến hạn = `due_on` ≤ hôm nay theo giờ Việt Nam (NFR-06).
- **X22** Mỗi cấp: tổng kanji và từ, số mục mức ≥ 4, phần trăm làm tròn xuống.
- **X19** `kanji_parts`: các kanji có trong từ mà có trong từ điển, theo thứ tự xuất hiện, mỗi phần tử `id`, `text`, `meaning_vi`, `level`.
- **X24, X25** Chỉ người gửi, chỉ khi `OPEN`. Báo lỗi của người khác trả 404; đã xử lý trả 409 dùng mã lỗi "đã xử lý" sẵn có của báo lỗi.
- **X26 đến X28** Vẫn chỉ thấy loại nội dung của vai trò mình (luật hiện có). Mặc định `status=OPEN`; `ALL` lấy mọi trạng thái.
- **X29** Trả: báo lỗi kanji, từ còn OPEN; số mục chưa kiểm theo cấp; số mục chưa có chủ đề theo cấp; số câu hỏi theo cấp và phần (`question.level_code`, `section_code`, chỉ đọc). Mỗi thẻ trên màn là liên kết sang màn ở bước tương ứng với bộ lọc sẵn.
- **X31** Đọc `notification` của chính mình có `event_type = 'CONTENT_TAKEN_DOWN'`, mới nhất trước, 20 dòng. Không đánh dấu đã đọc (việc đó thuộc BF-01).

## 6. Giao diện

- Dùng lại `shared/ui` (`AsyncState`, `Button`, `Table`, `TextField`, `Select`), `ErrorState`, `useCatalogRequest`, `sendManage` trong `api/catalogApi.js`, lớp CSS sẵn có trong `Dictionary.module.css`. Không thêm thư viện.
- Mỗi chức năng mới có trạng thái tải, rỗng, lỗi; thao tác ghi khóa nút khi đang lưu và giữ dữ liệu đang nhập khi lỗi.
- Bộ lọc lưu vào query string của URL để thẻ ở S63 mở thẳng màn đã lọc.
- S63 thêm vào menu Content Manager nhóm "Biên tập", mục đầu tiên, tên "Tổng quan" (một dòng trong `frontend/src/app/portalRoutes.js`).
- Chữ trên giao diện tiếng Việt, giờ hiện theo `Asia/Ho_Chi_Minh`.

## 7. Tiêu chí nghiệm thu

- [x] Mỗi X01–X31 có test backend (luật ở mục 5) hoặc bước kiểm tay ghi trong `tasks.md` mục Bằng chứng.
- [x] Mỗi endpoint hoặc tham số mới có trong OpenAPI trước khi code (API-01).
- [x] `git diff origin/main -- db/` rỗng: CSDL không đổi.
- [x] Endpoint `/dictionary/manage/*` mới có ca 401 và 403.
- [x] Đi được trọn mục 3 trên máy: S63 → bấm thẻ "chưa kiểm" → S37 đã lọc → xác nhận hàng loạt → số trên S63 giảm.
- [x] Toàn bộ test cũ vẫn xanh (trừ 7 test BF-01 lỗi quyền `audit_log` có từ trước, không thuộc BF-03).

## 8. Ngoài phạm vi

- FR-209 mẹo nhớ (thiếu cột), FR-903 tài nguyên tham khảo (thiếu bảng): cần đổi CSDL.
- Góp ý OPEN trên S63 (góp ý chung thuộc BF-01).
- Xóa kanji hoặc từ: `item_change` không cho xóa lịch sử nên không xóa được mục đã có lịch sử.
- Đánh dấu thông báo đã đọc (BF-01).

## Câu hỏi mở

| # | Câu hỏi | Trả lời |
|---|---|---|
| 1 | X20, X21 cho Teacher dùng không? | Có, Teacher cũng có `mastery` như Learner nếu từng học; không có thì mọi mục là `NEW` |
