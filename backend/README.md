# Backend Komorebi

Mở `Komorebi.sln` bằng **Visual Studio 2022**. Chọn `Komorebi.Api` làm **Startup Project**, bấm **Ctrl+Shift+B** để build hoặc **F5** để chạy host. Target framework đặt tập trung ở `Directory.Build.props` và dùng `net8.0`.

## Các project

| Project | Trách nhiệm |
| --- | --- |
| `Komorebi.Api` | Khởi động ASP.NET Core, nhận HTTP request, ghép các lớp qua DI. Controller và DTO được thêm theo OpenAPI đã duyệt. |
| `Komorebi.Application` | Điều phối use case theo BF-01 đến BF-05 và khai báo các giao diện mà lớp hạ tầng sẽ cài đặt. |
| `Komorebi.Domain` | Kiểu và quy tắc nghiệp vụ thuần C#, độc lập với web và PostgreSQL. |
| `Komorebi.Infrastructure` | Truy vấn dữ liệu qua EF Core và Npgsql. Ánh xạ theo schema PostgreSQL hiện có. |
| `Komorebi.Tests` | Kiểm tra ranh giới project bằng xUnit. Mở **Test → Test Explorer** để chạy. |
| `../frontend/` | Phần Web của Komorebi, viết React + Vite và mở bằng VS Code. |

```text
API -> Application -> Domain
API -> Infrastructure -> Application, Domain
Tests -> API
```

Danh sách OpenAPI và phạm vi từng luồng nằm trong [tài liệu tích hợp v1.3](../docs/api/README.md). FE gọi API qua proxy Vite ở môi trường phát triển.

## Chạy frontend và backend với PostgreSQL

1. Dùng PostgreSQL 16 đã chạy hai migration gốc trong `../db/migration/`. Với database mới, chạy các file đó bằng Flyway CLI, sau đó quản trị viên chạy `db/roles.sql` và đặt mật khẩu cho role `jlpt_app` trên database của môi trường đó.
2. Cấu hình chuỗi kết nối `ConnectionStrings__Komorebi` trong môi trường của backend hoặc dùng **Manage User Secrets** tại project `Komorebi.Api`. Khóa tương ứng trong User Secrets là `ConnectionStrings:Komorebi`.
3. Bấm **F5** với profile `Komorebi.Api` hoặc chạy từ thư mục gốc của repo:

```powershell
dotnet run --project backend/src/Komorebi.Api --launch-profile Komorebi.Api
```

API phát triển lắng nghe trên `http://localhost:5182`. Kiểm tra nhanh PostgreSQL bằng endpoint công khai:

```powershell
curl.exe "http://localhost:5182/api/v1/kana?script=HIRAGANA&group=BASIC"
```

4. Trong terminal khác, chạy `npm.cmd run dev` trong `frontend/`. Nếu backend chạy cổng khác, đặt `KOMOREBI_API_PROXY_TARGET` trước khi chạy Vite. Giữ request trình duyệt cùng origin với frontend để phiên cookie hoạt động. Khi triển khai, cấu hình reverse proxy HTTPS chuyển `/api/v1` tới backend.

Đăng ký một Learner trong UI để đi qua bước chọn cấp và xem tiến độ. Kho đề, ngữ pháp và từ điển cần nội dung tương ứng trong PostgreSQL. Migration chính thức gieo dữ liệu Kana.

## Gửi OTP qua SMTP

Đặt `PasswordReset__SmtpHost`, `PasswordReset__SmtpPort` (mặc định 587), `PasswordReset__From` và `PasswordReset__Pepper` trong môi trường của API hoặc sử dụng User Secrets với dấu phân cách `:`. Pepper cần ít nhất 32 byte và phải giữ ổn định giữa các lần khởi động. Nếu relay yêu cầu xác thực, đặt thêm `PasswordReset__SmtpUser` và `PasswordReset__SmtpPassword`.

Máy chủ dùng SMTP STARTTLS khi triển khai. Trong môi trường Development, có thể đặt `PasswordReset__SmtpTls=false` cho máy chủ nhận mail chạy riêng trên localhost. Khi thiếu cấu hình, màn **Quên mật khẩu** hiển thị trạng thái dịch vụ chưa khả dụng.

Từ thư mục này có thể kiểm tra bằng `dotnet build Komorebi.sln` và `dotnet test Komorebi.sln --no-build`.
