# DESIGN.md — Hệ thiết kế Komorebi (tối giản)

**Phiên bản:** 1.0.0 · **Ngày:** 10/12/2026 · **Nguồn:** `docs/reference/old-frontend/DESIGN-v3.md` (bản V3 của FE cũ), lược bớt theo hướng tối giản.

Agent đọc file này trước mọi việc giao diện. Giá trị cụ thể nằm trong token (mục 8); code KHÔNG ĐƯỢC viết thẳng mã màu, cỡ chữ hay khoảng cách.

## 1. Tinh thần

Bàn học yên tĩnh: nền giấy ấm, mực xanh matcha, nhiều khoảng trắng. Mọi thứ trên màn hình phải phục vụ việc học hoặc việc làm. Cái gì chỉ để trang trí thì bỏ.

Ba câu hỏi trước khi thêm một chi tiết:

1. Bỏ nó đi, người dùng có mất thông tin hay mất thao tác không? Không thì bỏ.
2. Có thể diễn đạt bằng chữ, khoảng cách hoặc thứ bậc chữ thay vì màu, khung, bóng, hình không? Có thì dùng cách đó.
3. Chi tiết này có đã tồn tại ở `shared/ui` chưa? Có thì dùng lại, không vẽ mới.

Chữ trên giao diện viết tiếng Việt; nội dung tiếng Nhật giữ nguyên chữ Nhật. Không chép thương hiệu, hình ảnh, chữ của trang khác (kể cả hanzicozy).

## 2. Màu

Một nền, một bề mặt, một màu nhấn. Màu trạng thái chỉ dùng cho trạng thái.

| Token | Giá trị | Dùng cho |
|---|---|---|
| `--color-canvas` | #F7F6F0 | Nền ứng dụng |
| `--color-surface` | #FFFFFF | Thẻ, bảng, ô nhập |
| `--color-text` | #273B30 | Chữ chính, tiêu đề |
| `--color-text-muted` | #667268 | Chữ phụ, metadata |
| `--color-border` | #DDE2D8 | Viền cấu trúc, đường kẻ bảng |
| `--color-border-control` | #CBD4C8 | Viền ô nhập, nút phụ |
| `--color-primary` | #355E45 (theo vai trò, bảng dưới) | Nút chính, mục điều hướng đang chọn, viền focus |
| `--color-primary-soft` | #E8EEE3 (theo vai trò) | Nền mục đang chọn, nhãn cấp độ |
| `--color-success` / `-bg` | #2E583D / #E8F1E9 | Đúng, đã lưu |
| `--color-warning` / `-bg` | #80601F / #FAF0D9 | Chờ duyệt, sắp hết hạn |
| `--color-danger` | #A33E34 | Lỗi, thao tác xóa |

Màu nhấn theo vai trò (đặt bằng `data-theme` trên thẻ gốc của layout):

| Vai trò | `--color-primary` | `--color-primary-soft` |
|---|---|---|
| Guest | #4B5940 | #ECEFE5 |
| Learner | #355E45 | #E8EEE3 |
| Teacher | #285479 | #E7EFF6 |
| Content Manager | #634570 | #F1EAF4 |
| Admin | #773E52 | #F5E9ED |

Luật:

- Không gradient, không màu neon, không đen tuyệt đối (#000).
- Màu không bao giờ là tín hiệu duy nhất: lỗi có chữ, trạng thái có nhãn, đúng/sai có chữ "Đúng"/"Sai".
- Tương phản chữ thường tối thiểu 4.5:1.

## 3. Chữ

| Token | Cỡ / dòng | Dùng cho |
|---|---|---|
| `--text-page-title` | 28px / 1.3, đậm 600 | Tiêu đề trang (mỗi trang một) |
| `--text-section` | 20px / 1.4, đậm 600 | Tiêu đề khối |
| `--text-body` | 16px / 1.6 | Nội dung |
| `--text-small` | 14px / 1.5 | Nhãn, chữ phụ |
| `--text-meta` | 12px / 1.4 | Thời gian, mã |
| `--text-glyph` | 56–120px | Chữ Nhật cần học (kana, kanji) |

- Font giao diện: `Geist`, dự phòng `system-ui, sans-serif`. Chữ Nhật: `Noto Sans JP`. Mã, ID, đồng hồ: `ui-monospace`.
- Tối đa 2 độ đậm trên một màn (400 và 600).
- Furigana dùng thẻ `<ruby>`.
- Mọi đoạn chữ Nhật đặt `lang="ja"` (ví dụ `<span lang="ja">漢字</span>`). Thiếu thuộc tính này, trình duyệt có thể hiện kanji bằng nét chữ Trung Quốc (NFR-05).

## 4. Khoảng cách và bố cục

- Lưới 8px. Thang: 4, 8, 12, 16, 24, 32, 48, 64 (`--space-1` … `--space-16`).
- Desktop: thanh bên 240px, vùng nội dung tối đa 1200px, đệm 32px.
- Dưới 768px: mọi lưới thành một cột; thanh bên thành menu gọn. Hỗ trợ từ 360px.
- Bảng rộng cuộn ngang trong khung của bảng, không làm trang cuộn ngang.
- Phân nhóm bằng khoảng trắng trước, đường kẻ sau, khung thẻ cuối cùng. Không lồng thẻ trong thẻ.

## 5. Thành phần

| Thành phần | Quy tắc |
|---|---|
| Nút | Bo 10px, cao tối thiểu 44px. Ba loại: chính (nền `primary`), phụ (viền), chữ. Xóa dùng `danger` kèm hộp xác nhận. Mỗi vùng tối đa một nút chính. |
| Thẻ | Nền `surface`, viền 1px `border`, bo 12px, **không đổ bóng**. |
| Ô nhập | Nhãn luôn hiện (không dùng placeholder thay nhãn), bo 8px, chữ hướng dẫn và lỗi ngay dưới ô. |
| Bảng | Đường kẻ ngang, không kẻ dọc, không tô xen kẽ. Cột số căn phải. |
| Nhãn (badge) | Nền `primary-soft` hoặc màu trạng thái nhạt, chữ đậm 600, cỡ `--text-meta`. |
| Hộp thoại | Dùng `<dialog>` gốc: có tiêu đề, mô tả, nút Hủy và nút xác nhận ghi rõ hành động ("Xóa chủ đề", không ghi "OK"). Esc để đóng. Đây là chỗ duy nhất được đổ bóng (`--shadow-overlay`). |
| Điều hướng | Mục đang chọn: nền `primary-soft`, chữ `primary`. Mọi mục có chữ, icon chỉ đi kèm. |
| Icon | Một bộ icon nét mảnh, cỡ 16 hoặc 20px. Không dùng emoji làm icon. |
| Học tập | Chữ cần học cỡ lớn ở giữa; lưới viết là ô giấy mờ; tiến độ phiên hiện bằng số ("3/10"). Đáp án là nút chiếm hết chiều ngang, phản hồi bằng chữ. |

Mỗi màn có đủ trạng thái: **đang tải** (khung xám tĩnh hoặc chữ "Đang tải…"), **rỗng** (một câu giải thích + một hành động), **lỗi** (thông báo theo `message` của API + nút thử lại), **không có quyền** (câu giải thích + link về trang chủ).

## 6. Chuyển động

Mặc định: **không có chuyển động**.

Chỉ được phép:

- Đổi màu nền, màu viền, độ mờ khi hover, focus, active: tối đa 120ms, `ease-out`.
- Hiện hoặc ẩn hộp thoại, menu: chỉ đổi độ mờ, tối đa 120ms.
- Vòng xoay chờ khi thao tác kéo dài trên 1 giây.

Cấm:

- Hiệu ứng xuất hiện khi tải trang hoặc khi cuộn, parallax, lá bay, hạt, confetti.
- Shimmer trên khung tải, nhịp đập (pulse), rung, nảy.
- Animation kích thước hay vị trí bố cục (width, height, top, left, margin).
- Bất kỳ chuyển động lặp vô hạn nào trên màn học.

Khi người dùng bật `prefers-reduced-motion: reduce`: mọi `transition` và `animation` về 0.

## 7. Truy cập

- Mọi thao tác dùng được bằng bàn phím; viền focus 2px `primary` luôn nhìn thấy.
- Vùng bấm tối thiểu 44×44px.
- Dùng thẻ ngữ nghĩa (`header`, `nav`, `main`, `button`, `label`), mỗi trang một `h1`.
- Thông báo kết quả thao tác dùng vùng `aria-live="polite"`.
- Không nhốt người dùng trong một phiên học hay làm đề: luôn có nút thoát hoặc hộp xác nhận.
- Biểu đồ có kèm số liệu dạng chữ.

## 8. Token

File `frontend/src/styles/tokens.css` là nơi duy nhất định nghĩa giá trị. Tên token theo bảng ở mục 2–4, cộng thêm:

```css
--radius-control: 8px;   /* ô nhập */
--radius-button: 10px;
--radius-card: 12px;
--shadow-overlay: 0 12px 40px rgba(39, 59, 48, 0.16);  /* chỉ hộp thoại, menu nổi */
--duration-fast: 120ms;
```

Token cũ để đối chiếu: `docs/reference/old-frontend/tokens.css`.

## 9. Khác với bản V3 cũ

| Bản V3 | Bản này | Lý do |
|---|---|---|
| Chuyển động 160–240ms, lá bay ở trang chào | Mặc định không chuyển động; chỉ đổi màu, độ mờ ≤120ms | Tối giản, bỏ animation không cần thiết |
| Thẻ có bóng mờ, bo 20px | Thẻ chỉ viền, bo 12px | Ít lớp thị giác |
| Khung tải dạng skeleton | Khung tĩnh, không shimmer | Bỏ chuyển động trang trí |
| Minh họa SVG Nhật Bản | Không minh họa trang trí | Mọi chi tiết phải phục vụ việc học |
| Cỡ hiển thị 40px | Tiêu đề trang 28px | Bớt chênh lệch thứ bậc chữ |
