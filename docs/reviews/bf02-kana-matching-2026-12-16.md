# Ghép cặp Kana–romaji

Thêm lựa chọn Ghép cặp Kana–romaji trong Trò chơi Kana. Dùng danh sách âm cơ bản từ API Kana hiện có, chọn Hiragana/Katakana. Mỗi lượt chọn ngẫu nhiên tối đa 6 cặp, loại chữ và cách đọc trùng để mỗi thẻ có một đáp án. Hai cột trộn độc lập; chọn cột nào trước cũng được. Cặp sai tăng lượt sai, cặp đúng khóa nút và hiển thị thông báo.

Đồng hồ bắt đầu từ lần chọn đầu, dừng khi ghép hết. Chơi lại hoặc đổi bảng xóa trạng thái lượt trước. AudioCue dùng MP3 đóng gói và có controls nghe lại, cho phép tự phát riêng sau thao tác ghép đúng; các màn khác vẫn giữ mặc định không tự phát. Nếu trình duyệt chặn tự phát hoặc không có tệp, người học có thể bấm nghe. Không tạo API mới, không ghi XP/mức thuộc/lịch sử, không sửa schema hoặc file rule/CLAUDE/README, không thêm thư viện. Dùng lại hàm trộn cho flashcard.

Kiểm tra:

- 177/177 test Node đạt; ca mới kiểm giới hạn 6, dữ liệu nhỏ/rỗng/thiếu, cách đọc và chữ trùng, không sửa catalogue đầu vào.
- 32/32 ca fixture trình duyệt đạt. Ca mới kiểm chọn ngược cột, ghép sai/đúng, khóa cặp đã ghép, audio MP3/autoplay, hoàn thành, đồng hồ chạy/dừng, chơi lại, đổi bảng, lỗi/thử lại/rỗng và không phát sinh request ghi hoặc đọc tiến độ riêng tư. Đây là fixture, không phải kiểm backend E2E hay xác nhận âm thanh đầu ra của thiết bị.
- Lint 172 tệp, architecture 153 module và production build đạt. Cảnh báo bundle >500 kB đã có trước vẫn còn.

Self-check theo hiến pháp 1.0.0: DATA-01/02 PASS (không sửa schema); API-01 PASS (API hiện có); SEC-01 PASS (không ghi bí mật); ARCH-06/08 PASS (dùng lại bộ phát, module đúng ranh giới); ARCH-10 PASS (design token, nút bàn phím, aria-pressed và thông báo status); ENG-05 PASS (test hành vi). Chỉ commit local theo yêu cầu, không push.
