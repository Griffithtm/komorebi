# 002 · Khung backend Komorebi

**Trạng thái** Bản nháp để nhóm review.

Mục tiêu để nhóm mở một solution .NET 8 trên Visual Studio 2022 và thêm use case theo năm luồng. Tách API, Application, Domain, Infrastructure và Tests thành các project. React trong `frontend/` giữ vai trò giao diện Web.

## Tiêu chí nghiệm thu

1. Solution build và nạp đủ năm project. Domain không tham chiếu lớp bên ngoài. Application chỉ tham chiếu Domain. Infrastructure tham chiếu Application và Domain. API ghép Application với Infrastructure.
2. Host chạy cục bộ và không cần tài khoản PostgreSQL để khởi động khung. Endpoint nghiệp vụ có OpenAPI duyệt trước khi thêm.
3. Ở giai đoạn kết nối dữ liệu, Infrastructure chỉ ánh xạ 25 bảng đã chốt. SQL chạy bằng Flyway CLI, giữ nguyên các migration và cấu trúc bảng.
4. Khi khung được review, GitHub Actions chạy build và test backend.
