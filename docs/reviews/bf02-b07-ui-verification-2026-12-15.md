# BF-02 B07 UI verification

Ngày 15/12/2026. B07 ghi evidence UI sau A03–A11 và B06. Phiên này không có browser surface hoặc thiết bị touch/pen, nên các kiểm tra runtime được giữ UNVERIFIED.

## Static evidence

| Hạng mục | Evidence |
|---|---|
| Responsive 360px | Portal, practice, dictionary, classes, exams và preview có media query dưới 768px hoặc 767px. Practice chuyển dashboard về một cột và panel dùng padding mobile. |
| Kích thước thao tác | Shared button và các control chính dùng `--control-minimum`. Practice links, choice labels, menu và sidebar controls có chiều cao tối thiểu theo token. |
| Keyboard | Layout có skip link tới `main-content`; main/detail headings dùng `tabIndex={-1}` khi cần focus sau chuyển trạng thái. Button và link dùng phần tử native. |
| Focus | CSS hiện có `:focus-visible` cho footer và các form control. Token focus được dùng trong globals/shared styles. |
| UI states | AsyncState, `aria-busy`, `aria-live`, `role=status` và `role=alert` hiện diện ở các luồng Kana, quiz, grammar, progress và audio. |
| Build checks | Test file độc lập, lint, architecture check, production build và diff check đã pass trước khi ghi báo cáo. |

## Runtime matrix

| Môi trường | Kết quả |
|---|---|
| Chrome desktop | UNVERIFIED. Không có browser surface trong phiên. |
| Edge desktop | UNVERIFIED. Không có browser surface trong phiên. |
| Safari desktop/iOS | UNVERIFIED. Không có Safari hoặc thiết bị Apple trong phiên. |
| 360px viewport | UNVERIFIED bằng browser. Static CSS evidence đã kiểm tra. |
| Keyboard Tab/Shift+Tab/Enter/Escape | UNVERIFIED bằng browser. Native controls và focus targets đã kiểm tra tĩnh. |
| Touch/pen/pointer cancel | UNVERIFIED. Không có thiết bị tương ứng. |
| Authenticated API/database | UNVERIFIED. Chưa kết nối database theo phạm vi phiên. |

B07 không sửa source, không thêm dependency, không thay đổi API hoặc database. Các mục UNVERIFIED cần được chạy lại trên browser và thiết bị thật trước khi dùng làm evidence nghiệm thu.
