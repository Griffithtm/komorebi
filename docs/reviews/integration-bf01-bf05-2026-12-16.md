# Kiểm tra tích hợp Komorebi · 16/12/2026

Bản ghép dùng `39d2553` làm mốc. Tất cả bài thử dùng PostgreSQL cục bộ tách khỏi dữ liệu làm việc. Các ca trên Chrome dùng tài khoản thử và dữ liệu mẫu. Kết quả dưới đây áp dụng cho những kịch bản đã chạy.

| Luồng | Nguồn | Kịch bản đã đạt |
| --- | --- | --- |
| BF-01 · Tài khoản | `Cuongphhe` · `4427a47`, có sẵn qua PR #4 | Đăng ký, đăng nhập, phiên HttpOnly, đổi cấp và mục tiêu, thông báo, quyền 401/403, đăng xuất. Kiểm thử backend kiểm tra chặn đăng nhập trước xác minh và mở sau OTP hợp lệ. |
| BF-02 · Học tập | `ThanhHTHE194166` · `7c65d7f` | Mở Kana trên màn hình 390 px, chọn quiz, chấm và ghi XP, kiểm tra quyền sở hữu lượt, tiến độ, ôn tập. Luyện viết trên Chrome và đối chiếu với trạng thái bài giao. |
| BF-03 · Từ điển | `010-bf03-dictionary-content` · `86c7dfb` và `015-bf03-flow-extension` · `6355ce6` | Nhập CSV/JSON, tra cứu, chỉnh sửa, lịch sử, quản lý chủ đề, báo lỗi trùng, quyền xử lý và thông báo. Bộ test PostgreSQL kiểm tra hoàn tác, thống kê và lọc báo lỗi. |
| BF-04 · Ngữ pháp và thi | `feat/BF-04/CongMinh` · `1afb5bf` | Học ngữ pháp, gửi lại kết quả, báo lỗi, thi thử ba phần, chấm và xem lịch sử. Kiểm tra cấu trúc đề FULL, xuất bản và hậu kiểm bằng bộ test backend. |
| BF-05 · Giáo viên và lớp | `hoang` · `936ed92` | Duyệt giáo viên, tạo lớp, tham gia, giao bài, thi, bảng điểm, nhận xét, nhắc hạn, kiểm tra quyền và hoàn tác thao tác nhóm. [Kịch bản T28–T52](../../specs/010-bf05-classes/verify-activity.mjs) đạt 25 thao tác. |

## Các kiểm tra có thể chạy lại

- Trong `frontend`, chạy lần lượt `npm run lint`, `npm run check:architecture`, `npm test` và `npm run build`. Đạt 167/167 bài, kiểm tra kiến trúc và build. Vite cảnh báo gói JavaScript chính lớn hơn 500 kB sau khi rút gọn.
- Với PostgreSQL tạm đã cấu hình theo [workflow backend](../../.github/workflows/backend.yml), chạy `dotnet test backend/Komorebi.sln -c Release -p:UseAppHost=false`. Đạt 306/306 bài, không bỏ qua ca nào. Cần cả `KOMOREBI_TEST_DB`, `KOMOREBI_TEST_ADMIN_DB` và `KOMOREBI_TEST_ADMIN`, chỉ trỏ đến môi trường thử riêng.
- Chạy V001, V002, `db/roles.sql` và `db/test_schema.sql` trên database thử trống. Có 25 bảng và 107 ca đạt. Toàn bộ thư mục `db/` giống mốc `39d2553`. Các script local mới ở `tools/local-db/` không thuộc Flyway.
- Đã xác thực 21 tệp OpenAPI trong [docs/api](../api/README.md) bằng `openapi_spec_validator`. Phần mô tả phản hồi 204 khi rút báo lỗi đã được sửa để YAML đọc đúng.

## Kết quả thử liên luồng

1. **BF-02 và BF-05** · Trước khi nối, lưu lượt viết đạt vẫn để bài ở trạng thái *Chưa làm*. Khi thử lại theo [bước 14](../api/README.md#kiểm-tra-thủ-công), học viên viết hai chữ Kana bằng chuột trên Chrome. Bảng điểm chuyển từ *Chưa làm* sang *Đang làm* rồi *Đã nộp*. Học viên thứ hai không bị tác động. Bộ test riêng kiểm tra Kanji, lượt cũ, Tô, gợi ý, nộp lặp và bài đóng.
2. **BF-03 và BF-04** · Hậu kiểm dùng danh sách báo lỗi mới. Tách database của ca tạo đề báo lỗi để không phụ thuộc thứ tự chạy. Kiểm tra người học vẫn thấy nội dung đã bị báo lỗi cho đến khi quản trị viên gỡ.
3. **BF-04 và BF-05** · Thiếu đề SHORT đã công bố cùng cấp thì tạo đề tự sinh trả `409 GENERATED_EXAM_TIMING_UNAVAILABLE`. Sau khi thêm đề mẫu N4 và ngân hàng câu hỏi vào bản sao thử nghiệm, toàn bộ kịch bản lớp học đạt. Hai migration gốc chỉ cấp dữ liệu Kana.

## Phạm vi còn lại

Chưa thử gửi thư qua nhà cung cấp SMTP hay đăng nhập Google thật. Chưa có email tự động cho bài mới và nhắc hạn. Nhắc hạn trong ứng dụng do giáo viên gửi. Quản lý tài nguyên tham khảo vẫn dùng dữ liệu trình duyệt. Luyện viết đã thử bằng nét mẫu mô phỏng chuột, chưa đánh giá độ chính xác trên bộ chữ viết tay độc lập. Chưa kiểm tra thủ công mọi biến thể của từng yêu cầu.
