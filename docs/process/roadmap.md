# Kế hoạch hoàn thành — 14 và 15/12/2026

**Lập:** 14/12/2026 · **Điều phối:** Công Thành
Mục tiêu: mỗi luồng (1) có spec làm bằng chứng cho phần đã làm và phần làm thêm, (2) nối thật các FR Must còn ở dạng xem trước.

## 1. Bằng chứng SDD hội đồng sẽ hỏi

| Hội đồng hỏi | Chỉ vào đâu |
|---|---|
| Luật chung cho AI và nhóm | `.specify/memory/constitution.md`, `AGENTS.md`, `CLAUDE.md` |
| Yêu cầu | `docs/requirements/requirement-v1.3.md` |
| Thiết kế CSDL và test ràng buộc | `specs/001-database/`, `db/test_schema.sql`, CI `db` |
| Hợp đồng API | `docs/api/*.openapi.yaml` |
| Spec từng luồng | `specs/01x-bf0x-…/spec.md` (EARS, có cột Hiện trạng) |
| Chia việc cho AI | `specs/01x-bf0x-…/tasks.md` (một task một phiên) |
| Kiểm theo spec | mục Bằng chứng trong `tasks.md`, ảnh trong `evidence/` |
| Chỗ AI làm sai, người sửa tay | mục Escape Hatch trong `tasks.md` |

## 2. Mỗi người làm gì (theo mẫu `specs/010-bf03-dictionary-content/`)

1. Chép thư mục mẫu thành `specs/<số>-<bf>-<tên>/`, sửa theo luồng mình:
   - `spec.md`: bảng EARS có cột **Hiện trạng** (Xong / Còn). Phần đã làm ghi lại, phần còn lại chốt hợp đồng.
   - `tasks.md`: task đã làm đánh `[x]` kèm commit; task còn lại ≤ 1,5 giờ.
2. Endpoint mới thì thêm vào OpenAPI của luồng **trước** khi code.
3. Nhờ một người khác đọc spec (Approve trên GitHub hoặc ghi tên người duyệt vào spec).
4. Code từng task, điền mục Bằng chứng, chụp màn hình vào `evidence/`.

| Số spec | Luồng | Người | FR Must còn ở dạng xem trước (ưu tiên nối) |
|---|---|---|---|
| 010 | BF-03 | Công Thành | FR-206 nhập file, FR-207 biên tập + lịch sử, FR-210 chủ đề |
| 015 | BF-03 | Công Thành | Mở rộng luồng lên 50 transaction, thêm S63 Tổng quan biên tập (FR-807) |
| 011 | BF-01 | Cường | FR-110 quản trị tài khoản, FR-808 dashboard Admin, nhật ký |
| 012 | BF-02 | Hoàng Thành | Luyện viết và chấm nét (FR-301 đến FR-303) |
| 013 | BF-04 | Minh | FR-501, FR-502, FR-505 soạn ngữ pháp; FR-601 đến FR-603 câu hỏi và đề |
| 014 | BF-05 | Hoang | Tổng quan lớp, tạm ngưng/khôi phục giáo viên (FR-702) |

Cột cuối là ước lượng từ code ngày 14/12; chủ luồng kiểm lại với bảng FR của requirement.

## 3. Lịch

| Lúc | Việc |
|---|---|
| Tối 14/12 | Mỗi người viết xong `spec.md` + `tasks.md` + OpenAPI phần thêm. BF-03 làm xong cả code |
| Sáng 15/12 | Code các task còn lại |
| Chiều 15/12 | Ghép trên một máy có PostgreSQL, chạy cả 5 luồng; điền Bằng chứng |
| Tối 15/12 | Diễn tập: mỗi người 3 phút: spec → task → demo → test |

## 4. Trạng thái

| Spec | Người | Spec | Code | Bằng chứng |
|---|---|---|---|---|
| 010 + 015 BF-03 | Công Thành | Xong | Xong (50/50 transaction, 9 màn) | Xong (`specs/015-bf03-flow-extension/evidence/`) |
| 011 BF-01 | Cường | Chưa | | |
| 012 BF-02 | Hoàng Thành | Chưa | | |
| 013 BF-04 | Minh | Chưa | | |
| 014 BF-05 | Hoang | Chưa | | |
