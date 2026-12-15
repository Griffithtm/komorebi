# BF-05 · Giáo viên và lớp học

Nguồn nghiệp vụ là [requirement v1.3](../../docs/requirements/requirement-v1.3.md), mục BF-05 cùng BR-28 đến BR-33. Hợp đồng HTTP nằm trong [danh mục OpenAPI](../../docs/api/README.md). Dữ liệu dùng V001 và V002 của dự án.

## Các bước nghiệp vụ

| Người thực hiện | Thao tác | Kết quả |
| --- | --- | --- |
| Học viên | Nộp đơn, theo dõi hoặc rút đơn đang chờ | Admin nhận được đơn đủ điều kiện. |
| Admin | Xét đơn qua BF-01 | Người được duyệt có quyền Teacher và nhận thông báo. |
| Giáo viên | Tạo lớp và chia sẻ mã | Lớp có một chủ sở hữu. Mã có 6 ký tự và có thể đổi. |
| Học viên | Đọc thông báo sử dụng dữ liệu, nhập mã | Được vào lớp còn chỗ, nhận các bài đang mở. |
| Giáo viên | Giao bộ chữ, bộ ngữ pháp hoặc đề có hạn | Học viên có bản ghi bài làm và nhận thông báo. |
| Học viên | Luyện hoặc làm đề Thi thử | Bài đạt điều kiện chuyển đã nộp. Bài nộp sau hạn khi còn mở được gắn trễ. |
| Giáo viên | Xem kết quả, nhận xét, xuất CSV, đóng bài | Kết quả đã nộp được giữ. Lượt chưa nộp chuyển bỏ lỡ. |

## Tiêu chí nghiệm thu

- **BR-28.** Khi Admin tạm ngưng giáo viên đã duyệt, hệ thống ẩn hồ sơ, thu quyền Teacher, lưu trữ lớp, đóng bài giao, giữ kết quả cũ và ghi nhật ký cùng thông báo. Khi Admin khôi phục, tài khoản lấy lại quyền Teacher. Chủ lớp mở lại từng lớp khi cần.
- **BR-30 và BR-33.** Người ngoài lớp không xem được bảng điểm. Giáo viên chỉ quản lý lớp mình. Học viên bị xóa khỏi lớp chỉ vào lại được sau khi giáo viên bỏ chặn.
- **BR-31.** Hạn nộp chỉ chỉnh được khi bài còn mở. Bài đã đóng chặn lượt nộp mới. Đề Thi thử dùng điểm của lượt làm hợp lệ. Bộ chữ cần lượt viết đạt cho mọi mục sau lúc giao. Bộ ngữ pháp cần lượt đạt cho từng điểm đang khả dụng.
- **BR-32.** Khi giáo viên chọn sinh đề từ dữ liệu đã đăng, hệ thống tạo đúng số câu theo từng phần, giữ nguyên nhóm câu hỏi và giao cùng một đề riêng cho cả lớp. Khi nguồn câu không đủ, giáo viên thấy phần thiếu và giao dịch không tạo đề hoặc bài giao.
- **FR-806.** Giáo viên xem tổng quan lớp do mình sở hữu, số học viên, bài đang mở và lượt chưa nộp.
- **FR-711.** Giáo viên chọn Kana hoặc Kanji và số đội từ 2 đến 5. Mỗi đội có cùng số lượt. Tên đội và kết quả chỉ phục vụ buổi chiếu.

## Phụ thuộc

BF-02 chấm Nhớ viết và cập nhật bài giao trong cùng giao dịch PostgreSQL. Chỉ cho giao chữ có mẫu nét khả dụng. Lượt Tô, kết quả lưu riêng trên trình duyệt và lượt làm ngoài khoảng bài mở không được tính. FR-710 là email tùy chọn. Trạng thái gửi email và chạy nhắc hạn cần được xác định trước khi triển khai ở môi trường dùng chung.

## Mở rộng hoạt động lớp học

Người dạy cần biết ai thiếu bài, ai cần phản hồi và kết quả từng phần của lớp. Học viên cần lịch hạn và phiếu kết quả riêng. Quản trị viên cần biết phạm vi ảnh hưởng trước khi tạm ngưng. Xem [T28–T52 và tiêu chí nghiệm thu](transactions.md) cùng [hợp đồng API](../../docs/api/bf05-class-activity.openapi.yaml). Đây là phần bổ sung để nhóm xem xét, tách khỏi bản v1.3 đóng băng.
