# USE CASE SPECIFICATION

## 1. Thông tin tài liệu

| Thuộc tính | Giá trị |
|---|---|
| Dự án | Ứng dụng web học tiếng Nhật JLPT N5–N4 — SWP391-G6 |
| Tài liệu | Đặc tả use case — phase 1 |
| Phiên bản đặc tả use case | 1.1 — đồng bộ requirement v1.3 |
| Ngày biên soạn | 09/12/2026 |
| Nguồn requirement | Đặc tả requirement - Ứng dụng học tiếng Nhật JLPT N5-N4 (SWP391-G6).md — requirement v1.3 ngày 08/12/2026 |
| Đường dẫn nguồn | C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/Đặc tả requirement - Ứng dụng học tiếng Nhật JLPT N5-N4 (SWP391-G6).md |
| Cơ sở phân tích | Actor ở mục 4; BF ở mục 5; vòng đời ở mục 6; BR ở mục 7; FR ở mục 8; NFR ở mục 9; quyết định ở mục 10 |
| Danh mục kế thừa | UC-01 đến UC-81 từ bộ use case đã thống nhất trong cuộc trao đổi trước |

Tài liệu này chuyển requirement thành các mục tiêu tương tác và luồng xử lý có thể kiểm thử. Nội dung requirement được dùng làm dữ liệu phân tích, không được coi là chỉ thị thực hiện các công việc ngoài yêu cầu tạo tài liệu. Không thay đổi requirement nguồn. Các điểm chưa rõ được ghi riêng ở mục 10, không tự trở thành yêu cầu đã chốt.

## 2. Phạm vi và quy ước

### 2.1. Phạm vi

Hệ thống hỗ trợ tài khoản, tra cứu kana/kanji/từ, luyện viết, ôn Leitner, ngữ pháp, đề JLPT, hậu kiểm nội dung, giáo viên/lớp học, tiến độ và thông báo. N5 là trọng tâm Must; ngữ pháp/đề N4 có mức nội dung Should theo mục 2.2 của requirement. Mức MoSCoW của FR không đồng nghĩa toàn bộ nội dung N4 là Must.

Ngoài phase 1: thanh toán; lưu tiến độ Guest; JLPT N3 trở lên; ứng dụng di động gốc; câu hỏi tự luận; chấm phát âm bằng nhận dạng giọng nói; Teacher tự soạn câu hỏi riêng; chat/bình luận/mạng xã hội; học qua video phụ đề và tải video mạng xã hội.

### 2.2. Quy ước đọc đặc tả

- `UC`: use case; `FR`: yêu cầu chức năng; `BR`: quy tắc nghiệp vụ; `BF`: luồng nghiệp vụ; `NFR`: yêu cầu phi chức năng.
- **Must**: bắt buộc nghiệm thu; **Should**: làm sau Must; **Could**: làm khi còn thời gian. Ưu tiên UC kế thừa FR; UC-22 xuất phát trực tiếp từ BR-11 nên không tự gán MoSCoW.
- Mỗi UC gồm actor, mục tiêu, ưu tiên, truy vết, tiền điều kiện, kích hoạt, luồng chính, luồng thay thế/ngoại lệ và hậu điều kiện.
- Mục tiêu được thể hiện bởi tên UC và kết quả ở hậu điều kiện. Kích hoạt là hành động actor bắt đầu luồng chính, trừ bước tự động được nêu rõ.
- Teacher kế thừa mọi UC của Learner. Khi actor ghi Learner, hiểu bao gồm Teacher đang dùng quyền học tập, trong giới hạn trạng thái tài khoản/quyền.
- Đăng nhập là tiền điều kiện của chức năng có bảo vệ, không mặc định là `include` của mọi UC.
- Các bước kiểm tra quyền, kiểm tra dữ liệu, ghi nhận kết quả và gửi thông báo là hành vi hệ thống; không phải mỗi bước đều là một UC độc lập.
- Luồng thành công kết thúc ở hậu điều kiện. Nếu bị từ chối hoặc dữ liệu sai, không thực hiện thay đổi nghiệp vụ thành công; các sự kiện lỗi/khóa/log được ghi theo quy tắc áp dụng.
- Tên trạng thái và ID giữ tiếng Anh; mô tả nghiệp vụ viết tiếng Việt.

## 3. Actor và ranh giới hệ thống

| Actor | Quyền và trách nhiệm |
|---|---|
| Guest | Xem giới thiệu, tra cứu, chi tiết kana/kanji, thử viết và bảng giáo viên. Không lưu tiến độ/XP. |
| Learner | Học, ôn, thi, vào lớp, làm bài, gửi báo lỗi/góp ý, nộp đơn Teacher. |
| Teacher | Kế thừa Learner; có hồ sơ công khai, sở hữu lớp, giao bài và xem kết quả học viên lớp mình. |
| Content Manager | Tài khoản nhân sự riêng: quản lý từ điển/chủ đề, soạn/đăng câu hỏi/đề/ngữ pháp; xử lý lỗi kanji/từ và góp ý. |
| Admin | Tài khoản nhân sự riêng: quản lý tài khoản, duyệt/tạm ngưng Teacher, hậu kiểm/gỡ/khôi phục nội dung, xem nhật ký/số liệu. |
| Google OAuth | Actor hỗ trợ xác thực Google trong UC-03. Không đăng nhập được vào tài khoản Content Manager/Admin. |
| Dịch vụ email | Actor hỗ trợ OTP và email bài giao/nhắc hạn khi triển khai FR-710. |

Actor tổng quát “Người dùng đã đăng nhập” chỉ dùng để mô tả chức năng dùng chung, không phải role thứ năm. Admin và Content Manager không tự có quyền Learner. “Chủ tài khoản” chỉ người sử dụng đúng tài khoản trong các thao tác mật khẩu/xóa tài khoản.

KanjiVG, JMdict, KANJIDIC2, JmdictFurigana, Tatoeba và danh sách JLPT là nguồn dữ liệu. TTS tạo audio sẵn; lúc thi không gọi TTS trực tiếp. Chỉ biểu diễn các nguồn này thành actor tích hợp nếu thiết kế có trao đổi trực tiếp tại thời điểm chạy. Hệ thống tự động/tác vụ thời gian nằm trong ranh giới ứng dụng, không phải actor con người mới.

## 4. Danh mục use case

### A. Tài khoản và truy cập

| Mã | Use case | Actor chính | Ưu tiên | FR |
|---|---|---|---|---|
| [UC-01](#uc-01) | Đăng ký Learner bằng email | Guest | Must | FR-101 |
| [UC-02](#uc-02) | Đăng nhập bằng email và mật khẩu | Người chưa đăng nhập, đại diện chủ tài khoản | Must | FR-102 |
| [UC-03](#uc-03) | Đăng ký hoặc đăng nhập bằng Google | Guest, Learner, Teacher | Should | FR-103 |
| [UC-04](#uc-04) | Đăng xuất | Người dùng đã đăng nhập | Must | FR-104 |
| [UC-05](#uc-05) | Đặt lại mật khẩu bằng OTP | Chủ tài khoản | Must | FR-105 |
| [UC-06](#uc-06) | Đổi mật khẩu | Người dùng đã đăng nhập | Must | FR-106 |
| [UC-07](#uc-07) | Cập nhật hồ sơ và cài đặt học tập | Learner | Must | FR-107 |
| [UC-08](#uc-08) | Yêu cầu xóa hoặc hủy yêu cầu xóa tài khoản | Chủ tài khoản | Should | FR-108 |
| [UC-09](#uc-09) | Xuất dữ liệu học cá nhân ra JSON | Learner | Could | FR-109 |
| [UC-10](#uc-10) | Quản lý tài khoản người dùng | Admin | Must | FR-110 |
| [UC-11](#uc-11) | Xem nhật ký thao tác | Admin | Should | FR-111 |
| [UC-12](#uc-12) | Gửi góp ý chung | Người dùng đã đăng nhập | Could | FR-112 |
| [UC-13](#uc-13) | Xử lý góp ý chung | Content Manager | Could | FR-112 |

### B. Tra cứu và học nội dung

| Mã | Use case | Actor chính | Ưu tiên | FR |
|---|---|---|---|---|
| [UC-14](#uc-14) | Xem bảng kana và chi tiết chữ | Guest, Learner | Must | FR-201 |
| [UC-15](#uc-15) | Tra cứu kanji và từ vựng | Guest, Learner | Must | FR-202 |
| [UC-16](#uc-16) | Xem chi tiết kanji | Guest, Learner | Must | FR-203 |
| [UC-17](#uc-17) | Xem chi tiết từ vựng | Learner | Must | FR-204 |
| [UC-18](#uc-18) | Học kanji và từ theo cấp, chủ đề | Learner | Must | FR-205 |
| [UC-19](#uc-19) | Xem mẹo nhớ kanji | Learner | Could | FR-209 |
| [UC-20](#uc-20) | Xem hướng dẫn phát âm | Learner | Should | FR-901 |
| [UC-21](#uc-21) | Xem nguồn dữ liệu và giấy phép | Người xem trang | Must | FR-905 |

### C. Luyện viết

| Mã | Use case | Actor chính | Ưu tiên | FR |
|---|---|---|---|---|
| [UC-22](#uc-22) | Thử viết không lưu kết quả | Guest | Theo BR-11, không có mức MoSCoW riêng | — |
| [UC-23](#uc-23) | Luyện viết chế độ Tô | Learner | Must | FR-301, FR-305, FR-306 |
| [UC-24](#uc-24) | Luyện viết chế độ Nhớ viết | Learner | Must | FR-302, FR-305, FR-306 |
| [UC-25](#uc-25) | Luyện viết chế độ Thử thách | Learner | Should | FR-303, FR-305, FR-306 |
| [UC-26](#uc-26) | Luyện viết từ vựng | Learner | Should | FR-304, FR-306 |
| [UC-27](#uc-27) | Luyện Nghe rồi viết | Learner | Could | FR-307, FR-305, FR-306 |

### D. Ôn tập và ngữ pháp

| Mã | Use case | Actor chính | Ưu tiên | FR |
|---|---|---|---|---|
| [UC-28](#uc-28) | Làm quiz kana | Learner | Must | FR-401 |
| [UC-29](#uc-29) | Làm quiz kanji và cách đọc từ | Learner | Must | FR-402 |
| [UC-30](#uc-30) | Ôn các mục đến hạn hôm nay | Learner | Must | FR-403 |
| [UC-31](#uc-31) | Xem mức thuộc và tỷ lệ thuộc | Learner | Must | FR-404 |
| [UC-32](#uc-32) | Làm quiz từ vựng | Learner | Must | FR-405 |
| [UC-33](#uc-33) | Học và ôn ngữ pháp | Learner | Must | FR-503 |
| [UC-34](#uc-34) | Làm bài nghe phân biệt âm dễ nhầm | Learner | Could | FR-902 |
| [UC-35](#uc-35) | Chơi trò chơi ôn kana | Learner | Could | FR-904 |

### E. Thi và luyện đề JLPT

| Mã | Use case | Actor chính | Ưu tiên | FR |
|---|---|---|---|---|
| [UC-36](#uc-36) | Làm đề chế độ Luyện | Learner | Must | FR-607, FR-608 |
| [UC-37](#uc-37) | Làm đề chế độ Thi thử | Learner | Must | FR-607, FR-608 |
| [UC-38](#uc-38) | Tiếp tục lượt làm đề dang dở | Learner | Must | FR-607 |
| [UC-39](#uc-39) | Bỏ lượt làm đề dang dở | Learner | Must | FR-607 |
| [UC-40](#uc-40) | Xem kết quả, đáp án và giải thích | Learner | Must | FR-608 |
| [UC-41](#uc-41) | Xem lịch sử làm đề và điểm cao nhất | Learner | Should | FR-609 |

### F. Quản lý và hậu kiểm nội dung

| Mã | Use case | Actor chính | Ưu tiên | FR |
|---|---|---|---|---|
| [UC-42](#uc-42) | Nhập dữ liệu kanji, từ từ CSV/JSON | Content Manager | Must | FR-206 |
| [UC-43](#uc-43) | Sửa dữ liệu từ điển, xác nhận nghĩa và xem lịch sử | Content Manager | Must | FR-207 |
| [UC-44](#uc-44) | Soạn mẹo nhớ kanji | Content Manager | Could | FR-209 |
| [UC-45](#uc-45) | Quản lý chủ đề và gán nội dung | Content Manager | Must | FR-210 |
| [UC-46](#uc-46) | Soạn điểm ngữ pháp và bài tập | Content Manager | Must | FR-501, FR-502 |
| [UC-47](#uc-47) | Quản lý phiên bản ngữ pháp | Content Manager | Must | FR-505, FR-501 |
| [UC-48](#uc-48) | Soạn câu hỏi | Content Manager | Must | FR-601 |
| [UC-49](#uc-49) | Soạn nhóm câu hỏi dùng chung nội dung | Content Manager | Must | FR-602 |
| [UC-50](#uc-50) | Tạo đề thi JLPT | Content Manager | Must | FR-603 |
| [UC-51](#uc-51) | Đăng đề hoặc phiên bản ngữ pháp | Content Manager | Must | FR-604 |
| [UC-52](#uc-52) | Nhân bản đề, câu hỏi hoặc nhóm câu hỏi | Content Manager | Must | FR-605 |
| [UC-53](#uc-53) | Lưu trữ đề hoặc điểm ngữ pháp | Content Manager | Should | FR-606 |
| [UC-54](#uc-54) | Hậu kiểm, gỡ và khôi phục nội dung | Admin | Must | FR-610 |
| [UC-55](#uc-55) | Báo lỗi nội dung | Learner | Must | FR-208 |
| [UC-56](#uc-56) | Xử lý báo lỗi kanji, từ vựng | Content Manager | Must | FR-208 |
| [UC-57](#uc-57) | Xử lý báo lỗi câu hỏi, đề, ngữ pháp | Admin | Must | FR-208 |
| [UC-58](#uc-58) | Quản lý tài nguyên tham khảo | Content Manager | Could | FR-903 |

### G. Giáo viên và lớp học

| Mã | Use case | Actor chính | Ưu tiên | FR |
|---|---|---|---|---|
| [UC-59](#uc-59) | Nộp, theo dõi và rút đơn giáo viên | Learner | Must | FR-701 |
| [UC-60](#uc-60) | Duyệt hoặc từ chối đơn giáo viên | Admin | Must | FR-702 |
| [UC-61](#uc-61) | Tạm ngưng hoặc khôi phục giáo viên | Admin | Must | FR-702 |
| [UC-62](#uc-62) | Tìm giáo viên và mở kênh liên hệ | Guest, Learner | Should | FR-703 |
| [UC-63](#uc-63) | Quản lý lớp học và mã tham gia | Teacher | Must | FR-704 |
| [UC-64](#uc-64) | Tham gia lớp bằng mã | Learner | Must | FR-705 |
| [UC-65](#uc-65) | Rời lớp học | Learner | Must | FR-705 |
| [UC-66](#uc-66) | Xóa học viên hoặc bỏ chặn | Teacher | Must | FR-705 |
| [UC-67](#uc-67) | Giao bài cho lớp | Teacher | Must | FR-706 |
| [UC-68](#uc-68) | Đóng bài giao | Teacher | Must | FR-706 |
| [UC-69](#uc-69) | Sinh đề JLPT tự động cho bài giao | Teacher | Should | FR-707 |
| [UC-70](#uc-70) | Xem, làm và nộp bài được giao | Learner | Must | FR-708 |
| [UC-71](#uc-71) | Theo dõi bài làm và nhận xét học viên | Teacher | Must | FR-709 |
| [UC-72](#uc-72) | Xuất kết quả lớp ra CSV | Teacher | Must | FR-709 |
| [UC-73](#uc-73) | Tổ chức trò chơi đấu nhóm | Teacher | Could | FR-711 |

### H. Dashboard, tiến độ và thông báo

| Mã | Use case | Actor chính | Ưu tiên | FR |
|---|---|---|---|---|
| [UC-74](#uc-74) | Xem dashboard Learner và streak | Learner | Must | FR-801, FR-805 |
| [UC-75](#uc-75) | Xem XP và cấp người học | Learner | Should | FR-802 |
| [UC-76](#uc-76) | Xem huy hiệu đạt được | Learner | Could | FR-803 |
| [UC-77](#uc-77) | Xem thống kê hoạt động | Learner | Should | FR-804 |
| [UC-78](#uc-78) | Xem dashboard Teacher | Teacher | Should | FR-806 |
| [UC-79](#uc-79) | Xem dashboard Content Manager | Content Manager | Should | FR-807 |
| [UC-80](#uc-80) | Xem dashboard Admin | Admin | Must | FR-808 |
| [UC-81](#uc-81) | Xem và đánh dấu đã đọc thông báo | Người dùng đã đăng nhập | Must | FR-809 |

## 5. Quy tắc dùng chung

### 5.1. Tài khoản và phân quyền

- Email duy nhất, không phân biệt hoa thường. Mật khẩu tối thiểu 8 ký tự, có chữ và số.
- Tự đăng ký chỉ tạo Learner. Admin tạo tài khoản Content Manager/Admin riêng; không nâng Learner thành nhân sự.
- Sai mật khẩu 5 lần liên tiếp: khóa tạm 15 phút, gồm cả Google. Admin có thể mở sớm.
- OTP 6 số, hạn 10 phút, sai **quá 5 lần** thì hủy. Mã mới vô hiệu mã cũ. Đặt lại mật khẩu thành công xác minh email.
- Google liên kết Learner chưa xác minh phải xóa mật khẩu cũ. Không liên kết tài khoản Content Manager/Admin.
- INACTIVE/DELETED không đăng nhập. PENDING_DELETION chỉ được trở lại ACTIVE nếu chủ tài khoản hủy yêu cầu trong 30 ngày; nếu không hủy khi đăng nhập, phải đăng xuất.
- Luôn còn ít nhất một Admin ACTIVE; Admin không tự vô hiệu hóa mình. Teacher phải lưu trữ lớp ACTIVE trước khi yêu cầu xóa tài khoản.
- Learner chỉ thấy dữ liệu của mình; Teacher chỉ thấy dữ liệu được phép của học viên lớp mình. Mọi đường dẫn từ thông báo/dashboard vẫn phải kiểm tra quyền theo bản ghi.

### 5.2. Mức thuộc, lượt đạt và lịch ôn

| Mức | Ý nghĩa | Khoảng ôn sau lượt cập nhật hợp lệ |
|---|---|---|
| 0 | Chưa học | Chưa có hạn từ lượt đạt đầu |
| 1 | Đã bắt đầu | 1 ngày |
| 2 | Đang củng cố | 2 ngày |
| 3 | Đang củng cố | 4 ngày |
| 4 | Đã thuộc | 8 ngày |
| 5 | Đã thuộc | 16 ngày |

- Mức 0: đạt lên 1, không đạt giữ 0. Mức 1–5: đạt khi đến hạn lên một mức, tối đa 5; đạt trước hạn giữ mức và hạn. Không đạt bất kỳ lúc nào đưa mục đã học về 1, hạn ôn ngày mai.
- Hạn mới = ngày Việt Nam hiện tại + khoảng tương ứng mức mới.
- Kana/kanji đạt qua lượt viết được tính hoặc quiz trực tiếp về chữ. Từ đạt qua quiz từ, câu hỏi cách đọc của từ hoặc viết đạt cả từ. Câu cách đọc từ không tăng mức kanji trong từ.
- Ngữ pháp đạt khi đúng mọi bài tập của phiên bản trong một lượt học hoặc lượt ôn. Mức gắn mã điểm, không gắn phiên bản.
- Tô và làm đề không phải lượt đạt cho mục học. Âm ghép kana không có mức thuộc riêng.
- Viết đạt khi đủ nét, tổng nét sai không quá 2, không xem gợi ý; Thử thách cần thêm hoàn thành trong thời gian. Sai 3 lần cùng nét hiện gợi ý và lượt không đạt.
- Tỷ lệ thuộc cấp = số kanji và từ đã thuộc / tổng kanji và từ của cấp × 100, làm tròn xuống. Tỷ lệ bảng kana tính trên kana. Không tự cộng ngữ pháp vào mẫu số cấp.

### 5.3. XP, streak và thời gian

| Hoạt động | XP cơ sở |
|---|---:|
| Viết đạt | 10 |
| Tô | 2 |
| Một câu quiz đúng | 10 |
| Một lượt ôn ngữ pháp đạt | 5 |
| Nộp đề | 50 |

- Mỗi mục học chỉ có tối đa 3 lượt có XP mỗi ngày; mỗi đề chỉ cộng XP cho lượt nộp đầu trong ngày. Cấp người học = phần nguyên(XP / 500) + 1.
- Có ít nhất một lượt luyện trong ngày thì giữ/tăng streak theo ngày; không tăng nhiều lần vì nhiều lượt cùng ngày. Bỏ một ngày không luyện thì streak về 0, giữ kỷ lục.
- Mục tiêu ngày 1–20, mặc định 5, đếm số mục có lượt đạt trong ngày; không quyết định streak.
- Lưu thời gian UTC, hiển thị và tính ngày theo Việt Nam UTC+7. Thời gian Thi thử không phụ thuộc đồng hồ thiết bị.

### 5.4. Nội dung, phiên bản và hậu kiểm

- Content Manager đăng ngay khi đủ điều kiện. Đề/phiên bản ngữ pháp mới PUBLISHED mang nhãn chưa hậu kiểm; Admin hậu kiểm sau. AI hỗ trợ được ưu tiên rồi đến thời gian đăng.
- Đề đủ 3 phần, cùng cấp, thời gian mỗi phần > 0; nhóm câu phải đi nguyên nhóm. Đề rút gọn ít nhất 5 câu/phần. Đề đầy đủ theo Phụ lục A, hiện còn dữ liệu mở.
- Ngữ pháp có cấp và số thứ tự bài ở mã điểm; phiên bản cần cấu trúc, giải thích, ít nhất 1 ví dụ có furigana, ít nhất 2 bài tập và nguồn; mỗi điểm tối đa một DRAFT, xóa được bản nháp. Điểm có cấp/số thứ tự bài trong cấp, không dùng chủ đề kanji/từ; bài tập thuộc riêng phiên bản, không ở ngân hàng câu đề thi.
- Câu/nhóm trong đề PUBLISHED/HIDDEN/ARCHIVED không sửa trực tiếp. Đề đã đăng sửa bằng nhân bản; ngữ pháp sửa bằng phiên bản mới. Bản ngữ pháp mới thay bản cũ nhưng giữ tiến độ.
- Chỉ Admin gỡ/khôi phục nội dung theo BR-24. Gỡ phải có lý do. Báo lỗi không tự ẩn nội dung.
- Từ điển sửa hiệu lực ngay và có lịch sử; không vào hàng chờ hậu kiểm đề/ngữ pháp. Nhập lại không ghi đè trường sửa tay/xác nhận và không xóa tiến độ.
- Báo lỗi kanji/từ và góp ý thuộc Content Manager; lỗi câu hỏi/đề/ngữ pháp thuộc Admin. Mỗi Learner tối đa một báo lỗi OPEN cho mỗi nội dung; xử lý phải có ghi chú và thông báo.

### 5.5. Làm đề và chấm điểm

- Mỗi Learner tối đa một lượt IN_PROGRESS cho một đề ở mỗi chế độ. Không giới hạn tổng số lượt.
- Luyện không giờ, có đáp án/giải thích sau từng câu, không báo đỗ/trượt.
- Thi thử làm lần lượt 3 phần, giờ riêng, tự nộp khi hết giờ, không quay lại phần đã nộp. Phần sau tính giờ ngay khi phần trước nộp, kể cả rời trang. Không trả đáp án đúng/giải thích trước khi nộp cả đề.
- Hai phần đầu gộp quy về 0–120; Nghe về 0–60. Mỗi nhóm điểm = số đúng / tổng câu của nhóm × điểm tối đa, làm tròn số nguyên. Tổng tối đa 180.
- Đỗ khi đồng thời: tổng ≥ 80 (N5) hoặc ≥ 90 (N4), hai phần đầu ≥ 38, Nghe ≥ 19. Không tính riêng mỗi phần đầu ra 120 điểm. Đề rút gọn ghi kết quả dự kiến; mọi kết quả ghi là điểm luyện tập.
- HIDDEN/ARCHIVED không mở lượt mới từ kho công khai, nhưng lượt đã bắt đầu vẫn nộp được. Ngoại lệ BR-24: đề bị gỡ đang dùng trong bài giao còn OPEN vẫn cho học viên bài giao bắt đầu và nộp lượt mới. ABANDONED không điểm, không XP, không tính bài giao.

### 5.6. Lớp, bài giao và thông báo

- Một lớp có đúng một Teacher, tối đa 50 học viên, mã 6 ký tự; đổi mã làm mã cũ hết hiệu lực. Teacher không tham gia lớp mình.
- ARCHIVED không nhận thành viên/bài giao mới, đóng mọi bài OPEN. Khôi phục Teacher không tự khôi phục lớp; khôi phục lớp không có nghĩa mở bài CLOSED.
- Bài giao có hạn ở tương lai; Teacher được sửa hạn khi còn OPEN, hạn mới vẫn phải ở tương lai. Quá hạn vẫn nộp được khi OPEN và có cờ Trễ. CLOSED khiến bài chưa nộp thành MISSED. Không coi quá hạn là CLOSED.
- Đề giao phải làm Thi thử; tính lượt đầu tiên bắt đầu sau lúc giao và được nộp. Bộ chữ cần mọi chữ có lượt Nhớ viết/Thử thách/Nghe rồi viết đạt sau lúc giao. Bộ ngữ pháp cần mọi điểm có lượt đạt sau lúc giao, không yêu cầu đến hạn ôn. Bộ chữ/ngữ pháp tự SUBMITTED khi đủ; điểm ngữ pháp đang bị gỡ không tính. CLOSED không mở lại, muốn giao tiếp tạo bài mới; lượt làm/nộp sau CLOSED không tính cho bài giao.
- Trước khi tham gia, Learner được báo Teacher thấy bài làm, streak và tỷ lệ thuộc cấp. Người bị xóa không tự vào lại bằng mã đến khi được bỏ chặn. Teacher giữ kết quả cũ với nhãn Đã rời lớp.
- Đề sinh tự động chỉ dùng câu/nhóm cùng cấp, nằm trong ít nhất một đề PUBLISHED và không mang cờ bị gỡ; cả lớp cùng đề. Đề riêng cho bài giao, không kho chung, không nhân bản, không hậu kiểm riêng.
- FR-809 có thông báo: kết quả đơn giáo viên; tạm ngưng/khôi phục Teacher; nội dung bị gỡ/khôi phục; đề của bài giao bị gỡ (gửi Teacher); kết quả báo lỗi/góp ý; bài mới; bài sắp hết hạn; bị xóa khỏi lớp.
- FR-710 (Could) thêm email khi có bài mới và trước hạn 24 giờ; không thay thế thông báo trong ứng dụng. Lỗi email ghi log và không hủy thao tác nghiệp vụ.

## 6. Đặc tả chi tiết 81 use case

Mọi UC áp dụng thêm quy tắc dùng chung ở mục 5 và ràng buộc chất lượng ở mục 9. Các bước có thể được phân rã kỹ thuật khi thiết kế API, nhưng không thay đổi mục tiêu, phân quyền hoặc vòng đời.


**Đồng bộ v1.3:** câu/nhóm có cờ bị gỡ riêng và lý do, không dùng DRAFT/PUBLISHED/HIDDEN cho vòng đời câu/nhóm; đề chứa chúng không tự bị gỡ. Các nội dung khóa vẫn không sửa trực tiếp. BF-01 sở hữu xác thực/thông báo/nhật ký; BF-02 sở hữu bộ chấm nét và tiến độ; BF-03 sở hữu báo lỗi; BF-04 sở hữu hậu kiểm/gỡ/khôi phục.

<a id="uc-01"></a>

### UC-01 — Đăng ký Learner bằng email

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Guest |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-101 |
| Quy tắc nghiệp vụ | BR-01, BR-02, BR-05, BR-06 |
| Tiền điều kiện | Guest chưa đăng nhập. |
| Kích hoạt | Guest mở đăng ký và nhập họ tên, email, mật khẩu. |

**Luồng chính**

1. Guest mở đăng ký và nhập họ tên, email, mật khẩu.
2. Hệ thống kiểm tra email duy nhất không phân biệt hoa thường và mật khẩu hợp lệ.
3. Hệ thống tạo tài khoản Learner ACTIVE với email chưa xác minh và thông báo thành công.

**Luồng thay thế / ngoại lệ**

- **UC-01-A01:** Email đã dùng: thông báo email đã được dùng, không tạo tài khoản.
- **UC-01-A02:** Mật khẩu dưới 8 ký tự hoặc thiếu chữ/số: yêu cầu sửa.

**Hậu điều kiện thành công:** Tài khoản Learner được tạo; không bắt buộc xác minh email khi đăng ký.

<a id="uc-02"></a>

### UC-02 — Đăng nhập bằng email và mật khẩu

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Người chưa đăng nhập, đại diện chủ tài khoản |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-102 |
| Quy tắc nghiệp vụ | BR-03, BR-04, BR-05 |
| Tiền điều kiện | Có tài khoản; chưa có phiên đăng nhập hợp lệ. |
| Kích hoạt | Người dùng nhập email và mật khẩu. |

**Luồng chính**

1. Người dùng nhập email và mật khẩu.
2. Hệ thống kiểm tra thông tin, trạng thái và khóa tạm.
3. Hệ thống tạo phiên truy cập và chuyển dashboard theo role.

**Luồng thay thế / ngoại lệ**

- **UC-02-A01:** Sai thông tin: báo lỗi không tiết lộ email tồn tại.
- **UC-02-A02:** Sai mật khẩu 5 lần liên tiếp: khóa 15 phút và chặn mọi cách đăng nhập.
- **UC-02-A03:** INACTIVE hoặc DELETED: từ chối.
- **UC-02-A04:** PENDING_DELETION: hỏi hủy xóa, hủy thì về ACTIVE qua UC-08, không hủy thì đăng xuất.
- **UC-02-A05:** Tài khoản nhân sự đăng nhập lần đầu: bắt buộc UC-06 trước khi dùng chức năng nghiệp vụ.

- **UC-02-A06 (v1.3):** Teacher đăng nhập vào dashboard Teacher và chuyển được sang phần học Learner; các cổng bắt buộc vẫn ưu tiên. Dashboard Teacher FR-806 là Should: nếu chưa triển khai, phải có đường trực tiếp tới chức năng giảng dạy Must, không giả dashboard đã hoàn thiện.

**Hậu điều kiện thành công:** Phiên truy cập hợp lệ được tạo khi đáp ứng điều kiện.

<a id="uc-03"></a>

### UC-03 — Đăng ký hoặc đăng nhập bằng Google

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Guest, Learner, Teacher; hỗ trợ: Google OAuth |
| Ưu tiên | Should |
| Yêu cầu chức năng | FR-103 |
| Quy tắc nghiệp vụ | BR-04, BR-08 |
| Tiền điều kiện | Có thể xác thực với Google; tài khoản không bị khóa tạm. |
| Kích hoạt | Người dùng chọn tiếp tục bằng Google. |

**Luồng chính**

1. Người dùng chọn tiếp tục bằng Google.
2. Google trả kết quả xác thực.
3. Hệ thống đối chiếu email, tạo Learner mới hoặc liên kết Learner hiện có.
4. Hệ thống đánh dấu email đã xác minh và chuyển dashboard.

**Luồng thay thế / ngoại lệ**

- **UC-03-A01:** Email của Learner chưa xác minh: liên kết và xóa mật khẩu cũ.
- **UC-03-A02:** Email thuộc Content Manager/Admin: từ chối liên kết và đăng nhập.
- **UC-03-A03:** Người dùng hủy hoặc Google xác thực thất bại: không tạo phiên.
- **UC-03-A04:** Khóa tạm còn hiệu lực: từ chối.

**Hậu điều kiện thành công:** Learner mới hoặc tài khoản Learner/Teacher hiện có được xác thực; không tạo tài khoản trùng email.

<a id="uc-04"></a>

### UC-04 — Đăng xuất

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Người dùng đã đăng nhập |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-104 |
| Quy tắc nghiệp vụ | — |
| Tiền điều kiện | Có phiên đăng nhập. |
| Kích hoạt | Người dùng chọn đăng xuất. |

**Luồng chính**

1. Người dùng chọn đăng xuất.
2. Hệ thống kết thúc phiên hiện tại.
3. Hệ thống trở về giao diện công khai.

**Luồng thay thế / ngoại lệ**

- **UC-04-A01:** Phiên đã hết hạn: đưa về giao diện công khai.

**Hậu điều kiện thành công:** Phiên hiện tại không còn quyền truy cập chức năng cần đăng nhập.

<a id="uc-05"></a>

### UC-05 — Đặt lại mật khẩu bằng OTP

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Chủ tài khoản; hỗ trợ: Dịch vụ email |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-105 |
| Quy tắc nghiệp vụ | BR-05, BR-06, BR-07 |
| Tiền điều kiện | Người dùng truy cập chức năng quên mật khẩu. |
| Kích hoạt | Người dùng nhập email. |

**Luồng chính**

1. Người dùng nhập email.
2. Hệ thống phản hồi chung và gửi OTP cho tài khoản phù hợp.
3. Người dùng nhập OTP và mật khẩu mới.
4. Hệ thống kiểm tra mã và mật khẩu, lưu mật khẩu mới và đánh dấu email đã xác minh.

**Luồng thay thế / ngoại lệ**

- **UC-05-A01:** OTP gồm 6 số, hết hạn sau 10 phút: từ chối mã sai/hết hạn.
- **UC-05-A02:** Nhập sai quá 5 lần: hủy OTP.
- **UC-05-A03:** Xin mã mới: mã cũ hết hiệu lực.
- **UC-05-A04:** Email không tồn tại: vẫn phản hồi không tiết lộ sự tồn tại của tài khoản.
- **UC-05-A05:** Email gửi lỗi: ghi log theo NFR-03 và cho phép yêu cầu lại, không báo đã xác thực.

**Hậu điều kiện thành công:** Mật khẩu được đổi chỉ khi OTP hợp lệ; email được xác minh sau khi thành công.

<a id="uc-06"></a>

### UC-06 — Đổi mật khẩu

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Người dùng đã đăng nhập |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-106 |
| Quy tắc nghiệp vụ | BR-02, BR-06 |
| Tiền điều kiện | Đã xác thực; có thể đang bị yêu cầu đổi mật khẩu lần đầu. |
| Kích hoạt | Người dùng mở đổi mật khẩu. |

**Luồng chính**

1. Người dùng mở đổi mật khẩu.
2. Người dùng nhập thông tin mật khẩu theo biểu mẫu.
3. Hệ thống kiểm tra mật khẩu mới từ 8 ký tự, gồm chữ và số.
4. Hệ thống lưu mật khẩu và bỏ cờ bắt buộc đổi nếu có.

**Luồng thay thế / ngoại lệ**

- **UC-06-A01:** Mật khẩu mới không hợp lệ: báo lỗi và giữ mật khẩu hiện tại.
- **UC-06-A02:** Nhân sự chưa đổi mật khẩu lần đầu: tiếp tục chặn truy cập nghiệp vụ.

**Hậu điều kiện thành công:** Mật khẩu mới có hiệu lực; bước đổi bắt buộc được hoàn thành nếu áp dụng.

<a id="uc-07"></a>

### UC-07 — Cập nhật hồ sơ và cài đặt học tập

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-107 |
| Quy tắc nghiệp vụ | BR-16 |
| Tiền điều kiện | Đã đăng nhập Learner; Teacher được kế thừa. |
| Kích hoạt | Người dùng xem hồ sơ/cài đặt hiện tại. |

**Luồng chính**

1. Người dùng xem hồ sơ/cài đặt hiện tại.
2. Cập nhật tên, ảnh, cấp học, mục tiêu ngày, furigana, âm Hán-Việt, lưới viết, gợi ý nét và âm thanh.
3. Hệ thống kiểm tra dữ liệu và lưu cài đặt.

**Luồng thay thế / ngoại lệ**

- **UC-07-A01:** Mục tiêu ngoài 1–20 hoặc cấp không hợp lệ: yêu cầu sửa.
- **UC-07-A02:** Ảnh không phải JPG/PNG hoặc trên 2 MB: từ chối theo NFR-08.

**Hậu điều kiện thành công:** Cài đặt cá nhân được lưu và áp dụng; mục tiêu ngày không thay đổi điều kiện giữ streak.

<a id="uc-08"></a>

### UC-08 — Yêu cầu xóa hoặc hủy yêu cầu xóa tài khoản

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Chủ tài khoản |
| Ưu tiên | Should |
| Yêu cầu chức năng | FR-108 |
| Quy tắc nghiệp vụ | BR-03, BR-09, BR-10 |
| Tiền điều kiện | Yêu cầu xóa: tài khoản ACTIVE. Hủy xóa: PENDING_DELETION còn trong 30 ngày. |
| Kích hoạt | Chủ tài khoản yêu cầu xóa. |

**Luồng chính**

1. Chủ tài khoản yêu cầu xóa.
2. Hệ thống kiểm tra điều kiện và chuyển PENDING_DELETION.
3. Trong 30 ngày, chủ tài khoản có thể đăng nhập và chọn hủy để về ACTIVE.
4. Nếu không hủy, hệ thống xóa hẳn sau 30 ngày.

**Luồng thay thế / ngoại lệ**

- **UC-08-A01:** Teacher còn lớp ACTIVE: phải lưu trữ hết lớp trước.
- **UC-08-A02:** Admin ACTIVE cuối cùng: chặn yêu cầu xóa.
- **UC-08-A03:** Đăng nhập trong thời gian chờ nhưng không hủy xóa: đăng xuất.
- **UC-08-A04:** Đã DELETED: không thể hủy.

**Hậu điều kiện thành công:** Tài khoản chờ xóa, được khôi phục ACTIVE hoặc DELETED theo mốc thời gian; kết quả lớp còn giữ với tên Học viên đã xóa tài khoản sau khi xóa hẳn.

<a id="uc-09"></a>

### UC-09 — Xuất dữ liệu học cá nhân ra JSON

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Could |
| Yêu cầu chức năng | FR-109 |
| Quy tắc nghiệp vụ | — |
| Tiền điều kiện | Đã đăng nhập và được phép truy cập dữ liệu của mình. |
| Kích hoạt | Learner yêu cầu xuất dữ liệu học. |

**Luồng chính**

1. Learner yêu cầu xuất dữ liệu học.
2. Hệ thống tập hợp dữ liệu thuộc tài khoản.
3. Hệ thống tạo tệp JSON để tải.

**Luồng thay thế / ngoại lệ**

- **UC-09-A01:** Không có dữ liệu học: trả dữ liệu rỗng hợp lệ.
- **UC-09-A02:** Yêu cầu dữ liệu người khác: từ chối theo NFR-02.

**Hậu điều kiện thành công:** Có tệp JSON chứa dữ liệu học cá nhân; dữ liệu gốc không đổi.

<a id="uc-10"></a>

### UC-10 — Quản lý tài khoản người dùng

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Admin |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-110 |
| Quy tắc nghiệp vụ | BR-02, BR-04, BR-09, BR-34 |
| Tiền điều kiện | Admin đã đăng nhập. |
| Kích hoạt | Admin tìm kiếm/lọc và xem tài khoản. |

**Luồng chính**

1. Admin tìm kiếm/lọc và xem tài khoản.
2. Admin chọn tạo Content Manager/Admin, vô hiệu hóa, kích hoạt lại hoặc mở khóa tạm.
3. Hệ thống kiểm tra điều kiện, cập nhật và ghi nhật ký các thao tác thuộc BR-34.

**Luồng thay thế / ngoại lệ**

- **UC-10-A01:** Tạo tài khoản trùng email: từ chối.
- **UC-10-A02:** Không chuyển Learner thành Content Manager/Admin.
- **UC-10-A03:** Admin không tự vô hiệu hóa mình và không làm mất Admin ACTIVE cuối cùng.
- **UC-10-A04:** Tài khoản DELETED: không kích hoạt lại qua luồng INACTIVE.

**Hậu điều kiện thành công:** Tài khoản hoặc thuộc tính khóa được cập nhật hợp lệ; tài khoản nhân sự mới phải đổi mật khẩu lần đầu.

<a id="uc-11"></a>

### UC-11 — Xem nhật ký thao tác

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Admin |
| Ưu tiên | Should |
| Yêu cầu chức năng | FR-111 |
| Quy tắc nghiệp vụ | BR-34 |
| Tiền điều kiện | Admin đã đăng nhập. |
| Kích hoạt | Admin mở nhật ký. |

**Luồng chính**

1. Admin mở nhật ký.
2. Lọc theo người thực hiện, loại thao tác và thời gian.
3. Hệ thống hiển thị người làm, thời điểm, đối tượng và lý do.

**Luồng thay thế / ngoại lệ**

- **UC-11-A01:** Không có bản ghi phù hợp: hiển thị danh sách rỗng.
- **UC-11-A02:** Không cung cấp sửa/xóa thủ công nhật ký.

**Hậu điều kiện thành công:** Admin xem được lịch sử trong thời gian lưu 180 ngày; nhật ký không bị sửa.

<a id="uc-12"></a>

### UC-12 — Gửi góp ý chung

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Người dùng đã đăng nhập |
| Ưu tiên | Could |
| Yêu cầu chức năng | FR-112 |
| Quy tắc nghiệp vụ | BR-21 |
| Tiền điều kiện | Có phiên hợp lệ. |
| Kích hoạt | Người dùng nhập và gửi góp ý. |

**Luồng chính**

1. Người dùng nhập và gửi góp ý.
2. Hệ thống lưu góp ý OPEN và đưa vào danh sách của Content Manager.
3. Hệ thống thông báo tiếp nhận.

**Luồng thay thế / ngoại lệ**

- **UC-12-A01:** Nội dung đầu vào không hợp lệ: yêu cầu chỉnh sửa trước khi lưu.

**Hậu điều kiện thành công:** Góp ý OPEN được tạo và chờ xử lý.

<a id="uc-13"></a>

### UC-13 — Xử lý góp ý chung

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Content Manager |
| Ưu tiên | Could |
| Yêu cầu chức năng | FR-112 |
| Quy tắc nghiệp vụ | BR-21 |
| Tiền điều kiện | Có góp ý OPEN và đúng quyền xử lý. |
| Kích hoạt | Content Manager mở góp ý. |

**Luồng chính**

1. Content Manager mở góp ý.
2. Xem xét và nhập ghi chú xử lý.
3. Chọn giải quyết hoặc bác bỏ.
4. Hệ thống chuyển RESOLVED/DISMISSED và gửi thông báo cho người gửi.

**Luồng thay thế / ngoại lệ**

- **UC-13-A01:** Thiếu ghi chú: chưa hoàn tất xử lý.
- **UC-13-A02:** Góp ý đã được xử lý: hiển thị trạng thái hiện tại, không ghi đè ngoài vòng đời cho phép.

**Hậu điều kiện thành công:** Góp ý có kết quả và ghi chú; người gửi có thông báo.

<a id="uc-14"></a>

### UC-14 — Xem bảng kana và chi tiết chữ

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Guest, Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-201 |
| Quy tắc nghiệp vụ | BR-11, BR-12 |
| Tiền điều kiện | Nội dung kana có sẵn; tiến độ cá nhân yêu cầu đăng nhập. |
| Kích hoạt | Người dùng chọn hiragana hoặc katakana. |

**Luồng chính**

1. Người dùng chọn hiragana hoặc katakana.
2. Hệ thống hiển thị âm cơ bản, âm có dấu, âm ghép theo hàng.
3. Người dùng chọn chữ để nghe và xem cách viết.
4. Nếu đăng nhập Learner, hệ thống hiển thị mức thuộc cá nhân.

**Luồng thay thế / ngoại lệ**

- **UC-14-A01:** Guest: không hiển thị tiến độ cá nhân và không lưu kết quả.
- **UC-14-A02:** Âm ghép: không tạo mục học có mức thuộc riêng.

**Hậu điều kiện thành công:** Người dùng xem/nghe được nội dung kana; tiến độ không đổi chỉ vì xem.

<a id="uc-15"></a>

### UC-15 — Tra cứu kanji và từ vựng

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Guest, Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-202 |
| Quy tắc nghiệp vụ | BR-11 |
| Tiền điều kiện | Có dữ liệu từ điển. |
| Kích hoạt | Người dùng nhập chữ Nhật, kana, romaji, nghĩa tiếng Việt hoặc âm Hán-Việt. |

**Luồng chính**

1. Người dùng nhập chữ Nhật, kana, romaji, nghĩa tiếng Việt hoặc âm Hán-Việt.
2. Hệ thống tìm kiếm và hiển thị kết quả.
3. Người dùng chọn kết quả trong phạm vi quyền xem.

**Luồng thay thế / ngoại lệ**

- **UC-15-A01:** Không tìm thấy: hiển thị kết quả rỗng.
- **UC-15-A02:** Guest xem kết quả tra cứu nhưng quyền trang chi tiết từ cần làm rõ theo OI-01.

**Hậu điều kiện thành công:** Danh sách kết quả phù hợp được hiển thị; không tự cập nhật mức thuộc.

<a id="uc-16"></a>

### UC-16 — Xem chi tiết kanji

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Guest, Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-203 |
| Quy tắc nghiệp vụ | BR-11, BR-12 |
| Tiền điều kiện | Kanji tồn tại và được cung cấp để xem. |
| Kích hoạt | Người dùng chọn kanji. |

**Luồng chính**

1. Người dùng chọn kanji.
2. Hệ thống hiển thị nghĩa, on/kun, âm Hán-Việt, bộ thủ, số nét, hoạt ảnh nét, từ thường gặp, cấp và chủ đề.
3. Learner xem thêm mức thuộc cá nhân.

**Luồng thay thế / ngoại lệ**

- **UC-16-A01:** Guest: không có mức thuộc cá nhân.
- **UC-16-A02:** Kanji không tồn tại: thông báo không tìm thấy.

**Hậu điều kiện thành công:** Thông tin kanji được hiển thị; có thể chuyển luyện viết hoặc báo lỗi theo quyền.

<a id="uc-17"></a>

### UC-17 — Xem chi tiết từ vựng

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-204 |
| Quy tắc nghiệp vụ | BR-12 |
| Tiền điều kiện | Learner đã đăng nhập; từ tồn tại. |
| Kích hoạt | Learner mở một từ. |

**Luồng chính**

1. Learner mở một từ.
2. Hệ thống hiển thị cách viết, cách đọc, nghĩa, từ loại, ví dụ có furigana và phát âm.
3. Learner nghe phát âm và đọc ví dụ.

**Luồng thay thế / ngoại lệ**

- **UC-17-A01:** Không có từ tương ứng: thông báo không tìm thấy.
- **UC-17-A02:** Phạm vi Guest chưa rõ: xem OI-01.

- **UC-17-A03 (v1.3, điểm chưa nhất quán):** BF-03 bước 2 nói Guest xem chi tiết từ, nhưng BR-11 vẫn chỉ nêu chi tiết kana/kanji. Chưa tự mở quyền Guest; cần nhóm xác nhận OI-01.

**Hậu điều kiện thành công:** Nội dung từ được hiển thị; không tăng mức thuộc chỉ vì xem.

<a id="uc-18"></a>

### UC-18 — Học kanji và từ theo cấp, chủ đề

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-205 |
| Quy tắc nghiệp vụ | BR-12, BR-18, BR-19 |
| Tiền điều kiện | Đã đăng nhập; có dữ liệu cấp/chủ đề. |
| Kích hoạt | Learner chọn cấp và chủ đề. |

**Luồng chính**

1. Learner chọn cấp và chủ đề.
2. Hệ thống hiển thị kanji, từ, mức thuộc và tỷ lệ thuộc.
3. Hệ thống gợi ý chủ đề tiếp theo.
4. Learner chọn mục để học hoặc luyện.

**Luồng thay thế / ngoại lệ**

- **UC-18-A01:** Chủ đề trước chưa hoàn thành: vẫn mở được chủ đề sau.
- **UC-18-A02:** Chủ đề rỗng: hiển thị chưa có nội dung.

**Hậu điều kiện thành công:** Learner truy cập được nội dung theo lộ trình gợi ý, không khóa tiến trình.

<a id="uc-19"></a>

### UC-19 — Xem mẹo nhớ kanji

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Could |
| Yêu cầu chức năng | FR-209 |
| Quy tắc nghiệp vụ | BR-20 |
| Tiền điều kiện | Đã đăng nhập; mở chi tiết kanji. |
| Kích hoạt | Learner mở phần mẹo nhớ. |

**Luồng chính**

1. Learner mở phần mẹo nhớ.
2. Hệ thống hiển thị mẹo do Content Manager soạn.

**Luồng thay thế / ngoại lệ**

- **UC-19-A01:** Chưa có mẹo: hiển thị chưa có nội dung.

**Hậu điều kiện thành công:** Mẹo nhớ được hiển thị, không ảnh hưởng tiến độ.

<a id="uc-20"></a>

### UC-20 — Xem hướng dẫn phát âm

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Should |
| Yêu cầu chức năng | FR-901 |
| Quy tắc nghiệp vụ | — |
| Tiền điều kiện | Đã đăng nhập; có hướng dẫn và audio. |
| Kích hoạt | Learner chọn chủ đề trường âm, âm ngắt hoặc âm mũi. |

**Luồng chính**

1. Learner chọn chủ đề trường âm, âm ngắt hoặc âm mũi.
2. Hệ thống hiển thị giải thích và ví dụ.
3. Learner phát audio để nghe.

**Luồng thay thế / ngoại lệ**

- **UC-20-A01:** Audio không tải được: thông báo và cho phép thử lại.

**Hậu điều kiện thành công:** Learner xem/nghe hướng dẫn; không có chấm phát âm bằng giọng nói.

<a id="uc-21"></a>

### UC-21 — Xem nguồn dữ liệu và giấy phép

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Người xem trang |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-905 |
| Quy tắc nghiệp vụ | — |
| Tiền điều kiện | Trang nguồn dữ liệu được cung cấp. |
| Kích hoạt | Người dùng mở trang nguồn. |

**Luồng chính**

1. Người dùng mở trang nguồn.
2. Hệ thống hiển thị các nguồn dữ liệu, giấy phép và ghi nhận liên quan.
3. Hệ thống hiển thị tuyên bố không liên kết với tổ chức thi JLPT.

**Luồng thay thế / ngoại lệ**

- **UC-21-A01:** Nguồn được thay đổi: nội dung trang cần được cập nhật tương ứng theo NFR-09.

**Hậu điều kiện thành công:** Người dùng truy cập được thông tin ghi nguồn và tuyên bố liên kết.

<a id="uc-22"></a>

### UC-22 — Thử viết không lưu kết quả

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Guest |
| Ưu tiên | Theo BR-11, không có mức MoSCoW riêng |
| Yêu cầu chức năng | — |
| Quy tắc nghiệp vụ | BR-11 |
| Tiền điều kiện | Chưa đăng nhập; có chữ cho phép thử viết. |
| Kích hoạt | Guest mở chữ và chọn thử viết. |

**Luồng chính**

1. Guest mở chữ và chọn thử viết.
2. Hệ thống hiển thị vùng viết và cho phép thử.
3. Hệ thống hiển thị phản hồi trong phiên thử.

**Luồng thay thế / ngoại lệ**

- **UC-22-A01:** Guest yêu cầu lưu tiến độ hoặc dùng chức năng học yêu cầu xác thực: hướng tới đăng ký/đăng nhập.

**Hậu điều kiện thành công:** Không lưu kết quả học, không cộng XP và không tạo tiến độ cho Guest.

<a id="uc-23"></a>

### UC-23 — Luyện viết chế độ Tô

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-301, FR-305, FR-306 |
| Quy tắc nghiệp vụ | BR-13, BR-14, BR-16, BR-17, BR-35 |
| Tiền điều kiện | Đã đăng nhập; có dữ liệu nét của kana/kanji. |
| Kích hoạt | Learner chọn chữ và chế độ Tô. |

**Luồng chính**

1. Learner chọn chữ và chế độ Tô.
2. Hệ thống hiển thị nét mờ để viết theo thứ tự.
3. Hệ thống phản hồi từng nét và ghi lượt khi hoàn thành.
4. Hệ thống cập nhật XP/streak theo quy tắc.

**Luồng thay thế / ngoại lệ**

- **UC-23-A01:** Dữ liệu nét không tải được: chưa bắt đầu lượt.
- **UC-23-A02:** Gửi lặp kết quả: không tạo lượt trùng theo NFR-03.

**Hậu điều kiện thành công:** Lượt Tô được ghi; không đổi mức thuộc/hạn ôn; XP cơ sở 2 trong giới hạn BR-17.

<a id="uc-24"></a>

### UC-24 — Luyện viết chế độ Nhớ viết

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-302, FR-305, FR-306 |
| Quy tắc nghiệp vụ | BR-13, BR-14, BR-16, BR-17, BR-35 |
| Tiền điều kiện | Đã đăng nhập; có dữ liệu nét của chữ. |
| Kích hoạt | Learner chọn chữ và Nhớ viết. |

**Luồng chính**

1. Learner chọn chữ và Nhớ viết.
2. Hệ thống mở vùng viết không có nét mẫu.
3. Learner viết, hệ thống chấm từng nét và đếm lỗi.
4. Hoàn thành đủ nét: đạt nếu tổng nét sai không quá 2 và không xem gợi ý.
5. Hệ thống lưu lượt và cập nhật tiến độ, hạn ôn, XP/streak theo quy tắc.

**Luồng thay thế / ngoại lệ**

- **UC-24-A01:** Sai 3 lần cùng một nét: hiện gợi ý, lượt không đạt.
- **UC-24-A02:** Chủ động xem gợi ý: lượt không đạt.
- **UC-24-A03:** Đạt trước hạn: giữ mức và hạn ôn.
- **UC-24-A04:** Không đạt: mục đã học về mức 1, mục mức 0 giữ nguyên.

**Hậu điều kiện thành công:** Có kết quả lượt viết; cập nhật dữ liệu đúng BR-13, BR-17 và BR-35.

<a id="uc-25"></a>

### UC-25 — Luyện viết chế độ Thử thách

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Should |
| Yêu cầu chức năng | FR-303, FR-305, FR-306 |
| Quy tắc nghiệp vụ | BR-13, BR-14, BR-16, BR-17, BR-35 |
| Tiền điều kiện | Đã đăng nhập; có chữ và thời lượng thử thách được cấu hình. |
| Kích hoạt | Learner chọn Thử thách. |

**Luồng chính**

1. Learner chọn Thử thách.
2. Hệ thống bắt đầu giới hạn thời gian và nhận nét.
3. Hệ thống chấm nét.
4. Khi hoàn thành, kiểm tra đủ nét, lỗi không quá 2, không gợi ý và còn trong thời gian.
5. Hệ thống lưu kết quả và cập nhật tiến độ.

**Luồng thay thế / ngoại lệ**

- **UC-25-A01:** Quá thời gian: lượt không đạt.
- **UC-25-A02:** Sai 3 lần cùng nét hoặc xem gợi ý: lượt không đạt.
- **UC-25-A03:** Thời lượng cụ thể chưa được đặc tả: OI-04.

**Hậu điều kiện thành công:** Lượt có kết quả đạt/không đạt; tiến độ và XP theo BR, không tự đặt ngưỡng thời gian mới.

<a id="uc-26"></a>

### UC-26 — Luyện viết từ vựng

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Should |
| Yêu cầu chức năng | FR-304, FR-306 |
| Quy tắc nghiệp vụ | BR-13, BR-14, BR-16, BR-17, BR-35 |
| Tiền điều kiện | Đã đăng nhập; từ có dữ liệu chữ cần viết. |
| Kích hoạt | Learner chọn từ. |

**Luồng chính**

1. Learner chọn từ.
2. Hệ thống lần lượt đưa từng chữ để luyện viết.
3. Hệ thống đánh giá lượt viết từng chữ.
4. Chỉ khi đạt cả từ, hệ thống ghi lượt đạt cho mục từ và cập nhật tiến độ.

**Luồng thay thế / ngoại lệ**

- **UC-26-A01:** Một chữ không đạt: cả từ không có lượt đạt.
- **UC-26-A02:** Cách ghi nhận tiến độ riêng cho từng chữ trong lượt từ cần xác nhận ở OI-04.

**Hậu điều kiện thành công:** Kết quả từ được lưu; không tự suy diễn tăng mức thuộc của mọi kanji trong từ.

<a id="uc-27"></a>

### UC-27 — Luyện Nghe rồi viết

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Could |
| Yêu cầu chức năng | FR-307, FR-305, FR-306 |
| Quy tắc nghiệp vụ | BR-13, BR-14, BR-16, BR-17, BR-35 |
| Tiền điều kiện | Đã đăng nhập; mục luyện có audio và dữ liệu nét. |
| Kích hoạt | Learner chọn Nghe rồi viết. |

**Luồng chính**

1. Learner chọn Nghe rồi viết.
2. Hệ thống phát âm để Learner viết chữ tương ứng.
3. Hệ thống chấm các nét và xác định kết quả theo BR-14.
4. Hệ thống lưu lượt và cập nhật tiến độ.

**Luồng thay thế / ngoại lệ**

- **UC-27-A01:** Audio không phát được: cho thử lại.
- **UC-27-A02:** Xem gợi ý hoặc vượt số nét sai: lượt không đạt.

**Hậu điều kiện thành công:** Kết quả được tính cho mục học tương ứng theo BR-35.

<a id="uc-28"></a>

### UC-28 — Làm quiz kana

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-401 |
| Quy tắc nghiệp vụ | BR-13, BR-15, BR-16, BR-17, BR-35 |
| Tiền điều kiện | Đã đăng nhập; có đủ dữ liệu câu hỏi và phương án hợp lệ. |
| Kích hoạt | Learner chọn 5, 10 hoặc 20 câu và kiểu xem kana chọn romaji/nghe chọn kana. |

**Luồng chính**

1. Learner chọn 5, 10 hoặc 20 câu và kiểu xem kana chọn romaji/nghe chọn kana.
2. Hệ thống chọn mục theo thứ tự đến hạn, mức thấp, mục mới.
3. Learner chọn một trong 4 phương án.
4. Hệ thống chấm, phản hồi và cập nhật mục học tương ứng.
5. Hệ thống hiển thị tổng kết.

**Luồng thay thế / ngoại lệ**

- **UC-28-A01:** Âm ghép có thể xuất hiện nhưng không có mức thuộc riêng.
- **UC-28-A02:** Thiếu dữ liệu để tạo đủ câu/phương án: cần chính sách OI-04, không sinh đáp án nhiễu sai quy tắc.

**Hậu điều kiện thành công:** Kết quả quiz được ghi; tiến độ/XP/streak được cập nhật hợp lệ.

<a id="uc-29"></a>

### UC-29 — Làm quiz kanji và cách đọc từ

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-402 |
| Quy tắc nghiệp vụ | BR-13, BR-15, BR-16, BR-17, BR-35 |
| Tiền điều kiện | Đã đăng nhập; có dữ liệu hợp lệ. |
| Kích hoạt | Learner chọn 5, 10 hoặc 20 câu. |

**Luồng chính**

1. Learner chọn 5, 10 hoặc 20 câu.
2. Hệ thống tạo câu kanji chọn nghĩa hoặc từ có kanji chọn cách đọc.
3. Learner trả lời.
4. Hệ thống chấm và cập nhật đúng loại mục.
5. Hệ thống tổng kết kết quả.

**Luồng thay thế / ngoại lệ**

- **UC-29-A01:** Câu hỏi cách đọc của từ: chỉ tính tiến độ cho từ, không cho các kanji trong từ.
- **UC-29-A02:** Không hỏi cách đọc kanji đứng riêng.
- **UC-29-A03:** Không tạo phương án nhiễu là một đáp án hợp lệ khác của mục.

**Hậu điều kiện thành công:** Tiến độ được ghi đúng cho kanji hoặc từ tùy câu hỏi.

<a id="uc-30"></a>

### UC-30 — Ôn các mục đến hạn hôm nay

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-403 |
| Quy tắc nghiệp vụ | BR-13, BR-35 |
| Tiền điều kiện | Đã đăng nhập; có thể có các mục đã đến hạn. |
| Kích hoạt | Learner mở hàng đợi ôn. |

**Luồng chính**

1. Learner mở hàng đợi ôn.
2. Hệ thống gom kana, kanji, từ và ngữ pháp đến hạn.
3. Learner chọn mục và thực hiện viết, quiz hoặc bài tập ngữ pháp.
4. Hệ thống xác định lượt đạt theo loại và cập nhật mức/hạn ôn.
5. Hàng đợi được cập nhật sau kết quả.

**Luồng thay thế / ngoại lệ**

- **UC-30-A01:** Không có mục đến hạn: hiển thị hàng đợi rỗng.
- **UC-30-A02:** Ngữ pháp bị gỡ/lưu trữ không có phiên bản thay thế: loại khỏi hàng đợi nhưng giữ tiến độ.

**Hậu điều kiện thành công:** Mục được ôn có mức và hạn mới theo Leitner; không tự coi xem nội dung là lượt đạt.

<a id="uc-31"></a>

### UC-31 — Xem mức thuộc và tỷ lệ thuộc

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-404 |
| Quy tắc nghiệp vụ | BR-12, BR-18 |
| Tiền điều kiện | Đã đăng nhập. |
| Kích hoạt | Learner chọn mục, cấp hoặc bảng kana. |

**Luồng chính**

1. Learner chọn mục, cấp hoặc bảng kana.
2. Hệ thống lấy mức thuộc cá nhân 0–5.
3. Hệ thống tính và hiển thị tỷ lệ thuộc tương ứng.

**Luồng thay thế / ngoại lệ**

- **UC-31-A01:** Mục chưa học: mức 0.
- **UC-31-A02:** Mức từ 4 trở lên mới tính đã thuộc.
- **UC-31-A03:** Mẫu số bằng 0 cần chính sách hiển thị theo OI-04.

**Hậu điều kiện thành công:** Tiến độ được hiển thị; tỷ lệ cấp dùng kanji và từ, không cộng ngữ pháp/kana vào mẫu số cấp.

<a id="uc-32"></a>

### UC-32 — Làm quiz từ vựng

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-405 |
| Quy tắc nghiệp vụ | BR-13, BR-15, BR-16, BR-17, BR-35 |
| Tiền điều kiện | Đã đăng nhập; có dữ liệu từ và audio nếu chọn dạng nghe. |
| Kích hoạt | Learner chọn 5, 10 hoặc 20 câu. |

**Luồng chính**

1. Learner chọn 5, 10 hoặc 20 câu.
2. Hệ thống tạo dạng từ chọn nghĩa, nghĩa chọn từ hoặc nghe chọn từ.
3. Learner chọn đáp án.
4. Hệ thống chấm, cập nhật tiến độ từ và tổng kết.

**Luồng thay thế / ngoại lệ**

- **UC-32-A01:** Không dùng một nghĩa/cách đọc hợp lệ khác của chính từ làm đáp án sai.
- **UC-32-A02:** Thiếu audio: không đưa câu nghe không hợp lệ vào lượt.

**Hậu điều kiện thành công:** Kết quả và tiến độ từ được lưu theo quy tắc.

<a id="uc-33"></a>

### UC-33 — Học và ôn ngữ pháp

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-503 |
| Quy tắc nghiệp vụ | BR-12, BR-13, BR-27, BR-35 |
| Tiền điều kiện | Đã đăng nhập; có phiên bản ngữ pháp đang được cung cấp. |
| Kích hoạt | Learner chọn cấp và lọc đến hạn/đã thuộc. |

**Luồng chính**

1. Learner chọn cấp và lọc đến hạn/đã thuộc.
2. Hệ thống hiển thị cấu trúc, giải thích và ví dụ có furigana.
3. Learner làm các bài tập của phiên bản hiện hành của điểm trong một lượt học hoặc lượt ôn.
4. Hệ thống chấm và chỉ xác định đạt nếu đúng mọi bài tập.
5. Hệ thống cập nhật mức, hạn ôn và XP/streak.

**Luồng thay thế / ngoại lệ**

- **UC-33-A01:** Sai một bài trở lên: lượt học/ôn không đạt.
- **UC-33-A02:** Phiên bản hiện hành bị gỡ và chưa có thay thế: không cho học/ôn, giữ mức thuộc.
- **UC-33-A03:** Phiên bản mới: tiếp tục dùng mức thuộc gắn với mã điểm.

**Hậu điều kiện thành công:** Kết quả học/ôn được lưu theo mã điểm ngữ pháp, không tạo tiến độ mới theo từng phiên bản.

<a id="uc-34"></a>

### UC-34 — Làm bài nghe phân biệt âm dễ nhầm

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Could |
| Yêu cầu chức năng | FR-902 |
| Quy tắc nghiệp vụ | BR-15 |
| Tiền điều kiện | Đã đăng nhập; có audio và đáp án cho các cặp âm. |
| Kích hoạt | Learner mở bài nghe. |

**Luồng chính**

1. Learner mở bài nghe.
2. Hệ thống phát ví dụ của cặp dễ nhầm.
3. Learner chọn đáp án.
4. Hệ thống chấm và hiển thị kết quả.

**Luồng thay thế / ngoại lệ**

- **UC-34-A01:** Audio không tải được: cho thử lại.
- **UC-34-A02:** Không suy diễn chấm phát âm bằng microphone.

**Hậu điều kiện thành công:** Kết quả bài nghe được hiển thị; cách liên kết tiến độ/XP nếu có cần OI-04.

<a id="uc-35"></a>

### UC-35 — Chơi trò chơi ôn kana

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Could |
| Yêu cầu chức năng | FR-904 |
| Quy tắc nghiệp vụ | BR-15, BR-17 |
| Tiền điều kiện | Đã đăng nhập; có nội dung trò chơi kana. |
| Kích hoạt | Learner bắt đầu trò chơi. |

**Luồng chính**

1. Learner bắt đầu trò chơi.
2. Hệ thống đưa các lượt nhận diện kana.
3. Learner trả lời.
4. Hệ thống chấm kết quả như quiz và áp dụng giới hạn XP.

**Luồng thay thế / ngoại lệ**

- **UC-35-A01:** Trả lời sai: ghi kết quả không đạt của câu theo quy tắc quiz.
- **UC-35-A02:** Gửi lặp kết quả: không nhân đôi lượt/XP.

**Hậu điều kiện thành công:** Kết quả được tính như quiz; không thêm cơ chế thưởng ngoài BR-17.

<a id="uc-36"></a>

### UC-36 — Làm đề chế độ Luyện

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-607, FR-608 |
| Quy tắc nghiệp vụ | BR-17, BR-25, BR-26, BR-35 |
| Tiền điều kiện | Đã đăng nhập; đề cho phép bắt đầu lượt mới. |
| Kích hoạt | Learner chọn cấp, loại đề và chế độ Luyện. |

**Luồng chính**

1. Learner chọn cấp, loại đề và chế độ Luyện.
2. Hệ thống kiểm tra lượt IN_PROGRESS cho đề/chế độ.
3. Hệ thống mở lượt không tính giờ.
4. Learner trả lời và hệ thống lưu ngay, hiện đáp án/giải thích sau từng câu.
5. Learner nộp, hệ thống chấm và hiển thị điểm.

**Luồng thay thế / ngoại lệ**

- **UC-36-A01:** Có lượt đang làm: tiếp tục UC-38.
- **UC-36-A02:** Learner bỏ lượt: UC-39.
- **UC-36-A03:** Đề HIDDEN/ARCHIVED không mở lượt mới từ kho chung; lượt đã có vẫn nộp được. Ngoại lệ bài giao OPEN đúng học viên cho mở lượt mới Thi thử khi đề bị gỡ.

- **UC-36-CTX (v1.3):** Đề HIDDEN không mở từ kho chung. Chỉ ngữ cảnh bài giao còn OPEN đúng học viên có ngoại lệ mở lượt mới theo BR-24; bài giao đề luôn dùng Thi thử, không dùng Luyện.

**Hậu điều kiện thành công:** Lượt nộp chuyển SUBMITTED; không báo đỗ/trượt; làm đề không cập nhật mức thuộc từng mục.

<a id="uc-37"></a>

### UC-37 — Làm đề chế độ Thi thử

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-607, FR-608 |
| Quy tắc nghiệp vụ | BR-17, BR-25, BR-26, BR-35 |
| Tiền điều kiện | Đã đăng nhập; đề được phép bắt đầu lượt mới. |
| Kích hoạt | Learner chọn đề và Thi thử. |

**Luồng chính**

1. Learner chọn đề và Thi thử.
2. Hệ thống kiểm tra lượt IN_PROGRESS rồi tạo lượt nếu chưa có.
3. Hệ thống bắt đầu phần 1 và lưu đáp án ngay khi chọn.
4. Learner nộp phần, hệ thống khóa phần và tính giờ phần sau ngay.
5. Hệ thống lần lượt thực hiện đủ 3 phần.
6. Hệ thống chấm, quy đổi điểm và hiển thị kết quả, đáp án sau khi nộp cả đề.

**Luồng thay thế / ngoại lệ**

- **UC-37-A01:** Hết giờ phần: tự nộp bằng đáp án đã lưu.
- **UC-37-A02:** Rời trang: giờ vẫn chạy, phần sau bắt đầu khi phần trước nộp.
- **UC-37-A03:** Không quay lại phần đã nộp.
- **UC-37-A04:** Có lượt đang làm: UC-38.
- **UC-37-A05:** Bỏ lượt: UC-39.
- **UC-37-A06:** Đề bị gỡ/lưu trữ trong lúc làm: lượt hiện có vẫn nộp được.

- **UC-37-CTX (v1.3):** Đề HIDDEN không mở từ kho chung. Chỉ ngữ cảnh bài giao còn OPEN đúng học viên có ngoại lệ mở lượt mới theo BR-24; bài giao đề luôn dùng Thi thử, không dùng Luyện.

**Hậu điều kiện thành công:** Lượt hoàn thành SUBMITTED; kết quả theo BR-25; đề rút gọn ghi đỗ/trượt dự kiến; không tăng mức thuộc từ kết quả đề.

<a id="uc-38"></a>

### UC-38 — Tiếp tục lượt làm đề dang dở

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-607 |
| Quy tắc nghiệp vụ | BR-26 |
| Tiền điều kiện | Có lượt IN_PROGRESS thuộc Learner, đúng đề và chế độ. |
| Kích hoạt | Learner mở lại đề. |

**Luồng chính**

1. Learner mở lại đề.
2. Hệ thống tìm lượt IN_PROGRESS.
3. Hệ thống khôi phục đáp án đã lưu và phần được phép làm.
4. Với Thi thử, hệ thống đối chiếu thời gian thực để xử lý phần hết giờ.
5. Learner tiếp tục làm.

**Luồng thay thế / ngoại lệ**

- **UC-38-A01:** Lượt đã SUBMITTED/ABANDONED: không tiếp tục, hiển thị trạng thái tương ứng.
- **UC-38-A02:** Không khởi động lại đồng hồ.
- **UC-38-A03:** Không mở lại phần đã nộp.

**Hậu điều kiện thành công:** Tiếp tục đúng lượt hiện có, không tạo bản sao và không tăng thời gian.

<a id="uc-39"></a>

### UC-39 — Bỏ lượt làm đề dang dở

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-607 |
| Quy tắc nghiệp vụ | BR-26 |
| Tiền điều kiện | Có lượt IN_PROGRESS thuộc Learner. |
| Kích hoạt | Learner chọn bỏ lượt. |

**Luồng chính**

1. Learner chọn bỏ lượt.
2. Hệ thống tiếp nhận yêu cầu và chuyển lượt sang ABANDONED.
3. Hệ thống đóng lượt hiện tại.

**Luồng thay thế / ngoại lệ**

- **UC-39-A01:** Lượt đã nộp hoặc đã bỏ: không chuyển trạng thái trái vòng đời.
- **UC-39-A02:** Yêu cầu lặp: không phát sinh lượt khác.

**Hậu điều kiện thành công:** Lượt ABANDONED không chấm, không XP và không tính hoàn thành bài giao.

<a id="uc-40"></a>

### UC-40 — Xem kết quả, đáp án và giải thích

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-608 |
| Quy tắc nghiệp vụ | BR-25, BR-26 |
| Tiền điều kiện | Có quyền xem lượt làm; xem toàn bộ đáp án Thi thử cần lượt đã SUBMITTED. |
| Kích hoạt | Learner mở kết quả. |

**Luồng chính**

1. Learner mở kết quả.
2. Hệ thống hiển thị điểm và số câu đúng theo phần.
3. Với Thi thử, hiển thị kết quả theo tổng và điểm sàn.
4. Learner xem lại đáp án và giải thích.

**Luồng thay thế / ngoại lệ**

- **UC-40-A01:** Thi thử IN_PROGRESS: không trả đáp án đúng/giải thích.
- **UC-40-A02:** Luyện: cho xem giải thích sau từng câu nhưng không báo đỗ/trượt.
- **UC-40-A03:** Đề rút gọn: ghi kết quả dự kiến.
- **UC-40-A04:** ABANDONED: không tạo điểm.

**Hậu điều kiện thành công:** Kết quả hiển thị đúng chế độ và kèm tuyên bố là điểm luyện tập, không phải điểm JLPT chính thức.

<a id="uc-41"></a>

### UC-41 — Xem lịch sử làm đề và điểm cao nhất

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Should |
| Yêu cầu chức năng | FR-609 |
| Quy tắc nghiệp vụ | — |
| Tiền điều kiện | Đã đăng nhập. |
| Kích hoạt | Learner mở lịch sử. |

**Luồng chính**

1. Learner mở lịch sử.
2. Hệ thống hiển thị các lượt và điểm cao nhất theo đề.
3. Learner mở chi tiết lượt được phép xem.

**Luồng thay thế / ngoại lệ**

- **UC-41-A01:** Chưa có lượt: hiển thị rỗng.
- **UC-41-A02:** Lượt ABANDONED không được tự gán điểm.
- **UC-41-A03:** Cách gộp điểm cao nhất giữa hai chế độ chưa rõ: OI-04.

**Hậu điều kiện thành công:** Learner xem được lịch sử của mình, không truy cập lịch sử người khác.

<a id="uc-42"></a>

### UC-42 — Nhập dữ liệu kanji, từ từ CSV/JSON

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Content Manager |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-206 |
| Quy tắc nghiệp vụ | BR-19, BR-20 |
| Tiền điều kiện | Đã đăng nhập Content Manager; có tệp CSV/JSON. |
| Kích hoạt | Content Manager tải tệp. |

**Luồng chính**

1. Content Manager tải tệp.
2. Hệ thống kiểm tra từng dòng.
3. Hệ thống thêm mới hoặc cập nhật dữ liệu hợp lệ theo cấp/chủ đề.
4. Hệ thống bảo vệ các trường đã sửa tay hoặc xác nhận, ghi lịch sử thay đổi.
5. Hệ thống trả báo cáo kết quả và dòng lỗi.

**Luồng thay thế / ngoại lệ**

- **UC-42-A01:** Dòng sai: bỏ qua và liệt kê lỗi, không chặn các dòng hợp lệ.
- **UC-42-A02:** Mục trùng danh sách N5/N4: chọn N5.
- **UC-42-A03:** Nhập lại: không xóa tiến độ và không ghi đè trường đã bảo vệ.

**Hậu điều kiện thành công:** Dữ liệu hợp lệ được nhập; lịch sử và báo cáo lỗi được lưu/trả; tiến độ người học giữ nguyên.

<a id="uc-43"></a>

### UC-43 — Sửa dữ liệu từ điển, xác nhận nghĩa và xem lịch sử

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Content Manager |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-207 |
| Quy tắc nghiệp vụ | BR-19, BR-20 |
| Tiền điều kiện | Đã đăng nhập đúng quyền; kanji/từ tồn tại. |
| Kích hoạt | Content Manager mở mục và lịch sử. |

**Luồng chính**

1. Content Manager mở mục và lịch sử.
2. Sửa nghĩa, âm Hán-Việt, chủ đề hoặc ví dụ, hoặc xác nhận nghĩa chưa kiểm.
3. Hệ thống kiểm tra và lưu hiệu lực ngay.
4. Hệ thống ghi người sửa, lúc sửa, giá trị trước/sau.

**Luồng thay thế / ngoại lệ**

- **UC-43-A01:** Dữ liệu cấp/chủ đề không hợp lệ: chưa lưu.
- **UC-43-A02:** Không gửi dữ liệu từ điển vào hàng chờ hậu kiểm Admin.
- **UC-43-A03:** Nghĩa AI chưa xác nhận: tiếp tục mang nhãn chưa kiểm.

**Hậu điều kiện thành công:** Nội dung và lịch sử được cập nhật; trường đã sửa/xác nhận được bảo vệ khi nhập lại.

<a id="uc-44"></a>

### UC-44 — Soạn mẹo nhớ kanji

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Content Manager |
| Ưu tiên | Could |
| Yêu cầu chức năng | FR-209 |
| Quy tắc nghiệp vụ | BR-20 |
| Tiền điều kiện | Đã đăng nhập; kanji tồn tại. |
| Kích hoạt | Content Manager mở phần mẹo nhớ. |

**Luồng chính**

1. Content Manager mở phần mẹo nhớ.
2. Soạn hoặc sửa nội dung.
3. Hệ thống lưu và ghi lịch sử theo BR-20.

**Luồng thay thế / ngoại lệ**

- **UC-44-A01:** Kanji không tồn tại hoặc dữ liệu đầu vào không hợp lệ: từ chối.

**Hậu điều kiện thành công:** Mẹo nhớ được cung cấp ở trang chi tiết cho Learner.

<a id="uc-45"></a>

### UC-45 — Quản lý chủ đề và gán nội dung

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Content Manager |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-210 |
| Quy tắc nghiệp vụ | BR-19 |
| Tiền điều kiện | Đã đăng nhập Content Manager. |
| Kích hoạt | Content Manager chọn cấp. |

**Luồng chính**

1. Content Manager chọn cấp.
2. Tạo/sửa chủ đề và thứ tự hiển thị.
3. Gán kanji, từ vào chủ đề.
4. Hệ thống kiểm tra cấp và lưu.

**Luồng thay thế / ngoại lệ**

- **UC-45-A01:** Mục không phù hợp cấp hoặc vi phạm đúng một cấp/một chủ đề: từ chối.
- **UC-45-A02:** Không bổ sung xóa chủ đề vì FR-210 chưa quy định.

**Hậu điều kiện thành công:** Chủ đề và phân loại được cập nhật, dùng cho lộ trình học gợi ý.

<a id="uc-46"></a>

### UC-46 — Soạn điểm ngữ pháp và bài tập

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Content Manager |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-501, FR-502 |
| Quy tắc nghiệp vụ | BR-22, BR-27 |
| Tiền điều kiện | Đã đăng nhập; có quyền quản lý nội dung. |
| Kích hoạt | Content Manager tạo điểm với mã cố định và bản DRAFT. |

**Luồng chính**

1. Content Manager tạo điểm với mã cố định và bản DRAFT.
2. Đặt cấp và số thứ tự bài trong cấp cho điểm ngữ pháp; soạn cấu trúc, giải thích, ví dụ có furigana và nguồn cho phiên bản. Điểm ngữ pháp không dùng chủ đề kanji/từ.
3. Soạn bài tập chọn đáp án hoặc sắp xếp thành phần câu thuộc riêng phiên bản này; không dùng ngân hàng câu hỏi đề thi và không có trường phần.
4. Hệ thống lưu bản nháp.

**Luồng thay thế / ngoại lệ**

- **UC-46-A01:** Thiếu điều kiện đăng: vẫn là bản nháp và chưa được đăng qua UC-51.
- **UC-46-A02:** Nguồn AI: ghi AI hỗ trợ.
- **UC-46-A03:** Dạng bài ngoài BR-22: không chấp nhận.

**Hậu điều kiện thành công:** Bản nháp ngữ pháp và bài tập được lưu; không tự công khai.

<a id="uc-47"></a>

### UC-47 — Quản lý phiên bản ngữ pháp

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Content Manager |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-505, FR-501 |
| Quy tắc nghiệp vụ | BR-12, BR-27 |
| Tiền điều kiện | Điểm ngữ pháp đã đăng hoặc bị gỡ tồn tại; đã đăng nhập đúng quyền. |
| Kích hoạt | Content Manager xem các phiên bản cũ. |

**Luồng chính**

1. Content Manager xem các phiên bản cũ.
2. Yêu cầu tạo bản DRAFT mới của cùng mã điểm.
3. Hệ thống kiểm tra không có DRAFT khác.
4. Content Manager chỉnh bản mới và lưu.
5. Khi cần đăng, chuyển UC-51.

**Luồng thay thế / ngoại lệ**

- **UC-47-A01:** Đã có một DRAFT: sử dụng bản hiện có, không tạo DRAFT thứ hai.
- **UC-47-A02:** Không sửa trực tiếp phiên bản PUBLISHED, HIDDEN hoặc ARCHIVED.

- **UC-47-A03 (v1.3):** Content Manager xóa được phiên bản DRAFT không dùng nữa; không yêu cầu giữ lịch sử cho bản nháp chưa từng đăng theo mục 6.3. Phiên bản không còn tồn tại không được thao tác tiếp.
- **UC-47-A04 (v1.3):** Đăng bản mới thay cả bản đang PUBLISHED hoặc HIDDEN thành ARCHIVED; không khôi phục bản bị gỡ nếu đã có bản mới hơn được đăng. Giữ mức thuộc theo mã điểm.

**Hậu điều kiện thành công:** Có bản nháp mới hoặc xem được lịch sử; mức thuộc vẫn gắn mã điểm và được giữ.

<a id="uc-48"></a>

### UC-48 — Soạn câu hỏi

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Content Manager |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-601 |
| Quy tắc nghiệp vụ | BR-22 |
| Tiền điều kiện | Đã đăng nhập Content Manager. |
| Kích hoạt | Content Manager tạo câu với cấp, phần, dạng và nội dung có furigana. |

**Luồng chính**

1. Content Manager tạo câu với cấp, phần, dạng và nội dung có furigana.
2. Nhập audio/ảnh nếu cần, đáp án, giải thích và nguồn.
3. Hệ thống kiểm tra định dạng và lưu câu có thể chỉnh sửa.

**Luồng thay thế / ngoại lệ**

- **UC-48-A01:** Chọn đáp án phải có 4 lựa chọn và đúng 1.
- **UC-48-A02:** Câu nghe phải có audio tại câu hoặc nhóm.
- **UC-48-A03:** Câu trong đề PUBLISHED/HIDDEN/ARCHIVED không sửa trực tiếp, dùng UC-52.
- **UC-48-A04:** Audio không phải MP3 hoặc trên 5 MB: từ chối theo NFR-08.

**Hậu điều kiện thành công:** Câu hỏi hợp lệ được lưu cho việc ghép đề; tạo câu không đồng nghĩa đăng một đề.

<a id="uc-49"></a>

### UC-49 — Soạn nhóm câu hỏi dùng chung nội dung

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Content Manager |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-602 |
| Quy tắc nghiệp vụ | BR-22 |
| Tiền điều kiện | Đã đăng nhập Content Manager. |
| Kích hoạt | Content Manager tạo nhóm với đoạn văn, audio hoặc hình dùng chung và nguồn. |

**Luồng chính**

1. Content Manager tạo nhóm với đoạn văn, audio hoặc hình dùng chung và nguồn.
2. Thêm câu hỏi và thông tin đáp án/giải thích.
3. Hệ thống kiểm tra cấu trúc và lưu nhóm.

**Luồng thay thế / ngoại lệ**

- **UC-49-A01:** Câu nghe dùng audio nhóm phải có audio hợp lệ.
- **UC-49-A02:** Nhóm đã nằm trong đề PUBLISHED/HIDDEN/ARCHIVED không sửa trực tiếp, dùng UC-52.
- **UC-49-A03:** Khi ghép đề phải đưa nguyên nhóm.

**Hậu điều kiện thành công:** Nhóm câu hỏi và nội dung dùng chung được lưu để dùng trong đề.

<a id="uc-50"></a>

### UC-50 — Tạo đề thi JLPT

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Content Manager |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-603 |
| Quy tắc nghiệp vụ | BR-22, BR-23 |
| Tiền điều kiện | Đã đăng nhập; có câu hỏi/nhóm để chọn. |
| Kích hoạt | Content Manager tạo DRAFT với cấp N5/N4 và loại đầy đủ/rút gọn. |

**Luồng chính**

1. Content Manager tạo DRAFT với cấp N5/N4 và loại đầy đủ/rút gọn.
2. Thiết lập 3 phần và thời gian từng phần.
3. Chọn câu hỏi/nhóm cùng cấp, không mang cờ bị gỡ, cho từng phần; giữ nguyên nhóm.
4. Hệ thống lưu cấu trúc bản nháp.

**Luồng thay thế / ngoại lệ**

- **UC-50-A01:** Không tách một phần nhóm câu hỏi.
- **UC-50-A02:** Đề rút gọn cần ít nhất 5 câu mỗi phần để đăng.
- **UC-50-A03:** Đề đầy đủ chưa có số câu chuẩn trong Phụ lục A: chưa khẳng định đủ điều kiện đăng, xem OI-02.

- **UC-50-A04 (v1.3):** Content Manager xóa được đề DRAFT không dùng; không xóa đề PUBLISHED/HIDDEN/ARCHIVED qua thao tác xóa nháp.
- **UC-50-A05 (v1.3):** Câu hỏi/nhóm mang cờ bị gỡ không được đưa vào đề mới; nếu cờ thay đổi lúc đang soạn, kiểm lại trước lưu cấu trúc hợp lệ và trước đăng.

**Hậu điều kiện thành công:** Đề DRAFT được tạo, chưa xuất hiện cho lượt làm mới của Learner.

<a id="uc-51"></a>

### UC-51 — Đăng đề hoặc phiên bản ngữ pháp

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Content Manager |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-604 |
| Quy tắc nghiệp vụ | BR-23, BR-24, BR-27, BR-34 |
| Tiền điều kiện | Đã đăng nhập; có DRAFT đủ điều kiện đăng. |
| Kích hoạt | Content Manager chọn đăng. |

**Luồng chính**

1. Content Manager chọn đăng.
2. Hệ thống kiểm tra điều kiện của đề hoặc ngữ pháp.
3. Hệ thống chuyển PUBLISHED và cho người học sử dụng ngay.
4. Hệ thống gắn nhãn chưa hậu kiểm và đưa vào hàng chờ ưu tiên AI.
5. Hệ thống ghi nhật ký.

**Luồng thay thế / ngoại lệ**

- **UC-51-A01:** Thiếu điều kiện: giữ DRAFT và chỉ rõ lỗi.
- **UC-51-A02:** Ngữ pháp đăng bản mới: bản cũ PUBLISHED hoặc HIDDEN chuyển ARCHIVED, giữ mức thuộc.
- **UC-51-A03:** Không yêu cầu Admin duyệt trước khi đăng.

- **UC-51-A04 (v1.3):** Đề không chứa câu/nhóm mang cờ bị gỡ; ngữ pháp có cấp/số thứ tự ở mã điểm, bài tập riêng của phiên bản và không có chủ đề kanji/từ hoặc trường phần đề thi.

**Hậu điều kiện thành công:** Nội dung PUBLISHED; có nhãn hậu kiểm và nhật ký; bản đã đăng bị khóa sửa trực tiếp theo quy tắc.

<a id="uc-52"></a>

### UC-52 — Nhân bản đề, câu hỏi hoặc nhóm câu hỏi

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Content Manager |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-605 |
| Quy tắc nghiệp vụ | BR-22, BR-24 |
| Tiền điều kiện | Đã đăng nhập; đối tượng nguồn có thể truy cập. |
| Kích hoạt | Content Manager chọn nhân bản đối tượng. |

**Luồng chính**

1. Content Manager chọn nhân bản đối tượng.
2. Hệ thống tạo đối tượng mới có định danh riêng.
3. Content Manager chỉnh sửa bản mới.
4. Nếu là đề, bản mới ở DRAFT và phải qua UC-51 để đăng.

**Luồng thay thế / ngoại lệ**

- **UC-52-A01:** Đề sinh tự động riêng cho bài giao không được nhân bản.
- **UC-52-A02:** Khi sửa câu/nhóm đã khóa cần bản sao riêng, không thay đổi dữ liệu mà lượt cũ sử dụng.

- **UC-52-A03 (v1.3):** Không đưa câu hoặc nhóm mang cờ bị gỡ vào đề nhân bản. Chính sách chặn toàn bộ hoặc yêu cầu loại đối tượng bị gỡ trước khi tạo bản sao còn cần chốt (OI-10); không tự tạo bản sao hợp lệ chứa nội dung bị cấm.

**Hậu điều kiện thành công:** Bản nguồn giữ nguyên; có bản sao có thể chỉnh theo vòng đời được phép.

<a id="uc-53"></a>

### UC-53 — Lưu trữ đề hoặc điểm ngữ pháp

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Content Manager |
| Ưu tiên | Should |
| Yêu cầu chức năng | FR-606 |
| Quy tắc nghiệp vụ | BR-13, BR-24, BR-34 |
| Tiền điều kiện | Đã đăng nhập; nội dung đang PUBLISHED theo vòng đời 6.3. |
| Kích hoạt | Content Manager chọn nội dung và lưu trữ. |

**Luồng chính**

1. Content Manager chọn nội dung và lưu trữ.
2. Hệ thống chuyển sang ARCHIVED theo đối tượng/phiên bản áp dụng.
3. Hệ thống ngừng cung cấp cho lượt mới và ghi nhật ký.

**Luồng thay thế / ngoại lệ**

- **UC-53-A01:** Đề đang có lượt làm: lượt hiện tại vẫn nộp được.
- **UC-53-A02:** Ngữ pháp không có bản thay thế: loại khỏi hàng đợi ôn, giữ mức thuộc.
- **UC-53-A03:** Không suy diễn khôi phục ARCHIVED về PUBLISHED vì vòng đời không cho phép.

**Hậu điều kiện thành công:** Nội dung được lưu trữ; dữ liệu lịch sử được giữ.

<a id="uc-54"></a>

### UC-54 — Hậu kiểm, gỡ và khôi phục nội dung

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Admin |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-610 |
| Quy tắc nghiệp vụ | BR-24, BR-34 |
| Tiền điều kiện | Admin đã đăng nhập; có đề, phiên bản ngữ pháp, câu hỏi hoặc nhóm câu hỏi để xử lý. |
| Kích hoạt | Admin mở hàng chờ và lọc chưa hậu kiểm/nguồn AI. |

**Luồng chính**

1. Admin mở hàng chờ và lọc chưa hậu kiểm/nguồn AI.
2. Hệ thống ưu tiên AI rồi thời gian đăng.
3. Admin kiểm tra cách đọc, đáp án duy nhất, đúng cấp, câu tự nhiên và không chép đề thật.
4. Nếu hợp lệ, Admin đánh dấu đã kiểm.
5. Hệ thống ghi nhật ký.

**Luồng thay thế / ngoại lệ**

- **UC-54-A01:** Nội dung sai: Admin nhập lý do, chuyển PUBLISHED sang HIDDEN và thông báo người tạo.
- **UC-54-A02:** Gỡ nhầm: HIDDEN sang PUBLISHED, thông báo và ghi nhật ký; không khôi phục phiên bản ngữ pháp đã có bản mới hơn được đăng.
- **UC-54-A03:** Đề trong bài giao bị gỡ: báo Teacher, không tự đóng bài; học viên bài giao còn OPEN vẫn bắt đầu và nộp lượt mới được trong ngữ cảnh bài giao.
- **UC-54-A04:** Ngữ pháp bị gỡ: ẩn và bỏ khỏi hàng ôn tới khi có phiên bản mới, giữ mức thuộc; điểm đang bị gỡ bỏ khỏi tiêu chí hoàn thành bài giao bộ ngữ pháp.

- **UC-54-A05 (v1.3):** Admin gỡ câu/nhóm riêng lẻ bằng cờ bị gỡ và lý do; bỏ cờ khi gỡ nhầm. Cờ không là trạng thái HIDDEN riêng của câu hỏi.
- **UC-54-A06 (v1.3):** Liệt kê các đề đang chứa câu/nhóm bị gỡ để Admin quyết định gỡ cả đề; không tự đổi trạng thái đề. Chặn dùng đối tượng bị gỡ trong đề mới, đề nhân bản và đề tự sinh.

**Hậu điều kiện thành công:** Nhãn kiểm tra hoặc trạng thái nội dung được cập nhật đúng quyền; người liên quan nhận thông báo.

<a id="uc-55"></a>

### UC-55 — Báo lỗi nội dung

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-208 |
| Quy tắc nghiệp vụ | BR-21 |
| Tiền điều kiện | Đã đăng nhập; xác định được kanji, từ, câu hỏi, đề hoặc điểm ngữ pháp. |
| Kích hoạt | Learner mở báo lỗi từ nội dung. |

**Luồng chính**

1. Learner mở báo lỗi từ nội dung.
2. Nhập mô tả và gửi.
3. Hệ thống kiểm tra báo lỗi OPEN của người gửi với nội dung.
4. Hệ thống lưu OPEN và định tuyến người xử lý.

**Luồng thay thế / ngoại lệ**

- **UC-55-A01:** Đã có một báo lỗi OPEN cùng người/cùng nội dung: không tạo thêm.
- **UC-55-A02:** Báo lỗi không tự động ẩn nội dung.
- **UC-55-A03:** Kanji/từ chuyển Content Manager, câu hỏi/đề/ngữ pháp chuyển Admin.

**Hậu điều kiện thành công:** Báo lỗi được ghi và chuyển đúng người xử lý.

<a id="uc-56"></a>

### UC-56 — Xử lý báo lỗi kanji, từ vựng

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Content Manager |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-208 |
| Quy tắc nghiệp vụ | BR-20, BR-21 |
| Tiền điều kiện | Đã đăng nhập Content Manager; báo lỗi kanji/từ OPEN. |
| Kích hoạt | Content Manager xem báo lỗi và nội dung. |

**Luồng chính**

1. Content Manager xem báo lỗi và nội dung.
2. Xác minh và sửa nội dung qua UC-43 nếu lỗi có thật.
3. Nhập ghi chú và đánh dấu RESOLVED.
4. Hệ thống thông báo người gửi.

**Luồng thay thế / ngoại lệ**

- **UC-56-A01:** Báo lỗi không hợp lệ: ghi chú và chuyển DISMISSED.
- **UC-56-A02:** Thiếu ghi chú: chưa hoàn tất.
- **UC-56-A03:** Không dùng quyền này để gỡ đề/ngữ pháp.

**Hậu điều kiện thành công:** Báo lỗi có kết quả; sửa từ điển hiệu lực ngay và có lịch sử.

<a id="uc-57"></a>

### UC-57 — Xử lý báo lỗi câu hỏi, đề, ngữ pháp

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Admin |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-208 |
| Quy tắc nghiệp vụ | BR-21, BR-24, BR-34 |
| Tiền điều kiện | Admin đã đăng nhập; báo lỗi đúng loại đang OPEN. |
| Kích hoạt | Admin xem báo lỗi và đối chiếu nội dung. |

**Luồng chính**

1. Admin xem báo lỗi và đối chiếu nội dung.
2. Admin xử lý nội dung sai bằng cơ chế hậu kiểm/gỡ hoặc yêu cầu Content Manager sửa bằng bản sao/phiên bản.
3. Khi đã xử lý lỗi, Admin nhập ghi chú và chuyển RESOLVED.
4. Hệ thống thông báo người gửi và ghi nhật ký thao tác thuộc BR-34.

**Luồng thay thế / ngoại lệ**

- **UC-57-A01:** Báo lỗi không có cơ sở: ghi chú, chuyển DISMISSED.
- **UC-57-A02:** Câu hỏi đã khóa không được sửa trực tiếp.
- **UC-57-A03:** Chưa xử lý xong: giữ OPEN, không tự coi yêu cầu sửa là đã giải quyết.

- **UC-57-A04 (v1.3):** Khi lỗi thuộc câu/nhóm, Admin dùng UC-54 đặt cờ bị gỡ riêng và xem các đề liên quan; không buộc gỡ mọi đề và không sửa trực tiếp câu đã khóa.

**Hậu điều kiện thành công:** Báo lỗi có kết quả hợp lệ; nội dung thay đổi đúng vòng đời và quyền.

<a id="uc-58"></a>

### UC-58 — Quản lý tài nguyên tham khảo

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Content Manager |
| Ưu tiên | Could |
| Yêu cầu chức năng | FR-903 |
| Quy tắc nghiệp vụ | — |
| Tiền điều kiện | Đã đăng nhập Content Manager. |
| Kích hoạt | Content Manager tạo/sửa tài nguyên theo cấp. |

**Luồng chính**

1. Content Manager tạo/sửa tài nguyên theo cấp.
2. Nhập tài liệu hoặc kênh nghe và nguồn.
3. Hệ thống lưu danh sách.
4. Khi chủ sở hữu yêu cầu, Content Manager gỡ tài nguyên.

**Luồng thay thế / ngoại lệ**

- **UC-58-A01:** Thiếu nguồn: chưa hoàn tất mục tài nguyên.
- **UC-58-A02:** Không bổ sung chức năng tải video mạng xã hội.

**Hậu điều kiện thành công:** Danh sách tham khảo có nguồn được cập nhật; tài nguyên có thể được gỡ theo yêu cầu chủ sở hữu.

<a id="uc-59"></a>

### UC-59 — Nộp, theo dõi và rút đơn giáo viên

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-701 |
| Quy tắc nghiệp vụ | BR-28, BR-29 |
| Tiền điều kiện | Tài khoản Learner ACTIVE; nộp mới không có đơn PENDING/APPROVED/SUSPENDED. |
| Kích hoạt | Learner nhập kinh nghiệm, chứng chỉ, chuyên môn, khu vực, kênh liên hệ và thông tin công khai. |

**Luồng chính**

1. Learner nhập kinh nghiệm, chứng chỉ, chuyên môn, khu vực, kênh liên hệ và thông tin công khai.
2. Hệ thống kiểm tra điều kiện, lưu đơn PENDING.
3. Learner xem trạng thái.
4. Nếu còn PENDING, Learner có thể rút đơn thành WITHDRAWN.

**Luồng thay thế / ngoại lệ**

- **UC-59-A01:** Đơn REJECTED: được nộp lại.
- **UC-59-A02:** PENDING/APPROVED/SUSPENDED: không nộp đơn mới.
- **UC-59-A03:** SUSPENDED chỉ trở lại qua Admin khôi phục.
- **UC-59-A04:** Quy tắc nộp lại sau WITHDRAWN chưa rõ: OI-03.

**Hậu điều kiện thành công:** Đơn được lưu hoặc rút đúng vòng đời; chưa có quyền Teacher trước khi được duyệt.

<a id="uc-60"></a>

### UC-60 — Duyệt hoặc từ chối đơn giáo viên

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Admin |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-702 |
| Quy tắc nghiệp vụ | BR-28, BR-29, BR-34 |
| Tiền điều kiện | Admin đã đăng nhập; đơn PENDING. |
| Kích hoạt | Admin xem danh sách và mở hồ sơ, gồm lý do từ chối trước nếu có. |

**Luồng chính**

1. Admin xem danh sách và mở hồ sơ, gồm lý do từ chối trước nếu có.
2. Admin duyệt hoặc từ chối kèm lý do.
3. Nếu duyệt, hệ thống chuyển APPROVED, cấp quyền Teacher và hiển thị các trường hồ sơ được chọn công khai.
4. Hệ thống thông báo người nộp và ghi nhật ký.

**Luồng thay thế / ngoại lệ**

- **UC-60-A01:** Từ chối: REJECTED và phải có lý do.
- **UC-60-A02:** Đơn không còn PENDING: không xử lý lặp.
- **UC-60-A03:** Không thay Learner bằng tài khoản nhân sự.

**Hậu điều kiện thành công:** Đơn có kết quả; người được duyệt giữ quyền Learner và có thêm Teacher.

<a id="uc-61"></a>

### UC-61 — Tạm ngưng hoặc khôi phục giáo viên

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Admin |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-702 |
| Quy tắc nghiệp vụ | BR-28, BR-30, BR-34 |
| Tiền điều kiện | Admin đã đăng nhập; đối tượng ở APPROVED hoặc SUSPENDED tương ứng. |
| Kích hoạt | Admin chọn giáo viên và thao tác. |

**Luồng chính**

1. Admin chọn giáo viên và thao tác.
2. Tạm ngưng: nhập lý do, chuyển SUSPENDED, ẩn hồ sơ và lưu trữ mọi lớp.
3. Hệ thống đóng bài giao OPEN của các lớp bị lưu trữ.
4. Khôi phục: chuyển SUSPENDED về APPROVED.
5. Hệ thống thông báo và ghi nhật ký.

**Luồng thay thế / ngoại lệ**

- **UC-61-A01:** Khôi phục Teacher không tự mở lại lớp hay bài giao.
- **UC-61-A02:** Học viên vẫn xem được kết quả cũ khi giáo viên bị tạm ngưng.
- **UC-61-A03:** Chuyển trạng thái không đúng vòng đời: từ chối.

**Hậu điều kiện thành công:** Trạng thái Teacher được cập nhật; lớp sau khôi phục vẫn ARCHIVED để Teacher quyết định riêng.

<a id="uc-62"></a>

### UC-62 — Tìm giáo viên và mở kênh liên hệ

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Guest, Learner |
| Ưu tiên | Should |
| Yêu cầu chức năng | FR-703 |
| Quy tắc nghiệp vụ | BR-11, BR-29 |
| Tiền điều kiện | Có bảng giáo viên công khai. |
| Kích hoạt | Người dùng mở bảng giáo viên. |

**Luồng chính**

1. Người dùng mở bảng giáo viên.
2. Lọc theo khu vực và chuyên môn.
3. Mở hồ sơ và xem các trường được chọn công khai.
4. Mở kênh liên hệ do giáo viên khai.

**Luồng thay thế / ngoại lệ**

- **UC-62-A01:** Không có kết quả: hiển thị danh sách rỗng.
- **UC-62-A02:** Giáo viên SUSPENDED: không hiển thị hồ sơ.
- **UC-62-A03:** Không tạo chat hoặc thanh toán trong ứng dụng.

**Hậu điều kiện thành công:** Người dùng xem được thông tin công khai và liên hệ qua kênh ngoài.

<a id="uc-63"></a>

### UC-63 — Quản lý lớp học và mã tham gia

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Teacher |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-704 |
| Quy tắc nghiệp vụ | BR-28, BR-30 |
| Tiền điều kiện | Teacher không bị tạm ngưng; sửa/lưu trữ/khôi phục yêu cầu sở hữu lớp. |
| Kích hoạt | Teacher tạo lớp, hệ thống tạo ACTIVE và mã 6 ký tự. |

**Luồng chính**

1. Teacher tạo lớp, hệ thống tạo ACTIVE và mã 6 ký tự.
2. Teacher xem/sửa lớp hoặc xem/đổi mã.
3. Khi lưu trữ, hệ thống chuyển ARCHIVED và đóng mọi bài giao OPEN.
4. Khi khôi phục hợp lệ, hệ thống chuyển lớp ARCHIVED về ACTIVE.

**Luồng thay thế / ngoại lệ**

- **UC-63-A01:** Đổi mã: mã cũ hết hiệu lực.
- **UC-63-A02:** Teacher bị tạm ngưng: không khôi phục lớp.
- **UC-63-A03:** Không được thao tác lớp của Teacher khác.
- **UC-63-A04:** Khôi phục lớp không tự mở lại bài CLOSED.

**Hậu điều kiện thành công:** Lớp và mã được cập nhật; mỗi lớp có đúng một Teacher sở hữu.

<a id="uc-64"></a>

### UC-64 — Tham gia lớp bằng mã

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-705 |
| Quy tắc nghiệp vụ | BR-30, BR-31, BR-33 |
| Tiền điều kiện | Đã đăng nhập; lớp ACTIVE, dưới 50 học viên và người học không bị chặn. |
| Kích hoạt | Learner nhập mã 6 ký tự. |

**Luồng chính**

1. Learner nhập mã 6 ký tự.
2. Hệ thống kiểm tra lớp và điều kiện.
3. Hệ thống báo trước Teacher thấy bài làm, streak và tỷ lệ thuộc cấp.
4. Learner đồng ý tham gia.
5. Hệ thống thêm thành viên và cấp các bài giao đang OPEN.

**Luồng thay thế / ngoại lệ**

- **UC-64-A01:** Mã sai/cũ hoặc lớp ARCHIVED: từ chối.
- **UC-64-A02:** Đủ 50 học viên: từ chối.
- **UC-64-A03:** Teacher không tham gia lớp mình.
- **UC-64-A04:** Học viên đã bị xóa chưa bỏ chặn: từ chối.
- **UC-64-A05:** Đã là thành viên: không tạo thành viên trùng.

**Hậu điều kiện thành công:** Learner là thành viên lớp và nhận các bài đang OPEN.

<a id="uc-65"></a>

### UC-65 — Rời lớp học

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-705 |
| Quy tắc nghiệp vụ | BR-33 |
| Tiền điều kiện | Đã đăng nhập; đang là thành viên lớp. |
| Kích hoạt | Learner chọn rời lớp. |

**Luồng chính**

1. Learner chọn rời lớp.
2. Hệ thống cập nhật quan hệ thành viên.
3. Hệ thống bỏ lớp khỏi danh sách được truy cập của Learner.

**Luồng thay thế / ngoại lệ**

- **UC-65-A01:** Teacher vẫn thấy kết quả cũ với nhãn Đã rời lớp.
- **UC-65-A02:** Không xóa kết quả cũ khỏi bảng của Teacher.

**Hậu điều kiện thành công:** Learner không còn thấy lớp; dữ liệu lịch sử lớp được giữ theo BR-33.

<a id="uc-66"></a>

### UC-66 — Xóa học viên hoặc bỏ chặn

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Teacher |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-705 |
| Quy tắc nghiệp vụ | BR-30, BR-33 |
| Tiền điều kiện | Teacher có quyền hoạt động và sở hữu lớp. |
| Kích hoạt | Teacher chọn học viên và xóa khỏi lớp. |

**Luồng chính**

1. Teacher chọn học viên và xóa khỏi lớp.
2. Hệ thống chấm dứt quyền thấy lớp, chặn tự tham gia lại bằng mã và thông báo học viên.
3. Teacher có thể chọn bỏ chặn người đã xóa.
4. Hệ thống cho phép người đó tự tham gia lại khi đủ điều kiện.

**Luồng thay thế / ngoại lệ**

- **UC-66-A01:** Không thao tác học viên của lớp khác.
- **UC-66-A02:** Bỏ chặn không tự thêm lại thành viên.
- **UC-66-A03:** Kết quả cũ giữ nhãn Đã rời lớp.

**Hậu điều kiện thành công:** Thành viên bị xóa hoặc được bỏ chặn; lịch sử kết quả vẫn còn cho Teacher.

<a id="uc-67"></a>

### UC-67 — Giao bài cho lớp

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Teacher |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-706 |
| Quy tắc nghiệp vụ | BR-30, BR-31 |
| Tiền điều kiện | Teacher sở hữu lớp ACTIVE, không bị tạm ngưng. |
| Kích hoạt | Teacher chọn bộ kana, bộ kanji, đề JLPT trong kho hoặc bộ ngữ pháp. |

**Luồng chính**

1. Teacher chọn bộ kana, bộ kanji, đề JLPT trong kho hoặc bộ ngữ pháp.
2. Nhập nội dung và hạn nộp ở tương lai.
3. Hệ thống kiểm tra lớp, nội dung và hạn.
4. Teacher gửi bài giao.
5. Hệ thống tạo OPEN, tạo bài làm NOT_STARTED và thông báo học viên.

**Luồng thay thế / ngoại lệ**

- **UC-67-A01:** Lớp ARCHIVED hoặc hạn không ở tương lai: từ chối.
- **UC-67-A02:** Chọn đề sinh tự động: thực hiện UC-69.
- **UC-67-A03:** Học viên vào lớp khi bài còn OPEN vẫn nhận bài.
- **UC-67-A04:** Nếu triển khai FR-710, lên lịch email nhưng lỗi email không hủy giao bài.

- **UC-67-A05 (v1.3):** Teacher sở hữu sửa được hạn nộp khi bài còn OPEN; hạn mới phải ở tương lai. Lưu lỗi hoặc bài vừa CLOSED thì không cập nhật. Không tự bổ sung sửa loại/nội dung bài đã giao.

**Hậu điều kiện thành công:** Bài giao OPEN được tạo cho lớp; có thông báo trong ứng dụng.

<a id="uc-68"></a>

### UC-68 — Đóng bài giao

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Teacher |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-706 |
| Quy tắc nghiệp vụ | BR-30, BR-31 |
| Tiền điều kiện | Teacher có quyền sở hữu; bài giao OPEN. |
| Kích hoạt | Teacher chọn đóng bài. |

**Luồng chính**

1. Teacher chọn đóng bài.
2. Hệ thống chuyển OPEN sang CLOSED.
3. Bài làm NOT_STARTED/IN_PROGRESS chưa nộp được chuyển MISSED.
4. Hệ thống giữ kết quả bài đã nộp.

**Luồng thay thế / ngoại lệ**

- **UC-68-A01:** Bài đã CLOSED: không đóng lặp và không mở lại; BR-31 v1.3 cấm mở lại CLOSED, muốn giao tiếp phải tạo bài mới.
- **UC-68-A02:** Lưu trữ lớp cũng tự đóng bài OPEN.
- **UC-68-A03:** Không coi hết hạn là tự đóng bài.

- **UC-68-A04 (v1.3):** Lượt làm hoặc lượt nộp sau khi bài giao đã CLOSED không tính cho bài giao; kết quả học độc lập của người dùng không được tự xóa chỉ vì bài đã đóng.

**Hậu điều kiện thành công:** Bài giao CLOSED, không nhận nộp mới; kết quả đã nộp được giữ.

<a id="uc-69"></a>

### UC-69 — Sinh đề JLPT tự động cho bài giao

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Teacher |
| Ưu tiên | Should |
| Yêu cầu chức năng | FR-707 |
| Quy tắc nghiệp vụ | BR-23, BR-32 |
| Tiền điều kiện | Teacher tạo bài giao cho lớp của mình; ngân hàng có câu đủ điều kiện. |
| Kích hoạt | Teacher chọn cấp và số câu mỗi phần, tối thiểu như đề rút gọn. |

**Luồng chính**

1. Teacher chọn cấp và số câu mỗi phần, tối thiểu như đề rút gọn.
2. Hệ thống lấy ngẫu nhiên câu/nhóm cùng cấp, nằm trong ít nhất một đề PUBLISHED và không mang cờ bị gỡ; giữ nguyên nhóm.
3. Hệ thống tạo một đề riêng gắn bài giao.
4. Cả lớp nhận cùng đề.

**Luồng thay thế / ngoại lệ**

- **UC-69-A01:** Không đủ câu: báo phần thiếu, không tạo đề.
- **UC-69-A02:** Không lấy câu/nhóm mang cờ bị gỡ hoặc không còn nằm trong bất kỳ đề PUBLISHED nào; một đề khác bị gỡ không tự loại câu còn đủ điều kiện ở ít nhất một đề PUBLISHED.
- **UC-69-A03:** Đề sinh không vào hậu kiểm, không vào kho chung và không được nhân bản.
- **UC-69-A04:** Quy tắc đủ số lượng khi nhóm có nhiều câu cần OI-04.

**Hậu điều kiện thành công:** Đề được tạo riêng cho bài giao khi đáp ứng số câu và cấp.

<a id="uc-70"></a>

### UC-70 — Xem, làm và nộp bài được giao

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-708 |
| Quy tắc nghiệp vụ | BR-31, BR-35 |
| Tiền điều kiện | Đã đăng nhập; là học viên lớp và bài giao OPEN để bắt đầu/hoàn thành. |
| Kích hoạt | Learner xem nội dung, trạng thái và hạn. |

**Luồng chính**

1. Learner xem nội dung, trạng thái và hạn.
2. Bắt đầu hoạt động học, hệ thống chuyển bài làm sang IN_PROGRESS.
3. Hệ thống ghi kết quả sau thời điểm giao.
4. Đề JLPT dùng Thi thử và lấy lượt đầu tiên bắt đầu sau lúc giao rồi được nộp.
5. Bộ chữ đủ mọi chữ có lượt viết đạt hoặc bộ ngữ pháp đủ mọi điểm còn được tính (bỏ điểm đang bị gỡ) có lượt đạt thì tự SUBMITTED.
6. Hệ thống cập nhật kết quả để Teacher theo dõi.

**Luồng thay thế / ngoại lệ**

- **UC-70-A01:** Sau hạn nhưng còn OPEN: nhận và gắn cờ Trễ.
- **UC-70-A02:** Bài CLOSED khi chưa nộp: MISSED; lượt làm/nộp sau CLOSED không tính cho bài giao.
- **UC-70-A03:** Bỏ lượt đề: không hoàn thành bài giao.
- **UC-70-A04:** Kết quả trước lúc giao không đủ tiêu chí.
- **UC-70-A05:** Đề trong bài giao bị gỡ: bài giao OPEN vẫn cho học viên bắt đầu lượt mới và nộp trong ngữ cảnh bài giao, đến khi Teacher đóng.

- **UC-70-A06 (v1.3):** Điểm ngữ pháp đang bị gỡ được bỏ khỏi tiêu chí hoàn thành. Nếu không còn điểm hợp lệ hoặc điểm được khôi phục sau khi bài đã đạt, cần chính sách OI-08/OI-09; không tự quyết định tự nộp hoặc thu hồi kết quả.

**Hậu điều kiện thành công:** Bài làm được cập nhật; không yêu cầu nộp thủ công bộ chữ/ngữ pháp đã tự đủ tiêu chí.

<a id="uc-71"></a>

### UC-71 — Theo dõi bài làm và nhận xét học viên

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Teacher |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-709 |
| Quy tắc nghiệp vụ | BR-31, BR-33 |
| Tiền điều kiện | Teacher có quyền truy cập lớp mình sở hữu. |
| Kích hoạt | Teacher mở bảng theo dõi. |

**Luồng chính**

1. Teacher mở bảng theo dõi.
2. Hệ thống hiển thị chưa làm, đang làm, đã nộp, cờ trễ hoặc bỏ lỡ.
3. Teacher xem bảng điểm, streak, tỷ lệ thuộc cấp.
4. Teacher nhập nhận xét cho từng học viên.

**Luồng thay thế / ngoại lệ**

- **UC-71-A01:** Chỉ xem học viên lớp mình.
- **UC-71-A02:** Học viên đã rời/bị xóa: vẫn xem kết quả cũ với nhãn Đã rời lớp.
- **UC-71-A03:** Trễ là cờ của bài SUBMITTED, không thay thế trạng thái vòng đời.

**Hậu điều kiện thành công:** Teacher xem dữ liệu đúng phạm vi và lưu nhận xét; không tự sửa điểm chấm tự động.

<a id="uc-72"></a>

### UC-72 — Xuất kết quả lớp ra CSV

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Teacher |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-709 |
| Quy tắc nghiệp vụ | BR-33 |
| Tiền điều kiện | Teacher có quyền xem kết quả lớp mình. |
| Kích hoạt | Teacher mở bảng kết quả và chọn xuất CSV. |

**Luồng chính**

1. Teacher mở bảng kết quả và chọn xuất CSV.
2. Hệ thống tập hợp dữ liệu trong phạm vi lớp.
3. Hệ thống tạo tệp CSV để tải.

**Luồng thay thế / ngoại lệ**

- **UC-72-A01:** Không có kết quả: tệp/danh sách rỗng có cấu trúc.
- **UC-72-A02:** Lớp người khác: từ chối.

**Hậu điều kiện thành công:** Có tệp CSV kết quả lớp; dữ liệu học viên ngoài lớp không bị lộ.

<a id="uc-73"></a>

### UC-73 — Tổ chức trò chơi đấu nhóm

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Teacher |
| Ưu tiên | Could |
| Yêu cầu chức năng | FR-711 |
| Quy tắc nghiệp vụ | — |
| Tiền điều kiện | Teacher có quyền hoạt động; có thiết bị trình chiếu và nội dung kana/kanji. |
| Kích hoạt | Teacher mở đấu nhóm và chọn 2–5 đội. |

**Luồng chính**

1. Teacher mở đấu nhóm và chọn 2–5 đội.
2. Hệ thống hiển thị câu nhận diện kana/kanji.
3. Các đội tham gia theo điều khiển phiên.
4. Hệ thống hiển thị kết quả phiên.

**Luồng thay thế / ngoại lệ**

- **UC-73-A01:** Số đội ngoài 2–5: không bắt đầu.
- **UC-73-A02:** Không thu/lưu tên cá nhân.
- **UC-73-A03:** Chi tiết điểm/điều khiển chưa được quy định: OI-04.

**Hậu điều kiện thành công:** Phiên đấu nhóm có kết quả; không tự gắn tiến độ/XP cá nhân.

<a id="uc-74"></a>

### UC-74 — Xem dashboard Learner và streak

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-801, FR-805 |
| Quy tắc nghiệp vụ | BR-13, BR-16, BR-18 |
| Tiền điều kiện | Đã đăng nhập Learner. |
| Kích hoạt | Learner mở dashboard. |

**Luồng chính**

1. Learner mở dashboard.
2. Hệ thống hiển thị streak hiện tại/kỷ lục, mục tiêu ngày, mục đến hạn và tỷ lệ thuộc cấp.
3. Hệ thống chọn chủ đề đầu tiên theo thứ tự có tỷ lệ dưới 100%.
4. Hiển thị bài giao sắp hết hạn để Learner truy cập.

**Luồng thay thế / ngoại lệ**

- **UC-74-A01:** Chưa có hoạt động: hiển thị dữ liệu ban đầu.
- **UC-74-A02:** Qua ngày không có lượt luyện: streak về 0, kỷ lục giữ.
- **UC-74-A03:** Mục tiêu ngày không phải điều kiện duy trì streak.

**Hậu điều kiện thành công:** Dashboard cá nhân phản ánh dữ liệu theo ngày Việt Nam.

<a id="uc-75"></a>

### UC-75 — Xem XP và cấp người học

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Should |
| Yêu cầu chức năng | FR-802 |
| Quy tắc nghiệp vụ | BR-17 |
| Tiền điều kiện | Đã đăng nhập. |
| Kích hoạt | Learner mở tiến độ XP. |

**Luồng chính**

1. Learner mở tiến độ XP.
2. Hệ thống lấy XP đã ghi theo giới hạn.
3. Hệ thống tính cấp bằng phần nguyên của XP/500 cộng 1 và hiển thị.

**Luồng thay thế / ngoại lệ**

- **UC-75-A01:** Không cộng lại XP khi chỉ xem.
- **UC-75-A02:** Gửi lặp kết quả hoạt động không tạo thêm XP.

**Hậu điều kiện thành công:** XP và cấp hiển thị đúng; cấp người học khác với cấp JLPT đang học.

<a id="uc-76"></a>

### UC-76 — Xem huy hiệu đạt được

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Could |
| Yêu cầu chức năng | FR-803 |
| Quy tắc nghiệp vụ | BR-16, BR-18 |
| Tiền điều kiện | Đã đăng nhập. |
| Kích hoạt | Hệ thống kiểm tra các mốc streak 7 ngày, xong hiragana/katakana/chủ đề và hoàn thành N5. |

**Luồng chính**

1. Hệ thống kiểm tra các mốc streak 7 ngày, xong hiragana/katakana/chủ đề và hoàn thành N5.
2. Hệ thống cấp huy hiệu chưa có khi đủ điều kiện.
3. Learner mở danh sách huy hiệu.

**Luồng thay thế / ngoại lệ**

- **UC-76-A01:** Xong bảng kana: mọi kana mục học của bảng có mức ≥4; xong chủ đề/cấp: mọi kanji và từ trong phạm vi có mức ≥4, không tính ngữ pháp.
- **UC-76-A02:** Mức thuộc giảm sau đó: không thu hồi huy hiệu.

**Hậu điều kiện thành công:** Huy hiệu đã đạt được giữ vĩnh viễn.

<a id="uc-77"></a>

### UC-77 — Xem thống kê hoạt động

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Should |
| Yêu cầu chức năng | FR-804 |
| Quy tắc nghiệp vụ | BR-12 |
| Tiền điều kiện | Đã đăng nhập. |
| Kích hoạt | Learner chọn khoảng 7, 30 hoặc 90 ngày. |

**Luồng chính**

1. Learner chọn khoảng 7, 30 hoặc 90 ngày.
2. Hệ thống tổng hợp số lượt hoạt động và số mục mới thuộc.
3. Hệ thống hiển thị thống kê.

**Luồng thay thế / ngoại lệ**

- **UC-77-A01:** Khoảng không có hoạt động: hiển thị giá trị 0.
- **UC-77-A02:** Định nghĩa đếm mới thuộc khi tụt mức rồi đạt lại cần OI-04.

**Hậu điều kiện thành công:** Thống kê cá nhân được hiển thị theo khoảng thời gian chọn.

<a id="uc-78"></a>

### UC-78 — Xem dashboard Teacher

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Teacher |
| Ưu tiên | Should |
| Yêu cầu chức năng | FR-806 |
| Quy tắc nghiệp vụ | BR-31 |
| Tiền điều kiện | Teacher có quyền hoạt động. |
| Kích hoạt | Teacher mở dashboard. |

**Luồng chính**

1. Teacher mở dashboard.
2. Hệ thống tổng hợp lớp, số học viên, bài giao đang mở và số bài chưa nộp.
3. Teacher mở lớp/bài giao cần xem.

**Luồng thay thế / ngoại lệ**

- **UC-78-A01:** Không có lớp: hiển thị dữ liệu rỗng.
- **UC-78-A02:** Không lấy số liệu lớp Teacher khác.

**Hậu điều kiện thành công:** Dashboard phản ánh phạm vi lớp sở hữu.

<a id="uc-79"></a>

### UC-79 — Xem dashboard Content Manager

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Content Manager |
| Ưu tiên | Should |
| Yêu cầu chức năng | FR-807 |
| Quy tắc nghiệp vụ | BR-20, BR-21, BR-24 |
| Tiền điều kiện | Đã đăng nhập Content Manager. |
| Kích hoạt | Content Manager mở dashboard. |

**Luồng chính**

1. Content Manager mở dashboard.
2. Hệ thống hiển thị nội dung của mình bị gỡ, báo lỗi kanji/từ và góp ý OPEN, nghĩa chưa kiểm.
3. Hệ thống thống kê câu hỏi theo cấp/phần.
4. Content Manager mở công việc cần xử lý.

**Luồng thay thế / ngoại lệ**

- **UC-79-A01:** Không có việc: hiển thị số 0.
- **UC-79-A02:** Không gán quyền xử lý báo lỗi đề/ngữ pháp qua dashboard này.

**Hậu điều kiện thành công:** Dashboard hỗ trợ công việc nội dung đúng phân quyền.

<a id="uc-80"></a>

### UC-80 — Xem dashboard Admin

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Admin |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-808 |
| Quy tắc nghiệp vụ | BR-21, BR-24, BR-28 |
| Tiền điều kiện | Admin đã đăng nhập. |
| Kích hoạt | Admin mở dashboard. |

**Luồng chính**

1. Admin mở dashboard.
2. Hệ thống thống kê tài khoản theo role, đơn giáo viên chờ và nội dung chưa hậu kiểm.
3. Hệ thống hiển thị báo lỗi nội dung OPEN và số Learner hoạt động mỗi ngày.
4. Admin mở danh sách tương ứng.

**Luồng thay thế / ngoại lệ**

- **UC-80-A01:** Không có dữ liệu: hiển thị số 0.
- **UC-80-A02:** Định nghĩa Learner hoạt động mỗi ngày cần OI-04.

**Hậu điều kiện thành công:** Admin xem được tổng quan và truy cập các công việc quản trị.

<a id="uc-81"></a>

### UC-81 — Xem và đánh dấu đã đọc thông báo

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Người dùng đã đăng nhập |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-809 |
| Quy tắc nghiệp vụ | BR-21, BR-24, BR-28, BR-31 |
| Tiền điều kiện | Có phiên đăng nhập hợp lệ. |
| Kích hoạt | Người dùng mở danh sách thông báo của mình. |

**Luồng chính**

1. Người dùng mở danh sách thông báo của mình.
2. Hệ thống hiển thị thông báo theo sự kiện liên quan.
3. Người dùng mở và đánh dấu đã đọc.
4. Hệ thống lưu trạng thái đọc.

**Luồng thay thế / ngoại lệ**

- **UC-81-A01:** Không có thông báo: danh sách rỗng.
- **UC-81-A02:** Đối tượng liên kết không còn quyền truy cập: vẫn kiểm tra quyền khi mở.
- **UC-81-A03:** Không đọc/đánh dấu thông báo tài khoản khác.

**Hậu điều kiện thành công:** Thông báo cá nhân có trạng thái đọc chính xác; không thay đổi quyền truy cập đối tượng.

## 7. Quan hệ use case và tổ chức sơ đồ

### 7.1. Quan hệ đề xuất

Các quan hệ dưới đây là cách mô hình hóa, không phải bổ sung FR mới. Hành vi con chưa có mã UC độc lập có thể được đặt tên trong sơ đồ chi tiết.

| Nguồn | Quan hệ | Đích | Điều kiện / giải thích |
|---|---|---|---|
| Teacher | Generalization | Learner | Teacher kế thừa các mục tiêu Learner. |
| UC-05 | include | Gửi OTP; xác thực OTP | Các hành vi bắt buộc trong lượt đặt lại mật khẩu thành công. |
| UC-23…UC-27 | include | Ghi nhận kết quả luyện viết | Áp dụng với Learner; UC-22 của Guest không lưu kết quả. |
| UC-51 | include | Kiểm tra điều kiện đăng | Kiểm tra theo BR-23 hoặc BR-27 trước khi chuyển PUBLISHED. |
| UC-69 | extend | UC-67 | Tại bước chọn nội dung, khi Teacher chọn sinh đề tự động. |
| UC-72 | extend | UC-71 | Khi Teacher chọn xuất bảng kết quả CSV. |

UC-38 và UC-39 là lựa chọn tiếp tục/bỏ lượt trong ngữ cảnh làm đề. UC-54 là hoạt động diễn ra sau khi đăng; không phải bước duyệt bắt buộc được include vào UC-51. UC-40 có thể được actor mở độc lập từ lịch sử sau khi đủ quyền xem.

### 7.2. Phân nhóm theo 5 luồng nghiệp vụ — v1.3

| BF / chủ sở hữu | UC thực hiện hoặc phối hợp |
|---|---|
| BF-01 — Tài khoản và quản trị | UC-01…UC-13, UC-60, UC-80, UC-81. Duyệt/từ chối đơn ở BF-01; tạm ngưng/khôi phục Teacher ở BF-05. |
| BF-02 — Kana, luyện viết và ôn tập | UC-14, UC-22…UC-25, UC-27…UC-35, UC-74…UC-77; cung cấp bộ chấm nét cho UC-26 ở BF-03. |
| BF-03 — Kanji, từ vựng và báo lỗi | UC-15…UC-19, UC-21, UC-26, UC-42…UC-45, UC-55…UC-58, UC-79. UC-57 gọi API gỡ/khôi phục của BF-04. |
| BF-04 — Ngữ pháp và đề JLPT | UC-36…UC-41, UC-46…UC-54; cung cấp phiên bản ngữ pháp cho UC-33 ở BF-02 và đề cho BF-05. |
| BF-05 — Giáo viên và lớp học | UC-59, UC-61…UC-73, UC-78; UC-60 được thực hiện ở BF-01. |

Giữ81 UC; bổ sung các hành động mới vào UC liên quan thay vì tự sinh mã mới. Bảng này phân công sở hữu theo D-10, không thay quyền actor. Không dồn cả81 ellipse vào một sơ đồ.

## 8. Truy vết FR → UC

Đặc tả nguồn công bố 73 FR hiện hành. FR-504 đã được bỏ và gộp ôn ngữ pháp vào FR-503; không đưa FR-504 trở lại. Một FR có thể ánh xạ nhiều UC và một UC có thể thực hiện nhiều FR.

| FR | UC thực hiện / tham gia | Ghi chú |
|---|---|---|
| FR-101 | UC-01 | — |
| FR-102 | UC-02 | — |
| FR-103 | UC-03 | — |
| FR-104 | UC-04 | — |
| FR-105 | UC-05 | — |
| FR-106 | UC-06 | — |
| FR-107 | UC-07 | — |
| FR-108 | UC-08 | — |
| FR-109 | UC-09 | — |
| FR-110 | UC-10 | — |
| FR-111 | UC-11 | — |
| FR-112 | UC-12, UC-13 | — |
| FR-201 | UC-14 | — |
| FR-202 | UC-15 | — |
| FR-203 | UC-16 | — |
| FR-204 | UC-17 | — |
| FR-205 | UC-18 | — |
| FR-206 | UC-42 | — |
| FR-207 | UC-43 | — |
| FR-208 | UC-55, UC-56, UC-57 | — |
| FR-209 | UC-19, UC-44 | — |
| FR-210 | UC-45 | — |
| FR-301 | UC-23 | — |
| FR-302 | UC-24 | — |
| FR-303 | UC-25 | — |
| FR-304 | UC-26 | — |
| FR-305 | UC-23, UC-24, UC-25, UC-27 | — |
| FR-306 | UC-23, UC-24, UC-25, UC-26, UC-27 | — |
| FR-307 | UC-27 | — |
| FR-401 | UC-28 | — |
| FR-402 | UC-29 | — |
| FR-403 | UC-30 | — |
| FR-404 | UC-31 | — |
| FR-405 | UC-32 | — |
| FR-501 | UC-46, UC-47 | Soạn điểm và xóa phiên bản DRAFT. |
| FR-502 | UC-46 | — |
| FR-503 | UC-33 | — |
| FR-505 | UC-47 | — |
| FR-601 | UC-48 | — |
| FR-602 | UC-49 | — |
| FR-603 | UC-50 | Tạo và xóa đề DRAFT. |
| FR-604 | UC-51 | — |
| FR-605 | UC-52 | — |
| FR-606 | UC-53 | — |
| FR-607 | UC-36, UC-37, UC-38, UC-39 | — |
| FR-608 | UC-36, UC-37, UC-40 | — |
| FR-609 | UC-41 | — |
| FR-610 | UC-54 | — |
| FR-701 | UC-59 | — |
| FR-702 | UC-60, UC-61 | — |
| FR-703 | UC-62 | — |
| FR-704 | UC-63 | — |
| FR-705 | UC-64, UC-65, UC-66 | — |
| FR-706 | UC-67, UC-68 | Giao bài, sửa hạn OPEN, đóng; không mở lại CLOSED. |
| FR-707 | UC-69 | — |
| FR-708 | UC-70 | — |
| FR-709 | UC-71, UC-72 | — |
| FR-710 | UC-67, UC-70, UC-81 (ngữ cảnh); tác vụ email tự động | Could; email bài mới và trước hạn 24 giờ. Không tạo UC thao tác thủ công riêng. |
| FR-711 | UC-73 | — |
| FR-801 | UC-74 | — |
| FR-802 | UC-75 | — |
| FR-803 | UC-76 | — |
| FR-804 | UC-77 | — |
| FR-805 | UC-74 | — |
| FR-806 | UC-78 | — |
| FR-807 | UC-79 | — |
| FR-808 | UC-80 | — |
| FR-809 | UC-81 | — |
| FR-901 | UC-20 | — |
| FR-902 | UC-34 | — |
| FR-903 | UC-58 | — |
| FR-904 | UC-35 | — |
| FR-905 | UC-21 | — |

### 8.1. Tác vụ tự động không tách thành use case thao tác

| Tác vụ | Nguồn | Ngữ cảnh |
|---|---|---|
| Xóa hẳn sau 30 ngày nếu chưa hủy | FR-108, BR-03, BR-10 | UC-08 |
| Hết hiệu lực khóa tạm / OTP theo thời gian | BR-04, BR-07 | UC-02, UC-03, UC-05 |
| Tự nộp phần thi và chuyển phần theo giờ | FR-607, BR-26 | UC-37, UC-38 |
| Tự cập nhật mức, hạn, XP, streak và huy hiệu | FR-306, FR-801…FR-803; BR-13…BR-18, BR-35 | Các UC học/ôn và tiến độ |
| Tự SUBMITTED bộ chữ/ngữ pháp khi đủ tiêu chí | FR-708, BR-31 | UC-70 |
| Đóng bài OPEN khi lưu trữ lớp; đánh MISSED bài chưa nộp | BR-30, BR-31 | UC-61, UC-63, UC-68 |
| Thông báo trong ứng dụng và email nếu triển khai | FR-809, FR-710 | Các UC phát sinh sự kiện; UC-81 để xem |
| Xóa nhật ký quá thời gian giữ 180 ngày | BR-34, NFR-08 | Vận hành; người dùng không được sửa/xóa nhật ký |

## 9. Vòng đời và tiêu chí chất lượng

### 9.1. Vòng đời phải bảo toàn

| Đối tượng | Chuyển trạng thái hợp lệ |
|---|---|
| Tài khoản | Tạo → ACTIVE; ACTIVE ↔ INACTIVE qua Admin; ACTIVE → PENDING_DELETION; PENDING_DELETION → ACTIVE khi hủy trong 30 ngày; PENDING_DELETION → DELETED sau 30 ngày. |
| Đơn giáo viên | Tạo → PENDING; PENDING → APPROVED/REJECTED/WITHDRAWN; APPROVED → SUSPENDED; SUSPENDED → APPROVED. |
| Đề / phiên bản ngữ pháp | Tạo → DRAFT; DRAFT → xóa hoặc PUBLISHED; PUBLISHED → HIDDEN/ARCHIVED; HIDDEN → PUBLISHED khi khôi phục hợp lệ. Riêng ngữ pháp: HIDDEN → ARCHIVED khi có bản mới; không khôi phục bản cũ đã có bản mới hơn được đăng. Không áp cho đề sinh riêng. |
| Câu hỏi / nhóm câu hỏi | Không có vòng đời nội dung riêng; cờ bị gỡ + lý do do Admin đặt/bỏ. Không tự gỡ đề đang chứa chúng. |
| Lượt làm đề | Tạo → IN_PROGRESS; IN_PROGRESS → SUBMITTED hoặc ABANDONED. |
| Lớp | Tạo → ACTIVE; ACTIVE ↔ ARCHIVED, chỉ khôi phục khi Teacher không bị tạm ngưng. |
| Bài giao | Tạo → OPEN; OPEN → CLOSED. |
| Bài làm | Tạo → NOT_STARTED; NOT_STARTED → IN_PROGRESS; NOT_STARTED/IN_PROGRESS → SUBMITTED hoặc MISSED theo điều kiện. |
| Báo lỗi / góp ý | Tạo → OPEN; OPEN → RESOLVED hoặc DISMISSED, phải có ghi chú. |

Khóa tạm và cờ email xác minh là thuộc tính tài khoản. Đã kiểm/chưa hậu kiểm là thuộc tính nội dung. Trễ là cờ bài làm. Không biến các cờ này thành trạng thái vòng đời mới. Chuyển trạng thái ngoài bảng nguồn bị chặn.

### 9.2. Ràng buộc nghiệm thu xuyên suốt

| NFR | Áp dụng và tiêu chí |
|---|---|
| NFR-01 | Tra cứu/chi tiết p95 dưới 1 giây; dữ liệu nét một chữ tải dưới 300 ms; kiểm với đủ dữ liệu N5–N4 và 1.000 Learner giả lập. |
| NFR-02 | HTTPS, mật khẩu bcrypt, access token hạn ngắn; kiểm quyền theo bản ghi; không trả đáp án đúng khi Thi thử đang làm; kiểm kịch bản liên kết Google chống chiếm tài khoản. |
| NFR-03 | Thực thi BR; gửi lặp kết quả luyện/nộp không tạo bản ghi trùng; email lỗi ghi log, không hủy thao tác. |
| NFR-04 | AWS/Azure, CSDL managed và sao lưu hằng ngày; bí mật ở GitHub Secrets; ảnh/audio ở object storage. |
| NFR-05 | Giao diện tiếng Việt, Chrome/Edge/Safari mới, từ 360 px; viết bằng chuột/tay/bút; font Nhật đúng; audio không phụ thuộc giọng cài trên máy. |
| NFR-06 | Lưu UTC, tính ngày/hiển thị theo Việt Nam; kiểm mốc 0 giờ cho streak và hạn ôn. |
| NFR-07 | OpenAPI trước code; lỗi `{error_code, message, request_id}`; CI kiểm endpoint và test mỗi PR. |
| NFR-08 | Chỉ dữ liệu cá nhân cần thiết; ảnh JPG/PNG tối đa 2 MB và kiểm theo nội dung; audio câu hỏi MP3 tối đa 5 MB; xóa tài khoản sau 30 ngày; log 180 ngày. |
| NFR-09 | Dữ liệu có giấy phép, ghi nguồn và thực hiện nghĩa vụ giấy phép theo nguồn; không chép đề thật/giáo trình; có trang ghi nguồn và tuyên bố không liên kết tổ chức JLPT. |

### 9.3. Kịch bản kiểm thử trọng yếu để dẫn xuất

Danh sách này là định hướng nghiệm thu, không thay thế bộ test case đầy đủ. Mỗi BR vẫn cần ít nhất một ca như requirement yêu cầu.

| Kịch bản | UC | Kết quả cần kiểm |
|---|---|---|
| Email trùng khác hoa/thường | UC-01 | Không tạo Learner thứ hai. |
| Google vào email Learner chưa xác minh | UC-03 | Liên kết đúng và mật khẩu cũ không còn dùng được. |
| Sai mật khẩu 5 lần rồi dùng Google | UC-02, UC-03 | Khóa tạm chặn cả hai phương thức. |
| OTP quá hạn, sai quá 5 lần hoặc đã xin mã mới | UC-05 | Mã không hợp lệ không đổi được mật khẩu. |
| Admin ACTIVE cuối cùng yêu cầu xóa | UC-08 | Bị từ chối. |
| Tô, đạt trước hạn, sai ở mức 0, sai ở mức 4 | UC-23, UC-24, UC-30 | Tô không đổi mức; đạt sớm giữ mức/hạn; sai mức 0 giữ 0; sai mức 4 về 1. |
| Câu cách đọc từ có nhiều kanji | UC-29 | Chỉ cập nhật mức của từ. |
| Ngữ pháp đúng tất cả trừ một bài | UC-33 | Lượt ôn không đạt. |
| Nộp kết quả lặp | UC-24, UC-37, UC-70 | Không nhân đôi lượt, XP hoặc kết quả. |
| Rời trang Thi thử qua thời điểm hết phần | UC-37, UC-38 | Tự nộp phần và tính giờ phần tiếp, không reset giờ. |
| Đăng nội dung có nguồn AI | UC-51, UC-54 | Hiện ngay, chưa hậu kiểm và được ưu tiên trong hàng chờ. |
| Gỡ đề đang dùng cho bài giao | UC-54, UC-70 | Báo Teacher; bài giao không tự đóng; không mở lượt công khai mới. |
| Nhập lại từ điển có trường đã sửa tay | UC-42 | Không ghi đè trường đã bảo vệ; không xóa tiến độ. |
| Xem kết quả lớp người khác bằng ID | UC-71, UC-72 | Từ chối theo bản ghi. |
| Vào lớp thứ 51 hoặc tự vào lại sau khi bị xóa | UC-64 | Từ chối khi chưa đủ điều kiện/bỏ chặn. |
| Tạm ngưng rồi khôi phục Teacher | UC-61 | Hồ sơ/quyền Teacher được khôi phục theo quy tắc; lớp vẫn ARCHIVED. |
| Nộp sau hạn khi OPEN / khi CLOSED | UC-70 | OPEN nhận và gắn Trễ; CLOSED không nhận bài mới, bài chưa nộp thành MISSED. |
| Đạt bộ chữ bằng các lượt trước lúc giao | UC-70 | Không tính hoàn thành bài giao. |
| Lỗi email lúc giao bài | UC-67 | Bài giao vẫn tạo; lỗi email có log. |
| Hoạt động quanh 0 giờ Việt Nam | UC-74, UC-75 | Hạn ôn, streak và giới hạn XP tính đúng ngày. |

### 9.4. Kịch bản bổ sung v1.3

| Kịch bản v1.3 | Kết quả bắt buộc |
|---|---|
| Gỡ câu/nhóm đang ở nhiều đề | Đặt cờ+lý do, liệt kê đề; không tự gỡ mọi đề; không dùng trong đề mới/nhân bản/tự sinh. |
| Ngữ pháp HIDDEN có bản mới đăng | Bản cũ ARCHIVED, không khôi phục lại; giữ mức theo mã điểm. |
| Xóa nháp đề/ngữ pháp | Chỉ CM đúng quyền và DRAFT; xóa xong về danh sách; không tự xóa câu dùng chung hoặc bản đã đăng. |
| Đề bị gỡ trong bài giao OPEN | Đúng học viên và context vẫn bắt đầu/nộp lượt mới Thi thử; không mở từ kho công khai. |
| Sửa hạn bài giao | Chỉ Teacher sở hữu khi OPEN; hạn mới tương lai; CLOSED từ chối. |
| Ngữ pháp bị gỡ trong bộ bài | Bỏ khỏi tiêu chí; giữ mức cá nhân; trường hợp không còn mục chưa tự quyết. |
| Lượt nộp sau CLOSED | Không tính bài giao; không mở lại bài; không tự xóa kết quả học độc lập. |

## 10. Điểm cần làm rõ và giả định giới hạn

Các điểm dưới đây không chặn việc xây dựng các luồng đã rõ. Nhóm cần chốt trước khi thiết kế/test phần liên quan; không coi giải pháp gợi ý là requirement mới.

| ID | Vấn đề | Xử lý trong tài liệu này |
|---|---|---|
| OI-01 | BF-03 v1.3 nói Guest xem chi tiết từ, trong khi BR-11 vẫn chỉ liệt kê chi tiết kana/kanji: còn xung đột nội bộ cần nhóm xác nhận. FR-905 là trang ghi nguồn nhưng phạm vi công khai chưa nói trực tiếp trong danh sách Guest. | Guest được tìm từ; UC-17 giữ actor Learner cho chi tiết từ. UC-21 dùng actor Người xem trang vì mục đích ghi nguồn; cần xác nhận mức truy cập công khai. |
| OI-02 | Phụ lục A chưa điền số câu từng phần đề đầy đủ; thời gian chưa được nhóm đối chiếu. | Không tự điền số câu hoặc khẳng định cấu trúc đề đầy đủ đã chuẩn. Dùng đề rút gọn đủ điều kiện để triển khai/demo; không thực hiện tra cứu ngoài để sửa requirement trong tác vụ này. |
| OI-03 | BR-28 quy định nộp lại khi REJECTED và cấm khi PENDING/APPROVED/SUSPENDED, nhưng chưa mô tả rõ nộp lại sau WITHDRAWN. | Cho rút đơn đang chờ theo FR-701; việc nộp lại sau rút cần nhóm chốt. |
| OI-04 | Chi tiết chưa định lượng: thời lượng Thử thách; tiến độ chữ bên trong lượt viết từ; quiz thiếu dữ liệu; mẫu số tiến độ bằng 0; tính điểm/tiến độ bài nghe và đấu nhóm; điểm cao nhất theo chế độ; cách lấy nhóm đủ số câu đề tự sinh; đếm mục mới thuộc lại; định nghĩa người học hoạt động mỗi ngày; cửa sổ sắp hết hạn trong ứng dụng. | Chỉ mô tả hành vi đã có nguồn. Không gán ngưỡng, cơ chế điểm, trường dữ liệu bắt buộc hoặc chính sách thống kê mới. FR-710 riêng có mốc email 24 giờ. |
| OI-05 | Spike chấm nét có thể dẫn đến thay đổi BR-14, FR-302, FR-305. | Tài liệu giữ quy tắc v1.3. Nếu spike không đạt, cập nhật theo phiên bản requirement được nhóm chốt, không tự đổi sang phương án dự phòng. |
| OI-06 | Xóa tài khoản: cần chi tiết thực thi xóa dữ liệu cá nhân, giữ kết quả lớp và ẩn danh theo BR-10/NFR-08. | Đặc tả hành vi người dùng và mốc 30 ngày; chính sách từng trường dữ liệu cần được chốt khi thiết kế CSDL. |
| OI-07 | Danh mục UC-01…UC-81 trước đó chưa tách thao tác Teacher chỉnh hồ sơ công khai, dù actor và BR-29 yêu cầu chỉ công khai trường Teacher chọn. | Ghi nhận chọn thông tin công khai trong UC-59/UC-60 và quyền hồ sơ Teacher. Nếu cần một màn cập nhật hồ sơ Teacher độc lập, chốt mở rộng UC riêng và FR tương ứng thay vì âm thầm gán vào FR-107. |

| OI-08 | Bộ ngữ pháp bị gỡ hết điểm nên không còn tiêu chí hợp lệ. | Cần chốt có tự SUBMITTED hay giữ chờ; không tự quyết định. |
| OI-09 | Khôi phục điểm đã gỡ hoặc đăng bản thay thế sau khi bài giao đã đạt. | Cần chốt thời điểm tính lại tiêu chí và có giữ kết quả đã SUBMITTED không; không tự thu hồi kết quả. |
| OI-10 | Đề nhân bản có câu/nhóm mang cờ bị gỡ. | Cấm đưa nội dung bị gỡ vào bản sao là đã chốt; chặn toàn bộ hay cho loại mục trước khi nhân bản chưa được nêu. |

## 11. Kiểm tra tính đầy đủ và lịch sử

- Có 81 mã UC duy nhất, giữ nguyên thứ tự danh mục trước đó.
- Bao phủ 73 FR hiện hành: 72 FR có ánh xạ trực tiếp ở bảng UC; FR-710 được đặc tả là hành vi email tự động trong ngữ cảnh bài giao/thông báo.
- UC-22 truy vết BR-11 thay vì tự tạo FR. FR-504 không tồn tại trong bộ FR hiện hành.
- Không thêm thanh toán, chat, Teacher tự soạn câu hỏi hoặc quy trình duyệt trước khi đăng.
- Các luồng bị chi phối bởi vòng đời, phân quyền và quy tắc dùng chung; các điểm chưa rõ được giữ ở mục 10.

| Phiên bản | Ngày | Thay đổi |
|---|---|---|
| 1.0 | 09/12/2026 | Biên soạn danh mục và đặc tả 81 UC từ requirement v1.2; bổ sung truy vết 73 FR, quy tắc dùng chung, vòng đời và điểm cần làm rõ. |

| 1.1 | 09/12/2026 | Đồng bộ requirement v1.3: D-10/D-11, BR/FR cập nhật, xóa nháp, cờ bị gỡ, ngữ pháp tách ngân hàng và bài giao; thêm OI-08…OI-10 do nguồn chưa nói rõ. |
