# Kế hoạch BF-05

1. Đối chiếu requirement, dữ liệu, OpenAPI và phần đã nối từ màn hình lớp, đơn giáo viên, bài giao và bảng điểm.
2. Mô tả tạm ngưng giáo viên và tham số sinh đề trong OpenAPI. Giữ các request và response hiện có tương thích.
3. Dùng lại lớp, bài giao, đề và lượt làm trong PostgreSQL. Tạm ngưng phải xử lý trạng thái lớp và bài giao trong cùng giao dịch. Đề tự sinh phải kiểm quyền lớp ở cả lúc tạo lẫn lúc bắt đầu Thi thử.
4. Gắn giao diện vào feature `classes` theo cấu trúc JSX, CSS Modules và JavaScript. Giữ đấu nhóm cục bộ trên thiết bị chiếu.
5. Kiểm bằng `dotnet build`, `dotnet test`, các lệnh frontend và DB QA riêng. Kiểm tra người sai vai trò hoặc sai lớp, kết quả cũ, xử lý thiếu câu và đường đi đầy đủ từ tạo lớp tới bảng điểm.

## Mở rộng theo danh mục T28–T52

1. Đọc requirement mục 5, BR-28–33, data-model, controller và màn hình classes. Ghi phạm vi trong transactions.md và kiểm hợp đồng OpenAPI trước khi nối.
2. Thêm truy vấn theo quyền, ghi nhóm nguyên tử và nhắc qua INotificationWriter trong Classes của Application, Infrastructure, Api.
3. Nối các màn hình hiện tại bằng api/*.js, model/*.js và JSX, dùng token của CSS Modules.
4. Kiểm OpenAPI, dotnet build và test, npm test, lint, check:architecture, build, thử trên PostgreSQL cục bộ và đối chiếu git diff db.
