# Spec màn hình: <BF-0x> <tên luồng màn hình>

<!-- Spec nhẹ cho một luồng màn hình (SHELL). Chép vào specs/0NN-<bf>-<tên>/spec.md.
     Viết sau khi OpenAPI của luồng đã duyệt (ARCH-09). Khoảng 1–3 trang, không hơn. -->

**Phiên bản:** 0.1.0 · **Trạng thái:** Draft | Review | Approved · **Ngày:** <dd/mm/yyyy>
**Người viết:** <tên> · **Người duyệt:** <tên>
**Tính năng:** `features/<tên>` · **FR:** FR-<…> · **BR:** BR-<…> · **OpenAPI:** `docs/api/<file>.yaml`

## 1. Mục tiêu

<1–2 câu: người dùng nào làm được gì sau khi xong.>

## 2. Màn hình

| Mã | Tên | Route | Vai trò thấy | FR | Endpoint dùng |
|---|---|---|---|---|---|
| S0x | | `/…` | | FR-… | `GET /api/v1/…` |

Mỗi FR chỉ gắn màn hình thật sự thực hiện nó.

## 3. Luồng

<Mermaid flowchart ngắn hoặc danh sách bước: từ đâu vào, đi tiếp đâu, thoát ra đâu.>

## 4. Chi tiết từng màn

### S0x <tên>

- **Hiện gì:** <khối nội dung chính, theo thứ tự trên xuống>
- **Làm được gì:** <thao tác, nút chính duy nhất là gì>
- **Trạng thái:** tải: <…> · rỗng: <câu + hành động> · lỗi: <…> · không quyền: <…>
- **Kiểm nhập:** <trường, giới hạn độ dài, lỗi hiện ở đâu — khớp OpenAPI>
- **Dùng lại:** <thành phần shared/ui, tính năng khác qua index.js>

## 5. Tiêu chí nghiệm thu (EARS)

- [ ] WHEN <người dùng làm gì> THE UI SHALL <hiện gì / gọi endpoint nào>.
- [ ] IF API trả `<error_code>` THEN THE UI SHALL hiện `message` cạnh <vị trí> và giữ dữ liệu đã nhập.
- [ ] WHILE đang tải THE UI SHALL <…>.

## 6. Ngoài phạm vi

- <thứ không làm trong spec này>

## Câu hỏi mở

| # | Câu hỏi | Trả lời |
|---|---|---|
