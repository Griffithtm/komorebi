# Tích hợp API Komorebi v1.3

Frontend dùng React và gọi các API dưới `/api/v1` qua Vite khi phát triển. Backend dùng ASP.NET Core .NET 8 và PostgreSQL 16. Các hợp đồng dưới đây có thể mở bằng trình đọc OpenAPI hoặc nhập tệp YAML vào Swagger Editor.

| Luồng | Phần dùng PostgreSQL | Giới hạn và điều kiện |
| --- | --- | --- |
| BF-01 · [Tài khoản, thông báo và quản trị](bf01-account.openapi.yaml), [OTP](bf01-password-reset.openapi.yaml) | Đăng ký và xác minh email bằng OTP khi bật SMTP, hồ sơ, ảnh đại diện, xuất dữ liệu, yêu cầu và hủy xóa tài khoản, thông báo, quản trị tài khoản, nhật ký, lọc và xét đơn giáo viên. Google và SMTP cần cấu hình riêng | Góp ý chung chưa triển khai trong bản tích hợp |
| BF-02 · [Kana](kana-public.openapi.yaml), [tiến độ](bf02-study.openapi.yaml), [quiz Kana](bf02-kana-quiz.openapi.yaml), [quiz Kanji/từ vựng](bf02-vocabulary-quiz.openapi.yaml) và [luyện viết](bf02-writing.openapi.yaml) | Bảng Kana, tiến độ cấp và chủ đề, mục tiêu ngày, streak, XP, danh sách đến hạn, quiz Kana/Kanji/từ vựng 5/10/20 câu, chấm và ghi Leitner. Luyện viết bằng chuột có lưu lượt và XP | Chưa nghiệm thu độc lập trên tập nét viết mới |
| BF-03 · [Từ điển](bf03-catalog.openapi.yaml), [biên tập](bf03-content-admin.openapi.yaml), [báo lỗi](bf03-content-reports.openapi.yaml) | Tra cứu Kanji và từ vựng, tiến độ cá nhân, xem trước và nhập CSV/JSON, sửa và hoàn tác thay đổi mục từ, quản lý chủ đề, tổng quan biên tập. Người gửi có thể sửa hoặc rút báo lỗi đang mở. Nhân viên lọc và xử lý theo vai trò | Quản lý tài nguyên tham khảo còn dùng dữ liệu mẫu. Hậu kiểm và gỡ đề hoặc phiên bản ngữ pháp thuộc BF-04 |
| BF-04 · [Nội dung đã công bố](bf04-content.openapi.yaml), [bài tập ngữ pháp](bf04-grammar-exercises.openapi.yaml), [lượt làm đề](bf04-exam-attempts.openapi.yaml), [hậu kiểm](bf04-moderation.openapi.yaml) và [soạn nội dung](bf04-authoring.openapi.yaml) | Học và làm bài ngữ pháp có chấm, lời giải, XP và lịch ôn. Làm đề, lưu lựa chọn, nộp từng phần, chấm điểm và xem lịch sử. Content Manager quản lý chủ đề câu hỏi và soạn đề SHORT, FULL từ nhiều chủ đề. Admin hậu kiểm, gỡ và khôi phục đề, phiên bản ngữ pháp, câu hỏi và nhóm | Cấu trúc FULL theo [spec BF-04](../../specs/010-bf04-curriculum/spec.md). Xem BF-03 để báo lỗi điểm ngữ pháp và câu hỏi |
| BF-05 · [Lớp học](bf05-classes.openapi.yaml), [thành viên](bf05-members.openapi.yaml), [đơn giáo viên](bf05-teacher-applications.openapi.yaml), [bài giao](bf05-assignments.openapi.yaml) và [bảng điểm](bf05-gradebook.openapi.yaml) | Đơn, danh bạ, tạm ngưng và khôi phục giáo viên, lớp và thành viên. Giao bài, sửa hạn, đóng bài, thông báo và sinh đề riêng cho lớp. Học viên nộp Thi thử. Hệ thống tự nộp bộ ngữ pháp, Kana và Kanji khi đủ mục đạt. Giáo viên xem điểm cũ, trạng thái, nhận xét và tải CSV | Nhắc hạn trong ứng dụng do giáo viên chủ động gửi. Chưa có email bài mới và nhắc hạn tự động. Đấu nhóm chạy trên màn hình trình chiếu và giữ điểm trong phiên hiện tại. |

Dùng [hướng dẫn chạy cục bộ](../../backend/README.md#chạy-frontend-và-backend-với-postgresql) để chạy cả hai ứng dụng. Các thao tác đổi dữ liệu gửi header `X-Komorebi-Request: 1`. Khi kiểm tra thủ công, đăng nhập và giữ cookie `komorebi_session` trong cùng phiên gửi API. Frontend tự xử lý cả header và cookie. Nếu chỉ cần kiểm tra DB và proxy, mở bảng Kana ở vai trò khách.

## Tương thích API sau khi gộp

Các địa chỉ cũ để đăng ký, đăng nhập, đăng xuất, đổi mật khẩu, đặt lại mật khẩu và đánh dấu từng thông báo tiếp tục dùng được. `GET /api/v1/notifications` dùng định dạng BF-01 hiện tại `{items, unread_count}`. Mã gọi API cần đọc danh sách từ trường `items`.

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
10. Giao hai điểm ngữ pháp và để học viên làm đạt một điểm. Dùng Admin gỡ điểm còn lại rồi tải lại danh sách bài giao. Bài chuyển thành **Đã nộp** và bảng điểm có cùng trạng thái. Nếu gỡ hết nội dung của một bộ chưa làm, bài đó vẫn chưa nộp.
11. Trong **Quản lý giáo viên**, tạm ngưng một giáo viên có bài giao đang mở. Hồ sơ biến mất khỏi danh bạ, lớp thành **Đã lưu trữ**, lượt chưa nộp thành **Bỏ lỡ** và điểm cũ vẫn hiển thị cho học viên. Khôi phục giáo viên, rồi kiểm tra lớp vẫn lưu trữ cho tới khi giáo viên tự mở lại.
12. Với ngân hàng câu có đề rút gọn đã công bố, vào **Tạo bài giao**, chọn **Đề sinh tự động cho lớp** và chọn số câu mỗi phần. Hai học viên trong lớp mở cùng đề ở chế độ Thi thử. Kiểm tra đề chỉ xuất hiện trong bài giao và tài khoản ngoài lớp không mở được. Nếu số câu yêu cầu vượt dữ liệu hợp lệ, hệ thống báo phần thiếu mà không tạo bài giao.
13. Mở **Đấu nhóm** và chọn Kana hoặc Kanji. Với 2–5 đội, mỗi đội có hai lượt. Tải lại trang để bắt đầu phiên mới.
14. Giao hai chữ Kana cho một lớp có hai học viên. Ở tài khoản thứ nhất, mở **Bài được giao** → **Nội dung bài giao**, chọn một chữ, chọn **Nhớ viết**, viết đúng rồi lưu. Bảng điểm phải hiện **Đang làm**. Viết đạt chữ còn lại để bài tự chuyển sang **Đã nộp**. Tài khoản thứ hai vẫn **Chưa làm**. Lượt Tô, lượt trước lúc giao, lượt sau khi đóng bài và lượt viết có dùng gợi ý không giúp hoàn tất bài.

V001 và V002 vẫn là nguồn schema và seed. Kiểm thử nội dung dùng dữ liệu trong database cục bộ riêng. Trên database chỉ chạy hai migration chính thức, danh mục từ điển, ngữ pháp và đề có thể trống. Thử OTP sau khi cấu hình [SMTP](../../backend/README.md#gửi-otp-qua-smtp).

Các tệp trong [tools/local-db](../../tools/local-db/) chỉ dùng thủ công trên database local riêng. Không chạy chúng cùng migration Flyway. Bản SQL Server là bản tham khảo độc lập. Backend dùng PostgreSQL. Bộ dữ liệu mẫu BF-02 yêu cầu tài khoản thử phù hợp.

## BF-05 mở rộng · Hoạt động lớp học

[Hợp đồng T28–T52](bf05-class-activity.openapi.yaml) gồm 21 thao tác đọc và 4 thao tác ghi. [Danh mục giao dịch và hướng dẫn demo](../../specs/010-bf05-classes/transactions.md) giải thích cách đếm và kiểm tra. Thông báo nhắc hạn do giáo viên chủ động gửi qua ứng dụng trong 24 giờ cuối. Các thay đổi theo nhóm được lưu cùng nhau, lỗi một dòng thì hủy toàn bộ.

## BF-02 · Luyện viết

[API luyện viết](bf02-writing.openapi.yaml) cung cấp mẫu nét và nhận lượt Tô hoặc Nhớ viết bằng chuột. Máy chủ chấm lại trước khi lưu và tính XP. Bản tích hợp dùng bộ chấm `writing-mouse-v2-candidate`. Nếu cấu hình phiên bản không khớp, máy chủ trả `503 WRITING_REFERENCE_UNAVAILABLE` cho lượt mới và không ghi kết quả. Xem [phạm vi nghiệm thu](../reviews/bf02-writing-release-approval-2026-12-15.md).

## BF-02 Must ngoài Writing — cập nhật 15/12/2026

Study/quiz contracts 1.1.0 đã được user duyệt trong chat trước khi triển khai: `/study/review` trả 100 mục/trang với `next_cursor`, query `cursor`, và `script` của Kana; hai API tạo quiz nhận `item_id` tùy chọn để hỏi mục được chọn đầu tiên. Count vẫn 5/10/20. Mục tiêu ngày loại COMBO, chỉ đếm distinct mục đạt theo ngày Việt Nam. Frontend có tải tiếp/retry giữ danh sách, giữ đúng bảng/cấp/mục và xử lý response không hợp lệ.

Các kiểm thử mới nằm ở `backend/tests/Komorebi.Tests/PracticeQuizTests.cs`, `PracticePostgresTests.cs` và `frontend/tests/review-contract.test.js`. PostgreSQL tests dùng `KOMOREBI_TEST_ADMIN` (localhost, quyền CREATE DATABASE), tạo database tên ngẫu nhiên riêng từ `V*.sql` rồi tự dọn; không thêm nội dung vào database ứng dụng. Không có biến này thì integration tests được đánh dấu skipped, không tính là đã chạy. Workflow backend mới cấu hình PostgreSQL tạm và chạy cả integration tests.

Kiểm tra lifecycle/render bằng trình duyệt: chạy `node frontend/tools/verify-practice-ui.js`, mở `http://127.0.0.1:5175/__bf02_tests`. Đây là fixture-only, tách với kiểm thử HTTP/PostgreSQL thật. Chi tiết bằng chứng và giới hạn ở [báo cáo Must](../reviews/bf02-must-completion-2026-12-15.md).
