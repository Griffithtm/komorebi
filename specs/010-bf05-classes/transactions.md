# BF-05 · Danh mục giao dịch nghiệp vụ

Bản mở rộng cục bộ để nhóm xem xét, giữ nguyên [requirement v1.3](../../docs/requirements/requirement-v1.3.md) mục 5. Số 31 trong tài liệu là ước lượng ban đầu. Bảng dưới đếm một yêu cầu đọc độc lập hoặc một hành động ghi của người dùng là một giao dịch. Danh sách và chi tiết được đọc riêng. Cùng một hình thức lọc chỉ tính một lần. Số lần chạy SQL, số bảng, số dòng trong thao tác nhóm và số ca kiểm thử không dùng để cộng giao dịch.

## 27 thao tác cũ

Các tên dưới đây là operationId trong năm tệp bf05-*.openapi.yaml cũ. T05 và T06 dùng cùng API nhưng thay đổi trạng thái ngược nhau và có tác động khác nhau. Khi gộp theo HTTP còn 26. Không cộng duyệt và từ chối của BF-01, lượt thi BF-04, CSV và đấu nhóm trên trình duyệt. Giao các loại bài kể cả đề sinh riêng chỉ tính một lần.

| Mã | Giao dịch | Operation |
| --- | --- | --- |
| T01 | Xem đơn mới nhất | `getOwnTeacherApplication` |
| T02 | Nộp đơn | `submitTeacherApplication` |
| T03 | Rút đơn | `withdrawTeacherApplication` |
| T04 | Danh sách quản lý giáo viên | `listTeachersForManagement` |
| T05 | Tạm ngưng giáo viên | `changeTeacherStatus/SUSPEND` |
| T06 | Khôi phục quyền giáo viên | `changeTeacherStatus/RESTORE` |
| T07 | Danh bạ công khai | `listPublicTeachers` |
| T08 | Lớp do tôi dạy | `listTeachingClasses` |
| T09 | Tạo lớp | `createClassroom` |
| T10 | Sửa lớp | `updateClassroom` |
| T11 | Đổi mã | `rotateClassroomJoinCode` |
| T12 | Lưu trữ lớp | `archiveClassroom` |
| T13 | Khôi phục lớp | `restoreClassroom` |
| T14 | Danh sách lớp đã tham gia | `listJoinedClasses` |
| T15 | Tham gia lớp | `joinClassroom` |
| T16 | Rời lớp | `leaveClassroom` |
| T17 | Danh sách thành viên | `listClassroomMembers` |
| T18 | Xóa thành viên | `removeClassroomMember` |
| T19 | Bỏ chặn | `unblockClassroomMember` |
| T20 | Tra cứu nội dung để giao | `listAssignableContent` |
| T21 | Các bài tôi giao | `listTeachingAssignments` |
| T22 | Các bài tôi nhận | `listMyAssignments` |
| T23 | Giao bài | `createClassAssignment` |
| T24 | Đổi hạn một bài | `changeClassAssignmentDeadline` |
| T25 | Đóng bài | `closeClassAssignment` |
| T26 | Đọc bảng điểm | `readTeacherGradebook` |
| T27 | Ghi hoặc gỡ nhận xét cá nhân | `updateSubmissionComment` |

## 25 thao tác mở rộng

[OpenAPI](../../docs/api/bf05-class-activity.openapi.yaml) dùng tiền tố /api/v1. Tổng cộng 52 giao dịch nghiệp vụ, tương ứng 51 cặp HTTP method và đường dẫn riêng của BF-05.

| Mã | Vai trò | Kết quả quan sát được | API |
| --- | --- | --- | --- |
| T28 | Learner | Lịch sử đơn của tôi | `GET /classes/teacher-applications/history` |
| T29 | Learner | Hồ sơ của một lần nộp | `GET /classes/teacher-applications/history/{application_id}` |
| T30 | Teacher | Xem hồ sơ của mình như khách truy cập | `GET /classes/teaching/public-profile` |
| T31 | Teacher | Chọn thông tin công khai của hồ sơ đã duyệt | `PATCH /classes/teaching/visibility` |
| T32 | Admin | Số lớp, học viên và bài bị ảnh hưởng khi tạm ngưng | `GET /admin/teachers/{application_id}/impact` |
| T33 | Teacher | Các bài sẽ đóng và số lượt còn thiếu khi lưu trữ | `GET /classes/{class_id}/archive-impact` |
| T34 | Teacher | Sổ kết quả của một học viên trong lớp | `GET /classes/{class_id}/members/{learner_id}/results` |
| T35 | Learner | Thông tin giáo viên và tiến độ của tôi trong lớp | `GET /classes/my/{class_id}/summary` |
| T36 | Teacher | So sánh tỷ lệ nộp và sĩ số giữa các lớp | `GET /classes/teaching/comparison` |
| T37 | Teacher | Mức hoàn thành và số lượt bỏ lỡ theo bài | `GET /classes/{class_id}/reports/assignments` |
| T38 | Teacher | Học viên cần hỗ trợ do quá hạn hoặc bỏ lỡ | `GET /classes/{class_id}/reports/follow-up` |
| T39 | Teacher | Nhịp nộp bài theo tuần Việt Nam | `GET /classes/{class_id}/reports/weeks` |
| T40 | Teacher | Điểm trung bình hai phần của từng đề đã nộp | `GET /classes/{class_id}/reports/exams` |
| T41 | Teacher | Tra cứu nhận xét hiện có của cả lớp | `GET /classes/{class_id}/reports/feedback` |
| T42 | Teacher | Bài đang mở dùng đề bị gỡ hoặc điểm ngữ pháp bị ẩn | `GET /classes/{class_id}/reports/unavailable-content` |
| T43 | Teacher | Danh sách học viên sắp đến hạn và tình trạng nhắc | `GET /classes/{class_id}/assignments/{assignment_id}/reminders` |
| T44 | Teacher | Nhắc trong ứng dụng cho người chưa nộp trong 24 giờ cuối | `POST /classes/{class_id}/assignments/{assignment_id}/reminders` |
| T45 | Teacher | Nhận xét chung cho nhóm đã nộp chưa có nhận xét | `PATCH /classes/{class_id}/assignments/{assignment_id}/feedback` |
| T46 | Teacher | Gia hạn các bài đã chọn đến một mốc mới | `PATCH /classes/{class_id}/deadlines` |
| T47 | Learner | Số bài còn phải làm theo ngày hết hạn Việt Nam | `GET /classes/my-assignments/calendar` |
| T48 | Learner | Nhận xét của các giáo viên cho tôi | `GET /classes/my-assignments/feedback` |
| T49 | Learner | Phiếu điểm từng phần các đề được giao | `GET /classes/my-assignments/exam-results` |
| T50 | Learner | Điểm ngữ pháp đã đạt và còn thiếu sau khi giao | `GET /classes/my-assignments/{assignment_id}/grammar` |
| T51 | Learner | Phiếu xác nhận bài làm và phản hồi của tôi | `GET /classes/my-assignments/{assignment_id}/receipt` |
| T52 | Teacher | Tổng hợp tỷ lệ hoàn thành theo học viên đang học | `GET /classes/{class_id}/reports/members` |

## Tiêu chí nghiệm thu bổ sung

- T28–T32 · FR-701–703. Chỉ người nộp đọc hồ sơ cũ. Giáo viên điều chỉnh ba cờ hiển thị, không sửa nội dung đã xét. Bản xem trước qua v_teacher. Admin chỉ thấy số liệu ảnh hưởng, không nhận danh sách học viên.
- T33–T42, T52 · FR-704–709, FR-806. Chủ lớp xem kết quả lớp mình. Báo cáo lịch sử giữ bài làm cũ. Theo dõi, so sánh lớp, thống kê học viên đang học và nhắc hạn chỉ xét thành viên đang hoạt động. Tỷ lệ nộp lấy số đã nộp chia số bài làm được cấp. Các tuần bắt đầu thứ Hai giờ Việt Nam. Đề thi chỉ lấy điểm Thi thử đã nộp. Đề rút gọn ghi rõ kết quả dự kiến.
- T43–T44 · FR-706, FR-809. Giáo viên chủ động nhắc khi còn trên 0 và tối đa 24 giờ. Khóa lớp và kiểm lại người nhận trước khi ghi qua BF-01. Mỗi người nhận tối đa một lần cho cùng bài và hạn. Bài đóng hoặc ngoài khoảng này không gửi. Đây là thông báo trong ứng dụng, không thay thế email FR-710.
- T45–T46 · FR-706, FR-709. Chỉ nhận xét các bài đã nộp chưa có nhận xét của thành viên đang học. Gia hạn phải muộn hơn mọi hạn cũ và hiện tại. Tối đa 50 ID phân biệt trong một lần. Sai một dòng thì hủy cả nhóm. Khóa lớp trước khi ghi.
- T47–T51 · FR-708, BR-31, BR-33. Học viên chỉ xem bài của mình khi còn là thành viên. Bộ ngữ pháp chỉ tính điểm đang công bố và lượt đạt sau khi giao đến khi nộp hoặc đóng. Rời lớp mất quyền xem. Bài cũ ở lớp lưu trữ vẫn đọc được.
- Dùng schema hiện có, không thêm thư viện, không đổi vòng đời. Bản mở rộng cần nhóm duyệt trước khi đưa vào yêu cầu chính thức.

## Cách trình bày trên màn hình

1. Giáo viên mở **Tổng quan lớp → So sánh các lớp** và **Hồ sơ và quyền hiển thị**. Thử ẩn kênh liên hệ, lưu rồi mở danh bạ khách. Xem lại các lần nộp tại **Lịch sử đơn**.
2. Vào **Lớp và thành viên → Quản lý lớp → Báo cáo lớp**. Chọn theo học viên, theo tuần, cần hỗ trợ, kết quả thi thử, sổ nhận xét hoặc nội dung bị ẩn. Mở **Kết quả trong lớp** bên cạnh một học viên. Bấm **Lưu trữ lớp** để xem trước các bài bị ảnh hưởng, chọn **Hủy** để giữ lớp.
3. Giao một bộ ngữ pháp có hạn sau giờ hiện tại 3 tiếng. Để một người nộp, một người chưa nộp. Trong **Giao bài → Xem và nhắc hạn**, kiểm danh sách trước khi gửi. Lần kế tiếp người đã được nhắc không nhận thêm cho cùng mốc. Chọn **Gia hạn nhiều bài**, chọn hai bài đang mở và nhập mốc sau cả hai hạn.
4. Trong **Bảng điểm**, chọn đúng lớp và bài có người đã nộp. **Nhận xét nhóm** chỉ xuất hiện khi có học viên đủ điều kiện. Chọn người nhận, nhập “Em ôn lại trợ từ は và が nhé.” rồi lưu. Nhận xét có sẵn được bảo vệ. Muốn sửa dùng **Nhận xét** cá nhân.
5. Học viên vào **Bài được giao → Theo dõi bài của tôi**. Chuyển giữa lịch hạn nộp, nhận xét và điểm từng phần. Mở **Phiếu bài làm** hoặc **Tiến độ ngữ pháp** ngay trên từng bài. Trong **Lớp của tôi → Mở lớp học**, kiểm tra số bài đã nộp và chưa nộp.
6. Admin vào **Quản lý giáo viên → Tạm ngưng giáo viên**, kiểm tra số lớp, người và lượt chưa nộp. Chọn **Hủy** nếu chỉ xem trước. Tạm ngưng thật sẽ lưu trữ lớp và đóng bài.

## Kiểm tra lại

- Chạy frontend bằng `npm.cmd test`, `npm.cmd run lint`, `npm.cmd run check:architecture`, `npm.cmd run build` trong frontend. Backend sử dụng `dotnet build backend/Komorebi.sln` và `dotnet test backend/Komorebi.sln` với PostgreSQL test riêng.
- [Kiểm thử API T28–T52](verify-activity.mjs) chạy từ gốc repo bằng `node specs/010-bf05-classes/verify-activity.mjs` với Node 20.19+. Chỉ chạy trên API HTTP 127.0.0.1 kết nối **database QA riêng**. Cần biến môi trường BF05_QA_PORT, BF05_QA_ADMIN, BF05_QA_TEACHER (hai email kiểm thử) và BF05_QA_PASSWORD (mật khẩu chung dành riêng cho hai tài khoản kiểm thử này). Không ghi mật khẩu vào repo.
- Fixture kiểm thử cần một điểm N5 mã BF04-PUBLISHED có đáp án theo thứ tự 1, 2, … và nguồn đề N4 đủ sinh 5 + 5 + 5 câu. Hai migration gốc chỉ seed Kana. Script tạo tài khoản, lớp và bài mới, để lại dữ liệu kiểm thử và lưu trữ lớp sau khi chạy thành công. Script kiểm tra quyền đọc, ghi đồng thời, lịch, kết quả, hoàn tác nhóm, rời lớp và bảo toàn kết quả.
