# Trace FR/UC — nguồn và phạm vi xác minh

Danh sách trích từ requirement/use_case, không đổi tên hay chốt OPEN. Mapping là cross-reference trong nguồn, có thể gồm màn hình liên quan gián tiếp. UI/mock xem screen-coverage và 5BF; production chưa tích hợp; approval chưa có. “Partial verification” nghĩa suite kiểm các bước tiêu biểu và quyền, không khẳng định toàn bộ alternative path PASS. Audio/nhận dạng/OPEN xem gap review.

| FR | Yêu cầu gốc | Priority | Screen tham chiếu | UI/mock | Production | Verification | Approval |
|---|---|---|---|---|---|---|---|
| FR-101 | Guest đăng ký Learner bằng họ tên, email, mật khẩu | Must | S03, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-102 | Đăng nhập bằng email và mật khẩu, chuyển tới dashboard theo role. Teacher vào dashboard Teacher và chuyển được sang phần học như Learner | Must | S02, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-103 | Đăng nhập và đăng ký bằng Google | Should | S02, S03, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-104 | Đăng xuất | Must | S25, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-105 | Đặt lại mật khẩu bằng OTP gửi qua email | Must | S04, S64, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-106 | Đổi mật khẩu; bắt buộc đổi ở lần đăng nhập đầu với tài khoản do Admin tạo | Must | S25, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-107 | Hồ sơ và cài đặt học: tên, ảnh đại diện, cấp đang học, mục tiêu ngày, bật/tắt furigana, bật/tắt âm Hán-Việt, kiểu lưới viết (có hoặc không có đường chữ thập), bật/tắt gợi ý nét và âm thanh | Must | S05, S25, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-108 | Yêu cầu xóa tài khoản, và hủy yêu cầu trong 30 ngày | Should | S25, S61, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-109 | Xuất dữ liệu học của mình ra JSON | Could | S25, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-110 | Admin xem, lọc, tìm tài khoản; tạo Content Manager và Admin; vô hiệu hóa, kích hoạt lại, mở khóa tạm | Must | S48, S63, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-111 | Admin xem nhật ký thao tác, lọc theo người làm, loại thao tác, thời gian | Should | S51, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-112 | Người dùng đã đăng nhập gửi góp ý chung; Content Manager xử lý | Could | S46, S58, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-201 | Bảng hiragana và katakana theo hàng, gồm âm cơ bản, âm có dấu, âm ghép; bấm vào chữ để nghe, xem cách viết và mức thuộc | Must | S07, S09, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-202 | Tra cứu kanji và từ theo chữ Nhật, kana, romaji, nghĩa tiếng Việt, âm Hán-Việt; Guest cũng dùng được | Must | S08, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-203 | Trang chi tiết kanji: nghĩa, âm on, âm kun, âm Hán-Việt, bộ thủ, số nét, hoạt ảnh thứ tự nét, từ thường gặp, cấp JLPT, chủ đề, mức thuộc của mình | Must | S09, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-204 | Trang chi tiết từ: cách viết, cách đọc, nghĩa, từ loại, câu ví dụ có furigana, phát âm | Must | S10, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-205 | Xem kanji và từ theo cấp và chủ đề, kèm mức thuộc từng mục, % thuộc từng chủ đề, và gợi ý chủ đề nên học tiếp (không khóa) | Must | S11, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-206 | Content Manager nhập kanji và từ từ file CSV hoặc JSON, nhận báo cáo dòng lỗi | Must | S37, S62, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-207 | Content Manager sửa nghĩa, âm Hán-Việt, chủ đề, ví dụ; xác nhận nghĩa "chưa kiểm"; xem lịch sử sửa | Must | S37, S38, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-208 | Learner báo lỗi kanji, từ, câu hỏi, đề hoặc điểm ngữ pháp; Content Manager hoặc Admin xử lý theo BR-21 | Must | S46, S57, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-209 | Mẹo nhớ cho kanji: Content Manager soạn, Learner xem ở trang chi tiết | Could | S09, S37, S38, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-210 | Content Manager tạo, sửa, sắp thứ tự chủ đề trong một cấp; gán kanji và từ vào chủ đề | Must | S39, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-301 | Viết kana hoặc kanji ở chế độ Tô: hiện nét mờ, viết theo từng nét | Must | S12, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-302 | Viết kana hoặc kanji ở chế độ Nhớ viết: không hiện nét, chấm từng nét | Must | S12, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-303 | Viết ở chế độ Thử thách, có giới hạn thời gian | Should | S12, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-304 | Luyện viết từ: viết lần lượt từng chữ của một từ | Should | S12, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-305 | Phản hồi từng nét: báo đúng hay sai, hiện gợi ý sau 3 lần sai cùng một nét, đếm lỗi | Must | S12, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-306 | Ghi kết quả lượt viết; cập nhật mức thuộc, hạn ôn và XP | Must | S12, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-307 | Chế độ Nghe rồi viết: nghe phát âm, viết chữ tương ứng | Could | S12, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-401 | Quiz kana gồm 5, 10 hoặc 20 câu: xem kana chọn romaji; nghe chọn kana | Must | S14, S15, S16, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-402 | Quiz kanji gồm 5, 10 hoặc 20 câu: xem kanji chọn nghĩa; xem từ có kanji chọn cách đọc | Must | S14, S15, S16, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-403 | Hàng đợi ôn hôm nay: gom mọi mục đến hạn (kana, kanji, từ, ngữ pháp), ôn bằng viết hoặc quiz | Must | S13, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-404 | Xem mức thuộc từng mục và % thuộc của mỗi cấp | Must | S07, S11, S13, S24, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-405 | Quiz từ vựng gồm 5, 10 hoặc 20 câu: từ chọn nghĩa, nghĩa chọn từ, nghe chọn từ | Must | S14, S15, S16, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-501 | Content Manager soạn điểm ngữ pháp: cấp, số thứ tự bài trong cấp, cấu trúc, giải thích, ví dụ có furigana, nguồn; xóa phiên bản nháp | Must | S44, S45, S61, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-502 | Content Manager soạn bài tập ngữ pháp 2 dạng: chọn đáp án, sắp xếp thành phần câu. Bài tập thuộc phiên bản ngữ pháp, không nằm trong ngân hàng câu hỏi đề thi | Must | S44, S45, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-503 | Learner xem điểm ngữ pháp theo cấp, lọc theo đến hạn hoặc đã thuộc, học, làm bài tập và ôn theo lịch Leitner | Must | S17, S18, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-505 | Content Manager tạo phiên bản mới cho điểm ngữ pháp đã đăng hoặc đã bị gỡ (đăng theo FR-604); xem các phiên bản cũ | Must | S44, S45, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-601 | Content Manager tạo câu hỏi: cấp, phần, dạng, nội dung có furigana, audio hoặc ảnh, đáp án, giải thích, nguồn | Must | S40, S41, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-602 | Content Manager tạo nhóm câu hỏi: đoạn văn, audio hoặc hình dùng chung, rồi thêm câu hỏi vào nhóm | Must | S40, S41, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-603 | Content Manager tạo đề: cấp, loại (đầy đủ hoặc rút gọn), thời gian từng phần, chọn câu và nhóm câu cho từng phần; xóa đề nháp | Must | S42, S43, S61, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-604 | Content Manager đăng đề hoặc phiên bản ngữ pháp khi đủ điều kiện | Must | S42, S43, S44, S45, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-605 | Nhân bản đề, câu hỏi hoặc nhóm câu hỏi để sửa | Must | S40, S41, S42, S43, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-606 | Lưu trữ đề hoặc điểm ngữ pháp | Should | S42, S43, S44, S61, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-607 | Learner chọn cấp, loại đề, chế độ Luyện hoặc Thi thử, làm đề. Đáp án lưu ngay khi chọn; mở lại thì tiếp tục lượt đang làm; bỏ lượt đang làm | Must | S19, S20, S21, S61, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-608 | Chấm tự động; xem điểm theo phần, đỗ hay trượt (chỉ chế độ Thi thử), xem lại đáp án và giải thích | Must | S19, S20, S21, S22, S23, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-609 | Xem lịch sử các lượt làm và điểm cao nhất của mỗi đề | Should | S23, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-610 | Admin xem hàng chờ hậu kiểm (lọc chưa hậu kiểm, nguồn AI hỗ trợ), kiểm theo danh sách ở BF-04, đánh dấu đã kiểm, gỡ kèm lý do (cả câu hỏi và nhóm câu hỏi riêng lẻ), khôi phục nội dung gỡ nhầm | Must | S50, S61, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-701 | Learner nộp đơn giáo viên, xem trạng thái đơn, rút đơn đang chờ | Must | S29, S61, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-702 | Admin xem danh sách đơn, duyệt, từ chối kèm lý do; tạm ngưng và khôi phục giáo viên | Must | S49, S61, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-703 | Bảng giáo viên công khai: lọc theo khu vực và chuyên môn, xem hồ sơ, mở kênh liên hệ | Should | S27, S28, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-704 | Teacher tạo, sửa, lưu trữ, khôi phục lớp; xem và đổi mã tham gia | Must | S60, S61, S65, S66, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-705 | Learner vào lớp bằng mã (xem thông báo về dữ liệu giáo viên thấy) và rời lớp; Teacher xóa học viên khỏi lớp và bỏ chặn học viên đã xóa | Must | S30, S31, S59, S61, S66, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-706 | Teacher giao bài cho lớp kèm hạn nộp: bộ kana, bộ kanji, đề JLPT trong kho hoặc bộ ngữ pháp; sửa hạn nộp khi bài còn OPEN; Teacher đóng bài giao | Must | S34, S61, S66, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-707 | Teacher sinh đề JLPT tự động cho bài giao | Should | S34, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-708 | Learner xem bài được giao, trạng thái bài làm và hạn nộp; làm và nộp bài | Must | S30, S31, S32, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-709 | Teacher xem trạng thái bài làm của từng học viên (chưa làm, đang làm, đã nộp, trễ, bỏ lỡ), bảng điểm và tổng quan tiến độ (streak, % thuộc cấp); nhận xét từng học viên; xuất CSV | Must | S35, S66, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-710 | Gửi email cho học viên khi có bài mới và trước hạn nộp 24 giờ | Could | S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-711 | Chế độ đấu nhóm trên máy chiếu: 2–5 đội thi nhận diện kana hoặc kanji, không lưu tên | Could | S56, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-801 | Hiện streak hiện tại và kỷ lục | Must | S06, S24, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-802 | Hiện XP và cấp người học | Should | S06, S24, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-803 | Huy hiệu theo mốc: streak 7 ngày, xong bảng hiragana, xong bảng katakana, xong một chủ đề, hoàn thành N5; giữ vĩnh viễn. Xong một bảng = mọi kana của bảng có mức ≥ 4; xong một chủ đề hay một cấp = mọi kanji và từ trong đó có mức ≥ 4 (ngữ pháp không tính, giống BR-18) | Could | S24, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-804 | Thống kê hoạt động 7, 30 và 90 ngày: số lượt, số mục mới thuộc | Should | S24, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-805 | Dashboard Learner: streak, mục tiêu ngày, số mục đến hạn, % thuộc cấp đang học, chủ đề đang học (chủ đề đầu tiên theo thứ tự có % thuộc dưới 100), bài giao sắp hết hạn | Must | S06, S24, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-806 | Dashboard Teacher: lớp, số học viên, bài giao đang mở, số bài chưa nộp | Should | S33, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-807 | Dashboard Content Manager: nội dung của mình bị gỡ, báo lỗi kanji, từ và góp ý OPEN, nghĩa "chưa kiểm", số câu hỏi theo cấp và phần | Should | S36, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-808 | Dashboard Admin: tài khoản theo role, đơn giáo viên chờ duyệt, nội dung chưa hậu kiểm, báo lỗi nội dung OPEN, số người học hoạt động mỗi ngày | Must | S47, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-809 | Thông báo trong ứng dụng, có đánh dấu đã đọc. Sự kiện: đơn giáo viên được duyệt hoặc từ chối; bị tạm ngưng hoặc được khôi phục; nội dung của mình bị gỡ hoặc được khôi phục; đề đang dùng trong bài giao bị gỡ (gửi Teacher); báo lỗi hoặc góp ý đã xử lý; có bài giao mới; bài giao sắp hết hạn; bị xóa khỏi lớp | Must | S26, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-901 | Hướng dẫn phát âm: trường âm, âm ngắt (っ), âm mũi (ん), kèm ví dụ nghe được | Should | S52, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-902 | Bài nghe phân biệt cặp dễ nhầm (ví dụ おばさん và おばあさん), chọn đáp án đúng | Could | S52, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-903 | Content Manager quản lý tài nguyên tham khảo theo cấp (tài liệu, kênh nghe), mỗi mục có nguồn; gỡ khi chủ sở hữu yêu cầu | Could | S54, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-904 | Một trò chơi ngắn ôn kana, kết quả tính như quiz | Could | S55, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| FR-905 | Trang ghi nguồn dữ liệu và giấy phép, kèm tuyên bố không liên kết với tổ chức thi JLPT | Must | S53, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |

| UC | Use case nguồn | Screens tham chiếu | UI/mock | Production | Verification | Approval |
|---|---|---|---|---|---|---|
| UC-01 | Đăng ký Learner bằng email | S01, S03, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-02 | Đăng nhập bằng email và mật khẩu | S02, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-03 | Đăng ký hoặc đăng nhập bằng Google | S02, S03, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-04 | Đăng xuất | S25, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-05 | Đặt lại mật khẩu bằng OTP | S04, S64, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-06 | Đổi mật khẩu | S25, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-07 | Cập nhật hồ sơ và cài đặt học tập | S05, S25, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-08 | Yêu cầu xóa hoặc hủy yêu cầu xóa tài khoản | S25, S61, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-09 | Xuất dữ liệu học cá nhân ra JSON | S25, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-10 | Quản lý tài khoản người dùng | S48, S63, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-11 | Xem nhật ký thao tác | S51, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-12 | Gửi góp ý chung | S58, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-13 | Xử lý góp ý chung | S46, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-14 | Xem bảng kana và chi tiết chữ | S07, S09, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-15 | Tra cứu kanji và từ vựng | S01, S08, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-16 | Xem chi tiết kanji | S09, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-17 | Xem chi tiết từ vựng | S10, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-18 | Học kanji và từ theo cấp, chủ đề | S11, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-19 | Xem mẹo nhớ kanji | S09, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-20 | Xem hướng dẫn phát âm | S52, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-21 | Xem nguồn dữ liệu và giấy phép | S53, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-22 | Thử viết không lưu kết quả | S01, S12, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-23 | Luyện viết chế độ Tô | S12, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-24 | Luyện viết chế độ Nhớ viết | S12, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-25 | Luyện viết chế độ Thử thách | S12, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-26 | Luyện viết từ vựng | S12, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-27 | Luyện Nghe rồi viết | S12, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-28 | Làm quiz kana | S14, S15, S16, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-29 | Làm quiz kanji và cách đọc từ | S14, S15, S16, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-30 | Ôn các mục đến hạn hôm nay | S13, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-31 | Xem mức thuộc và tỷ lệ thuộc | S07, S11, S13, S24, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-32 | Làm quiz từ vựng | S14, S15, S16, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-33 | Học và ôn ngữ pháp | S17, S18, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-34 | Làm bài nghe phân biệt âm dễ nhầm | S52, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-35 | Chơi trò chơi ôn kana | S55, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-36 | Làm đề chế độ Luyện | S19, S20, S21, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-37 | Làm đề chế độ Thi thử | S19, S20, S21, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-38 | Tiếp tục lượt làm đề dang dở | S20, S21, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-39 | Bỏ lượt làm đề dang dở | S20, S21, S61, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-40 | Xem kết quả, đáp án và giải thích | S22, S23, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-41 | Xem lịch sử làm đề và điểm cao nhất | S23, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-42 | Nhập dữ liệu kanji, từ từ CSV/JSON | S37, S62, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-43 | Sửa dữ liệu từ điển, xác nhận nghĩa và xem lịch sử | S37, S38, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-44 | Soạn mẹo nhớ kanji | S37, S38, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-45 | Quản lý chủ đề và gán nội dung | S39, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-46 | Soạn điểm ngữ pháp và bài tập | S44, S45, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-47 | Quản lý phiên bản ngữ pháp | S44, S45, S61, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-48 | Soạn câu hỏi | S40, S41, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-49 | Soạn nhóm câu hỏi dùng chung nội dung | S40, S41, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-50 | Tạo đề thi JLPT | S42, S43, S61, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-51 | Đăng đề hoặc phiên bản ngữ pháp | S42, S43, S44, S45, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-52 | Nhân bản đề, câu hỏi hoặc nhóm câu hỏi | S40, S41, S42, S43, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-53 | Lưu trữ đề hoặc điểm ngữ pháp | S42, S43, S44, S61, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-54 | Hậu kiểm, gỡ và khôi phục nội dung | S50, S61, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-55 | Báo lỗi nội dung | S57, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-56 | Xử lý báo lỗi kanji, từ vựng | S46, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-57 | Xử lý báo lỗi câu hỏi, đề, ngữ pháp | S46, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-58 | Quản lý tài nguyên tham khảo | S54, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-59 | Nộp, theo dõi và rút đơn giáo viên | S29, S61, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-60 | Duyệt hoặc từ chối đơn giáo viên | S49, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-61 | Tạm ngưng hoặc khôi phục giáo viên | S49, S61, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-62 | Tìm giáo viên và mở kênh liên hệ | S01, S27, S28, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-63 | Quản lý lớp học và mã tham gia | S60, S61, S65, S66, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-64 | Tham gia lớp bằng mã | S30, S31, S59, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-65 | Rời lớp học | S30, S31, S61, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-66 | Xóa học viên hoặc bỏ chặn | S61, S66, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-67 | Giao bài cho lớp | S34, S61, S66, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-68 | Đóng bài giao | S61, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-69 | Sinh đề JLPT tự động cho bài giao | S34, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-70 | Xem, làm và nộp bài được giao | S30, S31, S32, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-71 | Theo dõi bài làm và nhận xét học viên | S35, S66, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-72 | Xuất kết quả lớp ra CSV | S35, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-73 | Tổ chức trò chơi đấu nhóm | S56, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-74 | Xem dashboard Learner và streak | S06, S24, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-75 | Xem XP và cấp người học | S06, S24, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-76 | Xem huy hiệu đạt được | S24, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-77 | Xem thống kê hoạt động | S24, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-78 | Xem dashboard Teacher | S33, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-79 | Xem dashboard Content Manager | S36, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-80 | Xem dashboard Admin | S47, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
| UC-81 | Xem và đánh dấu đã đọc thông báo | S26, S67 | Xem screen/flow/gap review | Chưa tích hợp | Partial verification | Chưa duyệt |
