# Writing chỉ dùng chuột

Người dùng yêu cầu bỏ chạm/bút và hoàn thiện Writing, giữ nguyên rules/schema/API contracts. Giữ W01 đã được người dùng đổi sang chuột; đồng bộ các yêu cầu thiết bị còn lại, không sửa tài liệu lịch sử để biến bằng chứng cũ thành PASS.

Phạm vi code: frontend practice writer/api/model và liên kết Kana/Kanji; frontend/tools/writing-spike và tests; backend Domain/Application/Infrastructure/Api phần Practice, đăng ký DI và tài nguyên nét được đóng gói; tests backend; spec/plan/tasks và báo cáo BF-02. Không thêm package hoặc sửa SQL/migration/contract/rules. Những thay đổi trước phiên được giữ nguyên.

1. Chỉ nhận mouse primary/left button, bỏ nét bị hủy; bỏ lựa chọn và yêu cầu kiểm thử chạm/bút. Giữ pointer events để quản lý capture của chuột.
2. Dùng mẫu KanjiVG thật theo item ID từ catalogue và dictionary; đóng gói 32 điểm/nét cho backend để không phụ thuộc source frontend sau deploy. Dùng chung thuật toán JavaScript với spike và port C# có kiểm đối chiếu.
3. Triển khai đúng GET writing-reference và POST writing-attempts hiện hữu: validation, replay server, auth, transaction, idempotency, quota XP dùng chung và mastery. Giữ khóa lưu khi phiên bản bộ chấm chưa được duyệt; cấu hình server Writing:ApprovedGraderVersion phải khớp phiên bản được kiểm chứng. Không tự bật cấu hình này ở database ứng dụng. Kiểm thử đường ghi bằng database tạm riêng; không gán đó là nghiệm thu chất lượng hoặc duyệt gate.
4. Writer thật Tô/Nhớ viết: feedback từng nét, lỗi/HINT, retry giữ UUID/body, đủ nét, trạng thái API lỗi và Guest không ghi. Route Must không dùng localStorage/demo để báo tiến độ thật. Bài giao BF-05 và viết cả từ ngoài phạm vi Must này.
5. Chạy tests frontend/backend, lint/architecture/build, parity JS/C#, kiểm HTTP/DB tạm và browser khi đủ môi trường. Rà ponytail, cập nhật evidence/tasks theo phần thực sự đã kiểm. Không đánh dấu toàn bộ FR đã nghiệm thu nếu gate chất lượng chuột vẫn pending.

Việc chuẩn bị implementation và kiểm thử tách biệt theo yêu cầu hiện tại không mở ghi XP thật trước gate. Cổng được đánh giá trong phạm vi chuột mới; các thông số/nhãn chất lượng vẫn cần bằng chứng và duyệt, không tự sửa API contract để bỏ khóa.
