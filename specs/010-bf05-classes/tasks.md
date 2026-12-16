# Công việc BF-05

- [x] T001 Đối chiếu FR-701 đến FR-711, FR-806 với hợp đồng, mã và schema hiện có.
- [x] T002 Nối quản lý tạm ngưng và khôi phục giáo viên. Kiểm quyền Admin, hồ sơ công khai, bài đã nộp, quyền Teacher và lịch sử.
- [x] T003 Nối sinh đề riêng của lớp. Kiểm số câu theo phần, nhóm câu, quyền học viên, lỗi thiếu dữ liệu và bảng điểm.
- [x] T004 Hoàn thiện lượt đấu nhóm công bằng cho Kana và Kanji.
- [x] T005 Chạy hồi quy trên PostgreSQL local với dữ liệu kiểm thử riêng.
- [x] T006 Tự nộp bộ chữ từ lượt Nhớ viết được máy chủ chấm. Kiểm tra bằng WritingPostgresTests và bước 14 trong docs/api/README.md.
- [ ] T007 Xác định cơ chế gửi email bài mới và trước hạn 24 giờ cho FR-710.

## Mở rộng cục bộ T28–T52

- [x] T008 Lập [danh mục giao dịch](transactions.md) và hợp đồng API.
- [x] T009 Nối báo cáo theo quyền và thao tác nhóm nguyên tử.
- [x] T010 Hiển thị theo vai trò và kiểm thử giao diện.
- [x] T011 Kiểm chứng API trên PostgreSQL, hồi quy và đối chiếu schema.

## Giao diện BF-05

- [x] T012 Tối ưu giao diện web BF-05 cho giáo viên, học viên, quản trị viên và khách trên máy tính.

Kiểm tra thủ công với lớp có học viên đã nộp và học viên bỏ lỡ bài.

1. Từ Tổng quan lớp và từ Giao bài, chọn cùng một bài. Cả hai đường dẫn mở đúng lớp và bài trong Bảng điểm.
2. Lọc Bỏ lỡ, mở Nhận xét, đóng bằng Escape và xuất CSV. Kết hợp tìm theo tên và lọc trạng thái. Chọn Xem tất cả để xóa cả hai bộ lọc. CSV luôn chứa toàn bộ học viên của bài giao.
3. Trong Lớp và thành viên, mở Quản lý lớp rồi xem Kết quả trong lớp. Đối chiếu mã tham gia khi sao chép.
4. Trong Tạo bài giao, chọn hai chữ kana và kiểm tra danh sách đã chọn. Chuyển sang đề tự sinh, chọn N4 và kiểm tra ba trường số câu.
5. Mở Đấu nhóm, chơi hai đội qua hai vòng, xem kết quả rồi chọn Chơi lại.
6. Với học viên, mở Phiếu bài làm. Với quản trị viên, xem đơn đã duyệt. Với khách, mở hồ sơ trong danh bạ giáo viên.
7. Ở 1366 × 768, kiểm tra thông tin lớp, báo cáo và thành viên trong cùng màn hình. Từ Bảng điểm của lớp thứ hai chưa có bài, bấm Giao bài và kiểm tra tên lớp trong form trước khi gửi.
8. Với 5 đội và Kanji, kiểm tra 10 câu, dấu hiệu đáp án đúng và đáp án đã chọn, sau đó đối chiếu đội thắng hoặc hòa với bảng điểm.
