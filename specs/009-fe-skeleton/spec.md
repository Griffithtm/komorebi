# 009 · Khung frontend Komorebi

**Trạng thái** Draft để nhóm review. Nguồn chính là [kiến trúc frontend](../../docs/frontend/architecture.md), [hệ thiết kế](../../docs/frontend/DESIGN.md) và hiến pháp (ARCH-08, ARCH-09, ARCH-10, ENG-06).

## Mục tiêu

Thành viên có thể chạy frontend trên máy, xem bố cục cho Guest, Learner, Teacher, Content Manager và Admin, rồi dùng lại cùng bộ UI khi triển khai mỗi luồng.

## Điều kiện nghiệm thu

1. Khi mở trang chủ hoặc đường dẫn xem trước của một vai trò, giao diện có nhãn vai trò, chủ đề màu tương ứng và mục điều hướng hiện tại. Đường dẫn lạ có lối về trang chủ.
2. Khi chọn hệ chữ hoặc trạng thái mẫu, giao diện hiển thị chữ Nhật tương ứng hoặc trạng thái tải, rỗng, lỗi, thiếu quyền. Hộp thoại dùng được bằng bàn phím, có Hủy và xác nhận rõ ràng.
3. Giao diện dùng CSS Modules và token Komorebi. Ở 360 px, menu có thể mở, vùng nội dung không tràn ngang. Thao tác bàn phím có viền focus nhìn thấy.
4. HTTP client tập trung base URL, cách gắn token tường minh và định dạng lỗi dùng chung. Test chạy với phản hồi kiểm thử riêng, không tạo endpoint nghiệp vụ.
5. Các lệnh lint, test, kiểm import và build chạy độc lập. Pull request có thay đổi frontend có workflow gọi đủ bốn lệnh.

## Ngoài phạm vi

Đăng nhập, kiểm quyền, màn nghiệp vụ BF-01 đến BF-05, tích hợp API thật và thay đổi schema PostgreSQL. Các luồng nghiệp vụ dùng OpenAPI đã duyệt.
