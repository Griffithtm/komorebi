# Spec: <tên phần> — CORE

<!-- Dùng cho: CSDL, OpenAPI, xác thực, phân quyền, chấm điểm, máy trạng thái. Chép vào specs/00N-<tên>/spec.md. -->

**Phiên bản:** 0.1.0 · **Trạng thái:** Draft | Review | Approved · **Ngày:** <dd/mm/yyyy>
**Người viết:** <tên> · **Người duyệt:** <tên> · **Luồng:** BF-0x
**Nguồn:** requirement v1.3 mục <…>; FR-<…>; BR-<…>

## 1. Bối cảnh và mục tiêu

<2–3 câu: vì sao phần này cần có, phục vụ FR nào, ai dùng kết quả.>

## 2. Actor

| Actor | Làm gì với phần này |
|---|---|
| <Learner / Teacher / Content Manager / Admin / Guest / hệ thống> | |

## 3. Yêu cầu chức năng (EARS)

<!-- Mẫu EARS:
THE <hệ thống> SHALL <hành động>.                         (luôn đúng)
WHEN <sự kiện> THE <hệ thống> SHALL <hành động>.           (khi có sự kiện)
WHILE <trạng thái> THE <hệ thống> SHALL <hành động>.       (trong trạng thái)
IF <điều kiện lỗi> THEN THE <hệ thống> SHALL <xử lý>.     (lỗi)
WHERE <tùy chọn bật> THE <hệ thống> SHALL <hành động>.     (tùy chọn) -->

| Mã | Yêu cầu | Nguồn |
|---|---|---|
| R-01 | WHEN … THE system SHALL … | FR-… / BR-… |

## 4. Yêu cầu phi chức năng

<Hiệu năng (NFR-01), bảo mật (NFR-02), giờ (ARCH-02), idempotent (ARCH-03)… chỉ ghi phần áp cho phần này.>

## 5. Dữ liệu và trạng thái

<Bảng, trường, schema OpenAPI liên quan. Trạng thái và chuyển trạng thái lấy đúng requirement mục 6; vẽ mermaid stateDiagram nếu có.>

## 6. Lỗi

| Tình huống | HTTP | `error_code` | `message` (tiếng Việt) |
|---|---|---|---|
| | | | |

## 7. Tiêu chí nghiệm thu

<Mỗi R-xx có ít nhất một ca test. Ghi ca test sẽ nằm ở đâu.>

- [ ] R-01: <ca test>

## 8. Ngoài phạm vi

- <requirement mục 2.3, 10.4 liên quan; việc để spec khác>

## Câu hỏi mở

| # | Câu hỏi | Người trả lời | Trả lời |
|---|---|---|---|

## Lịch sử

| Phiên bản | Ngày | Thay đổi |
|---|---|---|
| 0.1.0 | | Bản nháp |
