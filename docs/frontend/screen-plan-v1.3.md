# Bản đồ triển khai frontend Komorebi

**Trạng thái** Đã có bản xem trước tương tác của cả năm luồng để nhóm review. Căn cứ [requirement v1.3](../requirements/requirement-v1.3.md), [kiến trúc frontend](architecture.md), [thiết kế](DESIGN.md) và [quy trình](../process/workflow.md). Mỗi dòng là một nhóm màn hình, có thể tách thành nhiều màn trong spec chi tiết.

**Điểm xuất phát** `009-fe-skeleton` có layout theo vai trò, bộ UI, HTTP client, kiểm import và workflow frontend. Bảng dưới ghi phạm vi cần làm. Tên endpoint, trường API, mã lỗi và dữ liệu mẫu sẽ lấy từ OpenAPI được duyệt. Nhóm giữ schema 25 bảng và migration hiện có.

**Cách tách mã** `index.html` là điểm vào Vite. Từng màn dùng `.jsx` cho bố cục, `.module.css` cho CSS, `model/*.js` cho trạng thái và xử lý luồng, `api/*.js` cho lời gọi backend. Khi review, cần lần được từ route đến màn hình, hàm xử lý và lời gọi API nếu có.

## BF-01 · Tài khoản và quản trị

| Màn hình / vai trò | Mã và ưu tiên | Hành vi cần nghiệm thu |
| --- | --- | --- |
| Đăng ký, đăng nhập và đăng xuất · Khách, tài khoản | FR-101, FR-102, FR-104 Must; FR-103 Should | Đăng ký Learner, đăng nhập vào dashboard theo quyền. Teacher chuyển được sang phần học. Hiển thị trạng thái tài khoản bị khóa hoặc vô hiệu hóa theo kết quả xác thực; tránh lộ email đã tồn tại trên màn đăng nhập. Google dùng đúng quy tắc liên kết BR-08, gồm giới hạn cho tài khoản nhân sự. |
| Khôi phục và đổi mật khẩu · Khách, tài khoản | FR-105, FR-106 Must | Luồng gửi OTP → nhập mã → đặt lại. Xử lý mã sai, hết hạn hoặc bị thay bởi lần gửi lại. Ép đổi mật khẩu lần đầu với nhân sự do Admin tạo. |
| Hồ sơ, cài đặt học và dữ liệu cá nhân · Tài khoản | FR-107 Must; FR-108 Should; FR-109 Could | Lưu họ tên, ảnh, cấp, mục tiêu và tùy chọn đọc/viết. Khi chờ xóa, cho hủy trong thời gian cho phép hoặc đăng xuất. Khi áp dụng xuất dữ liệu, nhận tệp JSON của chính mình. |
| Dashboard và quản lý tài khoản · Admin | FR-110, FR-808 Must; FR-111 Should | Xem thống kê, tìm/lọc tài khoản, tạo nhân sự, vô hiệu hóa, kích hoạt lại và mở khóa tạm. Chặn tự vô hiệu hóa hoặc làm mất Admin hoạt động cuối theo kết quả backend. Nhật ký có bộ lọc và chỉ đọc. |
| Xét đơn giáo viên · Admin | FR-702 Must, phần duyệt/từ chối | Danh sách và chi tiết đơn chờ; duyệt hoặc từ chối kèm lý do. BF-05 phụ trách màn nộp đơn và tạm ngưng/khôi phục giáo viên. |
| Thông báo và góp ý · Tài khoản, Biên tập viên | FR-809 Must; FR-112 Could | Xem và đánh dấu thông báo đã đọc. Góp ý chung có luồng tiếp nhận và xử lý riêng với báo lỗi nội dung BF-03. |

## BF-02 · Kana, luyện viết và ôn tập

| Màn hình / vai trò | Mã và ưu tiên | Hành vi cần nghiệm thu |
| --- | --- | --- |
| Bảng và chi tiết kana · Khách, Learner | FR-201 Must | Hiragana/Katakana theo hàng gồm cơ bản, biến âm, âm ghép. Chi tiết có audio, mẫu nét và mức thuộc nếu người dùng có dữ liệu. Âm ghép hiển thị và có thể xuất hiện trong quiz nhưng không là mục tiến độ riêng. |
| Chọn chữ, luyện viết, kết quả · Khách, Learner | FR-301, FR-302, FR-305, FR-306 Must; FR-303 Should; FR-307 Could | Tô và Nhớ viết là hai cách luyện riêng; hỗ trợ chuột, chạm, bút. Sau ba lỗi trên cùng nét thì gợi ý. Tô không tăng mức thuộc. Khách thử mà không lưu điểm hoặc XP. Dùng cùng thành phần viết cho từ và bài giao. |
| Chọn quiz, làm và xem kết quả · Learner | FR-401, FR-402, FR-405 Must | Kana, kanji, từ vựng với 5/10/20 câu. Hiện loại câu phù hợp và phản hồi. Cách đọc hoặc nhiều nghĩa đều xử lý theo dữ liệu hợp lệ từ luồng, không đưa đáp án hợp lệ khác vào lựa chọn sai. |
| Ôn hôm nay và học ngữ pháp · Learner | FR-403, FR-503 Must | Danh sách đến hạn từ các loại nội dung, kể cả ngữ pháp. Chọn kiểu ôn thích hợp, có trạng thái không có mục đến hạn. Bài tập ngữ pháp dùng phiên bản đang công bố; kết quả và lịch ôn lấy từ BF-02. |
| Dashboard Learner và tiến độ · Learner | FR-404, FR-801, FR-805 Must; FR-802, FR-804 Should; FR-803 Could | Hiện mức thuộc, mục tiêu, streak hiện tại/kỷ lục, chủ đề đang học, số đến hạn và bài giao gần hạn. XP, thống kê 7/30/90 ngày và huy hiệu bật theo phạm vi đã nhận. Đối chiếu lịch quanh nửa đêm giờ Việt Nam. |
| Phát âm và luyện nhanh · Learner | FR-901 Should; FR-902, FR-904 Could | Nghe ví dụ cho trường âm, âm ngắt và âm mũi; phần mở rộng gồm câu nghe phân biệt và trò ôn ngắn. |

## BF-03 · Từ điển, chủ đề và báo lỗi

| Màn hình / vai trò | Mã và ưu tiên | Hành vi cần nghiệm thu |
| --- | --- | --- |
| Tra cứu, chi tiết kanji và từ · Khách, Learner | FR-202, FR-203, FR-204 Must; FR-209 Could | Tìm theo chữ Nhật, kana, romaji, tiếng Việt, Hán-Việt. Kanji có âm, bộ thủ, nét, từ thường gặp, cấp và chủ đề; từ có furigana, ví dụ và audio. Tách dữ liệu công khai khỏi mức thuộc cá nhân. |
| Chủ đề và mục học · Learner | FR-205 Must; FR-304 Should | Lọc theo cấp, xem mức thuộc từng mục và tỷ lệ của chủ đề; gợi ý lộ trình nhưng không khóa chủ đề. Luyện viết cả từ dùng thành phần BF-02. |
| Nhập, sửa nội dung và quản lý chủ đề · Biên tập viên | FR-206, FR-207, FR-210 Must | Nhập CSV/JSON và báo lỗi đến dòng; hiển thị kết quả nhập một phần. Sửa nội dung, xác nhận nghĩa chưa kiểm, xem lịch sử. Nhập lại giữ phần đã sửa tay và kết quả học theo BR-19. |
| Báo lỗi và hàng chờ xử lý · Learner, Biên tập viên, Admin | FR-208 Must | Dùng một hộp thoại báo lỗi cho các loại nội dung. Mỗi người chỉ có một báo cáo OPEN cho cùng mục; gửi báo lỗi không tự gỡ mục. Đúng vai trò xử lý, ghi lý do và phản hồi qua BF-01. |
| Nguồn dữ liệu, dashboard và tài nguyên · Khách, Biên tập viên | FR-905 Must; FR-807 Should; FR-903 Could | Công khai nguồn, giấy phép và tuyên bố không liên kết tổ chức thi. Dashboard biên tập hiển thị nội dung của mình và hàng đợi đúng quyền; tài nguyên có nguồn. |

## BF-04 · Ngữ pháp, ngân hàng câu hỏi và đề thi

| Màn hình / vai trò | Mã và ưu tiên | Hành vi cần nghiệm thu |
| --- | --- | --- |
| Soạn ngữ pháp và quản lý phiên bản · Biên tập viên | FR-501, FR-502, FR-505, FR-604 Must; FR-606 Should | Soạn lời giải thích, cấu trúc, thứ tự, ví dụ, nguồn và hai dạng bài tập. Tạo phiên bản mới, xem lịch sử, xóa nháp, đăng phiên bản đủ điều kiện và lưu trữ điểm ngữ pháp theo trạng thái. Bài tập gắn với phiên bản ngữ pháp. |
| Ngân hàng câu hỏi và nhóm câu · Biên tập viên | FR-601, FR-602, FR-605 Must | Tạo câu hỏi, gắn tư liệu và nhóm dùng chung. Nội dung đã được đề đã đăng/gỡ/lưu trữ sử dụng phải theo quy tắc khóa sửa và nhân bản. |
| Soạn, đăng, nhân bản và lưu trữ đề · Biên tập viên | FR-603, FR-604, FR-605 Must; FR-606 Should | Soạn N5/N4, đề rút gọn hoặc đầy đủ, phân phần và thời gian, chọn cả nhóm câu. Hiện checklist trước khi đăng. Lưu trữ theo trạng thái; đề đầy đủ cần thông số được chốt ở Phụ lục A. |
| Kho đề, làm bài, kết quả và lịch sử · Learner | FR-607, FR-608 Must; FR-609 Should | Chọn Luyện/Thi thử, lưu câu trả lời, tiếp tục lượt dở hoặc bỏ có xác nhận. Thi thử dùng thời hạn và phần hiện tại từ backend, khóa phần đã kết thúc và ẩn đáp án đến lúc nộp. Kết quả hiển thị điểm từng nhóm và điều kiện đỗ riêng; đề rút gọn ghi rõ kết quả dự phóng. |
| Hàng hậu kiểm và khôi phục · Admin | FR-610 Must | Lọc nội dung cần kiểm, gồm nội dung AI hỗ trợ. Đánh dấu, gỡ kèm lý do hoặc khôi phục. Gỡ câu/nhóm loại khỏi đề mới và hiển thị các đề bị ảnh hưởng để Admin quyết định. Đề bị gỡ có ngoại lệ cho lượt đang làm và bài giao đang mở; không làm mất tiến độ ngữ pháp. |

## BF-05 · Giáo viên và lớp học

| Màn hình / vai trò | Mã và ưu tiên | Hành vi cần nghiệm thu |
| --- | --- | --- |
| Đơn giáo viên · Learner | FR-701 Must | Nộp đơn, theo dõi trạng thái và rút khi đang chờ. Hiện lý do từ chối; cho nộp lại khi hợp lệ. Chặn nộp thêm khi đang chờ, đã duyệt hoặc bị tạm ngưng. |
| Quản lý giáo viên và hồ sơ công khai · Admin, Guest | FR-702 Must, phần tạm ngưng/khôi phục; FR-703 Should | Tạm ngưng phải có lý do, ẩn hồ sơ và lưu trữ lớp. Khôi phục giáo viên không tự mở lại lớp. Khi làm danh bạ, lọc theo khu vực/chuyên môn và chỉ hiện thông tin công khai được phép. |
| Lớp của tôi, chi tiết và thành viên · Teacher, Learner | FR-704, FR-705 Must | Tạo, sửa, lưu trữ, khôi phục và đổi mã sáu ký tự; mã cũ hết hiệu lực. Trước khi vào lớp, Learner thấy thông tin nào sẽ chia sẻ cho Teacher. Xử lý mã sai, lớp đầy 50, lớp lưu trữ, bị chặn, rời lớp và bỏ chặn. Giữ nhãn học viên đã rời lớp ở bảng điểm cũ. |
| Giao bài, làm bài và theo dõi · Teacher, Learner | FR-706, FR-708 Must; FR-707 Should | Bốn loại bài giao theo v1.3, hạn tương lai theo giờ Việt Nam, sửa hạn chỉ khi mở. Learner vào sau vẫn thấy bài mở. Nộp trễ vẫn nhận khi còn mở; đóng bài chuyển lượt chưa nộp sang Bỏ lỡ. Đề sinh tự động có nhánh thiếu câu theo phần và ở ngoài kho đề. |
| Bảng điểm, chi tiết học viên và dashboard · Teacher | FR-709 Must; FR-806 Should | Lọc trạng thái, hiện cờ nộp trễ độc lập, xem tiến độ được phép, nhập nhận xét và xuất CSV. Dashboard lấy số lớp, thành viên, bài mở và bài chưa nộp theo quyền. |
| Nhắc bài và đấu nhóm · Teacher, Learner | FR-710, FR-711 Could | Email nhắc là tác vụ backend nên không cần một màn riêng. Khi làm đấu nhóm, hỗ trợ 2–5 đội, không lưu tên người chơi. |

## Thứ tự triển khai khi có hợp đồng

1. **BF-01** xây phiên đăng nhập, phân quyền và thông báo dùng chung. Các luồng khác dùng public export của feature sở hữu.
2. **BF-02, BF-03 và BF-04** có thể làm song song theo từng lát cắt đã có hợp đồng. Dữ liệu từ điển và phiên bản ngữ pháp cấp cho luyện tập. Hoàn tất luồng Guest tra cứu và Learner học/ôn trước các phần tùy chọn.
3. **BF-05** bắt đầu với đơn và lớp/thành viên. Phần giao và chấm bài cần kết quả viết/ngữ pháp của BF-02, lượt thi thử của BF-04 và thông báo của BF-01. Hệ thống quyết định trạng thái bài làm; frontend hiển thị hoặc điều hướng sang feature có trách nhiệm.

Mỗi nhóm màn cần kiểm trạng thái tải, rỗng, lỗi, thiếu quyền, thao tác bàn phím và độ rộng 360 px. Tiêu chí có dữ liệu, quyền hoặc vòng đời được thử với phản hồi theo OpenAPI đã duyệt. Mức Must được ưu tiên; bảng vẫn truy vết các mục Should và Could của v1.3.

## Cần làm rõ trước khi nối dữ liệu

- Hợp đồng chung cần chốt phiên đăng nhập và xác thực, hai dạng lỗi mạng/lỗi nghiệp vụ, ID, phân trang, danh mục trạng thái và thời gian.
- BF-03 cần làm rõ khả năng Guest mở chi tiết từ giữa phần mô tả BF-03 và BR-11.
- BF-04 cần thông số đề đầy đủ ở Phụ lục A. BF-02 cần kết quả spike chấm nét nếu nhóm đổi BR-14.
- BF-05 cần hợp đồng cho thao tác lớp và trạng thái bài giao cùng cách nhận kết quả từ BF-02/BF-04; các thao tác nhạy cảm và xuất CSV phải dùng quyền backend.

## Đường dẫn từ bản xem trước đến mã

| Luồng | Thư mục dưới `frontend/src/features/` | Kịch bản mẫu |
| --- | --- | --- |
| BF-01 | `account/` | Đăng nhập mẫu, hồ sơ, OTP thử, quản lý tài khoản, duyệt đơn, thông báo, góp ý |
| BF-02 | `practice/` | Bảng kana, audio mẫu, viết bằng chuột hoặc chạm, quiz, ngữ pháp, ôn tập và tiến độ |
| BF-03 | `dictionary/` | Tra cứu, xem chi tiết và chủ đề, nhập và sửa dữ liệu, báo lỗi, nguồn dữ liệu |
| BF-04 | `exams/` | Luyện, Thi thử, lưu lượt, kết quả, lịch sử, soạn nội dung và hậu kiểm |
| BF-05 | `classes/` | Đơn, danh bạ, quản lý lớp, giao và làm bài, bảng điểm, CSV và đấu nhóm |

Các mục chấm nét chuẩn, xác thực thật, quyền theo bản ghi, đồng bộ dữ liệu giữa thiết bị, thông báo email và ngân hàng nội dung chính thức cần backend cùng OpenAPI đã duyệt. Đề đầy đủ cần nhóm chốt Phụ lục A.
