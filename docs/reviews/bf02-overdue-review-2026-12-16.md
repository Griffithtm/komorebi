# Ôn hôm nay: số lượng và bộ lọc hạn

Phạm vi: frontend BF-02, dùng `due_on` từ API hàng ôn hiện có. Quá hạn khi ngày hạn nhỏ hơn ngày hiện tại tại Việt Nam; đến hạn hôm nay khi hai ngày bằng nhau. Không đổi API, schema, dữ liệu, lịch ôn hay cách chấm mức thuộc. Không chỉnh CLAUDE.md, README hoặc file rule.

Hiển thị số lượng quá hạn và đến hạn hôm nay; bộ lọc hạn kết hợp loại mục. Khi API còn trang tiếp, số lượng được ghi rõ là trên các mục đã tải và có hướng dẫn tải thêm. Tải thêm cập nhật số lượng, giữ bộ lọc; lỗi tải tiếp giữ danh sách và cho thử lại. Không có kết quả lọc hiển thị trạng thái rỗng riêng, không báo nhầm đã hết mục cần ôn.

Kiểm tra:

- 175 test Node đạt, gồm test ngày Việt Nam quanh nửa đêm.
- 31/31 ca fixture trên trình duyệt đạt. Ca mới kiểm số lượng chưa đủ trang/đủ trang, lọc quá hạn/hôm nay kết hợp loại, trạng thái rỗng, giữ bộ lọc và dữ liệu khi tải lỗi/thử lại; không phát sinh request ghi.
- Local với API/database thật: 22 mục, gồm 6 quá hạn và 16 đến hạn hôm nay; chọn Quá hạn hiển thị đúng 6 mục. Chỉ đọc dữ liệu, không nộp bài.
- Lint 170 tệp, architecture 151 module, production build đạt. Còn cảnh báo kích thước bundle lớn hơn 500 kB đã có trước.

Self-check theo hiến pháp 1.0.0: DATA-01/02 PASS (không sửa schema); API-01 PASS (tái sử dụng API); SEC-01 PASS (không ghi bí mật); ARCH-02 PASS (ngày Việt Nam); ARCH-06/08 PASS (giữ ranh giới module); ENG-05 PASS (kiểm hành vi bộ lọc/phân trang). Không push hoặc merge main trong task này.
