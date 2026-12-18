# Đầu việc 010 · BF-04

- [x] T001. Backend: triển khai API soạn điểm ngữ pháp và phiên bản DRAFT theo OpenAPI; kiểm quyền Content Manager, validation, vòng đời và test.
- [x] T002. Backend: triển khai ngân hàng câu hỏi/nhóm, khóa sửa và nhân bản; kiểm nguồn, audio, nhóm và test.
- [x] T003. Backend: triển khai tạo/sửa/xóa/nhân bản đề SHORT; kiểm dữ liệu câu hỏi và test.
- [x] T004. Backend: triển khai publish/archive đề SHORT và kiểm BR-23; không nhận đề FULL khi Phụ lục A chưa được điền.
- [x] T005. Frontend: nối màn soạn ngữ pháp với API authoring; xử lý tải/rỗng/lỗi/không quyền và test request.
- [x] T006. Frontend: nối ngân hàng câu hỏi/nhóm với API authoring; hỗ trợ nhân bản khi nội dung bị khóa và test request.
- [x] T007. Frontend: nối màn soạn đề với API authoring; chỉ cho chọn/đăng đề SHORT trong phạm vi hiện tại và test request.
- [x] T008. Backend: mở rộng moderation cho chi tiết/gỡ/khôi phục câu và nhóm, danh sách đề bị ảnh hưởng, audit và test.
- [x] T009. Frontend: nối UI Admin cho hậu kiểm câu/nhóm; hiển thị đề bị ảnh hưởng, xác nhận thao tác và test.
- [x] T010. Kiểm tra tích hợp BF-04 với BF-02, rà hợp đồng/ranh giới import, cập nhật `docs/api/README.md` và chạy toàn bộ lệnh kiểm chứng.
- [x] T011. Mở soạn, nhân bản, đăng và lưu trữ đề FULL N5/N4 theo cấu trúc đã chốt; thêm kiểm thử kiểm quyền và cấu trúc. Kiểm thử PostgreSQL cần `KOMOREBI_TEST_ADMIN`.
- [x] T012. Kiểm tra báo lỗi đề, câu hỏi, ngữ pháp qua BF-03; nối hàng chờ từ màn hậu kiểm BF-04 và kiểm thử tích hợp PostgreSQL.

- [x] T013. Quản lý chủ đề câu hỏi theo cấp, gán và lọc khi soạn đề; giữ câu cũ chưa gán, kiểm tra và nhân bản theo chủ đề.
- [x] T014. Chọn ngẫu nhiên số câu theo chủ đề khi soạn đề, giữ nguyên nhóm và lựa chọn hiện có; kiểm thử trường hợp thiếu câu.

## Thứ tự và điều kiện

- T001–T004 là các task backend; T003 cần T002 để liên kết câu/nhóm; T004 cần T002–T003.
- T005 cần T001; T006 cần T002; T007 cần T003–T004.
- T009 cần T008.
- T010 cần các task code đã hoàn tất.
- Mỗi task là một phiên riêng theo `AGENTS.md`. Chỉ bắt đầu sau khi spec này được nhóm duyệt.
- Không có task BF-03 báo lỗi trong danh sách này; phần đó chờ hợp đồng được duyệt.
