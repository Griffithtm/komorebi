# Khôi phục bản viết khi F5

Phạm vi: Luyện viết bằng chuột chính thức, Tô/Nhớ viết. Giữ chữ đang chọn trong URL. sessionStorage lưu transcript của các nét đã nhả chuột, HINT, chế độ/lưới và request UUID theo tài khoản/chữ; Guest có namespace riêng. Nét đang kéo dở không được ghi như nét hoàn tất. Khôi phục phải khớp item và cả phiên bản mẫu/bộ chấm; kiểm kiểu, kích thước, tọa độ, thứ tự sự kiện rồi chấm lại feedback. Mẫu đổi thì bỏ qua bản cũ và thông báo lý do.

Request được lưu trước khi POST. Sau F5, không tự gửi bài; nút xác nhận lại dùng nguyên UUID/body cũ để server trả kết quả đã lưu hoặc hoàn tất lượt chưa nhận. Không lưu hay hiển thị grade/XP chính thức từ cache. Lỗi mạng cho gửi lại cùng lượt; phản hồi của component đã unmount không đổi lượt đang xem. Bắt đầu lượt mới/đổi chế độ xóa nét và request cũ. Storage lỗi có cảnh báo. Không mở rộng trang preview, API, schema hoặc dependencies; không chỉnh CLAUDE.md/README/rules.

Kiểm tra:

- 182/182 test Node đạt; ca mới kiểm cô lập tài khoản/chữ/Guest, request giữ nguyên, bản rỗng, phiên bản đổi, transcript không hợp lệ, dữ liệu hỏng và storage bị chặn.
- 35/35 ca fixture trình duyệt đạt; ca mới remount trang đang viết giữ 1/2 nét, 3 lỗi và gợi ý, Nhớ viết/lưới trống; viết tiếp, F5 lúc đang gửi, retry 503 giữ body/UUID, nhận kết quả server, không lấy thành công từ cache, reset qua F5, mẫu đổi, đổi tài khoản. Đổi chữ cập nhật URL và remount mở đúng chữ mới. Đây là fixture, không phải backend E2E; pointer được mô phỏng để kiểm React handlers.
- Lint 174 tệp, architecture 155 module và production build đạt. Cảnh báo bundle >500 kB đã có trước vẫn còn.

Self-check theo hiến pháp 1.0.0: DATA-01/02 PASS (không schema); API-01 PASS (API hiện có); SEC-01 PASS (không ghi bí mật); ARCH-03 PASS (dùng lại UUID, backend idempotency hiện có); ARCH-06/08 PASS; ENG-05 PASS (kiểm khôi phục/ghi lại/lỗi thay vì chỉ serialization). Commit local theo yêu cầu, không push.
