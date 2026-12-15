# Kế hoạch BF-05

1. Đối chiếu requirement, dữ liệu, OpenAPI và phần đã nối từ màn hình lớp, đơn giáo viên, bài giao và bảng điểm.
2. Mô tả tạm ngưng giáo viên và tham số sinh đề trong OpenAPI. Giữ các request và response hiện có tương thích.
3. Dùng lại lớp, bài giao, đề và lượt làm trong PostgreSQL. Tạm ngưng phải xử lý trạng thái lớp và bài giao trong cùng giao dịch. Đề tự sinh phải kiểm quyền lớp ở cả lúc tạo lẫn lúc bắt đầu Thi thử.
4. Gắn giao diện vào feature `classes` theo cấu trúc JSX, CSS Modules và JavaScript. Giữ đấu nhóm cục bộ trên thiết bị chiếu.
5. Kiểm bằng `dotnet build`, `dotnet test`, các lệnh frontend và DB QA riêng. Kiểm tra người sai vai trò hoặc sai lớp, kết quả cũ, xử lý thiếu câu và đường đi đầy đủ từ tạo lớp tới bảng điểm.
