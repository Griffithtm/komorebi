# Tích hợp API Komorebi v1.3

Frontend dùng React và gọi các API dưới `/api/v1` qua Vite khi phát triển. Backend dùng ASP.NET Core .NET 8 và PostgreSQL 16. Các hợp đồng dưới đây có thể mở bằng trình đọc OpenAPI hoặc nhập tệp YAML vào Swagger Editor.

| Luồng | Phần dùng PostgreSQL | Phần còn trong bản mẫu |
| --- | --- | --- |
| BF-01 · [Tài khoản](bf01-account.openapi.yaml) và [OTP](bf01-password-reset.openapi.yaml) | Đăng ký Learner, đăng nhập, đăng xuất, thiết lập học lần đầu, hồ sơ và cài đặt (ngoại trừ ảnh), đổi mật khẩu, đặt lại qua SMTP, đọc và đánh dấu thông báo, duyệt hoặc từ chối đơn giáo viên | Google, ảnh đại diện, yêu cầu xóa và xuất dữ liệu, quản trị tài khoản, góp ý, nhật ký giao diện, một số nguồn phát thông báo |
| BF-02 · [Kana](kana-public.openapi.yaml), [tiến độ](bf02-study.openapi.yaml), [quiz Kana](bf02-kana-quiz.openapi.yaml) và [quiz Kanji/từ vựng](bf02-vocabulary-quiz.openapi.yaml) | Bảng Kana, tiến độ, mục tiêu ngày, streak, XP, danh sách đến hạn, quiz Kana/Kanji/từ vựng 5/10/20 câu, chấm và ghi Leitner; Writing đã có code và test riêng, trạng thái khóa ghi xem bên dưới | Writing chờ duyệt chất lượng để mở ghi thật; lịch sử thống kê |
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

## Writing Must — đã triển khai, chờ duyệt chất lượng

[bf02-writing.openapi.yaml](bf02-writing.openapi.yaml) mô tả hai endpoint Writing Must được user duyệt ngày 15/12/2026. Hiện đã có controller/reference, writer chuột Tô/Nhớ viết, bộ chấm JS/C#, server replay và transaction lưu attempt/XP/mastery. Server mặc định chặn ghi nếu chưa có `Writing:ApprovedGraderVersion` khớp phiên bản được duyệt. Test fixture mở ghi riêng không phải duyệt chất lượng hoặc mở ghi database ứng dụng. T003/T004 trong specs/012-bf02-writing-must/ vẫn pending. Xem [kết quả rà Must](../reviews/bf02-must-rescan-2026-12-15.md).

## BF-02 Must ngoài Writing — cập nhật 15/12/2026

Study/quiz contracts 1.1.0 đã được user duyệt trong chat trước khi triển khai: `/study/review` trả 100 mục/trang với `next_cursor`, query `cursor`, và `script` của Kana; hai API tạo quiz nhận `item_id` tùy chọn để hỏi mục được chọn đầu tiên. Count vẫn 5/10/20. Mục tiêu ngày loại COMBO, chỉ đếm distinct mục đạt theo ngày Việt Nam. Frontend có tải tiếp/retry giữ danh sách, giữ đúng bảng/cấp/mục và xử lý response không hợp lệ.

Các kiểm thử mới nằm ở `backend/tests/Komorebi.Tests/PracticeQuizTests.cs`, `PracticePostgresTests.cs` và `frontend/tests/review-contract.test.js`. PostgreSQL tests dùng `KOMOREBI_TEST_ADMIN` (localhost, quyền CREATE DATABASE), tạo database tên ngẫu nhiên riêng từ `V*.sql` rồi tự dọn; không thêm nội dung vào database ứng dụng. Không có biến này thì integration tests được đánh dấu skipped, không tính là đã chạy. Workflow backend mới cấu hình PostgreSQL tạm và chạy cả integration tests.

Kiểm tra lifecycle/render bằng trình duyệt: chạy `node frontend/tools/verify-practice-ui.js`, mở `http://127.0.0.1:5175/__bf02_tests`. Đây là fixture-only, tách với kiểm thử HTTP/PostgreSQL thật. Chi tiết bằng chứng và giới hạn ở [báo cáo Must](../reviews/bf02-must-completion-2026-12-15.md).
