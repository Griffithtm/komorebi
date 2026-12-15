# Tích hợp API Komorebi v1.3

Frontend dùng React và gọi các API dưới `/api/v1` qua Vite khi phát triển. Backend dùng ASP.NET Core .NET 8 và PostgreSQL 16. Các hợp đồng dưới đây có thể mở bằng trình đọc OpenAPI hoặc nhập tệp YAML vào Swagger Editor.

| Luồng | Phần dùng PostgreSQL | Phần còn trong bản mẫu |
| --- | --- | --- |
| BF-01 · [Tài khoản, OTP, Thông báo & Quản trị](bf01-account.openapi.yaml) | Đầy đủ 18 operations trên PostgreSQL 16: đăng ký, đăng nhập Email/Google (`BR-08`), đặt lại MK qua SMTP OTP, hồ sơ & cài đặt, ảnh đại diện (magic bytes ≤ 2 MB), xuất dữ liệu JSON 5 bảng, xóa mềm/hủy xóa 30 ngày + job dọn tài khoản, đọc & đánh dấu thông báo, dashboard quản trị (`vn_date`), quản lý tài khoản (`BR-09`), nhật ký thao tác + job 180 ngày, xét duyệt đơn giáo viên 5 trạng thái | Không còn bản mẫu (đã loại bỏ góp ý chung không có bảng DB) |
| BF-02 · [Kana](kana-public.openapi.yaml), [tiến độ](bf02-study.openapi.yaml), [quiz Kana](bf02-kana-quiz.openapi.yaml) và [quiz Kanji/từ vựng](bf02-vocabulary-quiz.openapi.yaml) | Bảng Kana, tiến độ, mục tiêu ngày, streak, XP, danh sách đến hạn, quiz Kana/Kanji/từ vựng 5/10/20 câu, chấm và ghi Leitner | Chấm nét và lưu lượt viết, lịch sử thống kê |
| BF-03 · [Từ điển](bf03-catalog.openapi.yaml) và [báo lỗi](bf03-content-reports.openapi.yaml) | Tra theo chữ Nhật/kana/romaji/tiếng Việt, chi tiết Kanji hoặc từ, danh mục chủ đề, gửi và xem báo lỗi cá nhân, Content Manager xử lý báo lỗi và chỉnh nghĩa chính | Nhập và biên tập toàn bộ trường mục từ, chủ đề quản trị, báo lỗi và xử lý đề/câu hỏi/ngữ pháp |
| BF-04 · [Nội dung đã công bố](bf04-content.openapi.yaml), [bài tập ngữ pháp](bf04-grammar-exercises.openapi.yaml), [lượt làm đề](bf04-exam-attempts.openapi.yaml) và [hậu kiểm](bf04-moderation.openapi.yaml) | Học và làm bài ngữ pháp có chấm, lời giải, XP và lịch ôn. Làm đề, lưu lựa chọn, nộp từng phần, chấm điểm và xem lịch sử. Admin đánh dấu đã kiểm, gỡ và khôi phục đề hoặc phiên bản ngữ pháp | Soạn và đăng nội dung, gỡ riêng câu hỏi hoặc nhóm câu hỏi |
| BF-05 · [Lớp học](bf05-classes.openapi.yaml), [thành viên](bf05-members.openapi.yaml), [đơn giáo viên](bf05-teacher-applications.openapi.yaml), [bài giao](bf05-assignments.openapi.yaml) và [bảng điểm](bf05-gradebook.openapi.yaml) | Đơn, danh bạ, lớp và thành viên. Giao bài, sửa hạn, đóng bài và thông báo. Học viên nộp Thi thử hoặc tự hoàn thành bộ ngữ pháp. Giáo viên xem điểm cũ, trạng thái, nhận xét và tải CSV | Tạm ngưng và khôi phục giáo viên, tự hoàn tất bộ chữ, sinh đề, đấu nhóm |

Dùng [hướng dẫn chạy cục bộ](../../backend/README.md#chạy-frontend-và-backend-với-postgresql) để chạy cả hai ứng dụng. Các thao tác đổi dữ liệu gửi header `X-Komorebi-Request: 1`. Khi kiểm tra thủ công, đăng nhập và giữ cookie `komorebi_session` trong cùng phiên gửi API. Frontend tự xử lý cả header và cookie. Nếu chỉ cần kiểm tra DB và proxy, mở bảng Kana ở vai trò khách.

## Kiểm tra thủ công

1. Đăng ký hai Learner với hai email khác nhau. Đăng nhập, chọn cấp học, đổi mục tiêu và mở `/learner/practice/progress`. Refresh xác nhận cài đặt được lưu.
2. Với một database kiểm thử có thông báo và dữ liệu học mẫu, kiểm tra hai tài khoản chỉ thấy dữ liệu của chính mình. Thông báo đã đánh dấu đọc vẫn giữ trạng thái sau refresh.
3. Tra một từ có sẵn bằng kana hoặc romaji. Đổi bộ lọc cấp, mở chi tiết và xem danh mục chủ đề.
4. Đăng nhập Learner và mở kho đề, sau đó mở ngữ pháp. Với đề đủ ba phần, chọn Luyện hoặc Thi thử, trả lời, tải lại trang để kiểm tra đã lưu rồi nộp. Đề nháp và ngữ pháp đã gỡ cần vắng mặt. Dùng `VITE_EXAM_MEDIA_BASE_URL` cho đề có audio hoặc ảnh trong kho tệp của môi trường.
5. Learner nộp đơn giáo viên, Admin xét duyệt ở **Đơn giáo viên**. Kiểm tra Learner nhận thông báo và mở được **Lớp và thành viên** sau duyệt. Tạo lớp và lấy mã. Trong cửa sổ riêng, dùng Learner khác vào lớp, rời lớp rồi thử lại sau khi giáo viên đổi mã hoặc lưu trữ lớp.
6. Mở `/guest/classes/teachers` khi chưa đăng nhập. Lọc đồng thời theo khu vực và chuyên môn, mở một hồ sơ và kiểm tra chỉ thấy các trường giáo viên cho phép hiển thị. Tài khoản tạm ngưng hoặc đơn chưa duyệt không xuất hiện trong danh sách.
7. Mở `/teacher/classes/assignments`, chọn lớp đang mở, giao một bộ Kana có hạn trong tương lai. Kiểm tra thông báo và bài ở `/learner/classes/assignments`. Đổi hạn rồi đóng bài, kiểm tra học viên thấy trạng thái **Bỏ lỡ**. Bài còn mở cũng xuất hiện khi học viên vào lớp sau lúc giao.
8. Giao một đề đã công bố, rồi dùng Admin gỡ đề. Kiểm tra kho chung ẩn đề. Học viên trong lớp mở Thi thử từ bài giao, nộp và xem điểm. Giáo viên nhận thông báo và có thể đóng bài. Nếu học viên rời trang, thao tác đóng bài hoặc lưu trữ lớp sẽ ghi nhận lượt thi đã tự hết giờ trước khi đánh dấu các lượt còn thiếu là **Bỏ lỡ**.
9. Giao một bộ ngữ pháp, làm bài từ một tài khoản học viên và mở bảng điểm bằng tài khoản giáo viên. Điểm ngữ pháp đã gỡ bị loại khỏi nội dung và tiêu chí hoàn tất. Lưu nhận xét, tải CSV, rồi kiểm tra kết quả đã nộp vẫn còn nếu học viên rời lớp hoặc bị xóa.

V001 và V002 vẫn là nguồn schema và seed. Kiểm thử nội dung dùng dữ liệu trong database cục bộ riêng. Trên database chỉ chạy hai migration chính thức, danh mục từ điển, ngữ pháp và đề có thể trống. Thử OTP sau khi cấu hình [SMTP](../../backend/README.md#gửi-otp-qua-smtp).
