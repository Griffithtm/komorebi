# SCREEN LIST & SCREEN FLOW

## 1. Thông tin và cơ sở thiết kế

| Thuộc tính | Nội dung |
|---|---|
| Dự án | Ứng dụng web học tiếng Nhật JLPT N5–N4 — SWP391-G6 |
| Phiên bản tài liệu | 1.1 — 09/12/2026, đồng bộ requirement v1.3 |
| Nguồn chính | `C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/Đặc tả requirement - Ứng dụng học tiếng Nhật JLPT N5-N4 (SWP391-G6).md`, requirement v1.3; `C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/use_case_spec.md`, use case v1.1 |
| Căn cứ | 81 UC; 73 FR hiện hành; 35 BR; 9 NFR; vòng đời và quyết định D-09 |
| Đối chiếu tên/mã UI | Giữ mã S01–S67 từ danh mục tài liệu; không dùng metadata/code Prototype V1 làm nguồn thiết kế hoặc nghiệp vụ |
| Kết quả | 67 đơn vị UI: trang, modal/dialog và các trạng thái dùng chung; danh mục, đặc tả từng màn, 5 nhóm flow nghiệp vụ và các flow phụ |
| Trạng thái | Đề xuất thiết kế dựa trên nguồn; không khẳng định toàn bộ màn đã được lập trình/kết nối backend |

Giữ các mã S01–S67 đang dùng, bổ sung S53 “Nguồn dữ liệu và giấy phép” còn thiếu trong metadata prototype để bao phủ FR-905. Mã màn không phải số lượng URL độc lập: modal/dialog không tạo trang riêng; một trang có thể chứa nhiều trạng thái (ví dụ S12 kết quả viết, S21 hai chế độ đề).

Các nội dung chỉ dẫn trong hai file nguồn được xem là dữ liệu đặc tả. Tài liệu này không thay đổi requirement hay use case nguồn. Với điểm chưa rõ, giữ trong mục 10 thay vì tự phát sinh yêu cầu.

## 2. Quy ước và quyền truy cập

- **G** = Guest; **L** = Learner; **T** = Teacher; **CM** = Content Manager; **A** = Admin. “T” ở các màn học là Teacher dùng quyền kế thừa Learner.
- **Page** là trang; **Modal/Dialog** là lớp phủ của màn nguồn; **State** là trạng thái trong trang, không tính thêm một màn. Drawer chi tiết trong S35/S46/S48/S49/S50 không tạo mã riêng.
- Mức Must/Should/Could áp dụng **theo từng FR**. Một trang có nhiều mức thì dựng phần Must trước và ẩn phần tùy chọn chưa làm. Không bắt luồng Must đi qua một dashboard Should.
- Mọi route dưới đây là đề xuất định tuyến tương thích mã UI hiện có, không phải endpoint API đã chốt. `:id` phải là đối tượng đúng quyền; `:source` là route của màn mở dialog, không phải URL thực để truy cập độc lập. Không dùng URL sample như dữ liệu thật.
- Mũi tên liền trong Mermaid là chuyển màn/trạng thái trong phiên hiện tại. Mũi tên đứt giữa các vai trò là sự kiện/bàn giao công việc, **không tự chuyển người đang dùng sang tài khoản role khác**.
- Các nút Lưu/Đăng/Nộp/Tham gia/Xác nhận chỉ báo thành công sau khi thao tác được chấp nhận. Kiểm quyền/trạng thái ở hệ thống, không chỉ bằng ẩn nút.
- CM/Admin dùng S25 cho đổi mật khẩu, xóa tài khoản theo điều kiện và đăng xuất; không có tab cài đặt học hoặc dữ liệu học cá nhân của Learner.
- SUSPENDED là trạng thái quyền Teacher, không đồng nghĩa tài khoản Learner bị INACTIVE. Chặn thao tác giảng dạy, vẫn giữ quyền học nếu tài khoản hợp lệ. Tài khoản INACTIVE/DELETED không đăng nhập.
- Trang chức năng cần xác thực → S02 nếu chưa đăng nhập. Sau đăng nhập chỉ trở lại đích cũ nếu đích còn đúng quyền và đã qua cổng đổi mật khẩu/xóa tài khoản; không tự bắt đầu lượt thi hoặc tự gửi form sau redirect.

## 3. Screen list tổng hợp

FR/UC trong bảng là các chức năng màn **tham gia**, không có nghĩa toàn bộ use case thực hiện trọn trong một màn. Ràng buộc chi tiết nằm tại mục 4; ma trận UC/FR ở mục 8.

### Tài khoản và dùng chung

| ID | Tên màn | Loại | Quyền | Route đề xuất | Ưu tiên các phần |
|---|---|---|---|---|---|
| [S01](#s01) | Chào mừng | Page | G | `/` | Theo BR-11 |
| [S02](#s02) | Đăng nhập | Page | G | `/login` | Must / Should |
| [S03](#s03) | Tạo tài khoản | Page | G | `/register` | Must / Should |
| [S04](#s04) | Khôi phục mật khẩu | Page | G | `/reset-password` | Must |
| [S05](#s05) | Thiết lập học tập | Page | L, T | `/onboarding` | Must |
| [S25](#s25) | Hồ sơ và cài đặt | Page | L, T, CM, A | `/settings` | Must / Should / Could |
| [S26](#s26) | Thông báo | Page | L, T, CM, A | `/notifications` | Must |
| [S53](#s53) | Nguồn dữ liệu và giấy phép | Page | G, L, T, CM, A | `/credits` | Must |
| [S58](#s58) | Gửi góp ý | Modal | L, T, CM, A | `:source?dialog=feedback` | Could |
| [S61](#s61) | Xác nhận thao tác | Dialog | L, T, CM, A | `:source?dialog=confirm` | Must / Should |
| [S64](#s64) | Quên mật khẩu | Page | G | `/forgot-password` | Must |

### Tra cứu, học, ôn và tiến độ

| ID | Tên màn | Loại | Quyền | Route đề xuất | Ưu tiên các phần |
|---|---|---|---|---|---|
| [S06](#s06) | Hôm nay của bạn | Page | L, T | `/dashboard` | Must / Should |
| [S07](#s07) | Bảng chữ Kana | Page | G, L, T | `/kana` | Must |
| [S08](#s08) | Tra cứu | Page | G, L, T | `/dictionary` | Must |
| [S09](#s09) | Chi tiết Kana / Kanji | Page | G, L, T | `/characters/:id` | Must / Could |
| [S10](#s10) | Chi tiết từ vựng | Page | L, T | `/words/:id` | Must |
| [S11](#s11) | Chặng học theo chủ đề | Page | L, T | `/topics` | Must |
| [S12](#s12) | Luyện viết | Page | G, L, T | `/writing/:id` | Must / Should / Could |
| [S13](#s13) | Ôn tập hôm nay | Page | L, T | `/review` | Must |
| [S14](#s14) | Thiết lập Quiz | Page | L, T | `/quiz` | Must |
| [S15](#s15) | Phiên Quiz | Page | L, T | `/quiz/session` | Must |
| [S16](#s16) | Kết quả Quiz | Page | L, T | `/quiz/result` | Must |
| [S17](#s17) | Thư viện ngữ pháp | Page | L, T | `/grammar` | Must |
| [S18](#s18) | Học và ôn ngữ pháp | Page | L, T | `/grammar/:id` | Must |
| [S24](#s24) | Tiến độ học tập | Page | L, T | `/progress` | Must / Should / Could |
| [S52](#s52) | Phát âm tiếng Nhật | Page | L, T | `/pronunciation` | Should / Could |
| [S54](#s54) | Tài nguyên tham khảo | Page | L, T, CM | `/resources` | Could |
| [S55](#s55) | Trò chơi Kana | Page | L, T | `/kana-game` | Could |
| [S57](#s57) | Báo lỗi nội dung | Modal | L, T | `:source?dialog=report` | Must |

### Đề JLPT

| ID | Tên màn | Loại | Quyền | Route đề xuất | Ưu tiên các phần |
|---|---|---|---|---|---|
| [S19](#s19) | Kho đề JLPT | Page | L, T | `/exams` | Must |
| [S20](#s20) | Thông tin đề thi | Page | L, T | `/exams/:id` | Must |
| [S21](#s21) | Làm đề JLPT | Page | L, T | `/exam/session` | Must |
| [S22](#s22) | Điểm và đáp án | Page | L, T | `/exam/result` | Must |
| [S23](#s23) | Lịch sử làm đề | Page | L, T | `/exam/history` | Must / Should |

### Giáo viên và lớp học

| ID | Tên màn | Loại | Quyền | Route đề xuất | Ưu tiên các phần |
|---|---|---|---|---|---|
| [S27](#s27) | Bảng giáo viên | Page | G, L, T | `/teachers` | Should |
| [S28](#s28) | Hồ sơ giáo viên | Page | G, L, T | `/teachers/:id` | Should |
| [S29](#s29) | Đăng ký giáo viên | Page | L | `/teacher-application` | Must |
| [S30](#s30) | Lớp đang tham gia | Page | L, T | `/classes` | Must |
| [S31](#s31) | Lớp học của học viên | Page | L, T | `/classes/:id` | Must |
| [S32](#s32) | Chi tiết bài giao | Page | L, T | `/assignments/:id` | Must |
| [S33](#s33) | Bảng điều khiển giáo viên | Page | T | `/teacher` | Should |
| [S34](#s34) | Tạo bài giao | Page | T | `/teacher/assignments/new` | Must / Should |
| [S35](#s35) | Bảng điểm lớp | Page | T | `/teacher/gradebook` | Must |
| [S56](#s56) | Đấu nhóm | Page | T | `/teacher/team-game` | Could |
| [S59](#s59) | Tham gia lớp | Dialog | L, T | `/classes?dialog=join` | Must |
| [S60](#s60) | Tạo / sửa lớp | Modal | T | `:source?dialog=class` | Must |
| [S65](#s65) | Lớp đang giảng dạy | Page | T | `/teacher/classes` | Must |
| [S66](#s66) | Quản lý lớp giảng dạy | Page | T | `/teacher/classes/:id` | Must |
| [S67](#s67) | Chi tiết bài giao của giáo viên | Page | T | `/teacher/assignments/:id` | Must |

### Quản lý nội dung

| ID | Tên màn | Loại | Quyền | Route đề xuất | Ưu tiên các phần |
|---|---|---|---|---|---|
| [S36](#s36) | Bảng điều khiển nội dung | Page | CM | `/content` | Should |
| [S37](#s37) | Dữ liệu từ điển | Page | CM | `/content/dictionary` | Must / Could |
| [S38](#s38) | Biên tập mục từ | Page | CM | `/content/dictionary/:id` | Must / Could |
| [S39](#s39) | Quản lý chủ đề | Page | CM | `/content/topics` | Must |
| [S40](#s40) | Ngân hàng câu hỏi | Page | CM | `/content/questions` | Must |
| [S41](#s41) | Biên tập câu / nhóm | Page | CM | `/content/questions/:id` | Must |
| [S42](#s42) | Quản lý đề thi | Page | CM | `/content/exams` | Must / Should |
| [S43](#s43) | Biên tập đề thi | Page | CM | `/content/exams/:id` | Must / Should |
| [S44](#s44) | Quản lý ngữ pháp | Page | CM | `/content/grammar` | Must / Should |
| [S45](#s45) | Biên tập phiên bản ngữ pháp | Page | CM | `/content/grammar/:id` | Must |
| [S46](#s46) | Báo lỗi và góp ý | Page | CM, A | `/reports` | Must / Could |
| [S62](#s62) | Nhập dữ liệu và báo cáo | Modal | CM | `/content/dictionary?dialog=import` | Must |

### Quản trị

| ID | Tên màn | Loại | Quyền | Route đề xuất | Ưu tiên các phần |
|---|---|---|---|---|---|
| [S47](#s47) | Tổng quan quản trị | Page | A | `/admin` | Must |
| [S48](#s48) | Quản lý tài khoản | Page | A | `/admin/accounts` | Must |
| [S49](#s49) | Đơn và trạng thái giáo viên | Page | A | `/admin/teachers` | Must |
| [S50](#s50) | Hàng chờ hậu kiểm | Page | A | `/admin/moderation` | Must |
| [S51](#s51) | Nhật ký quản trị | Page | A | `/admin/audit` | Should |
| [S63](#s63) | Tạo tài khoản nội bộ | Modal | A | `/admin/accounts?dialog=account` | Must |

### 3.1. Điều hướng chính theo role

| Role | Điều hướng được đề xuất |
|---|---|
| Guest | S01 → S07/S08/S27/S53; S09/S12 theo nội dung công khai; S02/S03 để sử dụng chức năng học. |
| Learner | S06, S07, S08, S11, S13, S17, S19, S24, S30, S29; menu cá nhân S25/S26/S58. Phát âm/trò chơi/tài nguyên chỉ hiện khi triển khai và đúng quyền. |
| Teacher | Không gian học như Learner; chuyển sang không gian dạy S65/S66/S34/S35; dashboard S33 là Should, không là cổng bắt buộc. |
| Content Manager | S37, S39, S40, S42, S44, S46; dashboard S36 Should; S54 quản lý tài nguyên Could; cá nhân S25/S26/S58. |
| Admin | S47, S48, S49, S50, S46, S51 (Should); cá nhân S25/S26/S58. Không tự có quyền soạn nội dung của CM. |

S53 từ footer dùng chung; quyền Guest đang được đề xuất công khai và cần chốt như mục 10. Đăng xuất là hành động của menu cá nhân/S25 → kết thúc phiên → S01 hoặc S02, không phải một trang riêng.

## 4. Đặc tả từng màn

Giữ 67 đơn vị UI, không thêm trang cho xóa nháp, gỡ câu/nhóm hoặc sửa hạn; dùng dialog/drawer/form trong màn hiện có. Loading/lỗi/validation theo đúng tác vụ; quyền kiểm theo bản ghi.

<a id="s01"></a>

### S01 — Chào mừng

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / G |
| Mục đích và dữ liệu chính | Giới thiệu ứng dụng, phạm vi N5–N4, điểm vào xem thử và tạo tài khoản. |
| Thao tác và điều kiện | CTA Đăng ký, Đăng nhập, Tra cứu, Bảng kana, Thử viết, Tìm giáo viên; footer ghi nguồn. |
| Chuyển tiếp | S02, S03, S07, S08, S12, S27, S53. |
| Trạng thái / chặn nghiệp vụ | Guest không có tiến độ, lịch ôn hoặc XP; không ép đăng ký chỉ để tra cứu. |
| UC liên quan | UC-01, UC-15, UC-22, UC-62 |
| FR liên quan | — |
| BR liên quan | BR-11 |

<a id="s02"></a>

### S02 — Đăng nhập

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / G |
| Mục đích và dữ liệu chính | Xác thực email/mật khẩu và Google; không chọn role tùy ý trong sản phẩm. |
| Thao tác và điều kiện | Email, mật khẩu, Google Should, quên mật khẩu; khóa5 lần/15 phút; Teacher tới dashboard Teacher và chuyển tự học được; cổng bắt buộc ưu tiên. Nếu dashboard Should chưa làm, có đường tới chức năng Must. |
| Chuyển tiếp | S03, S64; thành công tới S06/S33/S36/S47; các cổng S25/S61 ưu tiên trước dashboard. |
| Trạng thái / chặn nghiệp vụ | INACTIVE/DELETED bị từ chối; Google không vào CM/Admin; PENDING_DELETION bắt buộc S61; nhân sự lần đầu bắt buộc đổi mật khẩu S25. |
| UC liên quan | UC-02, UC-03 |
| FR liên quan | FR-102, FR-103 |
| BR liên quan | BR-03, BR-04, BR-05, BR-08 |

<a id="s03"></a>

### S03 — Tạo tài khoản

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / G |
| Mục đích và dữ liệu chính | Tạo tài khoản Learner bằng họ tên, email, mật khẩu. |
| Thao tác và điều kiện | Kiểm email duy nhất không phân biệt hoa thường; mật khẩu từ 8 ký tự có chữ/số; Google là lựa chọn Should; không có chọn Admin/CM/Teacher. |
| Chuyển tiếp | Hợp lệ → S05 theo giả định phiên sau đăng ký; đã có tài khoản → S02. |
| Trạng thái / chặn nghiệp vụ | Email trùng được phép báo cụ thể; không dựng bước xác minh email bắt buộc sau đăng ký; Google hủy giữ màn. |
| UC liên quan | UC-01, UC-03 |
| FR liên quan | FR-101, FR-103 |
| BR liên quan | BR-01, BR-02, BR-04, BR-05, BR-06, BR-08 |

<a id="s04"></a>

### S04 — Khôi phục mật khẩu

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / G |
| Mục đích và dữ liệu chính | Hai bước trong một trang: nhập OTP và đặt mật khẩu mới. |
| Thao tác và điều kiện | OTP 6 số, 10 phút; sai quá 5 lần hủy; gửi lại vô hiệu mã cũ; mật khẩu mới từ 8 ký tự có chữ/số; chỉ báo email đã xác minh khi thành công. |
| Chuyển tiếp | Đổi thành công → S02; xin lại mã → S64 hoặc gửi lại ngay tại S04. |
| Trạng thái / chặn nghiệp vụ | Mã sai/hết hạn/đã hủy hiển thị tại chỗ; dịch vụ email lỗi không báo xác thực thành công. |
| UC liên quan | UC-05 |
| FR liên quan | FR-105 |
| BR liên quan | BR-05, BR-06, BR-07 |

<a id="s05"></a>

### S05 — Thiết lập học tập

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / L, T |
| Mục đích và dữ liệu chính | Thiết lập lần đầu: Nhập môn/N5/N4, mục tiêu ngày 1–20 mặc định 5, furigana. |
| Thao tác và điều kiện | Lưu lựa chọn vào cài đặt học; không coi mục tiêu là điều kiện giữ streak. |
| Chuyển tiếp | Lưu → S06; sửa đầy đủ về sau tại S25. |
| Trạng thái / chặn nghiệp vụ | Sai mục tiêu/cấp giữ màn và báo lỗi; không tự khóa nội dung N4 vì người dùng chọn N5. |
| UC liên quan | UC-07 |
| FR liên quan | FR-107 |
| BR liên quan | BR-16 |

<a id="s06"></a>

### S06 — Hôm nay của bạn

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / L, T |
| Mục đích và dữ liệu chính | Dashboard Learner: streak/kỷ lục, mục tiêu, mục đến hạn, tỷ lệ thuộc, chủ đề hiện tại và bài sắp hạn. |
| Thao tác và điều kiện | Ôn ngay, tiếp tục chủ đề, mở bài giao; XP/cấp người học là phần Should; chủ đề hiện tại là chủ đề đầu theo thứ tự chưa đạt 100%. |
| Chuyển tiếp | S11, S13, S19, S24, S30, S32, S25, S26. |
| Trạng thái / chặn nghiệp vụ | Chưa học hiển thị dữ liệu ban đầu; không có bài/ôn hiển thị rỗng; tính ngày Việt Nam, không nhân đôi streak cùng ngày. |
| UC liên quan | UC-74, UC-75 |
| FR liên quan | FR-801, FR-802, FR-805 |
| BR liên quan | BR-13, BR-16, BR-17, BR-18 |

<a id="s07"></a>

### S07 — Bảng chữ Kana

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / G, L, T |
| Mục đích và dữ liệu chính | Hiragana/katakana theo hàng; âm cơ bản, có dấu, âm ghép; mức thuộc cho người đăng nhập. |
| Thao tác và điều kiện | Đổi bảng, nghe chữ, mở chi tiết; âm ghép được xem/quiz nhưng không có mức thuộc riêng. |
| Chuyển tiếp | Chọn chữ → S09; luyện → S12; quiz → S14 khi đã đăng nhập. |
| Trạng thái / chặn nghiệp vụ | Guest không có mức thuộc; tính tỷ lệ trên mục kana; CTA quiz yêu cầu xác thực. |
| UC liên quan | UC-14, UC-31 |
| FR liên quan | FR-201, FR-404 |
| BR liên quan | BR-11, BR-12, BR-18 |

<a id="s08"></a>

### S08 — Tra cứu

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / G, L, T |
| Mục đích và dữ liệu chính | Tìm kanji/từ theo chữ Nhật, kana, romaji, nghĩa Việt, âm Hán-Việt. |
| Thao tác và điều kiện | Ô tìm kiếm, kết quả phân loại chữ/từ; dữ liệu tiến độ chỉ hiển thị cho Learner/Teacher. |
| Chuyển tiếp | Kanji → S09; từ → S10 khi đủ quyền; Guest mở từ cần S02 theo quyết định tạm ở mục 10. |
| Trạng thái / chặn nghiệp vụ | Không kết quả, lỗi tải, truy vấn rỗng; quyền Guest xem chi tiết từ chưa chốt nên không tự cấp quyền. |
| UC liên quan | UC-15 |
| FR liên quan | FR-202 |
| BR liên quan | BR-11 |

<a id="s09"></a>

### S09 — Chi tiết Kana / Kanji

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / G, L, T |
| Mục đích và dữ liệu chính | Chi tiết kana/kanji: nghĩa, cách đọc, âm Hán-Việt, bộ thủ, nét, hoạt ảnh, từ liên quan, cấp/chủ đề. |
| Thao tác và điều kiện | Nghe, xem thứ tự nét, luyện viết; Learner thấy mức thuộc và báo lỗi; mẹo nhớ kanji là Could. |
| Chuyển tiếp | S12; từ liên quan → S10 theo quyền; báo lỗi → S57 rồi quay lại S09. |
| Trạng thái / chặn nghiệp vụ | Không tìm thấy; Guest chỉ xem/thử viết, không có tiến độ; không biến xem hoạt ảnh thành lượt đạt. |
| UC liên quan | UC-14, UC-16, UC-19 |
| FR liên quan | FR-201, FR-203, FR-209 |
| BR liên quan | BR-11, BR-12, BR-20 |

<a id="s10"></a>

### S10 — Chi tiết từ vựng

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / L, T |
| Mục đích và dữ liệu chính | Chi tiết từ: chữ, cách đọc, nghĩa, từ loại, ví dụ furigana và phát âm. |
| Thao tác và điều kiện | Nghe từ, mở chữ liên quan, luyện viết cả từ (Should), quiz từ, báo lỗi. |
| Chuyển tiếp | S09, S12 ở ngữ cảnh từ, S14, S57. |
| Trạng thái / chặn nghiệp vụ | Từ không tồn tại; chỉ Learner/Teacher theo phạm vi đã rõ; cách tính chữ bên trong lượt viết từ còn mở. |
| UC liên quan | UC-17 |
| FR liên quan | FR-204 |
| BR liên quan | BR-12 |

<a id="s11"></a>

### S11 — Chặng học theo chủ đề

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / L, T |
| Mục đích và dữ liệu chính | Chặng học theo cấp/chủ đề với danh sách kanji/từ, mức từng mục và phần trăm thuộc. |
| Thao tác và điều kiện | Chọn cấp/chủ đề, xem gợi ý thứ tự; truy cập chủ đề sau dù chưa xong chủ đề trước. |
| Chuyển tiếp | Chữ → S09; từ → S10; ôn → S13; quiz → S14. |
| Trạng thái / chặn nghiệp vụ | Không có chủ đề/nội dung; không có biểu tượng khóa học do chưa hoàn tất chủ đề trước. |
| UC liên quan | UC-18, UC-31 |
| FR liên quan | FR-205, FR-404 |
| BR liên quan | BR-12, BR-18, BR-19 |

<a id="s12"></a>

### S12 — Luyện viết

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / G, L, T |
| Mục đích và dữ liệu chính | Một workspace viết, có trạng thái chọn chế độ, đang viết và kết quả lượt. |
| Thao tác và điều kiện | Tô/Nhớ viết Must; Thử thách/viết từ Should; Nghe rồi viết Could; chấm từng nét, đếm lỗi, gợi ý sau 3 sai cùng nét; kết quả hiện trong cùng màn. |
| Chuyển tiếp | Mục tiếp theo giữ S12; quay ngữ cảnh S09/S10/S13/S32; xem tiến độ → S24. |
| Trạng thái / chặn nghiệp vụ | Guest chỉ thử và không lưu/XP; Tô không tăng mức; viết đạt đủ nét, ≤2 nét sai, không gợi ý, đúng giờ nếu Thử thách; kết quả lặp không ghi trùng. |
| UC liên quan | UC-22, UC-23, UC-24, UC-25, UC-26, UC-27 |
| FR liên quan | FR-301, FR-302, FR-303, FR-304, FR-305, FR-306, FR-307 |
| BR liên quan | BR-11, BR-13, BR-14, BR-16, BR-17, BR-35 |

<a id="s13"></a>

### S13 — Ôn tập hôm nay

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / L, T |
| Mục đích và dữ liệu chính | Hàng ôn hôm nay gồm kana, kanji, từ và ngữ pháp đến hạn; trạng thái mức/hạn. |
| Thao tác và điều kiện | Lọc loại, mở phương thức ôn hợp lệ; không cung cấp viết ngữ pháp; từ ôn quiz hoặc viết từ nếu có Should. |
| Chuyển tiếp | Kana/kanji → S12 hoặc S14; từ → S14/S12; ngữ pháp → S18; xong → S06/S24. |
| Trạng thái / chặn nghiệp vụ | Hàng rỗng; ngữ pháp HIDDEN/ARCHIVED không có bản thay thế ra khỏi hàng, giữ tiến độ; đạt sớm không đổi hạn. |
| UC liên quan | UC-30, UC-31 |
| FR liên quan | FR-403, FR-404 |
| BR liên quan | BR-12, BR-13, BR-18, BR-35 |

<a id="s14"></a>

### S14 — Thiết lập Quiz

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / L, T |
| Mục đích và dữ liệu chính | Cấu hình quiz kana, kanji hoặc từ, số câu 5/10/20, kiểu nhận diện. |
| Thao tác và điều kiện | Chọn nhóm/kiểu/số câu; ưu tiên mục đến hạn, mức thấp, mới; cách đọc hỏi theo từ có kanji. |
| Chuyển tiếp | Bắt đầu hợp lệ → S15; quay → S07/S10/S11/S13. |
| Trạng thái / chặn nghiệp vụ | Thiếu dữ liệu/phương án đúng quy tắc: báo chưa thể tạo, không bịa đáp án; không tự chọn chính sách giảm số câu chưa chốt. |
| UC liên quan | UC-28, UC-29, UC-32 |
| FR liên quan | FR-401, FR-402, FR-405 |
| BR liên quan | BR-13, BR-15, BR-16, BR-17, BR-35 |

<a id="s15"></a>

### S15 — Phiên Quiz

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / L, T |
| Mục đích và dữ liệu chính | Phiên quiz với câu hỏi, audio nếu có, 4 đáp án và đúng một lựa chọn. |
| Thao tác và điều kiện | Chọn đáp án, phản hồi, tiếp tục; đáp án nhiễu không là một nghĩa/cách đọc hợp lệ khác; ghi đúng mục được hỏi. |
| Chuyển tiếp | Hoàn tất → S16; báo lỗi chỉ khi nội dung có định danh loại được BR-21 hỗ trợ. |
| Trạng thái / chặn nghiệp vụ | Audio lỗi cho thử lại; câu cách đọc chỉ cập nhật từ, không kanji; lưu kết quả lặp không cộng XP hai lần. |
| UC liên quan | UC-28, UC-29, UC-32 |
| FR liên quan | FR-401, FR-402, FR-405 |
| BR liên quan | BR-13, BR-15, BR-16, BR-17, BR-35 |

<a id="s16"></a>

### S16 — Kết quả Quiz

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / L, T |
| Mục đích và dữ liệu chính | Tổng kết quiz và kết quả từng câu, thay đổi mức/hạn/XP đúng hoạt động. |
| Thao tác và điều kiện | Xem đúng/sai, lý do không tăng mức hoặc không còn XP khi đạt giới hạn; ôn tiếp. |
| Chuyển tiếp | S13, S14, S24 hoặc ngữ cảnh vào. |
| Trạng thái / chặn nghiệp vụ | Đạt trước hạn giữ mức/hạn; mục mức 0 trả lời sai vẫn mức 0; mục đã học sai về 1. |
| UC liên quan | UC-28, UC-29, UC-32 |
| FR liên quan | FR-401, FR-402, FR-405 |
| BR liên quan | BR-13, BR-15, BR-16, BR-17, BR-35 |

<a id="s17"></a>

### S17 — Thư viện ngữ pháp

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / L, T |
| Mục đích và dữ liệu chính | Thư viện ngữ pháp theo cấp và số thứ tự bài trong cấp; lọc đến hạn/đã thuộc, hiện mức theo mã điểm; không có chủ đề kanji/từ. |
| Thao tác và điều kiện | Chọn điểm để học/ôn; không hiển thị phiên bản bị gỡ không có thay thế. |
| Chuyển tiếp | Mở điểm → S18; ôn hỗn hợp → S13. |
| Trạng thái / chặn nghiệp vụ | Danh sách rỗng hoặc điểm vừa bị gỡ: cập nhật danh sách, giữ mức thuộc của mã điểm. |
| UC liên quan | UC-33 |
| FR liên quan | FR-503 |
| BR liên quan | BR-12, BR-13, BR-27, BR-35 |

<a id="s18"></a>

### S18 — Học và ôn ngữ pháp

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / L, T |
| Mục đích và dữ liệu chính | Điểm ngữ pháp với cấu trúc, giải thích, ví dụ furigana và phiên bài tập. |
| Thao tác và điều kiện | Học hoặc ôn với bài tập riêng phiên bản; đúng mọi bài trong một lượt học/ôn mới đạt; không dùng ngân hàng câu hỏi đề thi. |
| Chuyển tiếp | Về S17/S13 hoặc bài giao S32; báo lỗi → S57. |
| Trạng thái / chặn nghiệp vụ | Sai một bài: lượt không đạt; mức gắn mã điểm qua phiên bản; HIDDEN chưa có bản mới không cho bắt đầu học/ôn mới. |
| UC liên quan | UC-33 |
| FR liên quan | FR-503 |
| BR liên quan | BR-12, BR-13, BR-27, BR-35 |

<a id="s19"></a>

### S19 — Kho đề JLPT

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / L, T |
| Mục đích và dữ liệu chính | Kho đề công khai cho Learner với bộ lọc cấp và đầy đủ/rút gọn. |
| Thao tác và điều kiện | Chọn đề PUBLISHED; không liệt kê đề lớp sinh riêng vào kho. |
| Chuyển tiếp | Chọn đề → S20; lịch sử → S23. |
| Trạng thái / chặn nghiệp vụ | Kho chung chỉ đề PUBLISHED; HIDDEN/ARCHIVED không mở mới từ kho. Đề bị gỡ trong bài giao OPEN có ngoại lệ riêng tại S32/S21, không tự hiện lại trong kho. |
| UC liên quan | UC-36, UC-37 |
| FR liên quan | FR-607, FR-608 |
| BR liên quan | BR-17, BR-25, BR-26, BR-35 |

<a id="s20"></a>

### S20 — Thông tin đề thi

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / L, T |
| Mục đích và dữ liệu chính | Thông tin đề, 3 phần, thời gian, chế độ và lượt đang làm của chính người học. |
| Thao tác và điều kiện | Chọn Luyện/Thi thử; bắt đầu, tiếp tục hoặc bỏ lượt bằng S61; mỗi đề tối đa một IN_PROGRESS ở mỗi chế độ. |
| Chuyển tiếp | Bắt đầu/tiếp tục → S21; bỏ → S61 rồi S20; lịch sử → S23. |
| Trạng thái / chặn nghiệp vụ | Một IN_PROGRESS/đề/chế độ; HIDDEN/ARCHIVED chặn mở mới trong kho, cho lượt cũ nộp; ngoại lệ đề bị gỡ trong bài giao OPEN đúng học viên cho mở lượt mới Thi thử qua S32. |
| UC liên quan | UC-36, UC-37, UC-38, UC-39 |
| FR liên quan | FR-607, FR-608 |
| BR liên quan | BR-17, BR-25, BR-26, BR-35 |

<a id="s21"></a>

### S21 — Làm đề JLPT

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / L, T |
| Mục đích và dữ liệu chính | Workspace đề dùng hai trạng thái chế độ Luyện và Thi thử; có ngữ cảnh bài giao. |
| Thao tác và điều kiện | Luyện không giờ, giải thích sau câu; Thi thử 3 phần lần lượt, lưu đáp án ngay, đồng hồ theo thời gian hệ thống, nộp phần/tự nộp; bỏ lượt qua S61. |
| Chuyển tiếp | Nộp cả đề → S22; bỏ → S20 hoặc S32 theo ngữ cảnh; mở lại giữ lượt tại S21. |
| Trạng thái / chặn nghiệp vụ | Thi thử không lộ đáp án sớm, không quay phần đã nộp, giờ chạy ngoài trang. Đề bị gỡ: lượt cũ nộp được; học viên bài giao OPEN được bắt đầu mới trong context bài giao. Lượt làm/nộp sau CLOSED không tính cho bài giao. |
| UC liên quan | UC-36, UC-37, UC-38, UC-39 |
| FR liên quan | FR-607, FR-608 |
| BR liên quan | BR-17, BR-25, BR-26, BR-35 |

<a id="s22"></a>

### S22 — Điểm và đáp án

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / L, T |
| Mục đích và dữ liệu chính | Điểm theo phần, hai phần đầu gộp /120, nghe /60, tổng /180, đáp án/giải thích. |
| Thao tác và điều kiện | Thi thử báo đỗ khi đủ tổng và điểm sàn; rút gọn ghi dự kiến; luôn ghi điểm luyện tập; Luyện không có kết luận đỗ/trượt. |
| Chuyển tiếp | S23, S20; từ bài giao quay S32. |
| Trạng thái / chặn nghiệp vụ | N5 tổng ≥80/N4 ≥90, hai phần đầu ≥38, nghe ≥19; không tạo kết quả cho ABANDONED; không xem lượt của người khác. |
| UC liên quan | UC-40 |
| FR liên quan | FR-608 |
| BR liên quan | BR-25, BR-26 |

<a id="s23"></a>

### S23 — Lịch sử làm đề

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / L, T |
| Mục đích và dữ liệu chính | Lịch sử lượt và điểm cao nhất từng đề. |
| Thao tác và điều kiện | Chọn lượt đã nộp xem kết quả; lượt đang làm có CTA tiếp tục; lượt bỏ hiển thị không có điểm. |
| Chuyển tiếp | SUBMITTED → S22; IN_PROGRESS → S21; đề → S20. |
| Trạng thái / chặn nghiệp vụ | Chưa có lượt; không tính lượt bỏ là điểm 0; cách gộp điểm cao nhất giữa chế độ còn mở. |
| UC liên quan | UC-40, UC-41 |
| FR liên quan | FR-608, FR-609 |
| BR liên quan | BR-25, BR-26 |

<a id="s24"></a>

### S24 — Tiến độ học tập

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / L, T |
| Mục đích và dữ liệu chính | Tiến độ cá nhân: mức, tỷ lệ thuộc, streak Must; XP/cấp và thống kê Should; huy hiệu Could. |
| Thao tác và điều kiện | Chọn cấp, xem bảng/kho mục; chọn 7/30/90 ngày nếu có thống kê; xem huy hiệu đã nhận. |
| Chuyển tiếp | S11, S13, S06. |
| Trạng thái / chặn nghiệp vụ | % cấp/chủ đề chỉ kanji+từ, làm tròn xuống; bảng kana chỉ mục kana; thuộc≥4. Huy hiệu hoàn thành chủ đề/cấp không xét ngữ pháp và không thu hồi khi mức tụt. |
| UC liên quan | UC-31, UC-74, UC-75, UC-76, UC-77 |
| FR liên quan | FR-404, FR-801, FR-802, FR-803, FR-804, FR-805 |
| BR liên quan | BR-12, BR-13, BR-16, BR-17, BR-18 |

<a id="s25"></a>

### S25 — Hồ sơ và cài đặt

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / L, T, CM, A |
| Mục đích và dữ liệu chính | Một trang có tab tài khoản dùng chung và tab cài đặt học chỉ Learner/Teacher. |
| Thao tác và điều kiện | Đổi mật khẩu; Learner/Teacher sửa tên/ảnh/cấp/mục tiêu/tùy chọn học; xuất JSON Could; yêu cầu xóa Should qua S61; Đăng xuất kết thúc phiên. |
| Chuyển tiếp | Xóa → S61; đăng xuất → S01/S02; bắt buộc đổi mật khẩu lần đầu xong → dashboard đúng role. |
| Trạng thái / chặn nghiệp vụ | CM/Admin không có tab học và JSON học; Teacher còn lớp ACTIVE bị chặn xóa; Admin cuối không xóa; chế độ force-password chặn mọi điều hướng nghiệp vụ trước khi đổi. |
| UC liên quan | UC-04, UC-06, UC-07, UC-08, UC-09 |
| FR liên quan | FR-104, FR-106, FR-107, FR-108, FR-109 |
| BR liên quan | BR-02, BR-03, BR-06, BR-09, BR-10, BR-16 |

<a id="s26"></a>

### S26 — Thông báo

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / L, T, CM, A |
| Mục đích và dữ liệu chính | Danh sách thông báo cá nhân, trạng thái đã đọc/chưa đọc. |
| Thao tác và điều kiện | Mở thông báo, đánh dấu đã đọc; đối tượng đích phải kiểm quyền lại. |
| Chuyển tiếp | Bài mới/hạn → S32; đơn → S29; nội dung → S42/S44; đề lớp bị gỡ → S67; bị xóa lớp → S30 với thông báo mất quyền. |
| Trạng thái / chặn nghiệp vụ | Không truy cập lại lớp đã bị xóa; đối tượng mất quyền/không còn khả dụng giữ thông báo nhưng chặn đích; không xem thông báo người khác. |
| UC liên quan | UC-81 |
| FR liên quan | FR-809 |
| BR liên quan | BR-21, BR-24, BR-28, BR-31 |

<a id="s27"></a>

### S27 — Bảng giáo viên

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / G, L, T |
| Mục đích và dữ liệu chính | Danh sách giáo viên công khai, lọc khu vực/chuyên môn. |
| Thao tác và điều kiện | Tìm/lọc và mở hồ sơ; không có thanh toán hoặc chat nội bộ. |
| Chuyển tiếp | Chọn giáo viên → S28. |
| Trạng thái / chặn nghiệp vụ | Không có kết quả; SUSPENDED bị ẩn. |
| UC liên quan | UC-62 |
| FR liên quan | FR-703 |
| BR liên quan | BR-11, BR-29 |

<a id="s28"></a>

### S28 — Hồ sơ giáo viên

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / G, L, T |
| Mục đích và dữ liệu chính | Hồ sơ giáo viên chỉ hiển thị trường được chọn công khai. |
| Thao tác và điều kiện | Mở kênh liên hệ do giáo viên khai; quay danh sách. |
| Chuyển tiếp | S27; kênh ngoài ứng dụng theo thông tin công khai. |
| Trạng thái / chặn nghiệp vụ | Hồ sơ bị tạm ngưng/không khả dụng: không hiển thị dữ liệu đã ẩn; không tự lộ email/số điện thoại riêng. |
| UC liên quan | UC-62 |
| FR liên quan | FR-703 |
| BR liên quan | BR-11, BR-29 |

<a id="s29"></a>

### S29 — Đăng ký giáo viên

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / L |
| Mục đích và dữ liệu chính | Form đơn giáo viên và trạng thái PENDING/REJECTED/WITHDRAWN/APPROVED/SUSPENDED. |
| Thao tác và điều kiện | Nhập kinh nghiệm/chứng chỉ/chuyên môn/khu vực/liên hệ; nộp, xem kết quả, rút PENDING qua S61; REJECTED được nộp lại. |
| Chuyển tiếp | Nộp/rút giữ S29; khi có Teacher hoạt động mở S33. |
| Trạng thái / chặn nghiệp vụ | Chỉ Learner ACTIVE nộp; PENDING/APPROVED/SUSPENDED không có nút nộp mới; sau WITHDRAWN cần chốt; thông tin công khai được lựa chọn, không tự bổ sung màn sửa Teacher chưa chốt. |
| UC liên quan | UC-59 |
| FR liên quan | FR-701 |
| BR liên quan | BR-28, BR-29 |

<a id="s30"></a>

### S30 — Lớp đang tham gia

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / L, T |
| Mục đích và dữ liệu chính | Danh sách lớp đang tham gia và lối vào bài giao của học viên. |
| Thao tác và điều kiện | Nhập mã qua S59, mở lớp; Teacher dùng quyền Learner cũng thấy lớp người khác mình đã tham gia. |
| Chuyển tiếp | S59, S31. |
| Trạng thái / chặn nghiệp vụ | Không có lớp; lớp đã rời/bị xóa không còn hiện; lớp ARCHIVED vẫn cho xem kết quả cũ trong phạm vi còn là thành viên. |
| UC liên quan | UC-64, UC-65, UC-70 |
| FR liên quan | FR-705, FR-708 |
| BR liên quan | BR-30, BR-31, BR-33, BR-35 |

<a id="s31"></a>

### S31 — Lớp học của học viên

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / L, T |
| Mục đích và dữ liệu chính | Chi tiết lớp học viên: giáo viên, bài OPEN/CLOSED, hạn và trạng thái bài làm. |
| Thao tác và điều kiện | Mở bài, xem kết quả cũ; rời lớp qua S61. |
| Chuyển tiếp | Bài → S32; rời → S61 rồi S30. |
| Trạng thái / chặn nghiệp vụ | ARCHIVED chỉ xem dữ liệu cũ và không tham gia mới; bị xóa/rời chặn vào bằng URL, không chỉ ẩn khỏi danh sách. |
| UC liên quan | UC-64, UC-65, UC-70 |
| FR liên quan | FR-705, FR-708 |
| BR liên quan | BR-30, BR-31, BR-33, BR-35 |

<a id="s32"></a>

### S32 — Chi tiết bài giao

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / L, T |
| Mục đích và dữ liệu chính | Bài giao học viên: loại, bộ mục/đề, hạn hiện hành, tiêu chí, tiến độ và cờ Trễ; chỉ rõ điểm ngữ pháp đang bị gỡ không tính. |
| Thao tác và điều kiện | Bắt đầu/tiếp tục theo loại; đề chỉ Thi thử; bộ chữ/ngữ pháp tự nộp khi đủ tiêu chí; không có nút nộp tay để vượt điều kiện. |
| Chuyển tiếp | Đề → S21; chữ → S12; ngữ pháp → S18; xem điểm đề → S22; quay S31. |
| Trạng thái / chặn nghiệp vụ | OPEN quá hạn nhận Trễ; CLOSED chưa nộp→MISSED, lượt làm/nộp sau đóng không tính. Đề bị gỡ trong bài OPEN vẫn bắt đầu/nộp mới được. Bỏ điểm ngữ pháp đang bị gỡ khỏi tiêu chí; bộ hết mục hoặc khôi phục sau khi đạt cần OI-08/09. |
| UC liên quan | UC-70 |
| FR liên quan | FR-708 |
| BR liên quan | BR-31, BR-35 |

<a id="s33"></a>

### S33 — Bảng điều khiển giáo viên

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / T |
| Mục đích và dữ liệu chính | Dashboard giảng dạy: lớp, số học viên, bài mở, bài chưa nộp. |
| Thao tác và điều kiện | Mở lớp và bảng theo dõi; chuyển không gian học sang S06. |
| Chuyển tiếp | S65, S66, S67, S35; chuyển học → S06. |
| Trạng thái / chặn nghiệp vụ | Dashboard Teacher Should; chức năng lớp Must vẫn truy cập qua menu S65 nếu chưa làm dashboard; SUSPENDED không vào giảng dạy nhưng giữ quyền Learner hợp lệ. |
| UC liên quan | UC-78 |
| FR liên quan | FR-806 |
| BR liên quan | BR-31 |

<a id="s34"></a>

### S34 — Tạo bài giao

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / T |
| Mục đích và dữ liệu chính | Form giao bộ kana/kanji, đề kho, bộ ngữ pháp; tùy chọn sinh đề Should. |
| Thao tác và điều kiện | Chọn lớp sở hữu ACTIVE, nội dung, hạn tương lai; sinh đề chỉ câu/nhóm cùng cấp nằm trong ít nhất một đề PUBLISHED và không có cờ bị gỡ, nguyên nhóm. Báo thiếu không tạo. |
| Chuyển tiếp | Tạo xong → S67; hủy → S66. |
| Trạng thái / chặn nghiệp vụ | Không giao lớp ARCHIVED; sinh đề chỉ câu/nhóm trong đề PUBLISHED cùng cấp, nguyên nhóm; không đủ thì không tạo; email lỗi không hủy bài. |
| UC liên quan | UC-67, UC-69 |
| FR liên quan | FR-706, FR-707 |
| BR liên quan | BR-23, BR-30, BR-31, BR-32 |

<a id="s35"></a>

### S35 — Bảng điểm lớp

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / T |
| Mục đích và dữ liệu chính | Bảng điểm theo lớp/bài, trạng thái, cờ trễ, streak/% thuộc và nhận xét học viên. |
| Thao tác và điều kiện | Lọc lớp/bài, mở chi tiết, nhập nhận xét, xuất CSV; chỉ dữ liệu lớp sở hữu. |
| Chuyển tiếp | S66, S67; chi tiết học viên là drawer trong S35. |
| Trạng thái / chặn nghiệp vụ | Đã rời lớp vẫn giữ kết quả với nhãn; không sửa điểm tự động; không truy cập lớp khác; không thêm dữ liệu riêng tư ngoài BR-33. |
| UC liên quan | UC-71, UC-72 |
| FR liên quan | FR-709 |
| BR liên quan | BR-31, BR-33 |

<a id="s36"></a>

### S36 — Bảng điều khiển nội dung

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / CM |
| Mục đích và dữ liệu chính | Dashboard nội dung: nội dung của mình bị gỡ, lỗi từ điển/góp ý OPEN, nghĩa chưa kiểm, thống kê câu. |
| Thao tác và điều kiện | Mở nhóm công việc; không cấp quyền Admin từ dashboard. |
| Chuyển tiếp | S37, S39, S40, S42, S44, S46. |
| Trạng thái / chặn nghiệp vụ | Should; các danh sách/biên tập Must vẫn vào được qua menu khi chưa có dashboard; Admin mới xử lý lỗi đề/ngữ pháp. |
| UC liên quan | UC-79 |
| FR liên quan | FR-807 |
| BR liên quan | BR-20, BR-21, BR-24 |

<a id="s37"></a>

### S37 — Dữ liệu từ điển

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / CM |
| Mục đích và dữ liệu chính | Danh sách từ điển, lọc cấp/chủ đề/nghĩa chưa kiểm. |
| Thao tác và điều kiện | Tìm mục, sửa, xác nhận nghĩa và mở nhập file; mẹo nhớ Could. |
| Chuyển tiếp | Biên tập → S38; nhập → S62; chủ đề → S39. |
| Trạng thái / chặn nghiệp vụ | Sửa hiệu lực ngay và có lịch sử; không chờ Admin duyệt; nhập lại không ghi đè trường bảo vệ. |
| UC liên quan | UC-42, UC-43, UC-44 |
| FR liên quan | FR-206, FR-207, FR-209 |
| BR liên quan | BR-19, BR-20 |

<a id="s38"></a>

### S38 — Biên tập mục từ

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / CM |
| Mục đích và dữ liệu chính | Form kanji/từ và tab lịch sử: nghĩa, âm Hán-Việt, chủ đề, ví dụ, mẹo nhớ. |
| Thao tác và điều kiện | Lưu sửa, xác nhận nghĩa chưa kiểm, xem ai/lúc/trước/sau; mẹo nhớ Could. |
| Chuyển tiếp | Lưu/quay → S37; khi đến từ báo lỗi có thể quay S46. |
| Trạng thái / chặn nghiệp vụ | Mỗi mục đúng một cấp/chủ đề; chưa xác nhận nghĩa AI giữ nhãn; thay đổi có hiệu lực ngay, không xóa tiến độ. |
| UC liên quan | UC-43, UC-44 |
| FR liên quan | FR-207, FR-209 |
| BR liên quan | BR-19, BR-20 |

<a id="s39"></a>

### S39 — Quản lý chủ đề

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / CM |
| Mục đích và dữ liệu chính | Quản lý chủ đề theo cấp, thứ tự, gán kanji/từ. |
| Thao tác và điều kiện | Tạo/sửa chủ đề, sắp thứ tự, gán nội dung; form tại chỗ hoặc drawer, không cần mã trang mới. |
| Chuyển tiếp | S37/S38; cập nhật lộ trình tại S11. |
| Trạng thái / chặn nghiệp vụ | Không gán sai cấp hoặc tạo mục nhiều chủ đề; không bổ sung chức năng xóa chủ đề chưa có nguồn. |
| UC liên quan | UC-45 |
| FR liên quan | FR-210 |
| BR liên quan | BR-19 |

<a id="s40"></a>

### S40 — Ngân hàng câu hỏi

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / CM |
| Mục đích và dữ liệu chính | Ngân hàng câu/nhóm đề thi, cấp/phần/dạng/nguồn, tình trạng khóa và cờ bị gỡ; không chứa bài tập ngữ pháp. |
| Thao tác và điều kiện | Tạo câu/nhóm, mở xem/sửa bản chưa khóa; nhân bản đối tượng đã khóa. |
| Chuyển tiếp | S41; ghép vào đề → S43. |
| Trạng thái / chặn nghiệp vụ | Câu/nhóm trong PUBLISHED/HIDDEN/ARCHIVED khóa sửa; cờ bị gỡ do Admin đặt/bỏ, CM không có quyền này; không lấy câu/nhóm bị gỡ vào đề mới/nhân bản/tự sinh. |
| UC liên quan | UC-48, UC-49, UC-52 |
| FR liên quan | FR-601, FR-602, FR-605 |
| BR liên quan | BR-22, BR-24 |

<a id="s41"></a>

### S41 — Biên tập câu / nhóm

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / CM |
| Mục đích và dữ liệu chính | Biên tập câu/nhóm dùng chung đoạn văn, ảnh hoặc audio; đáp án, giải thích, nguồn. |
| Thao tác và điều kiện | Chọn một đáp án 4 lựa chọn hoặc sắp xếp vị trí ★; nghe bắt buộc audio ở câu/nhóm; lưu hoặc nhân bản. |
| Chuyển tiếp | Lưu → S40 hoặc quay S43 nếu chọn trong ngữ cảnh đề. |
| Trạng thái / chặn nghiệp vụ | Nguồn rõ, audio MP3≤5 MB; bản khóa chỉ đọc/nhân bản đúng luật; cờ bị gỡ chỉ Admin ở S50, không là HIDDEN của câu. Bài tập ngữ pháp được soạn tại S45, tách ngân hàng này. |
| UC liên quan | UC-48, UC-49, UC-52 |
| FR liên quan | FR-601, FR-602, FR-605 |
| BR liên quan | BR-22, BR-24 |

<a id="s42"></a>

### S42 — Quản lý đề thi

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / CM |
| Mục đích và dữ liệu chính | Danh sách đề DRAFT/PUBLISHED/HIDDEN/ARCHIVED, nhãn hậu kiểm và nguồn. |
| Thao tác và điều kiện | Tạo, mở, nhân bản, đăng ngay đủ điều kiện, lưu trữ PUBLISHED; thêm Xóa bản nháp DRAFT qua S61. Không Gửi duyệt hoặc xóa nội dung đã đăng. |
| Chuyển tiếp | S43; nội dung bị gỡ dẫn tới nhân bản mới, không tự khôi phục. |
| Trạng thái / chặn nghiệp vụ | CM không có Gỡ/Khôi phục HIDDEN; ARCHIVED không tự đăng lại trái vòng đời; đề sinh lớp không vào danh sách này. |
| UC liên quan | UC-50, UC-51, UC-52, UC-53 |
| FR liên quan | FR-603, FR-604, FR-605, FR-606 |
| BR liên quan | BR-13, BR-22, BR-23, BR-24, BR-27, BR-34 |

<a id="s43"></a>

### S43 — Biên tập đề thi

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / CM |
| Mục đích và dữ liệu chính | Form đề với cấp, loại, 3 phần, thời gian, câu/nhóm; màn đọc khi đã đăng. |
| Thao tác và điều kiện | Lưu DRAFT, chọn nguyên nhóm cùng cấp không bị gỡ; đăng ngay đủ điều kiện; nhân bản để sửa; xóa DRAFT qua S61 rồi S42. |
| Chuyển tiếp | Đăng/lưu → S42; mở câu → S41; lưu trữ → S61. |
| Trạng thái / chặn nghiệp vụ | Ba phần, thời gian>0, rút gọn≥5 câu/phần; không câu/nhóm bị gỡ; đầy đủ cần Phụ lục A chốt. PUBLISHED/HIDDEN/ARCHIVED chỉ đọc, không xóa như nháp; bản sao không chứa đối tượng bị gỡ. |
| UC liên quan | UC-50, UC-51, UC-52, UC-53 |
| FR liên quan | FR-603, FR-604, FR-605, FR-606 |
| BR liên quan | BR-13, BR-22, BR-23, BR-24, BR-27, BR-34 |

<a id="s44"></a>

### S44 — Quản lý ngữ pháp

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / CM |
| Mục đích và dữ liệu chính | Danh sách mã điểm ngữ pháp, cấp, số thứ tự bài trong cấp, bản hiện hành/DRAFT và lịch sử; không chủ đề kanji/từ. |
| Thao tác và điều kiện | Tạo điểm, tạo bản mới, xem bản cũ, lưu trữ PUBLISHED hoặc xóa DRAFT qua S61; một DRAFT/điểm. |
| Chuyển tiếp | S45; lưu trữ → S61 rồi S44. |
| Trạng thái / chặn nghiệp vụ | Khóa PUBLISHED/HIDDEN/ARCHIVED; đăng bản mới thay PUBLISHED hoặc HIDDEN cũ thành ARCHIVED, giữ mức theo mã điểm; CM không gỡ/khôi phục. |
| UC liên quan | UC-46, UC-47, UC-51, UC-53 |
| FR liên quan | FR-501, FR-502, FR-505, FR-604, FR-606 |
| BR liên quan | BR-12, BR-13, BR-22, BR-23, BR-24, BR-27, BR-34 |

<a id="s45"></a>

### S45 — Biên tập phiên bản ngữ pháp

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / CM |
| Mục đích và dữ liệu chính | Mã điểm có cấp/số thứ tự bài; phiên bản có cấu trúc, giải thích, ví dụ furigana, nguồn và bài tập riêng; không chủ đề kanji/từ hoặc trường phần đề thi. |
| Thao tác và điều kiện | Soạn hai dạng bài riêng phiên bản, không chọn câu từ ngân hàng đề; lưu nháp, đăng ngay, xem lịch sử, xóa DRAFT qua S61. |
| Chuyển tiếp | Lưu/đăng → S44. |
| Trạng thái / chặn nghiệp vụ | Đăng cần≥1 ví dụ furigana/≥2 bài/nguồn; điểm có cấp/số thứ tự. Khóa PUBLISHED/HIDDEN/ARCHIVED; bản mới thay cả bản HIDDEN cũ, không reset mức. Xóa chỉ DRAFT. |
| UC liên quan | UC-46, UC-47, UC-51 |
| FR liên quan | FR-501, FR-502, FR-505, FR-604 |
| BR liên quan | BR-12, BR-22, BR-23, BR-24, BR-27, BR-34 |

<a id="s46"></a>

### S46 — Báo lỗi và góp ý

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / CM, A |
| Mục đích và dữ liệu chính | Hộp xử lý báo lỗi/góp ý theo quyền, danh sách OPEN/RESOLVED/DISMISSED và chi tiết drawer. |
| Thao tác và điều kiện | CM chỉ lỗi kanji/từ+góp ý; Admin chỉ lỗi câu/đề/ngữ pháp; ghi chú bắt buộc, giải quyết hoặc bác bỏ. |
| Chuyển tiếp | Lỗi từ điển→S38; lỗi câu/nhóm/đề/ngữ pháp→S50 đúng loại và API gỡ của BF-04; xử lý→S46. |
| Trạng thái / chặn nghiệp vụ | Mỗi người tối đa một OPEN/nội dung; báo lỗi không tự ẩn; chưa sửa/gỡ xong không tự RESOLVED; gửi thông báo kết quả. |
| UC liên quan | UC-13, UC-56, UC-57 |
| FR liên quan | FR-112, FR-208 |
| BR liên quan | BR-20, BR-21, BR-24, BR-34 |

<a id="s47"></a>

### S47 — Tổng quan quản trị

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / A |
| Mục đích và dữ liệu chính | Dashboard Admin: tài khoản theo role, đơn chờ, nội dung chưa kiểm, lỗi OPEN, người học hoạt động/ngày. |
| Thao tác và điều kiện | Mở các danh sách quản trị. |
| Chuyển tiếp | S48, S49, S50, S46, S51. |
| Trạng thái / chặn nghiệp vụ | Admin không mặc định được biên tập từ điển/đề như CM; số liệu ngày theo Việt Nam, định nghĩa active còn cần chốt. |
| UC liên quan | UC-80 |
| FR liên quan | FR-808 |
| BR liên quan | BR-21, BR-24, BR-28 |

<a id="s48"></a>

### S48 — Quản lý tài khoản

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / A |
| Mục đích và dữ liệu chính | Danh sách tài khoản, lọc role/trạng thái, tìm kiếm và drawer chi tiết. |
| Thao tác và điều kiện | Tạo nhân sự S63; vô hiệu hóa/kích hoạt/mở khóa qua S61; không có đổi Learner thành nhân sự. |
| Chuyển tiếp | S63, S61, S51. |
| Trạng thái / chặn nghiệp vụ | Không tự vô hiệu mình; bảo toàn Admin ACTIVE cuối; DELETED không kích hoạt lại; thao tác thành công ghi log. |
| UC liên quan | UC-10 |
| FR liên quan | FR-110 |
| BR liên quan | BR-02, BR-04, BR-09, BR-34 |

<a id="s49"></a>

### S49 — Đơn và trạng thái giáo viên

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / A |
| Mục đích và dữ liệu chính | Danh sách đơn và trạng thái Teacher, chi tiết hồ sơ và lý do từ chối cũ. |
| Thao tác và điều kiện | Duyệt PENDING; từ chối/tạm ngưng có lý do; khôi phục SUSPENDED; thao tác xác nhận dùng S61. |
| Chuyển tiếp | Chi tiết drawer ở S49; xác nhận → S61 rồi S49; log → S51. |
| Trạng thái / chặn nghiệp vụ | Duyệt cấp thêm Teacher, không bỏ Learner; SUSPENDED ẩn hồ sơ/lưu trữ lớp/đóng bài; khôi phục không tự mở lớp. |
| UC liên quan | UC-60, UC-61 |
| FR liên quan | FR-702 |
| BR liên quan | BR-28, BR-29, BR-30, BR-34 |

<a id="s50"></a>

### S50 — Hàng chờ hậu kiểm

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / A |
| Mục đích và dữ liệu chính | Hàng hậu kiểm đề/ngữ pháp và panel xử lý riêng câu/nhóm, flag bị gỡ/lý do, những đề đang chứa câu/nhóm đó; không thêm mã màn. |
| Thao tác và điều kiện | AI ưu tiên rồi thời gian; đánh dấu đã kiểm, gỡ/khôi phục đề/ngữ pháp đúng vòng đời; đặt/bỏ cờ bị gỡ câu hoặc nhóm qua S61, xem đề liên quan và quyết định gỡ đề. |
| Chuyển tiếp | S61 rồi S50; từ báo lỗi quay S46. |
| Trạng thái / chặn nghiệp vụ | Chỉ Admin; câu/nhóm không có vòng đời HIDDEN riêng. Gỡ câu không tự gỡ đề. Không khôi phục phiên bản ngữ pháp cũ đã có bản mới hơn. Đề bài giao OPEN vẫn bắt đầu/nộp được; điểm ngữ pháp bị gỡ bỏ khỏi tiêu chí bài và hàng ôn, giữ mức. |
| UC liên quan | UC-54 |
| FR liên quan | FR-610 |
| BR liên quan | BR-24, BR-34 |

<a id="s51"></a>

### S51 — Nhật ký quản trị

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / A |
| Mục đích và dữ liệu chính | Nhật ký quản trị đọc-only: người làm, đối tượng, thời điểm, loại, lý do. |
| Thao tác và điều kiện | Lọc người/loại/thời gian, xem bản ghi. |
| Chuyển tiếp | Quay S47 hoặc màn quản trị nguồn. |
| Trạng thái / chặn nghiệp vụ | Giữ 180 ngày; không có nút sửa/xóa; hết thời gian giữ do hệ thống xử lý, không phải quyền Admin xóa tay. |
| UC liên quan | UC-11 |
| FR liên quan | FR-111 |
| BR liên quan | BR-34 |

<a id="s52"></a>

### S52 — Phát âm tiếng Nhật

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / L, T |
| Mục đích và dữ liệu chính | Hướng dẫn trường âm, âm ngắt, âm mũi và audio ví dụ Should; bài nghe phân biệt Could. |
| Thao tác và điều kiện | Nghe ví dụ, chọn đáp án bài nghe; kết quả tại chỗ. |
| Chuyển tiếp | Quay S06; chuyển ôn → S13. |
| Trạng thái / chặn nghiệp vụ | Không có microphone/chấm phát âm; audio lỗi cho thử lại; chưa gán XP/tiến độ mới cho bài nghe khi nguồn chưa rõ. |
| UC liên quan | UC-20, UC-34 |
| FR liên quan | FR-901, FR-902 |
| BR liên quan | BR-15 |

<a id="s53"></a>

### S53 — Nguồn dữ liệu và giấy phép

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / G, L, T, CM, A |
| Mục đích và dữ liệu chính | Trang ghi nguồn dữ liệu, giấy phép và tuyên bố không liên kết tổ chức JLPT. |
| Thao tác và điều kiện | Đọc nguồn, giấy phép, liên kết tham khảo; bổ sung mã còn thiếu trong bộ metadata prototype. |
| Chuyển tiếp | Footer mọi màn → S53; quay màn trước. |
| Trạng thái / chặn nghiệp vụ | Must theo FR-905/NFR-09; đề xuất công khai để đáp ứng ghi nguồn, nhưng mức Guest còn cần xác nhận như OI-01. |
| UC liên quan | UC-21 |
| FR liên quan | FR-905 |
| BR liên quan | — |

<a id="s54"></a>

### S54 — Tài nguyên tham khảo

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / L, T, CM |
| Mục đích và dữ liệu chính | Tài nguyên tham khảo theo cấp; CM có chế độ quản lý. |
| Thao tác và điều kiện | CM tạo/sửa/gỡ, nhập nguồn; gỡ khi chủ sở hữu yêu cầu; chế độ Learner xem là đề xuất UI chưa có UC đọc riêng. |
| Chuyển tiếp | Menu tài nguyên → S54; liên kết tham khảo mở ngoài. |
| Trạng thái / chặn nghiệp vụ | Could; không tải video mạng xã hội; không có mục nguồn rỗng; quyền đọc Learner cần chốt nếu triển khai. |
| UC liên quan | UC-58 |
| FR liên quan | FR-903 |
| BR liên quan | — |

<a id="s55"></a>

### S55 — Trò chơi Kana

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / L, T |
| Mục đích và dữ liệu chính | Trò chơi ngắn ôn kana. |
| Thao tác và điều kiện | Bắt đầu, chơi, xem kết quả trong màn; kết quả tính như quiz. |
| Chuyển tiếp | Quay S06/S07; xem tiến độ S24. |
| Trạng thái / chặn nghiệp vụ | Could; 4 phương án/đáp án theo BR-15 nếu dùng quiz; XP bị giới hạn, không thêm thưởng chưa có nguồn. |
| UC liên quan | UC-35 |
| FR liên quan | FR-904 |
| BR liên quan | BR-15, BR-17 |

<a id="s56"></a>

### S56 — Đấu nhóm

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / T |
| Mục đích và dữ liệu chính | Thiết lập và phiên đấu nhóm trình chiếu cho Teacher, hai trạng thái trong một trang. |
| Thao tác và điều kiện | Chọn kana/kanji, 2–5 đội, bắt đầu, hiển thị kết quả phiên. |
| Chuyển tiếp | Quay S33/S65. |
| Trạng thái / chặn nghiệp vụ | Could; không lưu tên cá nhân; không tự gán XP/streak cá nhân; cơ chế điểm/điều khiển cần chốt. |
| UC liên quan | UC-73 |
| FR liên quan | FR-711 |
| BR liên quan | — |

<a id="s57"></a>

### S57 — Báo lỗi nội dung

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Modal / L, T |
| Mục đích và dữ liệu chính | Modal báo lỗi có định danh và loại nội dung nguồn. |
| Thao tác và điều kiện | Nhập mô tả, gửi; kiểm giới hạn OPEN; hiển thị người tiếp nhận theo loại. |
| Chuyển tiếp | Gửi/hủy → màn nguồn S09/S10/S18/S21/S22 theo quyền xem. |
| Trạng thái / chặn nghiệp vụ | Learner/Teacher; tối đa một OPEN/nội dung; không tự gỡ; khi thi vẫn không lộ đáp án để báo lỗi. |
| UC liên quan | UC-55 |
| FR liên quan | FR-208 |
| BR liên quan | BR-21 |

<a id="s58"></a>

### S58 — Gửi góp ý

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Modal / L, T, CM, A |
| Mục đích và dữ liệu chính | Modal góp ý chung dùng từ menu trợ giúp/cài đặt. |
| Thao tác và điều kiện | Nhập và gửi góp ý OPEN cho CM; hủy đóng modal. |
| Chuyển tiếp | Đóng → màn mở, thường S25. |
| Trạng thái / chặn nghiệp vụ | Could; người đã đăng nhập; lưu lỗi giữ nội dung nhập, không báo gửi thành công giả. |
| UC liên quan | UC-12 |
| FR liên quan | FR-112 |
| BR liên quan | BR-21 |

<a id="s59"></a>

### S59 — Tham gia lớp

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Dialog / L, T |
| Mục đích và dữ liệu chính | Dialog nhập mã và xem trước quyền dữ liệu trước khi tham gia. |
| Thao tác và điều kiện | Nhập mã 6 ký tự; xác thực lớp; thông báo Teacher thấy bài làm/streak/% thuộc; đồng ý tham gia. |
| Chuyển tiếp | Thành công → S31; hủy → S30. |
| Trạng thái / chặn nghiệp vụ | Lớp ACTIVE, <50 người, không bị chặn, không là chủ lớp; mã cũ/sai/đầy/bị xóa chưa bỏ chặn thì từ chối; chưa đồng ý không tạo thành viên. |
| UC liên quan | UC-64 |
| FR liên quan | FR-705 |
| BR liên quan | BR-30, BR-31, BR-33 |

<a id="s60"></a>

### S60 — Tạo / sửa lớp

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Modal / T |
| Mục đích và dữ liệu chính | Modal tạo/sửa lớp chỉ Teacher sở hữu. |
| Thao tác và điều kiện | Nhập thông tin lớp; lưu; tạo mới sinh mã 6 ký tự; xem mã ở chi tiết lớp. |
| Chuyển tiếp | Tạo/sửa thành công → S66; hủy → S65/S66. |
| Trạng thái / chặn nghiệp vụ | Không sửa lớp người khác; Teacher tạm ngưng không dùng chức năng; không tự thêm trường bắt buộc nghiệp vụ chưa được đặc tả. |
| UC liên quan | UC-63 |
| FR liên quan | FR-704 |
| BR liên quan | BR-28, BR-30 |

<a id="s61"></a>

### S61 — Xác nhận thao tác

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Dialog / L, T, CM, A |
| Mục đích và dữ liệu chính | Dialog xác nhận dùng lại theo ngữ cảnh; có mode đặc biệt hủy yêu cầu xóa sau đăng nhập. |
| Thao tác và điều kiện | Hành động/đối tượng/hậu quả rõ; lý do bắt buộc gỡ/từ chối/tạm ngưng. Thêm mode xóa đề/phiên bản DRAFT, đặt/bỏ cờ bị gỡ câu/nhóm và sửa hạn OPEN khi cần xác nhận; quyền và state kiểm lại, không mở lại CLOSED. |
| Chuyển tiếp | Xác nhận → màn nguồn cập nhật; hủy → màn nguồn; mode PENDING_DELETION không hủy xóa thì kết thúc phiên. |
| Trạng thái / chặn nghiệp vụ | Không dùng nút hủy chung để vượt cổng xóa; không có chuyển trạng thái ngoài vòng đời; không coi dialog là quyền Admin cho mọi actor. |
| UC liên quan | UC-08, UC-39, UC-53, UC-59, UC-61, UC-63, UC-65, UC-66, UC-68, UC-47, UC-50, UC-54, UC-67 |
| FR liên quan | FR-108, FR-606, FR-607, FR-701, FR-702, FR-704, FR-705, FR-706, FR-501, FR-603, FR-610 |
| BR liên quan | BR-03, BR-09, BR-10, BR-13, BR-24, BR-26, BR-28, BR-29, BR-30, BR-31, BR-33, BR-34 |

<a id="s62"></a>

### S62 — Nhập dữ liệu và báo cáo

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Modal / CM |
| Mục đích và dữ liệu chính | Modal nhập CSV/JSON và xem báo cáo từng dòng. |
| Thao tác và điều kiện | Chọn tệp, thực hiện nhập; hiển thị số thành công/cập nhật/bỏ qua và lý do; dòng sai không chặn dòng hợp lệ. |
| Chuyển tiếp | Đóng → S37 làm mới; sửa mục → S38. |
| Trạng thái / chặn nghiệp vụ | Không ghi đè trường sửa tay/xác nhận; trùng danh sách chọn N5; không xóa tiến độ; lịch sử ghi cho thay đổi nhập. |
| UC liên quan | UC-42 |
| FR liên quan | FR-206 |
| BR liên quan | BR-19, BR-20 |

<a id="s63"></a>

### S63 — Tạo tài khoản nội bộ

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Modal / A |
| Mục đích và dữ liệu chính | Modal Admin tạo tài khoản Content Manager/Admin riêng. |
| Thao tác và điều kiện | Họ tên/email/thông tin mật khẩu theo thiết kế; chọn đúng hai role nhân sự; lưu và thông báo yêu cầu đổi lần đầu. |
| Chuyển tiếp | Thành công/hủy → S48. |
| Trạng thái / chặn nghiệp vụ | Email duy nhất; không biến Learner hiện có thành nhân sự; mật khẩu hợp lệ; chưa có quy định gửi mật khẩu qua email nên không tự thêm. |
| UC liên quan | UC-10 |
| FR liên quan | FR-110 |
| BR liên quan | BR-02, BR-04, BR-09, BR-34 |

<a id="s64"></a>

### S64 — Quên mật khẩu

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / G |
| Mục đích và dữ liệu chính | Bước yêu cầu OTP bằng email, tách khỏi bước xác thực/đặt lại mật khẩu S04. |
| Thao tác và điều kiện | Nhập email, gửi yêu cầu; luôn phản hồi chung không tiết lộ tồn tại. |
| Chuyển tiếp | Tiếp tục → S04; quay S02. |
| Trạng thái / chặn nghiệp vụ | Email không tồn tại vẫn cùng cách phản hồi; email lỗi không xác nhận đã đổi mật khẩu; không dựng bước xác minh email riêng lúc đăng ký. |
| UC liên quan | UC-05 |
| FR liên quan | FR-105 |
| BR liên quan | BR-05, BR-06, BR-07 |

<a id="s65"></a>

### S65 — Lớp đang giảng dạy

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / T |
| Mục đích và dữ liệu chính | Danh sách lớp giảng dạy ACTIVE/ARCHIVED của Teacher. |
| Thao tác và điều kiện | Tạo lớp, mở lớp, khôi phục/lưu trữ theo quyền; truy cập trực tiếp qua menu dù dashboard S33 chưa triển khai. |
| Chuyển tiếp | Tạo → S60; chi tiết → S66; xác nhận → S61. |
| Trạng thái / chặn nghiệp vụ | Teacher được khôi phục vẫn thấy lớp ARCHIVED; không tự mở lại; Teacher không sở hữu không thấy lớp. |
| UC liên quan | UC-63 |
| FR liên quan | FR-704 |
| BR liên quan | BR-28, BR-30 |

<a id="s66"></a>

### S66 — Quản lý lớp giảng dạy

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / T |
| Mục đích và dữ liệu chính | Chi tiết lớp giảng dạy: học viên, mã tham gia, bài giao và trạng thái lớp. |
| Thao tác và điều kiện | Đổi mã, sửa/lưu trữ/khôi phục; xóa/bỏ chặn học viên; tạo bài; mở bảng điểm; hành động ảnh hưởng dùng S61. |
| Chuyển tiếp | S60, S61, S34, S67, S35. |
| Trạng thái / chặn nghiệp vụ | ARCHIVED không nhận bài/thành viên; lưu trữ tự đóng bài OPEN; bỏ chặn không tự thêm lại; kết quả cũ có nhãn rời lớp. |
| UC liên quan | UC-63, UC-66, UC-67, UC-71 |
| FR liên quan | FR-704, FR-705, FR-706, FR-709 |
| BR liên quan | BR-28, BR-30, BR-31, BR-33 |

<a id="s67"></a>

### S67 — Chi tiết bài giao của giáo viên

| Thuộc tính | Nội dung |
|---|---|
| Loại / quyền | Page / T |
| Mục đích và dữ liệu chính | Chi tiết bài giao Teacher:nội dung, hạn hiện hành, OPEN/CLOSED, tiêu chí bộ ngữ pháp có mục bị gỡ, tiến độ/kết quả. |
| Thao tác và điều kiện | Theo dõi, nhận xét/xuất CSV; sửa hạn khi OPEN bằng form tại chỗ, hạn mới tương lai; đóng qua S61; đề bị gỡ chỉ cảnh báo để Teacher quyết định đóng. |
| Chuyển tiếp | S61, S35, S66. |
| Trạng thái / chặn nghiệp vụ | Quá hạn không tự CLOSED; CLOSED không mở lại, muốn giao tiếp tạo bài mới. Lượt làm/nộp sau CLOSED không tính; đề bị gỡ bài OPEN vẫn mở/nộp mới; điểm ngữ pháp đang bị gỡ không tính tiêu chí. |
| UC liên quan | UC-67, UC-68, UC-71, UC-72 |
| FR liên quan | FR-706, FR-709 |
| BR liên quan | BR-30, BR-31, BR-33 |

## 5. Screen flow theo nghiệp vụ — mã BF của v1.3

BF-01 Tài khoản và quản trị; BF-02 Kana, luyện viết và ôn tập; BF-03 Kanji, từ vựng và báo lỗi; BF-04 Ngữ pháp và đề JLPT; BF-05 Giáo viên và lớp học. Học chủ đề/viết cả từ thuộc BF-03 và dùng bộ chấm nét/tiến độ của BF-02. Admin duyệt/từ chối đơn ở BF-01; tạm ngưng/khôi phục ở BF-05. Góp ý thuộc BF-01; báo lỗi thuộc BF-03 gọi cơ chế gỡ của BF-04.

### 5.1. BF-01 — Đăng ký, đăng nhập và cổng tài khoản

```mermaid
flowchart TD
  S01["S01 Chào mừng"] --> S03["S03 Tạo tài khoản"]
  S03 -->|"Email hợp lệ; Learner mới"| S05["S05 Thiết lập học tập"]
  S05 --> S06["S06 Dashboard Learner"]
  S01 --> S02["S02 Đăng nhập"]
  S02 --> Check{"Xác thực và trạng thái hợp lệ?"}
  Check -->|"Sai / khóa / INACTIVE / DELETED"| S02
  Check -->|"PENDING_DELETION"| Del["S61 Cổng hủy yêu cầu xóa"]
  Del -->|"Không hủy xóa"| Logout["Kết thúc phiên → S02"]
  Del -->|"Hủy trong 30 ngày; ACTIVE"| Force{"Phải đổi mật khẩu lần đầu?"}
  Check -->|"ACTIVE"| Force
  Force -->|"Có"| Pass["S25 mode bắt buộc đổi mật khẩu"]
  Pass -->|"Đổi thành công"| Role{"Role / không gian mặc định"}
  Force -->|"Không"| Role
  Role -->|"Learner"| S06
  Role -->|"Teacher"| Teacher["S33 nếu có; nếu chưa làm → S65"]
  Role -->|"Content Manager"| CM["S36 nếu có; nếu chưa làm → S37"]
  Role -->|"Admin"| A["S47 Tổng quan quản trị"]
  S02 -->|"Google; Should"| Google["Google OAuth ngoài ứng dụng"]
  Google -->|"Kết quả xác thực"| OAuth{"Learner mới / hiện có?"}
  OAuth -->|"Mới"| S05
  OAuth -->|"Hiện có, qua kiểm trạng thái"| Check
  OAuth -->|"CM/Admin hoặc xác thực lỗi"| S02
```

**Điều kiện:** email trùng không phân biệt hoa thường; không xác minh email bắt buộc khi đăng ký; Google Learner chưa xác minh phải xóa mật khẩu cũ; khóa tạm chặn Google. Diagram không có role selector cho người đăng nhập. S25 chế độ bắt buộc không cho chuyển sang tab nghiệp vụ trước khi đổi xong.

**Giả định UI cần chốt:** S03 → S05 giả định đăng ký thành công tạo phiên xác thực. Nếu backend chỉ tạo tài khoản, dùng S03 → S02 → S05; không cho mở S05 khi chưa xác thực. Với Teacher, đích mặc định S33/S65 là lựa chọn thiết kế, vẫn có chuyển không gian học S06.

### 5.2. BF-01 phụ — Quên mật khẩu, xóa tài khoản và xuất dữ liệu

```mermaid
flowchart LR
  Login["S02 Đăng nhập"] --> Forgot["S64 Nhập email"]
  Forgot -->|"Phản hồi chung"| Reset["S04 OTP + mật khẩu mới"]
  Reset -->|"OTP/mật khẩu sai"| Reset
  Reset -->|"Xin mã mới; mã cũ vô hiệu"| Forgot
  Reset -->|"Thành công; email xác minh"| Login
  Settings["S25 Tài khoản"] -->|"Xuất dữ liệu học; Could"| Json["Tải JSON, giữ S25"]
  Settings -->|"Yêu cầu xóa; Should"| Confirm["S61 Xác nhận xóa"]
  Confirm --> Guard{"Đủ điều kiện BR-09/10?"}
  Guard -->|"Không; còn lớp ACTIVE / Admin cuối"| Settings
  Guard -->|"Có"| Pending["PENDING_DELETION; kết thúc phiên"]
  Pending -->|"Đăng nhập trong 30 ngày"| Login
  Pending -->|"Hết 30 ngày, chưa hủy"| Deleted["Hệ thống xóa hẳn; không có screen mới"]
```

OTP 6 số, hết hạn 10 phút, sai **quá 5 lần** thì hủy. S61 khi đăng nhập vào tài khoản chờ xóa là cổng bắt buộc: không hủy yêu cầu xóa thì đăng xuất, không tiếp tục dashboard. Khi xóa hẳn, giữ kết quả lớp theo BR-10 với tên “Học viên đã xóa tài khoản”.

### 5.3. BF-02 — Guest xem thử và Learner học theo chủ đề

```mermaid
flowchart TD
  Home["S01 / S06"] --> Kana["S07 Bảng kana"]
  Home --> Search["S08 Tra cứu"]
  Home -->|"Learner/Teacher"| Topics["S11 Chủ đề, không khóa thứ tự"]
  Kana --> Char["S09 Chi tiết chữ"]
  Search -->|"Kanji"| Char
  Search -->|"Từ; Learner/Teacher"| Word["S10 Chi tiết từ"]
  Topics --> Char
  Topics --> Word
  Char --> Write["S12 Luyện / thử viết"]
  Word -->|"Viết từ; Should"| Write
  Write --> Mode{"Người dùng / chế độ"}
  Mode -->|"Guest"| GuestResult["S12 Kết quả tạm; không lưu/XP"]
  Mode -->|"Learner; Tô"| Trace["S12 Ghi lượt/XP hợp lệ; không đổi mức"]
  Mode -->|"Learner; viết được tính"| Score["S12 Chấm nét và ghi kết quả"]
  Score --> Result["S12 Kết quả; mức/hạn/XP theo BR"]
  Result -->|"Mục tiếp"| Write
  Result -->|"Quay nguồn"| Topics
  Result -->|"Nếu từ bài giao"| Assignment["S32 Cập nhật tiêu chí bài"]
```

S12 không buộc người dùng sau mỗi chữ phải sang S13; nút Quay lại trả đúng nơi bắt đầu (S09/S10/S13/S32). Tô và Guest không tăng mức thuộc. Không tăng mức chỉ vì mở chi tiết. Khi luyện độc lập: mức 0 đạt lên 1, sai giữ 0; mục đã học sai về 1; đạt đến hạn tăng tối đa 5; đạt sớm giữ mức/hạn.

### 5.4. BF-02 phụ — Hàng đợi ôn, quiz và tiến độ

```mermaid
flowchart TD
  Dash["S06"] --> Queue["S13 Ôn hôm nay"]
  Queue --> Type{"Loại mục / cách ôn"}
  Type -->|"Kana/kanji viết; từ viết nếu có Should"| Writing["S12 Viết + kết quả trong màn"]
  Type -->|"Kana/kanji/từ quiz"| Config["S14 Thiết lập 5/10/20 câu"]
  Type -->|"Ngữ pháp"| Grammar["S18 Học và bài tập"]
  Config -->|"Đủ câu/phương án hợp lệ"| Quiz["S15 Phiên quiz"]
  Config -->|"Thiếu dữ liệu"| Config
  Quiz --> QuizResult["S16 Kết quả quiz"]
  Writing --> Queue
  Grammar --> Queue
  QuizResult --> Queue
  QuizResult --> Progress["S24 Tiến độ"]
  Queue -->|"Không còn mục"| Dash
  Dash --> Library["S17 Thư viện ngữ pháp"]
  Library --> Grammar
```

Quiz cách đọc tính cho **từ**, không cho các kanji bên trong. Ngữ pháp đạt khi đúng tất cả bài tập trong một lượt. Hàng ôn không chứa ngữ pháp bị gỡ/lưu trữ chưa có thay thế. S24 hiển thị kết quả thực, không tự cấp lại XP khi mở màn; không thêm yêu cầu đạt mục tiêu ngày để giữ streak.

### 5.5. BF-03 — Từ điển, chủ đề và nhập dữ liệu

```mermaid
flowchart LR
  Menu["Menu CM; S36 nếu có"] --> Dictionary["S37 Dữ liệu từ điển"]
  Dictionary --> Import["S62 Nhập CSV/JSON"]
  Import -->|"Báo cáo dòng thành công/lỗi"| Dictionary
  Dictionary --> Edit["S38 Biên tập + lịch sử"]
  Edit -->|"Lưu hiệu lực ngay"| Dictionary
  Menu --> Topics["S39 Chủ đề / thứ tự / gán mục"]
  Topics --> Dictionary
```

Không có S50 trong luồng từ điển. Dòng nhập lỗi bị bỏ qua và có báo cáo; trường sửa tay/đã xác nhận không bị ghi đè; tiến độ không bị xóa. Nghĩa AI chưa xác nhận có nhãn “chưa kiểm”.

### 5.6. BF-04 — Soạn, đăng đề và hậu kiểm

```mermaid
flowchart TD
  subgraph CM["Phiên Content Manager"]
    Bank["S40 Ngân hàng câu/nhóm"] --> EditQ["S41 Biên tập câu/nhóm"]
    EditQ --> Exams["S42 Quản lý đề"]
    Exams --> EditE["S43 Biên tập DRAFT"]
    EditE --> Valid{"Đủ BR-22/23?"}
    Valid -->|"Thiếu"| EditE
    Valid -->|"Đủ; Đăng ngay"| Pub["S42 PUBLISHED, chưa hậu kiểm"]
    Pub -->|"Muốn sửa"| Clone["Nhân bản → S43 DRAFT mới"]
    Clone --> EditE
  end
  Pub -. "Sự kiện đăng; hiển thị ngay cho Learner" .-> Learner["S19/S20 Có đề mới"]
  subgraph Admin["Phiên Admin riêng"]
    Queue["S50 Hàng hậu kiểm; AI ưu tiên"] --> Review["S50 Chi tiết + checklist"]
    Review -->|"Đúng"| Checked["S50 Đã kiểm; vẫn PUBLISHED"]
    Review -->|"Sai"| Confirm["S61 Lý do gỡ"]
    Confirm --> Hidden["S50 HIDDEN + nhật ký"]
    Hidden -->|"Gỡ nhầm, xác nhận hợp lệ"| Restored["S50 Khôi phục PUBLISHED"]
  end
  Pub -. "Công việc hậu kiểm; không redirect CM" .-> Queue
  Hidden -. "Thông báo CM; sửa bằng bản sao" .-> Exams
```

Xóa đề DRAFT qua S61; câu/nhóm có cờ bị gỡ không dùng trong đề mới/nhân bản/tự sinh. Đề đầy đủ chỉ cho Đăng khi các thông số Phụ lục A đã được chốt; hiện chưa đủ căn cứ để đánh dấu hoàn chỉnh. S41 khóa câu/nhóm thuộc đề PUBLISHED/HIDDEN/ARCHIVED; muốn sửa phải nhân bản. Không có trạng thái “chờ Admin duyệt” trước PUBLISHED. “Chưa hậu kiểm/đã kiểm” là nhãn, không thay trạng thái nội dung.

### 5.7. BF-04 phụ — Phiên bản ngữ pháp

```mermaid
flowchart TD
  List["S44 Quản lý điểm/ngữ pháp"] --> Draft{"Đã có DRAFT?"}
  Draft -->|"Có"| Edit["S45 Mở DRAFT hiện có"]
  Draft -->|"Không; tạo bản mới cùng mã điểm"| Edit
  Edit --> Check{"Đủ BR-27?"}
  Check -->|"Thiếu"| Edit
  Check -->|"Đăng ngay"| Pub["S44 Bản mới PUBLISHED; bản cũ ARCHIVED"]
  Pub -. "Bàn giao công việc hậu kiểm" .-> Mod["S50 Admin, phiên riêng"]
  Pub -. "Giữ mức thuộc theo mã điểm" .-> Learn["S17/S18 Learner thấy bản hiện hành"]
  Mod -->|"Gỡ bản hiện hành"| Hide["HIDDEN; báo CM"]
  Hide -. "Ẩn học/ôn, không mất mức" .-> Queue["S13/S17 Cập nhật danh sách"]
  Hide -. "CM tạo bản sửa" .-> List
```

Điểm ngữ pháp có cấp/số thứ tự bài, không chủ đề. Điều kiện đăng phiên bản: cấu trúc, giải thích, ít nhất1 ví dụ furigana, ít nhất2 bài tập riêng phiên bản và nguồn. Lưu trữ PUBLISHED qua S61 ở S44, không bổ sung chuyển ARCHIVED → PUBLISHED ngoài vòng đời.

### 5.8. BF-03 — Báo lỗi nội dung; BF-01 — Góp ý chung

```mermaid
flowchart TD
  Source["S09/S10/S18/S21/S22 nội dung đúng quyền"] --> Report["S57 Báo lỗi"]
  Report --> Limit{"Chưa có OPEN của người gửi/nội dung?"}
  Limit -->|"Không"| Source
  Limit -->|"Có"| Route{"Loại nội dung"}
  Route -. "Kanji/từ" .-> CM["S46 CM"]
  Route -. "Câu hỏi/đề/ngữ pháp" .-> A["S46 Admin"]
  Setting["S25 / menu góp ý"] --> Feedback["S58 Góp ý; Could"]
  Feedback -. "OPEN" .-> CM
  CM --> Fix["S38 Sửa lỗi từ điển hoặc xử lý góp ý"]
  A --> Mod["S50 Hậu kiểm/gỡ nếu cần"]
  Fix --> Note["S46 Ghi chú và kết quả"]
  Mod --> Note
  CM -->|"Bác bỏ có ghi chú"| Note
  A -->|"Bác bỏ có ghi chú"| Note
  Note -. "Kết quả cho người gửi" .-> Notify["S26 Thông báo"]
```

Không tự ẩn nội dung khi nhận báo lỗi. RESOLVED chỉ khi đã xử lý; nếu chưa xong thì OPEN. DISMISSED cần ghi chú. S57 đóng trả đúng màn nguồn, không điều hướng Learner sang S46 của nhân sự.

### 5.9. BF-04 — Luyện đề, Thi thử, tiếp tục và bỏ lượt

```mermaid
flowchart TD
  Exams["S19 Kho đề"] --> Info["S20 Thông tin/chế độ"]
  Info --> Existing{"Đã có IN_PROGRESS cùng đề/chế độ?"}
  Existing -->|"Có; Tiếp tục"| Session["S21 Lượt hiện có"]
  Existing -->|"Không; đề cho mở mới"| New["S21 Tạo một lượt"]
  New --> Mode{"Chế độ"}
  Session --> Mode
  Mode -->|"Luyện"| Practice["S21 Không giờ; giải thích sau câu"]
  Mode -->|"Thi thử"| P1["S21 Phần 1"]
  P1 -->|"Nộp / hết giờ; giờ phần sau bắt đầu ngay"| P2["S21 Phần 2; phần 1 khóa"]
  P2 -->|"Nộp / hết giờ"| P3["S21 Phần 3; phần 2 khóa"]
  Practice -->|"Nộp"| Result["S22 Điểm và đáp án"]
  P3 -->|"Nộp / hết giờ"| Result
  Session -->|"Bỏ lượt"| Confirm["S61 Xác nhận bỏ"]
  Confirm --> Abandon["ABANDONED; S20 hoặc S32"]
  Result --> History["S23 Lịch sử; Should"]
  History -->|"Lượt đã nộp"| Result
  History -->|"Lượt đang làm"| Session
  Result -->|"Quay đề"| Info
```

Không coi các phần thi là ba page mới; chúng là state của S21. Rời trang không dừng đồng hồ; mở lại khôi phục theo thời gian hệ thống và tự xử lý phần hết giờ. Cả Luyện và Thi thử đều có nút bỏ trong S21, không chỉ nhánh Tiếp tục ở hình. Bỏ → không điểm/XP/bài giao. S23 Should không chặn đường S22 → S20.

S22: hai phần đầu **gộp** 0–120; nghe 0–60; tổng 180. Thi thử đỗ khi tổng ≥80 N5 hoặc ≥90 N4, hai phần đầu ≥38 và nghe ≥19. Luyện không báo đỗ/trượt; rút gọn ghi “dự kiến”; ghi rõ điểm luyện tập, không là JLPT chính thức. Kết quả đề không tăng mức thuộc mục học.

### 5.10. BF-05 — Đăng ký, duyệt và tạm ngưng Teacher

```mermaid
flowchart TD
  subgraph Learner["Phiên Learner"]
    Apply["S29 Hồ sơ/đơn giáo viên"] -->|"ACTIVE, không có đơn bị chặn"| Pending["S29 PENDING"]
    Pending -->|"Rút"| Withdraw["S61 → WITHDRAWN"]
    Rejected["S29 REJECTED + lý do"] -->|"Nộp lại"| Apply
  end
  subgraph Admin["Phiên Admin riêng"]
    List["S49 Đơn và Teacher"] --> Decision{"Xét đơn PENDING"}
    Decision -->|"Từ chối + lý do"| Reject["REJECTED"]
    Decision -->|"Duyệt"| Approve["APPROVED; cấp thêm Teacher"]
    Approve -->|"Tạm ngưng + lý do"| Suspend["S61 → S49 SUSPENDED"]
    Suspend -->|"Admin khôi phục"| Restore["APPROVED; lớp vẫn ARCHIVED"]
  end
  Pending -. "Công việc xét duyệt" .-> List
  Reject -. "S26 thông báo" .-> Rejected
  Approve -. "S26 thông báo / quyền được cấp" .-> Teacher["Teacher chọn S33 hoặc S65"]
  Suspend -. "Ẩn hồ sơ; lưu trữ lớp; đóng bài OPEN" .-> Archived["S65/S66 ARCHIVED"]
  Restore -. "Teacher tự quyết từng lớp" .-> Archived
```

Không cho người SUSPENDED nộp đơn mới để vượt hạn chế; chỉ Admin khôi phục. Sau WITHDRAWN, chính sách nộp lại còn mở. S27/S28 chỉ hiện trường công khai của giáo viên hoạt động; liên hệ qua kênh ngoài, không có chat/thanh toán.

### 5.11. BF-05 — Tạo lớp, tham gia, rời và chặn học viên

```mermaid
flowchart TD
  subgraph Teacher["Teacher: lớp sở hữu"]
    Classes["S65 Lớp giảng dạy"] --> Create["S60 Tạo/sửa lớp"]
    Create --> Detail["S66 Chi tiết lớp; mã 6 ký tự"]
    Detail -->|"Đổi mã; mã cũ hết hiệu lực"| Detail
    Detail -->|"Xóa học viên / bỏ chặn"| Confirm["S61 Kiểm quyền + xác nhận"]
    Confirm --> Detail
    Detail -->|"Lưu trữ / khôi phục"| Confirm
  end
  subgraph Learner["Learner/Teacher dùng quyền học"]
    Joined["S30 Lớp tham gia"] --> Join["S59 Nhập mã"]
    Join --> Guard{"ACTIVE, chưa đầy, không bị chặn, không tự vào lớp mình?"}
    Guard -->|"Không"| Join
    Guard -->|"Có"| Consent["S59 Thông báo dữ liệu Teacher được thấy"]
    Consent -->|"Đồng ý"| Class["S31 Lớp học viên"]
    Consent -->|"Hủy"| Joined
    Class -->|"Rời lớp"| Leave["S61 Xác nhận rời"]
    Leave --> Joined
  end
  Detail -. "Chia sẻ mã; không tự đổi phiên" .-> Join
  Confirm -. "Nếu xóa học viên: S26 và mất quyền thấy lớp" .-> Joined
```

Tối đa 50 học viên. Bỏ chặn chỉ mở khả năng tự tham gia lại, không thêm lại tự động. Lưu trữ lớp đóng các bài OPEN; khôi phục lớp không tự mở bài CLOSED. Học viên đã rời/bị xóa không truy cập S31/S32 bằng URL; Teacher vẫn thấy kết quả cũ có nhãn “Đã rời lớp”.

### 5.12. BF-05 — Giao bài, làm bài và theo dõi kết quả

```mermaid
flowchart TD
  subgraph Teacher["Teacher: lớp ACTIVE sở hữu"]
    Class["S66 Lớp giảng dạy"] --> Form["S34 Chọn loại/nội dung/hạn tương lai"]
    Form --> Gen{"Chọn sinh đề? Should"}
    Gen -->|"Không"| Valid{"Nội dung/hạn hợp lệ?"}
    Gen -->|"Có"| Auto["S34 Chọn cấp + số câu từng phần"]
    Auto --> Enough{"Đủ câu/nhóm từ đề PUBLISHED?"}
    Enough -->|"Không; báo phần thiếu"| Auto
    Enough -->|"Có; cùng một đề cho lớp"| Valid
    Valid -->|"Không"| Form
    Valid -->|"Giao"| Assigned["S67 Bài OPEN + danh sách bài làm"]
    Assigned --> Grade["S35 Theo dõi/nhận xét/CSV"]
    Assigned -->|"Đóng"| Close["S61 → CLOSED; bài chưa nộp MISSED"]
  end
  subgraph Learner["Học viên lớp: phiên riêng"]
    Notify["S26 Thông báo"] --> Work["S32 Chi tiết bài giao"]
    Work --> Type{"Loại bài"}
    Type -->|"Đề JLPT"| Exam["S21 Thi thử → S22"]
    Type -->|"Bộ chữ"| Write["S12 Lượt viết được tính"]
    Type -->|"Bộ ngữ pháp"| Grammar["S18 Lượt ôn"]
    Exam --> Complete["S32 Cập nhật bài làm"]
    Write --> Complete
    Grammar --> Complete
  end
  Assigned -. "Bài mới; thông báo/email nếu có" .-> Notify
  Complete -. "Kết quả có thể xem trong phiên Teacher" .-> Grade
```

**Bổ sung v1.3:** Teacher sửa hạn OPEN tại S67, hạn mới tương lai. CLOSED không mở lại, lượt làm/nộp sau CLOSED không tính cho bài. Điểm ngữ pháp đang bị gỡ bỏ khỏi tiêu chí; bộ rỗng hoặc khôi phục sau đạt cần OI-08/09.

**Điều kiện nộp:** đề lấy lượt đầu bắt đầu sau giao rồi được nộp ở Thi thử; bộ chữ cần mọi chữ có lượt viết được tính đạt sau giao, Tô không tính; bộ ngữ pháp cần mọi điểm đạt sau giao, không cần đến hạn ôn. Hai loại bộ tự SUBMITTED khi đủ. OPEN cho nộp sau hạn với cờ Trễ; CLOSED không nhận và bài chưa nộp MISSED. Người vào lớp khi bài OPEN vẫn được giao bài đó.

**Đề bị gỡ — ngoại lệ v1.3:** Học viên bài giao OPEN vẫn bắt đầu và nộp lượt mới tại S32→S21; không mở từ kho chung.

**Đề bị gỡ:** S26 của Teacher → S67 cảnh báo → giữ bài OPEN hoặc S61 đóng; không tự đóng do Admin gỡ. Đề sinh tự động riêng không vào S19/S42/hàng hậu kiểm, không nhân bản. FR-710 chỉ email bài mới và trước hạn 24 giờ, lỗi email không hủy giao bài.

### 5.13. Quản trị tài khoản và nhật ký

```mermaid
flowchart TD
  Home["S47 Admin"] --> Accounts["S48 Tài khoản"]
  Accounts --> Create["S63 Tạo CM/Admin riêng"]
  Create -->|"Hợp lệ; buộc đổi mật khẩu lần đầu"| Accounts
  Accounts --> Action["S61 Vô hiệu/kích hoạt/mở khóa"]
  Action --> Guard{"Đúng vòng đời và BR-09?"}
  Guard -->|"Không"| Accounts
  Guard -->|"Có; lưu + log"| Accounts
  Home --> Audit["S51 Nhật ký; Should"]
  Accounts -. "Bản ghi hệ thống" .-> Audit
  Audit -->|"Lọc/xem; không sửa/xóa"| Audit
```

Không có đường “đổi role Learner thành CM/Admin”. Admin không tự vô hiệu hóa và không làm mất Admin ACTIVE cuối cùng. Nhật ký giữ 180 ngày, không có chức năng xóa tay; S51 Should không khiến thao tác Must phụ thuộc vào việc mở màn nhật ký.

### 5.14. Các flow bổ trợ và điều hướng quay lại

| Flow | Chuyển màn / điều kiện |
|---|---|
| Tìm giáo viên | S01/S06 → S27 → S28 → kênh ngoài; quay S27. SUSPENDED không hiển thị. |
| Phát âm | Menu học → S52 → nghe ví dụ; nếu có Could thì làm bài phân biệt tại S52; không thêm chấm giọng nói. |
| Trò chơi kana | S06/S07 → S55 → kết quả tại S55 → S24 hoặc màn nguồn; tính như quiz. |
| Đấu nhóm | Menu Teacher → S56 thiết lập 2–5 đội → phiên trình chiếu → kết quả tại S56; không lưu tên/XP cá nhân. |
| Tài nguyên | CM → S54 quản lý nguồn/gỡ khi cần; Learner xem là đề xuất cần chốt quyền trước khi triển khai. |
| Nguồn và giấy phép | Footer → S53 → quay màn nguồn; công khai Guest là đề xuất cần chốt. |
| Thông báo | Menu cá nhân → S26 → đối tượng đúng quyền; đã mất quyền thì giữ ở S26/đưa danh sách an toàn và báo không truy cập, không lộ đối tượng. |
| Góp ý | Menu cá nhân/S25 → S58 → gửi hoặc hủy → màn nguồn; CM xử lý riêng tại S46. |
| Modal chung | S57…S63 chỉ phủ màn đang mở; hủy đóng về nguồn không thay đổi dữ liệu; riêng cổng chờ xóa tại S61 phải đăng xuất nếu không hủy xóa. |

### 5.15. Các nhánh mới ở v1.3

```mermaid
flowchart TD
  DRAFT["S43/S45 DRAFT"] --> DEL["S61 Xóa bản nháp"]
  DEL --> LIST["S42/S44 Danh sách cập nhật"]
  MOD["S50 Câu hoặc nhóm"] --> FLAG["S61 Gỡ có lý do / bỏ cờ"]
  FLAG --> RELATED["S50 Liệt kê đề liên quan; không tự gỡ đề"]
  EDIT["S67 OPEN"] --> DEADLINE["Sửa hạn tương lai; lưu thành công"]
  ASSIGN["S32 OPEN - đề bị gỡ"] --> START["S21 Thi thử, context bài giao đúng quyền"]
```

Ngữ pháp: S44/S45 bỏ chủ đề, hiện cấp/số thứ tự; bài tập riêng phiên bản. Đăng mới thay PUBLISHED hoặc HIDDEN cũ thành ARCHIVED; không khôi phục bản cũ đã có bản mới hơn. S50 bỏ điểm bị gỡ khỏi tiêu chí bộ ngữ pháp nhưng không tự quyết định trường hợp không còn mục.

## 6. Ma trận chuyển màn và điểm chặn trọng yếu

| Nguồn / hành động | Điều kiện | Đích thành công | Khi không đủ điều kiện |
|---|---|---|---|
| S02 đăng nhập | ACTIVE, không khóa, qua cổng đổi mật khẩu | Dashboard/đích cũ đúng quyền | Giữ S02; PENDING_DELETION mở S61; force-password mở S25. |
| S03 đăng ký | Email duy nhất, mật khẩu hợp lệ | S05 khi đã xác thực | Giữ S03 với lỗi; nếu không tạo phiên thì đi S02. |
| S04 đổi mật khẩu OTP | OTP hợp lệ, mật khẩu đúng BR-06 | S02, email đã xác minh | Giữ S04; mã hủy/hết hạn cần mã mới. |
| S12/S15/S18 ghi kết quả | Lượt hợp lệ, đúng chủ tài khoản | Kết quả/tiến độ tại màn tương ứng | Không giả báo lưu; thử lại không tạo kết quả trùng. |
| S20 mở đề | Không có IN_PROGRESS trùng; đề mở mới hợp lệ | S21 lượt mới hoặc tiếp tục | Kho công khai chặn HIDDEN/ARCHIVED mở mới; đề bị gỡ ở bài giao OPEN đúng học viên vẫn mở mới Thi thử qua S32; lượt cũ vẫn nộp. |
| S21 nộp phần Thi thử | Phần hiện tại, còn IN_PROGRESS | Phần tiếp theo tại S21; cuối → S22 | Phần đã nộp chỉ đọc, không reset giờ; xung đột trạng thái đồng bộ lại. |
| S43/S45 đăng | BR-23 hoặc BR-27 thỏa | S42/S44 PUBLISHED ngay | Giữ form và liệt kê điều kiện thiếu; không chuyển chờ duyệt. |
| S50 gỡ | Admin, PUBLISHED, có lý do | HIDDEN; ở S50 | Thiếu lý do/không quyền giữ màn và từ chối. |
| S59 tham gia | Mã đúng, ACTIVE, chưa 50, không bị chặn, đã đồng ý chia sẻ | S31 | Giữ dialog, nêu lỗi; không tạo thành viên trước đồng ý. |
| S34 giao bài | Teacher sở hữu, lớp ACTIVE, hạn tương lai | S67 OPEN | Giữ S34; đề tự sinh thiếu câu không tạo đề/bài. |
| S32 hoàn thành | Bài OPEN và kết quả sau lúc giao đáp ứng tiêu chí | S32 SUBMITTED; trễ là cờ | Chưa đủ tiếp tục; CLOSED chưa nộp → MISSED. |
| S66 lưu trữ lớp | Teacher sở hữu và được phép | S66/S65 ARCHIVED; bài OPEN đóng | Không có tự mở lại bài khi khôi phục lớp. |
| S48 vô hiệu | Không tự vô hiệu, còn Admin ACTIVE | S48 cập nhật + nhật ký | Chặn và giải thích BR-09. |
| S25 xóa | Không Admin cuối; Teacher không còn lớp ACTIVE | S61 → PENDING_DELETION | Giữ S25, chỉ rõ lý do và lối tới S65 nếu cần lưu trữ lớp. |

## 7. Business rules → ảnh hưởng UI — v1.3

Nội dung BR lấy từ requirement v1.3. Chỉ áp dụng đúng loại đối tượng và quyền; đây không là thực thi phía frontend thay server.

| BR | Màn liên quan | Quy tắc nguồn |
|---|---|---|
| BR-01 | S03 | Email là duy nhất, không phân biệt hoa thường |
| BR-02 | S03, S25, S48, S63 | Tự đăng ký chỉ tạo Learner. Content Manager và Admin luôn là tài khoản riêng do Admin tạo, phải đổi mật khẩu ở lần đăng nhập đầu. Admin không đổi một Learner thành Content Manager hay Admin. Quyền Teacher chỉ có khi đơn giáo viên được duyệt, và Teacher vẫn giữ mọi quyền Learner |
| BR-03 | S02, S25, S61 | Tài khoản INACTIVE hoặc DELETED không đăng nhập được. Tài khoản PENDING_DELETION đăng nhập được; lần đăng nhập đó hỏi người dùng có hủy yêu cầu xóa không. Nếu người dùng không hủy thì bị đăng xuất |
| BR-04 | S02, S03, S48, S63 | Sai mật khẩu 5 lần liên tiếp thì khóa tạm 15 phút. Khóa chặn mọi cách đăng nhập, kể cả Google. Admin mở khóa sớm được |
| BR-05 | S02, S03, S04, S64 | Thông báo đăng nhập sai và thông báo gửi OTP không cho biết email có tồn tại hay không. Ngoại lệ chấp nhận: đăng ký bằng email đã có thì báo email đã được dùng (BR-01) |
| BR-06 | S03, S04, S25, S64 | Mật khẩu từ 8 ký tự, có cả chữ và số |
| BR-07 | S04, S64 | OTP gồm 6 số, hết hạn sau 10 phút, nhập sai quá 5 lần thì hủy. Mã mới làm mã cũ hết hiệu lực. Đặt lại mật khẩu thành công thì email được đánh dấu đã xác minh |
| BR-08 | S02, S03 | Đăng nhập Google, theo email của tài khoản Google: (a) chưa có tài khoản thì tạo Learner với email đã xác minh; (b) có tài khoản đã xác minh thì liên kết vào tài khoản đó; (c) có tài khoản chưa xác minh thì liên kết, đánh dấu đã xác minh và **xóa mật khẩu cũ**, để người đã đăng ký trước bằng email này không còn đăng nhập được; (d) email thuộc tài khoản Content Manager hoặc Admin thì từ chối, không liên kết. Hai role này chỉ đăng nhập bằng mật khẩu |
| BR-09 | S25, S48, S61, S63 | Luôn còn ít nhất một Admin ACTIVE. Admin không tự vô hiệu hóa mình. Admin ACTIVE cuối cùng không yêu cầu xóa tài khoản được |
| BR-10 | S25, S61 | Teacher còn lớp ACTIVE phải lưu trữ hết lớp trước khi yêu cầu xóa tài khoản. Khi tài khoản bị xóa hẳn, kết quả trong lớp vẫn giữ cho giáo viên, nhưng tên hiện là "Học viên đã xóa tài khoản" |
| BR-11 | S01, S07, S08, S09, S12, S27, S28 | Guest chỉ xem trang giới thiệu, tra cứu, xem chi tiết kana và kanji, thử viết, và xem bảng giáo viên. Hệ thống không lưu kết quả và không cộng XP cho Guest |
| BR-12 | S07, S09, S10, S11, S13, S17, S18, S24, S44, S45 | Mỗi người học có mức thuộc riêng (0–5) cho từng mục học: kana, kanji, từ, điểm ngữ pháp. Mục chưa học có mức 0. Mức thuộc của điểm ngữ pháp gắn với mã điểm, không gắn với phiên bản |
| BR-13 | S06, S12, S13, S14, S15, S16, S17, S18, S24, S42, S43, S44, S61 | Lịch ôn Leitner (P-01). Lượt đạt tính theo loại mục học (BR-35). Mục ở mức 0: lượt đạt đưa lên mức 1; lượt không đạt thì vẫn ở mức 0. Mục ở mức 1–5 và đã đến hạn: lượt đạt lên một mức, tối đa mức 5. Lượt đạt trước hạn không đổi mức và không đổi hạn ôn. Lượt không đạt ở bất kỳ lúc nào đưa về mức 1, hạn ôn là ngày mai. Hạn ôn mới = hôm nay + 1, 2, 4, 8 hoặc 16 ngày, tương ứng mức 1–5. Mục có mức ≥ 4 là đã thuộc. Điểm ngữ pháp bị lưu trữ hẳn hoặc bị gỡ (BR-24) mà không có phiên bản thay thế thì ra khỏi hàng đợi ôn |
| BR-14 | S12 | Lượt viết (P-02). Chế độ Tô không tính vào mức thuộc. Lượt Nhớ viết, Thử thách hoặc Nghe rồi viết đạt khi viết xong mọi nét, tổng số nét sai ≤ 2 và không bấm xem gợi ý. Lượt Thử thách còn phải xong trong thời gian. Sai 3 lần ở cùng một nét thì hiện gợi ý, và lượt đó không đạt |
| BR-15 | S14, S15, S16, S52, S55 | Quiz có 5, 10 hoặc 20 câu. Câu hỏi lấy theo thứ tự: mục đến hạn, mục mức thấp, rồi mục mới của cấp đang học. Có 4 phương án, đúng 1. Phương án nhiễu cùng cấp, không trùng đáp án đúng, và **không được là một cách đọc hoặc nghĩa hợp lệ khác của chính mục đó**. Quiz cách đọc hỏi cách đọc của một từ có kanji, không hỏi cách đọc của kanji đứng riêng; kết quả tính cho từ (BR-35). Với kana, phương án nhiễu ưu tiên các chữ dễ nhầm (ví dụ シ và ツ, ソ và ン) |
| BR-16 | S05, S06, S12, S14, S15, S16, S24, S25 | Ngày tính theo giờ Việt Nam (UTC+7). Ngày có ít nhất một lượt luyện (theo định nghĩa ở mục 3) thì streak tăng 1 (P-03). Qua một ngày không có lượt luyện nào thì streak về 0; kỷ lục streak được giữ. Mục tiêu ngày (1–20, mặc định 5) đếm số mục học có lượt đạt trong ngày, chỉ để hiển thị, không ảnh hưởng streak |
| BR-17 | S06, S12, S14, S15, S16, S19, S20, S21, S24, S55 | XP (P-04): lượt viết đạt 10; lượt Tô 2; câu quiz đúng 10; ôn ngữ pháp đạt 5; nộp đề 50. Mỗi mục học chỉ được cộng XP tối đa 3 lượt mỗi ngày. Mỗi đề chỉ cộng XP cho lượt nộp đầu tiên trong ngày. Cấp người học = phần nguyên của (XP ÷ 500) + 1 |
| BR-18 | S06, S07, S11, S13, S24 | % thuộc của một cấp = số kanji và từ của cấp đã thuộc ÷ tổng số kanji và từ của cấp × 100, làm tròn xuống. Bảng kana tính % trên số kana đã thuộc. % của một chủ đề tính tương tự trên các mục của chủ đề. Huy hiệu đã nhận được giữ vĩnh viễn, kể cả khi % giảm do mức thuộc tụt |
| BR-19 | S11, S37, S38, S39, S62 | Mỗi kanji và từ thuộc đúng một cấp (N5 hoặc N4) và một chủ đề (FR-210). Mục có trong cả hai danh sách thì lấy cấp thấp hơn, tức N5. Kana thuộc cấp Nhập môn. Khi nhập file, dòng lỗi bị bỏ qua và liệt kê trong báo cáo; mục đã có thì được cập nhật, trừ các trường Content Manager đã sửa tay hoặc đã xác nhận. Mọi thay đổi do nhập đều ghi lịch sử như BR-20. Nhập lại không xóa tiến độ của người học |
| BR-20 | S09, S36, S37, S38, S46, S62 | Sửa nội dung kanji hoặc từ có hiệu lực ngay, không qua duyệt, và lưu lịch sử: ai sửa, lúc nào, giá trị trước và sau. Khác với đề và ngữ pháp, dữ liệu từ điển không vào hàng chờ hậu kiểm của Admin, vì ít rủi ro và khôi phục được từ lịch sử. Nghĩa tiếng Việt do AI hỗ trợ dịch thì mang nhãn "chưa kiểm" cho tới khi Content Manager xác nhận |
| BR-21 | S26, S36, S46, S47, S57, S58 | Learner báo lỗi được kanji, từ, câu hỏi, đề và điểm ngữ pháp; mỗi người có tối đa một báo lỗi OPEN cho một nội dung. Báo lỗi đề, câu hỏi, ngữ pháp do Admin xử lý; báo lỗi kanji, từ và góp ý chung do Content Manager xử lý. Báo lỗi không tự ẩn nội dung. Xử lý phải có ghi chú, và người gửi nhận thông báo kết quả |
| BR-22 | S40, S41, S42, S43, S44, S45 | Câu hỏi đề thi chỉ có hai dạng khách quan: chọn một đáp án (4 lựa chọn, đúng 1) và sắp xếp thành phần câu (chọn phần đứng ở vị trí ★, như JLPT). Câu hỏi có thể đứng riêng hoặc nằm trong một nhóm câu hỏi (đoạn văn, audio hoặc hình dùng chung). Câu phần Nghe bắt buộc có audio, ở câu hoặc ở nhóm. Mỗi câu hỏi và nhóm câu hỏi có trường Nguồn: Tự soạn, AI hỗ trợ, hoặc Tham khảo (ghi rõ nguồn). Câu hỏi hoặc nhóm đã nằm trong một đề PUBLISHED, HIDDEN hoặc ARCHIVED thì không sửa được; muốn sửa thì nhân bản |
| BR-23 | S34, S42, S43, S44, S45 | Chỉ đăng được đề khi thỏa đủ các điều kiện sau. (1) Đề thuộc một cấp (N5 hoặc N4) và là loại đầy đủ hoặc rút gọn. (2) Đề có đủ 3 phần: Từ vựng và chữ (文字・語彙), Ngữ pháp và đọc hiểu (文法・読解), Nghe (聴解). (3) Mỗi phần có thời gian làm lớn hơn 0. (4) Mọi câu trong đề cùng cấp với đề và không mang cờ "bị gỡ"; nhóm câu hỏi được đưa vào nguyên nhóm. (5) Đề rút gọn có ít nhất 5 câu mỗi phần. (6) Đề đầy đủ có thời gian và số câu mỗi phần đúng như Phụ lục A |
| BR-24 | S26, S36, S40, S41, S42, S43, S44, S45, S46, S47, S50, S61 | Hậu kiểm (D-09). (1) Content Manager đăng đề hoặc phiên bản ngữ pháp không qua duyệt; nội dung mới đăng mang nhãn "chưa hậu kiểm". (2) Hàng chờ hậu kiểm của Admin xếp nội dung có nguồn "AI hỗ trợ" trước, rồi theo thời gian đăng. (3) Admin đánh dấu "đã kiểm", hoặc gỡ kèm lý do (chuyển HIDDEN), vào bất kỳ lúc nào, kể cả với nội dung đã kiểm. Gỡ nhầm thì Admin khôi phục. (4) Đề PUBLISHED không sửa được; muốn sửa thì nhân bản thành đề DRAFT mới. (5) Đề HIDDEN hoặc ARCHIVED không hiện ở kho đề cho lượt mới, nhưng lượt đang làm vẫn nộp được. Ngoại lệ: bài giao đang dùng đề bị gỡ vẫn chạy, và học viên của bài giao đó vẫn bắt đầu và nộp lượt mới được; Teacher nhận thông báo và tự quyết có đóng bài giao không. (6) Điểm ngữ pháp có phiên bản đang dùng bị gỡ thì không hiện cho người học và ra khỏi hàng đợi ôn cho tới khi có phiên bản mới được đăng; mức thuộc vẫn giữ. Bài giao bộ ngữ pháp có điểm bị gỡ thì điểm đó được bỏ khỏi tiêu chí hoàn thành (BR-31). (7) Admin gỡ được một câu hỏi hoặc một nhóm câu hỏi riêng lẻ: đặt cờ "bị gỡ" kèm lý do, và bỏ cờ khi gỡ nhầm. Câu hoặc nhóm bị gỡ không được đưa vào đề mới, đề nhân bản hay đề sinh tự động. Đề đang chứa câu đó không tự đổi trạng thái; hệ thống liệt kê các đề này để Admin quyết định có gỡ cả đề không |
| BR-25 | S19, S20, S21, S22, S23 | Chấm đề theo thang JLPT N4–N5. (1) Phần Từ vựng và chữ cộng phần Ngữ pháp và đọc hiểu được quy về 0–120 điểm. (2) Phần Nghe quy về 0–60 điểm. (3) Tổng tối đa 180. Đỗ khi đủ cả ba điều kiện: tổng ≥ 80 với N5 hoặc ≥ 90 với N4; điểm hai phần đầu ≥ 38; điểm Nghe ≥ 19. Điểm quy đổi = số câu đúng ÷ số câu × điểm tối đa của nhóm phần, làm tròn tới số nguyên (P-05). Đề rút gọn chấm cùng cách, và kết quả ghi "đỗ/trượt dự kiến" (P-10). Màn kết quả ghi rõ đây là điểm luyện tập, không phải điểm JLPT chính thức |
| BR-26 | S19, S20, S21, S22, S23, S61 | **Chế độ Luyện:** không giờ; hiện đáp án và giải thích sau mỗi câu; không báo đỗ/trượt. **Chế độ Thi thử:** (1) Làm lần lượt 3 phần, mỗi phần có giờ riêng, không phụ thuộc thiết bị. Phần đầu tính giờ từ lúc bắt đầu lượt; phần sau tính giờ ngay khi phần trước nộp, kể cả khi Learner đã rời trang. (2) Hết giờ phần nào thì phần đó tự nộp với các đáp án đã lưu. (3) Không quay lại phần đã nộp. (4) Đáp án và giải thích chỉ hiện sau khi nộp cả đề. **Cả hai chế độ:** mỗi người học có tối đa một lượt IN_PROGRESS cho một đề ở mỗi chế độ; số lượt không giới hạn. Learner bỏ được lượt đang làm: lượt chuyển ABANDONED, không chấm, không cộng XP, không tính cho bài giao |
| BR-27 | S17, S18, S42, S43, S44, S45 | Một điểm ngữ pháp có mã cố định, thuộc một cấp, có số thứ tự bài trong cấp, và có các phiên bản. Điểm ngữ pháp không dùng chủ đề của kanji và từ. Chỉ đăng được một phiên bản khi có cấu trúc, giải thích, ít nhất 1 ví dụ có furigana, ít nhất 2 bài tập, và trường Nguồn. Bài tập ngữ pháp thuộc riêng phiên bản đó: dùng hai dạng của BR-22, nhưng không nằm trong ngân hàng câu hỏi đề thi và không có trường phần. Phiên bản ở PUBLISHED, HIDDEN hoặc ARCHIVED không sửa được. Hậu kiểm theo BR-24. Phiên bản mới được đăng thì thay phiên bản đang dùng: phiên bản cũ (PUBLISHED hoặc HIDDEN) chuyển ARCHIVED, còn mức thuộc của người học giữ nguyên. Mỗi điểm có tối đa một phiên bản ở DRAFT; bản nháp xóa được. Lịch ôn theo BR-13 |
| BR-28 | S26, S29, S47, S49, S60, S61, S65, S66 | Chỉ Learner có tài khoản ACTIVE được nộp đơn giáo viên. Người đang có đơn PENDING, APPROVED hoặc SUSPENDED không nộp đơn mới; giáo viên bị tạm ngưng chỉ trở lại khi Admin khôi phục. Đơn bị từ chối thì được nộp lại; Admin thấy lý do từ chối lần trước. Khi giáo viên bị SUSPENDED: hồ sơ bị ẩn, mọi lớp chuyển ARCHIVED, học viên vẫn xem được kết quả cũ. Khi được khôi phục, lớp không tự mở lại |
| BR-29 | S27, S28, S29, S49, S61 | Hồ sơ giáo viên chỉ công khai các trường mà giáo viên chọn công khai. Hệ thống không thu phí và không xử lý tiền giữa giáo viên và học viên. Liên hệ đi qua kênh mà giáo viên khai |
| BR-30 | S30, S31, S34, S49, S59, S60, S61, S65, S66, S67 | Mỗi lớp có đúng một Teacher sở hữu. Mã tham gia gồm 6 ký tự; Teacher đổi mã được, và mã cũ hết hiệu lực. Lớp có tối đa 50 học viên (P-07). Teacher không tham gia lớp của chính mình. Lớp ARCHIVED không nhận thành viên mới và không nhận bài giao mới. Khi lớp chuyển ARCHIVED, mọi bài giao OPEN của lớp tự chuyển CLOSED |
| BR-31 | S26, S30, S31, S32, S33, S34, S35, S59, S61, S66, S67 | Quy tắc bài giao. (1) Bài giao phải có hạn nộp ở tương lai. (2) Học viên vào lớp khi bài đang OPEN vẫn nhận bài đó. (3) Nộp sau hạn vẫn được nhận, gắn cờ "Trễ"; bài CLOSED thì bài làm chưa nộp chuyển MISSED. (4) Tiêu chí hoàn thành theo loại bài: **đề JLPT** làm ở chế độ Thi thử; lượt tính điểm là lượt đầu tiên bắt đầu sau lúc giao và được nộp; **bộ kana hoặc kanji** hoàn thành khi mọi chữ trong bộ có lượt Nhớ viết, Thử thách hoặc Nghe rồi viết đạt sau lúc giao; **bộ ngữ pháp** hoàn thành khi mọi điểm trong bộ có lượt đạt (BR-35) sau lúc giao, không cần đến hạn ôn; điểm đang bị gỡ không tính (BR-24 ý 6). (5) Bộ chữ và bộ ngữ pháp tự chuyển SUBMITTED khi đạt tiêu chí. (6) Lượt làm hoặc lượt nộp sau khi bài giao đã CLOSED không tính cho bài giao. (7) Khi bài giao còn OPEN, Teacher sửa được hạn nộp, miễn là hạn mới ở tương lai. Bài giao CLOSED không mở lại được; muốn giao tiếp thì tạo bài giao mới |
| BR-32 | S34 | Sinh đề tự động. (1) Teacher chọn cấp và số câu mỗi phần, tối thiểu như đề rút gọn. (2) Hệ thống lấy ngẫu nhiên từ các câu hỏi và nhóm câu hỏi cùng cấp đang nằm trong ít nhất một đề PUBLISHED và không mang cờ "bị gỡ" (BR-24 ý 7). (3) Không đủ câu thì hệ thống báo phần thiếu và không tạo đề. (4) Đề sinh tự động không vào hàng chờ hậu kiểm, vì chỉ dùng câu đã đăng. (5) Đề chỉ thuộc bài giao đó: không hiện ở kho đề chung, không nhân bản được. (6) Cả lớp làm cùng một đề |
| BR-33 | S30, S31, S35, S59, S61, S66, S67 | Học viên rời lớp hoặc bị Teacher xóa khỏi lớp thì không còn thấy lớp. Học viên bị xóa không tự vào lại lớp đó bằng mã cho tới khi Teacher bỏ chặn. Teacher vẫn thấy kết quả cũ với nhãn "Đã rời lớp". Teacher chỉ thấy dữ liệu của học viên trong lớp mình, gồm bài làm và tổng quan tiến độ (streak, % thuộc cấp). Học viên được báo điều này trước khi vào lớp |
| BR-34 | S42, S43, S44, S45, S46, S48, S49, S50, S51, S61, S63 | Mọi thao tác duyệt, từ chối, tạm ngưng, khôi phục, vô hiệu hóa, mở khóa, đăng, đánh dấu đã kiểm, gỡ, lưu trữ nội dung đều ghi vào nhật ký: người làm, thời điểm, đối tượng, lý do. Nhật ký giữ 180 ngày. Không ai sửa hay xóa được nhật ký |
| BR-35 | S12, S13, S14, S15, S16, S17, S18, S19, S20, S21, S30, S31, S32 | Lượt đạt theo loại mục học. **Kana, kanji:** lượt Nhớ viết, Thử thách hoặc Nghe rồi viết đạt (BR-14), hoặc trả lời đúng một câu quiz hỏi trực tiếp về chữ đó (kana chọn romaji, nghe chọn kana, kanji chọn nghĩa). **Từ:** trả lời đúng một câu quiz từ (FR-405) hoặc một câu hỏi cách đọc của từ (FR-402), hoặc viết đạt cả từ. Câu hỏi cách đọc chỉ tính cho từ, không tính cho các kanji trong từ. **Điểm ngữ pháp:** làm đúng mọi bài tập của điểm đó trong một lượt học hoặc lượt ôn. Lượt Tô và lượt làm đề không tính là lượt đạt cho mục nào |

## 8. Truy vết và độ bao phủ

### 8.1. Use case → screen

| UC | Use case | Màn tham gia |
|---|---|---|
| UC-01 | Đăng ký Learner bằng email | S01, S03 |
| UC-02 | Đăng nhập bằng email và mật khẩu | S02 |
| UC-03 | Đăng ký hoặc đăng nhập bằng Google | S02, S03 |
| UC-04 | Đăng xuất | S25 |
| UC-05 | Đặt lại mật khẩu bằng OTP | S04, S64 |
| UC-06 | Đổi mật khẩu | S25 |
| UC-07 | Cập nhật hồ sơ và cài đặt học tập | S05, S25 |
| UC-08 | Yêu cầu xóa hoặc hủy yêu cầu xóa tài khoản | S25, S61 |
| UC-09 | Xuất dữ liệu học cá nhân ra JSON | S25 |
| UC-10 | Quản lý tài khoản người dùng | S48, S63 |
| UC-11 | Xem nhật ký thao tác | S51 |
| UC-12 | Gửi góp ý chung | S58 |
| UC-13 | Xử lý góp ý chung | S46 |
| UC-14 | Xem bảng kana và chi tiết chữ | S07, S09 |
| UC-15 | Tra cứu kanji và từ vựng | S01, S08 |
| UC-16 | Xem chi tiết kanji | S09 |
| UC-17 | Xem chi tiết từ vựng | S10 |
| UC-18 | Học kanji và từ theo cấp, chủ đề | S11 |
| UC-19 | Xem mẹo nhớ kanji | S09 |
| UC-20 | Xem hướng dẫn phát âm | S52 |
| UC-21 | Xem nguồn dữ liệu và giấy phép | S53 |
| UC-22 | Thử viết không lưu kết quả | S01, S12 |
| UC-23 | Luyện viết chế độ Tô | S12 |
| UC-24 | Luyện viết chế độ Nhớ viết | S12 |
| UC-25 | Luyện viết chế độ Thử thách | S12 |
| UC-26 | Luyện viết từ vựng | S12 |
| UC-27 | Luyện Nghe rồi viết | S12 |
| UC-28 | Làm quiz kana | S14, S15, S16 |
| UC-29 | Làm quiz kanji và cách đọc từ | S14, S15, S16 |
| UC-30 | Ôn các mục đến hạn hôm nay | S13 |
| UC-31 | Xem mức thuộc và tỷ lệ thuộc | S07, S11, S13, S24 |
| UC-32 | Làm quiz từ vựng | S14, S15, S16 |
| UC-33 | Học và ôn ngữ pháp | S17, S18 |
| UC-34 | Làm bài nghe phân biệt âm dễ nhầm | S52 |
| UC-35 | Chơi trò chơi ôn kana | S55 |
| UC-36 | Làm đề chế độ Luyện | S19, S20, S21 |
| UC-37 | Làm đề chế độ Thi thử | S19, S20, S21 |
| UC-38 | Tiếp tục lượt làm đề dang dở | S20, S21 |
| UC-39 | Bỏ lượt làm đề dang dở | S20, S21, S61 |
| UC-40 | Xem kết quả, đáp án và giải thích | S22, S23 |
| UC-41 | Xem lịch sử làm đề và điểm cao nhất | S23 |
| UC-42 | Nhập dữ liệu kanji, từ từ CSV/JSON | S37, S62 |
| UC-43 | Sửa dữ liệu từ điển, xác nhận nghĩa và xem lịch sử | S37, S38 |
| UC-44 | Soạn mẹo nhớ kanji | S37, S38 |
| UC-45 | Quản lý chủ đề và gán nội dung | S39 |
| UC-46 | Soạn điểm ngữ pháp và bài tập | S44, S45 |
| UC-47 | Quản lý phiên bản ngữ pháp | S44, S45, S61 |
| UC-48 | Soạn câu hỏi | S40, S41 |
| UC-49 | Soạn nhóm câu hỏi dùng chung nội dung | S40, S41 |
| UC-50 | Tạo đề thi JLPT | S42, S43, S61 |
| UC-51 | Đăng đề hoặc phiên bản ngữ pháp | S42, S43, S44, S45 |
| UC-52 | Nhân bản đề, câu hỏi hoặc nhóm câu hỏi | S40, S41, S42, S43 |
| UC-53 | Lưu trữ đề hoặc điểm ngữ pháp | S42, S43, S44, S61 |
| UC-54 | Hậu kiểm, gỡ và khôi phục nội dung | S50, S61 |
| UC-55 | Báo lỗi nội dung | S57 |
| UC-56 | Xử lý báo lỗi kanji, từ vựng | S46 |
| UC-57 | Xử lý báo lỗi câu hỏi, đề, ngữ pháp | S46 |
| UC-58 | Quản lý tài nguyên tham khảo | S54 |
| UC-59 | Nộp, theo dõi và rút đơn giáo viên | S29, S61 |
| UC-60 | Duyệt hoặc từ chối đơn giáo viên | S49 |
| UC-61 | Tạm ngưng hoặc khôi phục giáo viên | S49, S61 |
| UC-62 | Tìm giáo viên và mở kênh liên hệ | S01, S27, S28 |
| UC-63 | Quản lý lớp học và mã tham gia | S60, S61, S65, S66 |
| UC-64 | Tham gia lớp bằng mã | S30, S31, S59 |
| UC-65 | Rời lớp học | S30, S31, S61 |
| UC-66 | Xóa học viên hoặc bỏ chặn | S61, S66 |
| UC-67 | Giao bài cho lớp | S34, S61, S66, S67 |
| UC-68 | Đóng bài giao | S61, S67 |
| UC-69 | Sinh đề JLPT tự động cho bài giao | S34 |
| UC-70 | Xem, làm và nộp bài được giao | S30, S31, S32 |
| UC-71 | Theo dõi bài làm và nhận xét học viên | S35, S66, S67 |
| UC-72 | Xuất kết quả lớp ra CSV | S35, S67 |
| UC-73 | Tổ chức trò chơi đấu nhóm | S56 |
| UC-74 | Xem dashboard Learner và streak | S06, S24 |
| UC-75 | Xem XP và cấp người học | S06, S24 |
| UC-76 | Xem huy hiệu đạt được | S24 |
| UC-77 | Xem thống kê hoạt động | S24 |
| UC-78 | Xem dashboard Teacher | S33 |
| UC-79 | Xem dashboard Content Manager | S36 |
| UC-80 | Xem dashboard Admin | S47 |
| UC-81 | Xem và đánh dấu đã đọc thông báo | S26 |

### 8.2. Yêu cầu chức năng → screen / hành vi tự động

| FR | Ưu tiên nguồn | Screen / vị trí thể hiện |
|---|---|---|
| FR-101 | Must | S03 |
| FR-102 | Must | S02 |
| FR-103 | Should | S02, S03 |
| FR-104 | Must | S25 |
| FR-105 | Must | S04, S64 |
| FR-106 | Must | S25 |
| FR-107 | Must | S05, S25 |
| FR-108 | Should | S25, S61 |
| FR-109 | Could | S25 |
| FR-110 | Must | S48, S63 |
| FR-111 | Should | S51 |
| FR-112 | Could | S46, S58 |
| FR-201 | Must | S07, S09 |
| FR-202 | Must | S08 |
| FR-203 | Must | S09 |
| FR-204 | Must | S10 |
| FR-205 | Must | S11 |
| FR-206 | Must | S37, S62 |
| FR-207 | Must | S37, S38 |
| FR-208 | Must | S46, S57 |
| FR-209 | Could | S09, S37, S38 |
| FR-210 | Must | S39 |
| FR-301 | Must | S12 |
| FR-302 | Must | S12 |
| FR-303 | Should | S12 |
| FR-304 | Should | S12 |
| FR-305 | Must | S12 |
| FR-306 | Must | S12 |
| FR-307 | Could | S12 |
| FR-401 | Must | S14, S15, S16 |
| FR-402 | Must | S14, S15, S16 |
| FR-403 | Must | S13 |
| FR-404 | Must | S07, S11, S13, S24 |
| FR-405 | Must | S14, S15, S16 |
| FR-501 | Must | S44, S45; v1.3: Content Manager soạn điểm ngữ pháp: cấp, số thứ tự bài trong cấp, cấu trúc, giải thích, ví dụ có furigana, nguồn; xóa phiên bản nháp |
| FR-502 | Must | S44, S45 |
| FR-503 | Must | S17, S18 |
| FR-505 | Must | S44, S45 |
| FR-601 | Must | S40, S41 |
| FR-602 | Must | S40, S41 |
| FR-603 | Must | S42, S43; v1.3: Content Manager tạo đề: cấp, loại (đầy đủ hoặc rút gọn), thời gian từng phần, chọn câu và nhóm câu cho từng phần; xóa đề nháp |
| FR-604 | Must | S42, S43, S44, S45 |
| FR-605 | Must | S40, S41, S42, S43 |
| FR-606 | Should | S42, S43, S44, S61 |
| FR-607 | Must | S19, S20, S21, S61 |
| FR-608 | Must | S19, S20, S21, S22, S23 |
| FR-609 | Should | S23 |
| FR-610 | Must | S50; v1.3: Admin xem hàng chờ hậu kiểm (lọc chưa hậu kiểm, nguồn AI hỗ trợ), kiểm theo danh sách ở BF-04, đánh dấu đã kiểm, gỡ kèm lý do (cả câu hỏi và nhóm câu hỏi riêng lẻ), khôi phục nội dung gỡ nhầm |
| FR-701 | Must | S29, S61 |
| FR-702 | Must | S49, S61 |
| FR-703 | Should | S27, S28 |
| FR-704 | Must | S60, S61, S65, S66 |
| FR-705 | Must | S30, S31, S59, S61, S66 |
| FR-706 | Must | S34, S61, S66, S67; v1.3: Teacher giao bài cho lớp kèm hạn nộp: bộ kana, bộ kanji, đề JLPT trong kho hoặc bộ ngữ pháp; sửa hạn nộp khi bài còn OPEN; Teacher đóng bài giao |
| FR-707 | Should | S34 |
| FR-708 | Must | S30, S31, S32 |
| FR-709 | Must | S35, S66, S67 |
| FR-710 | Could | Không có màn riêng: tác vụ email sau S34 tạo bài và trước hạn 24 giờ; nội dung dẫn về S32. Lỗi ghi log, không hủy bài. S26 là thông báo trong ứng dụng theo FR-809, không phải hộp email. |
| FR-711 | Could | S56 |
| FR-801 | Must | S06, S24 |
| FR-802 | Should | S06, S24 |
| FR-803 | Could | S24 |
| FR-804 | Should | S24 |
| FR-805 | Must | S06, S24 |
| FR-806 | Should | S33 |
| FR-807 | Should | S36 |
| FR-808 | Must | S47 |
| FR-809 | Must | S26 |
| FR-901 | Should | S52 |
| FR-902 | Could | S52 |
| FR-903 | Could | S54 |
| FR-904 | Could | S55 |
| FR-905 | Must | S53 |

## 9. Yêu cầu UI xuyên suốt và các trạng thái cần thiết kế

| Chủ đề | Yêu cầu cho screen list / flow |
|---|---|
| Phân quyền | Kiểm theo role và bản ghi ở mọi đích: Learner dữ liệu mình, Teacher lớp mình. Trang mất quyền không lộ nội dung. NFR-02. |
| Thời gian | Hiển thị ngày/giờ Việt Nam UTC+7, lưu UTC; countdown thi theo nguồn thời gian hệ thống; refresh không reset. NFR-06, BR-26. |
| Responsive | Thiết kế từ 360 px, desktop/tablet/mobile; bảng rộng cuộn hoặc đổi trình bày nhưng giữ trạng thái/CTA. NFR-05. |
| Viết | Chuột, ngón tay và bút; tránh scroll cướp thao tác trong vùng viết; giữ nội dung dễ đọc và font Nhật đúng glyph. NFR-05. |
| Audio | File nghe có sẵn, hoạt động các trình duyệt hỗ trợ, không phụ thuộc giọng cài máy; không gọi TTS trực tiếp khi thi. NFR-05 và giả định nguồn. |
| Upload | Ảnh JPG/PNG ≤2 MB, kiểm nội dung; audio câu hỏi MP3 ≤5 MB; lỗi cạnh input và không báo lưu thành công. NFR-08. |
| Tính toàn vẹn | Double click/retry không nhân đôi lượt, nộp, thành viên hoặc XP; hiển thị đang lưu/đã lưu khi có xác nhận, thất bại giữ lựa chọn để xử lý phù hợp. NFR-03. |
| Hiệu năng | Tra cứu/chi tiết p95 <1 giây; dữ liệu nét <300 ms theo điều kiện test requirement. Loading không thay cho hoàn tất thao tác. NFR-01. |
| Lỗi | Thông điệp người dùng rõ; request_id hỗ trợ tra lỗi khi phù hợp, không đưa chi tiết hạ tầng vào luồng bình thường. NFR-07. |
| Nguồn và bản quyền | S53 có nguồn/giấy phép và tuyên bố JLPT; editor có trường nguồn; không đưa đề thật/giáo trình không được phép. NFR-09. |
| Vận hành | NFR-04 không phát sinh màn quản lý cloud/backup trong scope này; không thêm màn cho tác vụ hạ tầng. |

### 9.1. Trạng thái nghiệp vụ không được nhầm thành trang mới

| Đối tượng | Trạng thái/cờ cần nhìn thấy ở UI |
|---|---|
| Tài khoản | ACTIVE/INACTIVE/PENDING_DELETION/DELETED; khóa tạm và email xác minh là thuộc tính. |
| Đơn Teacher | PENDING/APPROVED/REJECTED/WITHDRAWN/SUSPENDED; lý do từ chối/tạm ngưng đúng quyền. |
| Nội dung | DRAFT/PUBLISHED/HIDDEN/ARCHIVED; nhãn chưa hậu kiểm/đã kiểm riêng. |
| Lượt đề | IN_PROGRESS/SUBMITTED/ABANDONED; phần hiện tại và phần khóa trong S21. |
| Lớp / bài giao | ACTIVE/ARCHIVED và OPEN/CLOSED; hết hạn không tự là CLOSED. |
| Bài làm | NOT_STARTED/IN_PROGRESS/SUBMITTED/MISSED; Trễ là cờ khi nộp sau hạn. |
| Báo lỗi/góp ý | OPEN/RESOLVED/DISMISSED; ghi chú khi xử lý. |

## 10. Điểm còn mở và quyết định thiết kế cần xác nhận khi triển khai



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



Phiên sau đăng ký S03→S05 nếu có phiên, nếu chưa có phiên phải S02 trước. Quyền đọc L/T ở S54 vẫn là đề xuất cần xác nhận. Route/fields chưa phải hợp đồng API đã chốt. Xem ui_ux_readiness_review.md để rà đầy đủ trước gen.

## 11. Checklist kiểm tra tài liệu

- 67 ID screen duy nhất, S01–S67; S53 được bổ sung cho FR-905. Có phân biệt Page và Modal/Dialog, các state không tính thêm screen.
- 81/81 UC có ít nhất một nơi thực hiện/điểm vào; 73/73 FR có ánh xạ màn hoặc hành vi tự động, gồm FR-710 không cần màn riêng.
- 35/35 BR có ánh xạ ảnh hưởng UI tại mục 7; 9 NFR được xét tại mục 9, không tự tạo màn hạ tầng.
- Không có duyệt trước khi đăng, Teacher tự soạn câu hỏi, chat, thanh toán, lưu tiến độ Guest hoặc tính Tô/làm đề là lượt đạt cho mục học.
- Must không bị chặn bởi S23/S33/S36/S51 hoặc các phần Should/Could chưa làm; điều hướng thay thế được ghi rõ.
- Tách bàn giao vai trò khỏi chuyển màn trong một phiên; thông báo không tự cấp quyền xem dữ liệu đích.

| Phiên bản | Ngày | Nội dung |
|---|---|---|
| 1.0 | 09/12/2026 | Lập screen list và screen flow theo requirement v1.2, UC spec v1.0; đối chiếu mã prototype; bổ sung truy vết UC/FR/BR và điểm chưa rõ. |

| 1.1 | 09/12/2026 | Đồng bộ requirement v1.3:BF theo D-10, ngữ pháp tách chủ đề/ngân hàng, cờ câu/nhóm, xóa DRAFT, sửa hạn và ngoại lệ bài giao. |
