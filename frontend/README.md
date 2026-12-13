# Frontend Komorebi

Giao diện năm luồng theo [requirement v1.3](../docs/requirements/requirement-v1.3.md). Các màn đã nối dùng phiên đăng nhập và dữ liệu PostgreSQL. **Vai trò xem trước** đổi bộ menu để xem các màn mẫu. Mỗi API có kiểm quyền phía máy chủ.

## Chạy trên Windows

Từ thư mục `frontend`, dùng Node.js 20.19+ hoặc 22.12+.

```powershell
npm.cmd ci
npm.cmd run dev
```

Mở địa chỉ Vite in ra, thường là [http://localhost:5173](http://localhost:5173/). Chạy thêm [backend và PostgreSQL](../backend/README.md#chạy-frontend-và-backend-với-postgresql) để thử các màn đã nối API.

## Thử năm luồng

| Luồng | Bắt đầu ở đâu |
| --- | --- |
| BF-01 · Tài khoản | Khách → **Đăng ký** → **Đăng nhập** → chọn cấp đang học. Trong **Hồ sơ** có cài đặt và nút **Đăng xuất**. |
| BF-02 · Học và ôn | Khách mở **Bảng kana**. Học viên mở **Quiz**, chọn dạng đọc hoặc nghe, rồi xem kết quả ở **Tiến độ** hoặc **Ôn hôm nay**. |
| BF-03 · Từ điển | Khách → **Từ điển** → tìm một mục trong PostgreSQL và mở chi tiết. Học viên có thể gửi báo lỗi từ chi tiết mục từ. |
| BF-04 · Đề JLPT | Học viên mở **Kho đề JLPT**, chọn **Luyện đề** hoặc **Thi thử**, làm và nộp bài. Mở **Lịch sử làm đề** để xem kết quả hoặc tiếp tục lượt đang làm. |
| BF-05 · Lớp học | Học viên nộp **Đơn giáo viên**. Sau duyệt, tài khoản mở **Lớp và thành viên** để tạo lớp và lấy mã. Dùng cửa sổ riêng đăng nhập học viên khác để vào lớp. |

Để xem lại các thành phần UI cơ bản, chọn liên kết **Xem các thành phần giao diện** ở trang chủ.

## Lần theo mã

- `index.html` chứa điểm vào Vite. `src/app/portalRoutes.js` khai báo điều hướng và `src/app/router.jsx` gắn màn hình.
- `src/features/<tính năng>/` giữ bố cục trong `pages/*.jsx` hoặc `components/*.jsx`. CSS nằm trong `*.module.css`. Trạng thái, dữ liệu mẫu và hành động nằm trong `model/*.js`.
- `src/shared/` chứa UI và HTTP client dùng chung. Module `api/*.js` của từng feature ánh xạ hợp đồng và gọi HTTP client.

## Phạm vi bản xem trước

Các màn demo còn lại được liệt kê trong [phạm vi tích hợp v1.3](../docs/api/README.md). Một số mục từ dùng giọng tiếng Nhật trên thiết bị nếu chưa có tệp âm thanh. Xem [nguồn tài nguyên mẫu](src/features/practice/assets/ATTRIBUTION.md) và [bản đồ màn hình](../docs/frontend/screen-plan-v1.3.md).

```powershell
npm.cmd run lint
npm.cmd run check:architecture
npm.cmd test
npm.cmd run build
```
