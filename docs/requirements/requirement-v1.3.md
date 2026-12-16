# Đặc tả requirement — Ứng dụng học tiếng Nhật JLPT N5–N4 (SWP391-G6)

Phiên bản 1.3, ngày 08/12/2026. Bản 1.0 được đóng băng ngày 06/12/2026; bản 1.1 đổi kiểm duyệt trước sang hậu kiểm (D-09); bản 1.2 thêm sơ đồ cho các luồng và vòng đời; bản 1.3 chia lại 5 luồng theo mảng nội dung, mỗi thành viên một luồng (D-10), và bịt các chỗ hở trước khi thiết kế CSDL (D-11). Đây là bản chuẩn cho thiết kế CSDL, OpenAPI và kế hoạch test.

**Quy tắc thay đổi sau v1.0:** mọi thay đổi phải được nhóm đồng ý, tăng số phiên bản (v1.1, v1.2…) và ghi vào mục 11, kèm các BR, FR và bảng CSDL bị ảnh hưởng. Không sửa thẳng vào bản đã đóng băng.

**Mục mở đã biết (không chặn bước tiếp theo):**
- Phụ lục A: số câu từng phần của đề đầy đủ N5, N4 chưa điền, thời gian chưa đối chiếu jlpt.jp. Chỉ chặn việc soạn đề đầy đủ; đề rút gọn làm được ngay.
- Spike chấm nét ở tuần 1 (mục 10.3). Nếu không đạt, BR-14, FR-302 và FR-305 sẽ đổi sang cách chấm dự phòng qua một bản v1.x.

Tài liệu này thay thế đề tài LMS và bản nháp học chữ Hán. Đề tài do giảng viên đề xuất: một ứng dụng web giúp người Việt học tiếng Nhật tới trình độ JLPT N4. Nhóm tham khảo cách tổ chức tính năng của hanzicozy.today (một ứng dụng học chữ Hán), nhưng tự thiết kế giao diện, tên gọi và dữ liệu. Nhóm không sao chép thương hiệu, hình ảnh, văn bản hay mã nguồn của trang đó.

Tài liệu gồm 5 luồng nghiệp vụ (mỗi thành viên phụ trách một luồng, xem bảng ở mục 5), 35 quy tắc, 73 yêu cầu chức năng và 9 yêu cầu phi chức năng. Mục 10 ghi các quyết định đã chốt.

## 1. Giới thiệu

### 1.1 Bối cảnh

Người Việt mới học tiếng Nhật thường gặp ba khó khăn:

- Phải nhớ hai bảng chữ kana và hàng trăm kanji, mỗi kanji có nhiều cách đọc.
- Học trước quên sau vì không có lịch ôn.
- Thiếu đề thi thử JLPT sát cấp độ.

Giáo viên dạy kèm hoặc dạy lớp nhỏ cũng thiếu công cụ giao bài và theo dõi học viên.

Ứng dụng giải quyết bằng ba thứ:

- Luyện viết kana và kanji theo từng nét, có chấm tự động.
- Ôn tập theo lịch lặp lại ngắt quãng.
- Ngân hàng đề JLPT N5–N4, kèm lớp học để giáo viên giao bài.

Âm Hán-Việt của kanji được hiển thị để người Việt đoán nghĩa nhanh hơn. Ứng dụng miễn phí và không có thanh toán ở phase 1.

### 1.2 Mục tiêu

| Mục tiêu | Cách kiểm khi demo |
| --- | --- |
| G1. Người mới bắt đầu đọc và viết được bảng hiragana | Học viên mới viết đúng あ, い, う ở chế độ Nhớ viết sau khi Tô 2 lần |
| G2. Người học biết hôm nay cần ôn gì | Hàng đợi ôn hiện đúng các mục đến hạn theo BR-13 |
| G3. Người học tự đo trình độ N5 hoặc N4 | Làm một đề thi thử có giờ, nhận điểm theo phần và kết quả đỗ/trượt theo BR-25 |
| G4. Giáo viên giao bài và xem kết quả cả lớp ở một chỗ | Giáo viên tạo lớp, giao đề, xem trạng thái nộp và bảng điểm, xuất CSV |
| G5. Nội dung sai được phát hiện và gỡ nhanh | Mọi đề và điểm ngữ pháp mới đăng đều vào hàng chờ hậu kiểm; Admin gỡ được nội dung sai; người học báo lỗi được mọi loại nội dung |

### 1.3 Quy ước

- **Mã:** BF = luồng nghiệp vụ, BR = quy tắc nghiệp vụ, FR = yêu cầu chức năng, NFR = yêu cầu phi chức năng, D = quyết định, P = đề xuất đã được nhóm chốt.
- **Ưu tiên MoSCoW:**
  - Must là điều kiện nghiệm thu.
  - Should làm sau khi xong Must.
  - Could làm nếu còn thời gian.
- **Ngôn ngữ:** Mã trạng thái và mã ID viết tiếng Anh; nội dung viết tiếng Việt; ví dụ tiếng Nhật giữ nguyên chữ Nhật.

## 2. Phạm vi

### 2.1 Trong phạm vi phase 1

- Tài khoản, 4 role nghiệp vụ, và khách được xem thử.
- Bảng kana: hiragana và katakana, gồm âm cơ bản, âm có dấu, âm ghép.
- Kanji và từ vựng JLPT N5–N4; tra cứu.
- Luyện viết theo nét cho kana và kanji: Tô, Nhớ viết, Thử thách.
- Ôn tập theo hộp Leitner cho kana, kanji, từ vựng và ngữ pháp; quiz nhận diện.
- Ngữ pháp N5–N4.
- Ngân hàng câu hỏi (gồm cả nhóm câu hỏi dùng chung đoạn văn hoặc audio), đề thi thử đầy đủ và rút gọn; luồng soạn, đăng và hậu kiểm nội dung.
- Giáo viên: đăng ký, được duyệt, bảng giáo viên công khai, lớp học, giao bài, theo dõi bài làm.
- Thông báo trong ứng dụng; nhật ký thao tác quản trị.
- Streak, XP, thống kê, dashboard theo role.
- Hướng dẫn phát âm kèm audio.

### 2.2 Mức độ theo cấp (D-04)

| Cấp | Dữ liệu kana, kanji, từ | Ngữ pháp | Đề thi thử | Ưu tiên |
| --- | --- | --- | --- | --- |
| Nhập môn (kana) | Đủ 2 bảng | — | — | Must |
| N5 | Đủ | Đủ theo danh sách nhóm chọn | Ít nhất 2 đề, được dùng đề rút gọn | Must |
| N4 | Đủ | Các điểm cơ bản | Ít nhất 1 đề, được dùng đề rút gọn | Should |

Hệ thống xử lý theo cấp nên không có code riêng cho N4. Nếu trễ tiến độ, nhóm cắt phần ngữ pháp và đề N4 trước.

### 2.3 Ngoài phạm vi phase 1

- Thanh toán dưới mọi hình thức.
- Chế độ khách có lưu tiến độ.
- JLPT N3 trở lên.
- Ứng dụng di động gốc. Web vẫn chạy được trên điện thoại và máy tính bảng.
- Câu hỏi tự luận; chấm phát âm bằng nhận dạng giọng nói.
- Giáo viên tự soạn câu hỏi riêng. Giáo viên chỉ dùng câu hỏi đã đăng trong ngân hàng.
- Học qua video phụ đề; tải video từ mạng xã hội.
- Mạng xã hội, bình luận, chat giữa người học và giáo viên.

## 3. Thuật ngữ

| Thuật ngữ | Nghĩa trong tài liệu này |
| --- | --- |
| Kana | Hai bảng chữ biểu âm: hiragana (あ) và katakana (ア) |
| Kanji | Chữ Hán dùng trong tiếng Nhật |
| Âm on, âm kun | Cách đọc kanji theo gốc Hán (on) và theo thuần Nhật (kun) |
| Furigana | Kana nhỏ ghi cách đọc phía trên kanji |
| Âm Hán-Việt | Cách đọc kanji theo âm Hán-Việt, ví dụ 学 = Học |
| JLPT | Kỳ thi năng lực tiếng Nhật, 5 cấp từ N5 (dễ nhất) tới N1 |
| Mục học | Đối tượng mà người học có tiến độ riêng. Gồm bốn loại: kana (46 chữ cơ bản và 25 chữ có dấu ゛゜ ở mỗi bảng; âm ghép như きゃ không phải mục học riêng); kanji; từ; điểm ngữ pháp |
| Mức thuộc | Số từ 0 đến 5 gắn với một người học và một mục học. 0 = chưa học; mức ≥ 4 = đã thuộc |
| Hạn ôn | Ngày mục học cần ôn lại theo mức thuộc |
| Lượt luyện | Một hoạt động có kết quả: một lượt viết (kể cả Tô), một câu quiz, một lượt ôn ngữ pháp, hoặc một lượt nộp đề |
| Lượt đạt | Lượt luyện được tính là đạt cho một mục học, theo BR-35 |
| Chủ đề | Nhóm kanji và từ trong một cấp, ví dụ Số đếm, Thời gian, Gia đình. Mỗi chủ đề là một chặng học. Điểm ngữ pháp không thuộc chủ đề; điểm ngữ pháp có số thứ tự bài trong cấp |
| Nhóm câu hỏi | Một đoạn văn, audio hoặc hình dùng chung cho 1 câu hỏi trở lên |
| Đề | Bài thi thử gồm 3 phần theo cấu trúc JLPT, thuộc một cấp. Có hai loại: đầy đủ và rút gọn (ít câu hơn) |
| Phiên bản ngữ pháp | Nội dung của một điểm ngữ pháp tại một lần đăng. Một điểm ngữ pháp có mã cố định và nhiều phiên bản |
| Bài giao | Việc giáo viên giao cho một lớp, có hạn nộp |
| Bài làm | Trạng thái làm một bài giao của một học viên |

## 4. Actor và hệ thống ngoài

| Actor | Ai | Làm được gì (tóm tắt) |
| --- | --- | --- |
| Guest | Người chưa đăng nhập | Xem trang giới thiệu, tra cứu, xem chi tiết kana và kanji, thử viết, xem bảng giáo viên; không lưu gì |
| Learner | Người tự đăng ký | Học, ôn, làm đề, tham gia lớp, nộp đơn làm giáo viên, báo lỗi, góp ý |
| Teacher | Learner có đơn được Admin duyệt | Mọi quyền Learner, cộng thêm: hồ sơ trên bảng giáo viên, tạo lớp, giao bài, xem bài làm |
| Content Manager | Tài khoản riêng do Admin tạo | Nhập và sửa dữ liệu kanji, từ, chủ đề; soạn và đăng câu hỏi, đề, ngữ pháp; xử lý báo lỗi kanji, từ và góp ý |
| Admin | Tài khoản riêng do Admin tạo | Quản lý tài khoản; duyệt và tạm ngưng giáo viên; hậu kiểm đề và ngữ pháp, xử lý báo lỗi nội dung; xem nhật ký thao tác và số liệu hệ thống |

| Hệ thống ngoài | Dùng để |
| --- | --- |
| Google OAuth | Đăng nhập bằng Google |
| Dịch vụ email | Gửi OTP và thông báo |
| KanjiVG | Dữ liệu nét viết của kana và kanji, dùng cho hoạt ảnh và chấm nét |
| JMdict, KANJIDIC2, danh sách từ JLPT của cộng đồng | Nạp cách đọc, nghĩa tiếng Anh, số nét, bộ thủ, cấp JLPT. KANJIDIC2 có sẵn âm Hán-Việt |
| JmdictFurigana | Furigana cho từ |
| Tatoeba | Câu ví dụ, kèm ghi nguồn |
| Dịch vụ text-to-speech tiếng Nhật | Sinh sẵn file audio cho kana, từ, câu hỏi nghe. Web Speech API của trình duyệt chỉ dùng cho nút nghe thử ở trang tra cứu |

## 5. Luồng nghiệp vụ

Hệ thống có 5 luồng nghiệp vụ, chia theo mảng nội dung (D-10). Mỗi luồng do một thành viên phụ trách và đi trọn một vòng: có người tạo ra dữ liệu, có người dùng dữ liệu đó, và kết thúc ở một kết quả kiểm được. Sơ đồ dưới cho thấy luồng nào cấp gì cho luồng nào; mỗi luồng có sơ đồ chi tiết ở mục con của nó.

```mermaid
flowchart LR
  BF01["BF-01<br/>Tài khoản và quản trị"]
  BF02["BF-02<br/>Kana, luyện viết và ôn tập"]
  BF03["BF-03<br/>Kanji, từ vựng và báo lỗi"]
  BF04["BF-04<br/>Ngữ pháp và đề JLPT"]
  BF05["BF-05<br/>Giáo viên và lớp học"]
  BF01 -- "tài khoản Learner,<br/>thông báo, nhật ký" --> BF02
  BF01 -- "Admin duyệt đơn:<br/>quyền Teacher" --> BF05
  BF03 -- "kanji, từ, chủ đề" --> BF02
  BF04 -- "phiên bản ngữ pháp đã đăng" --> BF02
  BF02 -- "bộ chấm nét" --> BF03
  BF03 -- "báo lỗi đề, câu hỏi, ngữ pháp:<br/>gỡ nội dung" --> BF04
  BF04 -- "đề đã đăng" --> BF05
  BF02 -- "lượt viết, lượt đạt" --> BF05
```

BF-01 cấp tài khoản, thông báo và nhật ký cho cả 5 luồng; sơ đồ chỉ vẽ hai mũi tên chính của BF-01 để dễ đọc.

| Luồng | Người phụ trách | Actor | Bắt đầu → kết thúc | FR (Must / tổng) | Transaction (Must / tổng) |
| --- | --- | --- | --- | --- | --- |
| BF-01 Tài khoản và quản trị | Thành viên 1 | Guest, Learner, Admin | Guest đăng ký → đăng nhập, dùng hệ thống → Admin quản lý tài khoản, duyệt đơn giáo viên → người dùng xóa tài khoản | FR-101 đến FR-112, FR-702 (phần duyệt và từ chối đơn), FR-808, FR-809 (10 / 15) | 21 / 29 |
| BF-02 Kana, luyện viết và ôn tập | Thành viên 2 | Learner | Mở bảng kana → tô, viết → quiz kana, kanji, từ → học và làm bài tập ngữ pháp → ôn theo lịch → thuộc cả bảng, nhận huy hiệu | FR-201, FR-301 đến FR-303, FR-305 đến FR-307, FR-401 đến FR-405, FR-503, FR-801 đến FR-805, FR-901, FR-902, FR-904 (13 / 21) | 18 / 29 |
| BF-03 Kanji, từ vựng và báo lỗi | Thành viên 3 | Content Manager, Admin, Guest, Learner | Content Manager nạp dữ liệu, chia chủ đề → Guest, Learner tra cứu, học theo chủ đề → báo lỗi mọi loại nội dung → Content Manager hoặc Admin xử lý | FR-202 đến FR-210, FR-304, FR-807, FR-903, FR-905 (9 / 13) | 25 / 31 |
| BF-04 Ngữ pháp và đề JLPT | Thành viên 4 | Content Manager, Admin, Learner | Content Manager soạn và đăng → Admin hậu kiểm, gỡ, khôi phục → Learner làm đề, xem điểm → sửa và đăng lại | FR-501, FR-502, FR-505, FR-601 đến FR-610 (11 / 13) | 30 / 32 |
| BF-05 Giáo viên và lớp học | Thành viên 5 | Learner, Admin, Teacher | Learner nộp đơn → có quyền Teacher → tạo lớp, giao bài → học viên làm bài → Teacher xem kết quả, xuất CSV | FR-701, FR-702 (phần tạm ngưng và khôi phục giáo viên), FR-703 đến FR-711, FR-806 (6 / 11) | 26 / 31 |

Tổng: 73 FR (49 Must); khoảng 152 transaction (120 Must). Mỗi FR thuộc đúng một luồng, trừ FR-702 được tách làm hai phần như ghi trong bảng. Transaction đếm theo quy ước của nhóm: một lần đọc dữ liệu (kể cả lọc, tìm) tính 1, danh sách và chi tiết tính 2, mỗi thao tác ghi tính 1. Đây là số ước lượng, có thể lệch vài transaction tùy cách gộp màn.

**Thành phần dùng chung.** Mỗi thành phần có một chủ sở hữu viết và giữ API; các luồng khác gọi vào, không tự làm lại.

| Thành phần | Chủ sở hữu | Luồng dùng |
| --- | --- | --- |
| Đăng nhập, phân quyền, thông báo trong ứng dụng (FR-809), nhật ký thao tác (BR-34) | BF-01 | Cả 5 luồng |
| Bộ chấm nét (BR-14); viết kana và kanji | BF-02 | BF-03 (viết cả từ), BF-05 (bài giao bộ chữ) |
| Mức thuộc, hạn ôn Leitner, hàng đợi ôn, quiz, XP, streak (BR-12, BR-13, BR-15, BR-16, BR-17, BR-35) | BF-02 | BF-03 cấp kanji và từ, BF-04 cấp phiên bản ngữ pháp để BF-02 luyện; BF-05 đọc để chấm bài giao |
| Báo lỗi nội dung (FR-208, BR-21). Góp ý chung (FR-112) thuộc BF-01 | BF-03 | BF-04 cấp API gỡ và khôi phục nội dung cho Admin dùng khi xử lý báo lỗi |
| Gỡ, khôi phục, hậu kiểm nội dung (BR-24) | BF-04 | BF-03 gọi khi xử lý báo lỗi đề, câu hỏi, ngữ pháp |

### BF-01 Tài khoản và quản trị

1. Guest đăng ký bằng email và mật khẩu, hoặc bằng Google. Tài khoản mới là Learner.
   - Đăng ký bằng email gửi mã OTP 6 số (hiệu lực 10 phút) để xác minh email (`email_verified = true`) trước khi đăng nhập (khi hệ thống bật cấu hình SMTP; cập nhật D-06).
   - Đăng ký bằng Google mặc định có cờ "đã xác minh" (`BR-08`). Đặt lại mật khẩu bằng OTP thành công cũng đồng thời xác minh email.
2. Lần đầu vào, Learner chọn cấp đang học (Nhập môn, N5 hoặc N4), đặt mục tiêu ngày và chọn bật hay tắt furigana. Sau đó sửa được ở hồ sơ và cài đặt (FR-107).
3. Người dùng đăng nhập bằng email và mật khẩu (hoặc Google).
   - Sai mật khẩu 5 lần liên tiếp thì bị khóa tạm 15 phút (BR-04). Thông báo lỗi không cho biết email có tồn tại hay không (BR-05).
   - Tài khoản INACTIVE hoặc DELETED bị từ chối. Tài khoản PENDING_DELETION được hỏi có hủy yêu cầu xóa không (BR-03).
   - Tài khoản do Admin tạo phải đổi mật khẩu ở lần đăng nhập đầu (BR-02).
   - Hệ thống đưa người dùng tới dashboard theo role. Teacher vào dashboard Teacher và chuyển được sang phần học như Learner.
4. Quên mật khẩu thì đặt lại bằng OTP gửi qua email (BR-07).
5. Admin tạo tài khoản Content Manager và Admin; xem, lọc, tìm tài khoản; vô hiệu hóa, kích hoạt lại, mở khóa tạm. Mọi thao tác này ghi vào nhật ký (BR-34). Admin xem nhật ký và dashboard Admin.
6. Admin xem danh sách và chi tiết đơn giáo viên, duyệt hoặc từ chối kèm lý do (BR-28). Đơn được duyệt thì người nộp có thêm quyền Teacher và tiếp tục ở BF-05. Người dùng đã đăng nhập gửi góp ý chung; Content Manager xử lý (FR-112).
7. Các luồng khác phát sự kiện (đơn được duyệt, nội dung bị gỡ, bài giao mới…); BF-01 lưu thành thông báo trong ứng dụng, người dùng xem và đánh dấu đã đọc (FR-809).
8. Người dùng yêu cầu xóa tài khoản. Tài khoản bị xóa hẳn sau 30 ngày, trừ khi người dùng đăng nhập lại và hủy yêu cầu. Trước khi xóa, người dùng có thể xuất dữ liệu học.

**Sơ đồ BF-01a. Đăng ký và đăng nhập Google**

```mermaid
flowchart TD
  subgraph GU["Guest"]
    R1["Đăng ký bằng email và mật khẩu"]
    R2["Tiếp tục với Google"]
  end
  subgraph SYS["Hệ thống"]
    C1{"Email đã được dùng?<br/>(BR-01)"}
    E1["Báo email đã được dùng"]
    N1["Tạo Learner<br/>cờ email chưa xác minh (D-06)"]
    G1{"Email Google thuộc<br/>tài khoản nào? (BR-08)"}
    G2["Tạo Learner<br/>email đã xác minh"]
    G3["Liên kết vào tài khoản"]
    G4["Liên kết, đánh dấu đã xác minh,<br/>xóa mật khẩu cũ"]
    G5["Từ chối: Content Manager và Admin<br/>chỉ đăng nhập bằng mật khẩu"]
  end
  subgraph LE["Learner"]
    O1["Chọn cấp đang học, mục tiêu ngày,<br/>bật hoặc tắt furigana"]
    D1["Dashboard Learner"]
  end
  R1 --> C1
  C1 -- "Đã dùng" --> E1
  C1 -- "Chưa dùng" --> N1 --> O1 --> D1
  R2 --> G1
  G1 -- "Chưa có tài khoản" --> G2 --> O1
  G1 -- "Learner đã xác minh" --> G3 --> D1
  G1 -- "Learner chưa xác minh" --> G4 --> D1
  G1 -- "Content Manager hoặc Admin" --> G5
```

**Sơ đồ BF-01b. Đăng nhập bằng email và mật khẩu**

```mermaid
flowchart TD
  I1["Người dùng nhập email và mật khẩu"] --> K{"Đang bị khóa tạm?<br/>(BR-04)"}
  K -- "Có" --> X["Từ chối, báo thử lại sau"]
  K -- "Không" --> P{"Mật khẩu đúng?"}
  P -- "Sai" --> C["Đếm lần sai; đủ 5 lần liên tiếp<br/>thì khóa 15 phút"]
  C --> E["Báo email hoặc mật khẩu sai<br/>không lộ email có tồn tại (BR-05)"]
  P -- "Đúng" --> ST{"Trạng thái tài khoản<br/>(BR-03)"}
  ST -- "INACTIVE hoặc DELETED" --> X2["Từ chối đăng nhập"]
  ST -- "PENDING_DELETION" --> PD{"Hủy yêu cầu xóa?"}
  PD -- "Không" --> O["Đăng xuất"]
  PD -- "Có: về ACTIVE" --> FC
  ST -- "ACTIVE" --> FC{"Tài khoản do Admin tạo,<br/>đăng nhập lần đầu?"}
  FC -- "Có" --> CH["Bắt buộc đổi mật khẩu<br/>(BR-02, BR-06)"] --> DB
  FC -- "Không" --> DB["Dashboard theo role<br/>Teacher: dashboard Teacher"]
```

**Sơ đồ BF-01c. Quên mật khẩu, quản trị tài khoản, duyệt đơn giáo viên, xóa tài khoản**

```mermaid
flowchart LR
  subgraph RS["Quên mật khẩu (BR-05, BR-07)"]
    F1["Nhập email"] --> F2["Gửi OTP 6 số<br/>hạn 10 phút"] --> F3{"OTP đúng?"}
    F3 -- "Đúng" --> F4["Đặt mật khẩu mới<br/>email đã xác minh"]
    F3 -- "Sai quá 5 lần" --> F5["Hủy OTP,<br/>xin mã mới"]
  end
  subgraph ST["Quản trị tài khoản (BR-02, BR-09, BR-34)"]
    A1["Admin tạo Content Manager<br/>hoặc Admin"] --> A2["Người được tạo đăng nhập lần đầu,<br/>bắt buộc đổi mật khẩu"]
    A3["Admin vô hiệu hóa, kích hoạt lại,<br/>mở khóa tạm"] --> A4["Ghi nhật ký: người làm,<br/>thời điểm, đối tượng, lý do"]
    A5{"Admin xét đơn giáo viên<br/>(BR-28)"} -- "Duyệt" --> A6["Quyền Teacher,<br/>sang BF-05"]
    A5 -- "Từ chối kèm lý do" --> A7["Learner được nộp lại"]
    A5 --> A4
  end
  subgraph DL["Xóa tài khoản (BR-03, BR-09, BR-10)"]
    X1["Yêu cầu xóa,<br/>có thể xuất dữ liệu trước"] --> X2["PENDING_DELETION<br/>trong 30 ngày"] --> X3{"Đăng nhập lại<br/>và hủy yêu cầu?"}
    X3 -- "Có" --> X4["ACTIVE"]
    X3 -- "Không" --> X5["DELETED"]
  end
```

### BF-02 Kana, luyện viết và ôn tập

1. Learner mở bảng hiragana, rồi katakana, theo từng hàng (あ, か, さ…). Hệ thống gợi ý thứ tự hàng nhưng không khóa. Bấm vào chữ để nghe, xem hoạt ảnh nét và mức thuộc.
2. Với mỗi chữ, Learner tô theo nét mờ (Tô), rồi tự viết không gợi ý (Nhớ viết). Khi đã quen thì viết có giờ (Thử thách) hoặc nghe rồi viết. Hệ thống chấm từng nét; sai 3 lần ở cùng một nét thì hiện gợi ý (BR-14).
3. Learner làm quiz 5, 10 hoặc 20 câu (BR-15):
   - Quiz kana: xem kana chọn romaji, nghe chọn kana; phương án nhiễu ưu tiên chữ dễ nhầm.
   - Quiz kanji: xem kanji chọn nghĩa; xem từ có kanji chọn cách đọc. Kanji và từ lấy từ dữ liệu của BF-03.
   - Quiz từ vựng: từ chọn nghĩa, nghĩa chọn từ, nghe chọn từ.
4. Learner học điểm ngữ pháp theo cấp (phiên bản đang đăng, do BF-04 cấp) và làm bài tập. Làm đúng mọi bài tập của điểm trong một lượt là lượt đạt (BR-35).
5. Mỗi lượt luyện cập nhật mức thuộc và hạn ôn theo Leitner (BR-13, BR-35), cộng XP (BR-17) và giữ streak trong ngày (BR-16). Lượt đạt đầu tiên đưa mục lên mức 1, hạn ôn ngày mai.
6. Mỗi ngày, hàng đợi ôn gom mọi mục đến hạn: kana, kanji, từ, điểm ngữ pháp. Learner ôn bằng viết, quiz hoặc bài tập ngữ pháp. Lượt đạt thì lên một mức; lượt không đạt thì về mức 1.
7. Learner xem dashboard (streak, mục tiêu ngày, số mục đến hạn, % thuộc cấp đang học, chủ đề đang học, bài giao sắp hết hạn), mức thuộc từng mục, thống kê và huy hiệu. Learner nghe hướng dẫn phát âm và làm bài nghe phân biệt.
8. Luồng kết thúc khi mọi chữ của một bảng kana đạt mức ≥ 4: bảng đó được tính là đã thuộc và Learner nhận huy hiệu (FR-803). Với kanji và từ, mốc tương ứng là chủ đề đạt 100% (BF-03).

**Sơ đồ BF-02a. Vòng luyện tập và ôn của Learner**

```mermaid
flowchart TD
  H["Bảng hiragana, katakana theo hàng<br/>(gợi ý thứ tự, không khóa)"] --> D["Bấm vào chữ: nghe,<br/>xem hoạt ảnh nét, mức thuộc"]
  D --> W1["Tô theo nét mờ<br/>(không tính vào mức thuộc)"]
  W1 --> W2["Nhớ viết, Thử thách hoặc Nghe rồi viết:<br/>chấm từng nét (BR-14)"]
  D --> QZ["Quiz 5, 10 hoặc 20 câu (BR-15)<br/>kana · kanji · từ vựng"]
  KT["Kanji, từ theo chủ đề (BF-03)"] --> QZ
  GP["Điểm ngữ pháp đang đăng (BF-04)"] --> GX["Học điểm ngữ pháp,<br/>làm bài tập"]
  Q["Hàng đợi ôn hôm nay:<br/>kana, kanji, từ, ngữ pháp"] --> W2
  Q --> QZ
  Q --> GX
  W2 --> P{"Lượt đạt?<br/>(BR-35)"}
  QZ --> P
  GX --> P
  P -- "Đạt, mục đang ở mức 0<br/>hoặc đã đến hạn" --> UP["Lên một mức (tối đa 5)<br/>đặt hạn ôn mới"]
  P -- "Đạt trước hạn" --> SAME["Giữ mức và hạn ôn"]
  P -- "Không đạt" --> DOWN["Về mức 1, hạn ôn ngày mai<br/>(mục ở mức 0 vẫn ở mức 0)"]
  UP --> XP["Cộng XP (BR-17)<br/>giữ streak trong ngày (BR-16)"]
  SAME --> XP
  DOWN --> XP
  XP --> DB["Dashboard: streak, mục tiêu ngày,<br/>số mục đến hạn, % thuộc"]
  DB --> B{"Mọi chữ của bảng<br/>đạt mức ≥ 4?"}
  B -- "Chưa" --> Q
  B -- "Rồi" --> BD["Bảng đã thuộc,<br/>nhận huy hiệu (FR-803)"]
```

**Sơ đồ BF-02b. Mức thuộc và hạn ôn theo hộp Leitner (BR-13)**

Sơ đồ này áp cho mọi loại mục học: kana, kanji, từ, điểm ngữ pháp.

```mermaid
flowchart LR
  L0["Mức 0<br/>chưa học"] -- "đạt" --> L1["Mức 1<br/>ôn sau 1 ngày"]
  L1 -- "đạt khi đến hạn" --> L2["Mức 2<br/>ôn sau 2 ngày"]
  L2 -- "đạt khi đến hạn" --> L3["Mức 3<br/>ôn sau 4 ngày"]
  L3 -- "đạt khi đến hạn" --> L4["Mức 4: đã thuộc<br/>ôn sau 8 ngày"]
  L4 -- "đạt khi đến hạn" --> L5["Mức 5: đã thuộc<br/>ôn sau 16 ngày"]
  L0 -. "không đạt" .-> L0
  L1 -. "không đạt" .-> L1
  L2 -. "không đạt" .-> L1
  L3 -. "không đạt" .-> L1
  L4 -. "không đạt" .-> L1
  L5 -. "không đạt" .-> L1
```

### BF-03 Kanji, từ vựng và báo lỗi

1. Content Manager nạp dữ liệu và chia chủ đề.
   - Nhập kanji và từ từ file CSV hoặc JSON, nhận báo cáo dòng lỗi (BR-19).
   - Tạo chủ đề trong mỗi cấp, sắp thứ tự, gán kanji và từ vào chủ đề (FR-210).
   - Sửa nghĩa, âm Hán-Việt, ví dụ, mẹo nhớ; xác nhận nghĩa "chưa kiểm" do AI hỗ trợ dịch. Sửa có hiệu lực ngay và lưu lịch sử (BR-20).
2. Guest và Learner tra cứu theo chữ Nhật, kana, romaji, nghĩa tiếng Việt hoặc âm Hán-Việt, rồi xem trang chi tiết kanji hoặc từ. Guest chỉ xem, không lưu gì (BR-11).
3. Learner học kanji và từ theo chủ đề của cấp đang học. Hệ thống gợi ý thứ tự chủ đề nhưng không khóa.
   - Viết kanji (Tô, Nhớ viết, Thử thách) và làm quiz kanji, quiz từ vựng ở BF-02, trên dữ liệu của luồng này.
   - Viết cả từ: viết lần lượt từng chữ của một từ, dùng bộ chấm nét của BF-02 (FR-304).
4. Kết quả cập nhật mức thuộc, hạn ôn và XP theo BF-02 (BR-35). Mục đến hạn vào hàng đợi ôn chung. Trang chủ đề hiện mức thuộc từng mục và % thuộc chủ đề (BR-18).
5. Learner báo lỗi bất kỳ nội dung nào: kanji, từ, câu hỏi, đề, điểm ngữ pháp (BR-21). Mỗi người có tối đa một báo lỗi OPEN cho một nội dung.
   - Báo lỗi kanji, từ: Content Manager sửa dữ liệu hoặc bác bỏ kèm ghi chú.
   - Báo lỗi đề, câu hỏi, ngữ pháp: Admin xem nội dung, rồi gỡ nội dung (gọi chức năng gỡ của BF-04) hoặc bác bỏ kèm ghi chú.
   - Người gửi nhận thông báo kết quả.
6. Content Manager theo dõi dashboard của mình, quản lý tài nguyên tham khảo, và giữ trang ghi nguồn dữ liệu và giấy phép (FR-905).
7. Luồng kết thúc khi mọi kanji và từ của một chủ đề đạt mức ≥ 4: chủ đề đạt 100% và hệ thống gợi ý chủ đề tiếp theo (FR-205).

**Sơ đồ BF-03. Kanji, từ vựng và báo lỗi (theo vai trò)**

```mermaid
flowchart TD
  subgraph CM["Content Manager"]
    C1["Nhập kanji, từ từ CSV hoặc JSON<br/>bỏ dòng lỗi, không ghi đè trường đã sửa tay (BR-19)"]
    C2["Tạo chủ đề, sắp thứ tự,<br/>gán kanji và từ (FR-210)"]
    C3["Sửa nghĩa, âm Hán-Việt, ví dụ, mẹo nhớ;<br/>xác nhận nghĩa chưa kiểm (BR-20)"]
    C4{"Báo lỗi kanji, từ đúng?"}
    C5["Sửa dữ liệu: RESOLVED"]
    C6["Bác bỏ kèm ghi chú: DISMISSED"]
  end
  subgraph AD["Admin"]
    A1{"Báo lỗi đề, câu hỏi,<br/>ngữ pháp đúng?"}
    A2["Gỡ nội dung qua BF-04: RESOLVED"]
    A3["Bác bỏ kèm ghi chú: DISMISSED"]
  end
  subgraph LE["Guest và Learner"]
    L1["Tra cứu, xem chi tiết kanji và từ<br/>(Guest chỉ xem, BR-11)"]
    L2["Learner học theo chủ đề của cấp<br/>(gợi ý thứ tự, không khóa)"]
    L3["Viết cả từ<br/>(bộ chấm nét của BF-02)"]
    L4["Viết kanji, quiz kanji, quiz từ vựng<br/>(ở BF-02)"]
    L5["Báo lỗi nội dung (BR-21)"]
  end
  subgraph SYS["Hệ thống"]
    S1["Cập nhật mức thuộc, hạn ôn, XP<br/>(BR-13, BR-35, BR-17)"]
    S2["Mục đến hạn vào hàng đợi ôn chung (BF-02);<br/>% thuộc chủ đề và cấp (BR-18)"]
    S3{"Chủ đề đạt 100%?"}
    S4["Gợi ý chủ đề tiếp theo"]
    S5["Thông báo kết quả cho người gửi"]
  end
  C1 --> C2 --> C3
  C3 -- "dữ liệu có hiệu lực ngay" --> L1
  L1 --> L2
  L2 --> L3 --> S1
  L2 --> L4 --> S1
  S1 --> S2 --> S3
  S3 -- "Chưa" --> L2
  S3 -- "Rồi" --> S4
  L1 --> L5
  L5 -- "kanji, từ" --> C4
  L5 -- "đề, câu hỏi, ngữ pháp" --> A1
  C4 -- "Đúng" --> C5 --> S5
  C4 -- "Không" --> C6 --> S5
  A1 -- "Đúng" --> A2 --> S5
  A1 -- "Không" --> A3 --> S5
```

### BF-04 Ngữ pháp và đề JLPT

1. Content Manager soạn nội dung. Được dùng AI để tạo nháp, nhưng phải ghi nguồn "AI hỗ trợ" (BR-22, BR-27).
   - Câu hỏi trong ngân hàng: đứng riêng, hoặc nằm trong một nhóm câu hỏi dùng chung đoạn văn, audio hoặc hình.
   - Điểm ngữ pháp: mỗi điểm có mã cố định và các phiên bản; mỗi phiên bản có cấu trúc, giải thích, ví dụ và bài tập riêng.
   - Ghép câu hỏi thành đề (đầy đủ hoặc rút gọn). Bản nháp không dùng nữa thì xóa.
2. Đề hoặc phiên bản ngữ pháp đủ điều kiện (BR-23, BR-27) thì Content Manager đăng. Nội dung chuyển PUBLISHED, người học thấy ngay, và vào hàng chờ hậu kiểm với nhãn "chưa hậu kiểm".
3. Admin hậu kiểm theo hàng chờ; nội dung có nguồn "AI hỗ trợ" xếp trước (BR-24).
   - Admin kiểm theo danh sách: cách đọc, đáp án đúng duy nhất, từ vựng và ngữ pháp không vượt cấp, câu tự nhiên, không chép đề thật.
   - Nội dung đúng thì đánh dấu "đã kiểm". Nội dung sai thì Admin gỡ kèm lý do: đề hoặc phiên bản ngữ pháp chuyển HIDDEN; câu hỏi hoặc nhóm câu hỏi mang cờ "bị gỡ". Content Manager nhận thông báo. Gỡ nhầm thì Admin khôi phục.
4. Phiên bản ngữ pháp đang đăng được đưa sang BF-02, nơi Learner học và làm bài tập. Phiên bản bị gỡ thì ngừng hiện ở BF-02 (BR-24 ý 6).
5. Learner làm đề:
   - Chọn cấp, loại đề (đầy đủ hoặc rút gọn) và chế độ. Luyện: không giờ, có giải thích ngay sau mỗi câu. Thi thử: có giờ cho từng phần, làm lần lượt 3 phần như JLPT.
   - Đáp án được lưu ngay khi chọn. Ở chế độ Thi thử, hết giờ phần nào thì phần đó tự nộp, và Learner không quay lại phần đã nộp.
   - Hệ thống chấm theo từng phần và quy đổi điểm; ở chế độ Thi thử thì báo đỗ hay trượt (BR-25). Learner xem lại đáp án, giải thích và lịch sử các lượt.
6. Learner báo lỗi đề, câu hỏi hoặc điểm ngữ pháp bằng chức năng báo lỗi của BF-03 (BR-21). Khi Admin xác nhận báo lỗi đúng, BF-03 gọi chức năng gỡ của luồng này; nội dung bị gỡ như ở bước 3, kể cả nội dung đã đánh dấu "đã kiểm".
7. Sửa nội dung đã đăng hoặc đã bị gỡ: nhân bản đề, câu hỏi hoặc nhóm thành bản DRAFT mới; với điểm ngữ pháp thì tạo phiên bản mới, và mức thuộc của người học giữ nguyên (BR-27). Bản mới đăng lại vào hàng chờ hậu kiểm. Luồng khép lại khi nội dung đúng đang PUBLISHED và đã kiểm.

**Sơ đồ BF-04a. Soạn, đăng và hậu kiểm nội dung (theo vai trò)**

```mermaid
flowchart TD
  subgraph CM["Content Manager"]
    C1["Soạn câu hỏi, nhóm câu hỏi,<br/>phiên bản ngữ pháp kèm ví dụ và bài tập<br/>(được dùng AI tạo nháp, ghi nguồn)"]
    C2["Ghép câu hỏi thành đề: DRAFT<br/>(bản nháp không dùng thì xóa)"]
    C3{"Đủ điều kiện đăng?<br/>đề: BR-23 · ngữ pháp: BR-27"}
    C4["Đăng: PUBLISHED<br/>nhãn chưa hậu kiểm"]
    C5["Sửa: nhân bản đề, câu hỏi<br/>hoặc tạo phiên bản ngữ pháp mới"]
  end
  subgraph AD["Admin"]
    A1["Hàng chờ hậu kiểm<br/>nguồn AI hỗ trợ xếp trước (BR-24)"]
    A2{"Kiểm theo danh sách: cách đọc,<br/>đáp án đúng duy nhất, không vượt cấp,<br/>câu tự nhiên, không chép đề thật"}
    A3["Đánh dấu đã kiểm"]
    A4["Gỡ kèm lý do: đề, ngữ pháp HIDDEN;<br/>câu hỏi mang cờ bị gỡ;<br/>báo Content Manager"]
    A5["Khôi phục nếu gỡ nhầm"]
  end
  subgraph LE["Learner"]
    L1["Học điểm ngữ pháp, làm bài tập<br/>(ở BF-02)"]
    L2["Làm đề (sơ đồ BF-04b)"]
    L3["Báo lỗi đề, câu hỏi, ngữ pháp<br/>(tiếp nhận ở BF-03)"]
  end
  C1 --> C2 --> C3
  C1 -- "phiên bản ngữ pháp" --> C3
  C3 -- "Thiếu" --> C1
  C3 -- "Đủ" --> C4
  C4 --> L1
  C4 --> L2
  C4 --> A1 --> A2
  A2 -- "Đúng" --> A3
  A2 -- "Sai" --> A4 --> C5 --> C3
  A4 -. "gỡ nhầm" .-> A5
  L1 --> L3
  L2 --> L3
  L3 --> A2
```

**Sơ đồ BF-04b. Làm đề thi thử**

```mermaid
flowchart TD
  S["Chọn cấp N5 hoặc N4<br/>loại đề đầy đủ hoặc rút gọn"] --> M{"Chế độ?"}
  M -- "Luyện" --> P1["Không tính giờ<br/>xem đáp án và giải thích sau mỗi câu"]
  P1 --> P2["Nộp: điểm theo phần<br/>không báo đỗ/trượt"]
  M -- "Thi thử" --> T1["Phần 1: Từ vựng và chữ<br/>giờ riêng"]
  T1 -- "nộp hoặc hết giờ" --> T2["Phần 2: Ngữ pháp và đọc hiểu<br/>tính giờ ngay khi phần 1 nộp"]
  T2 -- "nộp hoặc hết giờ" --> T3["Phần 3: Nghe"]
  T3 -- "nộp hoặc hết giờ" --> T4["Chấm, quy đổi thang 180<br/>2 phần đầu 0–120 · Nghe 0–60"]
  T4 --> T5{"Đủ cả 3 điều kiện? (BR-25)<br/>tổng ≥ 80 (N5) hoặc ≥ 90 (N4)<br/>2 phần đầu ≥ 38 · Nghe ≥ 19"}
  T5 -- "Đủ" --> PASS["Đỗ<br/>(đề rút gọn: đỗ dự kiến)"]
  T5 -- "Thiếu" --> FAIL["Trượt<br/>(đề rút gọn: trượt dự kiến)"]
  PASS --> REV["Xem lại đáp án, giải thích<br/>và lịch sử các lượt"]
  FAIL --> REV
  P2 --> REV
  M -. "bất kỳ lúc nào: bỏ lượt" .-> AB["ABANDONED<br/>không chấm, không XP (BR-26)"]
```

### BF-05 Giáo viên và lớp học

1. Learner nộp đơn giáo viên kèm kinh nghiệm, chứng chỉ (ví dụ JLPT N2), chuyên môn, khu vực và kênh liên hệ.
2. Admin duyệt hoặc từ chối kèm lý do (chức năng duyệt thuộc BF-01). Đơn được duyệt thì người đó có thêm quyền Teacher, hồ sơ hiện trên bảng giáo viên, và người nộp nhận thông báo.
3. Teacher tạo lớp và nhận mã tham gia. Learner vào lớp bằng mã; trước khi vào, Learner được báo giáo viên sẽ thấy những dữ liệu nào (BR-33).
4. Teacher giao bài kèm hạn nộp; khi bài còn OPEN thì sửa được hạn nộp. Học viên nhận thông báo. Có bốn loại bài:
   - Bộ kana hoặc kanji cần luyện viết: hoàn thành bằng lượt viết ở BF-02.
   - Đề JLPT có sẵn trong kho: làm ở chế độ Thi thử của BF-04.
   - Đề sinh tự động từ câu hỏi đã đăng (BR-32).
   - Bộ ngữ pháp: hoàn thành bằng lượt đạt ở BF-02.
5. Learner làm và nộp bài. Teacher xem trạng thái bài làm của từng học viên và bảng điểm, nhận xét từng học viên và xuất CSV.
6. Teacher đóng bài giao hoặc lưu trữ lớp; bài làm chưa nộp chuyển MISSED. Luồng kết thúc ở bảng điểm cuối cùng của lớp.
7. Admin có thể tạm ngưng một giáo viên. Khi đó hồ sơ bị ẩn và mọi lớp chuyển ARCHIVED. Admin khôi phục thì lớp không tự mở lại.

**Sơ đồ BF-05. Giáo viên và lớp học (theo vai trò)**

```mermaid
flowchart TD
  subgraph LE["Learner"]
    L1["Nộp đơn giáo viên: kinh nghiệm,<br/>chứng chỉ, chuyên môn, khu vực, liên hệ"]
    L2["Vào lớp bằng mã<br/>(được báo giáo viên thấy dữ liệu gì, BR-33)"]
    L3["Nhận thông báo, làm bài<br/>(viết, ngữ pháp ở BF-02 · đề ở BF-04)"]
  end
  subgraph AD["Admin"]
    A1{"Duyệt đơn? (BR-28)<br/>chức năng của BF-01"}
    A2["Từ chối kèm lý do<br/>Learner được nộp lại"]
    A3["Tạm ngưng giáo viên:<br/>hồ sơ ẩn, mọi lớp ARCHIVED"]
    A4["Khôi phục: lớp không tự mở lại"]
  end
  subgraph TE["Teacher"]
    T1["Có quyền Teacher<br/>hồ sơ lên bảng giáo viên"]
    T2["Tạo lớp, nhận mã 6 ký tự<br/>tối đa 50 học viên (BR-30)"]
    T3["Giao bài có hạn nộp: bộ kana hoặc kanji,<br/>đề trong kho, đề sinh tự động, bộ ngữ pháp"]
    T4["Xem trạng thái bài làm, bảng điểm,<br/>nhận xét, xuất CSV"]
    T5["Đóng bài giao hoặc lưu trữ lớp:<br/>bài chưa nộp thành MISSED"]
  end
  L1 --> A1
  A1 -- "Từ chối" --> A2 -.-> L1
  A1 -- "Duyệt" --> T1 --> T2
  T2 -- "gửi mã cho học viên" --> L2
  L2 --> T3 --> L3 --> T4 --> T5
  T1 -. "khi vi phạm" .-> A3 -.-> A4
```

## 6. Vòng đời đối tượng

Mọi chuyển trạng thái không có trong bảng đều bị chặn.

### 6.1 Tài khoản

| Từ | Sang | Khi nào |
| --- | --- | --- |
| — | ACTIVE | Đăng ký, hoặc Admin tạo |
| ACTIVE | INACTIVE | Admin vô hiệu hóa |
| INACTIVE | ACTIVE | Admin kích hoạt lại |
| ACTIVE | PENDING_DELETION | Người dùng yêu cầu xóa |
| PENDING_DELETION | ACTIVE | Người dùng đăng nhập và hủy yêu cầu trong 30 ngày |
| PENDING_DELETION | DELETED | Hết 30 ngày |

```mermaid
stateDiagram-v2
  direction LR
  [*] --> ACTIVE : đăng ký hoặc Admin tạo
  ACTIVE --> INACTIVE : Admin vô hiệu hóa
  INACTIVE --> ACTIVE : Admin kích hoạt lại
  ACTIVE --> PENDING_DELETION : người dùng yêu cầu xóa
  PENDING_DELETION --> ACTIVE : đăng nhập và hủy trong 30 ngày
  PENDING_DELETION --> DELETED : hết 30 ngày
  DELETED --> [*]
```

Khóa tạm 15 phút (BR-04) và "email đã xác minh" (BR-08) là thuộc tính của tài khoản, không phải trạng thái.

### 6.2 Đơn giáo viên

| Từ | Sang | Khi nào |
| --- | --- | --- |
| — | PENDING | Learner nộp đơn |
| PENDING | APPROVED | Admin duyệt |
| PENDING | REJECTED | Admin từ chối kèm lý do |
| PENDING | WITHDRAWN | Learner rút đơn |
| APPROVED | SUSPENDED | Admin tạm ngưng kèm lý do |
| SUSPENDED | APPROVED | Admin khôi phục. Lớp vẫn ARCHIVED; Teacher tự khôi phục từng lớp |

```mermaid
stateDiagram-v2
  direction LR
  [*] --> PENDING : Learner nộp đơn
  PENDING --> APPROVED : Admin duyệt
  PENDING --> REJECTED : Admin từ chối kèm lý do
  PENDING --> WITHDRAWN : Learner rút đơn
  APPROVED --> SUSPENDED : Admin tạm ngưng kèm lý do
  SUSPENDED --> APPROVED : Admin khôi phục
  REJECTED --> [*]
  WITHDRAWN --> [*]
```

### 6.3 Đề thi và phiên bản ngữ pháp

Bảng này áp cho đề thi và cho từng phiên bản của điểm ngữ pháp.

| Từ | Sang | Khi nào |
| --- | --- | --- |
| — | DRAFT | Content Manager tạo mới, nhân bản đề, hoặc tạo phiên bản ngữ pháp mới |
| DRAFT | (xóa) | Content Manager xóa bản nháp không dùng nữa. Bản nháp chưa từng đăng nên không cần giữ lịch sử |
| DRAFT | PUBLISHED | Content Manager đăng khi đủ điều kiện (BR-23, BR-27); nội dung vào hàng chờ hậu kiểm |
| PUBLISHED | HIDDEN | Admin gỡ kèm lý do (BR-24) |
| HIDDEN | PUBLISHED | Admin khôi phục nội dung gỡ nhầm. Không áp cho phiên bản ngữ pháp đã có phiên bản mới hơn được đăng |
| PUBLISHED | ARCHIVED | Content Manager lưu trữ; hoặc một phiên bản ngữ pháp mới được đăng thì phiên bản cũ tự chuyển ARCHIVED |
| HIDDEN | ARCHIVED | Chỉ với phiên bản ngữ pháp: phiên bản mới được đăng thì phiên bản cũ đang bị gỡ tự chuyển ARCHIVED |

```mermaid
stateDiagram-v2
  direction LR
  [*] --> DRAFT : tạo mới, nhân bản, phiên bản mới
  DRAFT --> [*] : xóa bản nháp
  DRAFT --> PUBLISHED : đăng khi đủ điều kiện, vào hàng chờ hậu kiểm
  PUBLISHED --> HIDDEN : Admin gỡ kèm lý do
  HIDDEN --> PUBLISHED : Admin khôi phục gỡ nhầm
  PUBLISHED --> ARCHIVED : lưu trữ hoặc có phiên bản mới
  HIDDEN --> ARCHIVED : có phiên bản ngữ pháp mới
  ARCHIVED --> [*]
```

Nội dung ở PUBLISHED, HIDDEN hoặc ARCHIVED không sửa được; muốn sửa thì nhân bản đề hoặc tạo phiên bản ngữ pháp mới. Nhãn "chưa hậu kiểm" và "đã kiểm" là thuộc tính của nội dung, không phải trạng thái. Đề sinh tự động (BR-32) không đi qua bảng này.

Câu hỏi và nhóm câu hỏi không có vòng đời riêng. Chúng chỉ có cờ "bị gỡ" kèm lý do, do Admin đặt hoặc bỏ (BR-24 ý 7).

### 6.4 Lượt làm đề

| Từ | Sang | Khi nào |
| --- | --- | --- |
| — | IN_PROGRESS | Learner bắt đầu |
| IN_PROGRESS | SUBMITTED | Learner nộp, hoặc hết giờ phần cuối ở chế độ Thi thử |
| IN_PROGRESS | ABANDONED | Learner bỏ lượt (BR-26) |

```mermaid
stateDiagram-v2
  direction LR
  [*] --> IN_PROGRESS : Learner bắt đầu
  IN_PROGRESS --> SUBMITTED : nộp, hoặc hết giờ phần cuối
  IN_PROGRESS --> ABANDONED : Learner bỏ lượt
  SUBMITTED --> [*]
  ABANDONED --> [*]
```

### 6.5 Lớp học và bài giao

| Đối tượng | Từ | Sang | Khi nào |
| --- | --- | --- | --- |
| Lớp | — | ACTIVE | Teacher tạo |
| Lớp | ACTIVE | ARCHIVED | Teacher lưu trữ, hoặc giáo viên bị tạm ngưng |
| Lớp | ARCHIVED | ACTIVE | Teacher khôi phục, khi không bị tạm ngưng |
| Bài giao | — | OPEN | Teacher giao |
| Bài giao | OPEN | CLOSED | Teacher đóng, hoặc lớp chuyển ARCHIVED. Nộp sau hạn vẫn được cho tới khi đóng |

```mermaid
stateDiagram-v2
  direction LR
  state "Lớp học" as CLASS {
    [*] --> ACTIVE : Teacher tạo
    ACTIVE --> ARCHIVED : Teacher lưu trữ, hoặc giáo viên bị tạm ngưng
    ARCHIVED --> ACTIVE : Teacher khôi phục
  }
  state "Bài giao" as ASSIGN {
    [*] --> OPEN : Teacher giao
    OPEN --> CLOSED : Teacher đóng, hoặc lớp chuyển ARCHIVED
  }
```

### 6.6 Bài làm của học viên

| Từ | Sang | Khi nào |
| --- | --- | --- |
| — | NOT_STARTED | Bài được giao, hoặc học viên vào lớp khi bài đang OPEN |
| NOT_STARTED | IN_PROGRESS | Học viên bắt đầu làm |
| NOT_STARTED, IN_PROGRESS | SUBMITTED | Học viên nộp, hoặc bài đạt tiêu chí hoàn thành (BR-31). Nộp sau hạn thì gắn cờ "Trễ" |
| NOT_STARTED, IN_PROGRESS | MISSED | Bài giao chuyển CLOSED mà học viên chưa nộp |

```mermaid
stateDiagram-v2
  direction LR
  [*] --> NOT_STARTED : bài được giao, hoặc vào lớp khi bài đang OPEN
  NOT_STARTED --> IN_PROGRESS : bắt đầu làm
  NOT_STARTED --> SUBMITTED : nộp hoặc đạt tiêu chí
  IN_PROGRESS --> SUBMITTED : nộp hoặc đạt tiêu chí, sau hạn gắn cờ Trễ
  NOT_STARTED --> MISSED : bài giao CLOSED
  IN_PROGRESS --> MISSED : bài giao CLOSED
  SUBMITTED --> [*]
  MISSED --> [*]
```

### 6.7 Báo lỗi và góp ý

| Từ | Sang | Khi nào |
| --- | --- | --- |
| — | OPEN | Learner gửi |
| OPEN | RESOLVED | Người xử lý theo BR-21 sửa hoặc gỡ nội dung, kèm ghi chú |
| OPEN | DISMISSED | Người xử lý theo BR-21 bác bỏ, kèm ghi chú |

```mermaid
stateDiagram-v2
  direction LR
  [*] --> OPEN : Learner gửi
  OPEN --> RESOLVED : sửa hoặc gỡ nội dung, kèm ghi chú
  OPEN --> DISMISSED : bác bỏ, kèm ghi chú
  RESOLVED --> [*]
  DISMISSED --> [*]
```

## 7. Quy tắc nghiệp vụ

Mỗi quy tắc có ít nhất một ca kiểm thử. Các con số lấy từ đề xuất P-01 đến P-10 ở mục 10.2, đã chốt ngày 06/12/2026.

### 7.1 Tài khoản và quyền

| ID | Quy tắc |
| --- | --- |
| BR-01 | Email là duy nhất, không phân biệt hoa thường |
| BR-02 | Tự đăng ký chỉ tạo Learner. Content Manager và Admin luôn là tài khoản riêng do Admin tạo, phải đổi mật khẩu ở lần đăng nhập đầu. Admin không đổi một Learner thành Content Manager hay Admin. Quyền Teacher chỉ có khi đơn giáo viên được duyệt, và Teacher vẫn giữ mọi quyền Learner |
| BR-03 | Tài khoản INACTIVE hoặc DELETED không đăng nhập được. Tài khoản PENDING_DELETION đăng nhập được; lần đăng nhập đó hỏi người dùng có hủy yêu cầu xóa không. Nếu người dùng không hủy thì bị đăng xuất |
| BR-04 | Sai mật khẩu 5 lần liên tiếp thì khóa tạm 15 phút. Khóa chặn mọi cách đăng nhập, kể cả Google. Admin mở khóa sớm được |
| BR-05 | Thông báo đăng nhập sai và thông báo gửi OTP không cho biết email có tồn tại hay không. Ngoại lệ chấp nhận: đăng ký bằng email đã có thì báo email đã được dùng (BR-01) |
| BR-06 | Mật khẩu từ 8 ký tự, có cả chữ và số |
| BR-07 | OTP gồm 6 số, hết hạn sau 10 phút, nhập sai quá 5 lần thì hủy. Mã mới làm mã cũ hết hiệu lực. Đặt lại mật khẩu thành công thì email được đánh dấu đã xác minh |
| BR-08 | Đăng nhập Google, theo email của tài khoản Google: (a) chưa có tài khoản thì tạo Learner với email đã xác minh; (b) có tài khoản đã xác minh thì liên kết vào tài khoản đó; (c) có tài khoản chưa xác minh thì liên kết, đánh dấu đã xác minh và **xóa mật khẩu cũ**, để người đã đăng ký trước bằng email này không còn đăng nhập được; (d) email thuộc tài khoản Content Manager hoặc Admin thì từ chối, không liên kết. Hai role này chỉ đăng nhập bằng mật khẩu |
| BR-09 | Luôn còn ít nhất một Admin ACTIVE. Admin không tự vô hiệu hóa mình. Admin ACTIVE cuối cùng không yêu cầu xóa tài khoản được |
| BR-10 | Teacher còn lớp ACTIVE phải lưu trữ hết lớp trước khi yêu cầu xóa tài khoản. Khi tài khoản bị xóa hẳn, kết quả trong lớp vẫn giữ cho giáo viên, nhưng tên hiện là "Học viên đã xóa tài khoản" |
| BR-11 | Guest chỉ xem trang giới thiệu, tra cứu, xem chi tiết kana và kanji, thử viết, và xem bảng giáo viên. Hệ thống không lưu kết quả và không cộng XP cho Guest |
| BR-34 | Mọi thao tác duyệt, từ chối, tạm ngưng, khôi phục, vô hiệu hóa, mở khóa, đăng, đánh dấu đã kiểm, gỡ, lưu trữ nội dung đều ghi vào nhật ký: người làm, thời điểm, đối tượng, lý do. Nhật ký giữ 180 ngày. Không ai sửa hay xóa được nhật ký |

### 7.2 Tiến độ học

| ID | Quy tắc |
| --- | --- |
| BR-12 | Mỗi người học có mức thuộc riêng (0–5) cho từng mục học: kana, kanji, từ, điểm ngữ pháp. Mục chưa học có mức 0. Mức thuộc của điểm ngữ pháp gắn với mã điểm, không gắn với phiên bản |
| BR-13 | Lịch ôn Leitner (P-01). Lượt đạt tính theo loại mục học (BR-35). Mục ở mức 0: lượt đạt đưa lên mức 1; lượt không đạt thì vẫn ở mức 0. Mục ở mức 1–5 và đã đến hạn: lượt đạt lên một mức, tối đa mức 5. Lượt đạt trước hạn không đổi mức và không đổi hạn ôn. Lượt không đạt ở bất kỳ lúc nào đưa về mức 1, hạn ôn là ngày mai. Hạn ôn mới = hôm nay + 1, 2, 4, 8 hoặc 16 ngày, tương ứng mức 1–5. Mục có mức ≥ 4 là đã thuộc. Điểm ngữ pháp bị lưu trữ hẳn hoặc bị gỡ (BR-24) mà không có phiên bản thay thế thì ra khỏi hàng đợi ôn |
| BR-35 | Lượt đạt theo loại mục học. **Kana, kanji:** lượt Nhớ viết, Thử thách hoặc Nghe rồi viết đạt (BR-14), hoặc trả lời đúng một câu quiz hỏi trực tiếp về chữ đó (kana chọn romaji, nghe chọn kana, kanji chọn nghĩa). **Từ:** trả lời đúng một câu quiz từ (FR-405) hoặc một câu hỏi cách đọc của từ (FR-402), hoặc viết đạt cả từ. Câu hỏi cách đọc chỉ tính cho từ, không tính cho các kanji trong từ. **Điểm ngữ pháp:** làm đúng mọi bài tập của điểm đó trong một lượt học hoặc lượt ôn. Lượt Tô và lượt làm đề không tính là lượt đạt cho mục nào |
| BR-14 | Lượt viết (P-02). Chế độ Tô không tính vào mức thuộc. Lượt Nhớ viết, Thử thách hoặc Nghe rồi viết đạt khi viết xong mọi nét, tổng số nét sai ≤ 2 và không bấm xem gợi ý. Lượt Thử thách còn phải xong trong thời gian. Sai 3 lần ở cùng một nét thì hiện gợi ý, và lượt đó không đạt |
| BR-15 | Quiz có 5, 10 hoặc 20 câu. Câu hỏi lấy theo thứ tự: mục đến hạn, mục mức thấp, rồi mục mới của cấp đang học. Có 4 phương án, đúng 1. Phương án nhiễu cùng cấp, không trùng đáp án đúng, và **không được là một cách đọc hoặc nghĩa hợp lệ khác của chính mục đó**. Quiz cách đọc hỏi cách đọc của một từ có kanji, không hỏi cách đọc của kanji đứng riêng; kết quả tính cho từ (BR-35). Với kana, phương án nhiễu ưu tiên các chữ dễ nhầm (ví dụ シ và ツ, ソ và ン) |
| BR-16 | Ngày tính theo giờ Việt Nam (UTC+7). Ngày có ít nhất một lượt luyện (theo định nghĩa ở mục 3) thì streak tăng 1 (P-03). Qua một ngày không có lượt luyện nào thì streak về 0; kỷ lục streak được giữ. Mục tiêu ngày (1–20, mặc định 5) đếm số mục học có lượt đạt trong ngày, chỉ để hiển thị, không ảnh hưởng streak |
| BR-17 | XP (P-04): lượt viết đạt 10; lượt Tô 2; câu quiz đúng 10; ôn ngữ pháp đạt 5; nộp đề 50. Mỗi mục học chỉ được cộng XP tối đa 3 lượt mỗi ngày. Mỗi đề chỉ cộng XP cho lượt nộp đầu tiên trong ngày. Cấp người học = phần nguyên của (XP ÷ 500) + 1 |
| BR-18 | % thuộc của một cấp = số kanji và từ của cấp đã thuộc ÷ tổng số kanji và từ của cấp × 100, làm tròn xuống. Bảng kana tính % trên số kana đã thuộc. % của một chủ đề tính tương tự trên các mục của chủ đề. Huy hiệu đã nhận được giữ vĩnh viễn, kể cả khi % giảm do mức thuộc tụt |

### 7.3 Nội dung

| ID | Quy tắc |
| --- | --- |
| BR-19 | Mỗi kanji và từ thuộc đúng một cấp (N5 hoặc N4) và một chủ đề (FR-210). Mục có trong cả hai danh sách thì lấy cấp thấp hơn, tức N5. Kana thuộc cấp Nhập môn. Khi nhập file, dòng lỗi bị bỏ qua và liệt kê trong báo cáo; mục đã có thì được cập nhật, trừ các trường Content Manager đã sửa tay hoặc đã xác nhận. Mọi thay đổi do nhập đều ghi lịch sử như BR-20. Nhập lại không xóa tiến độ của người học |
| BR-20 | Sửa nội dung kanji hoặc từ có hiệu lực ngay, không qua duyệt, và lưu lịch sử: ai sửa, lúc nào, giá trị trước và sau. Khác với đề và ngữ pháp, dữ liệu từ điển không vào hàng chờ hậu kiểm của Admin, vì ít rủi ro và khôi phục được từ lịch sử. Nghĩa tiếng Việt do AI hỗ trợ dịch thì mang nhãn "chưa kiểm" cho tới khi Content Manager xác nhận |
| BR-21 | Learner báo lỗi được kanji, từ, câu hỏi, đề và điểm ngữ pháp; mỗi người có tối đa một báo lỗi OPEN cho một nội dung. Báo lỗi đề, câu hỏi, ngữ pháp do Admin xử lý; báo lỗi kanji, từ và góp ý chung do Content Manager xử lý. Báo lỗi không tự ẩn nội dung. Xử lý phải có ghi chú, và người gửi nhận thông báo kết quả |
| BR-22 | Câu hỏi đề thi chỉ có hai dạng khách quan: chọn một đáp án (4 lựa chọn, đúng 1) và sắp xếp thành phần câu (chọn phần đứng ở vị trí ★, như JLPT). Câu hỏi có thể đứng riêng hoặc nằm trong một nhóm câu hỏi (đoạn văn, audio hoặc hình dùng chung). Câu phần Nghe bắt buộc có audio, ở câu hoặc ở nhóm. Mỗi câu hỏi và nhóm câu hỏi có trường Nguồn: Tự soạn, AI hỗ trợ, hoặc Tham khảo (ghi rõ nguồn). Câu hỏi hoặc nhóm đã nằm trong một đề PUBLISHED, HIDDEN hoặc ARCHIVED thì không sửa được; muốn sửa thì nhân bản |
| BR-23 | Chỉ đăng được đề khi thỏa đủ các điều kiện sau. (1) Đề thuộc một cấp (N5 hoặc N4) và là loại đầy đủ hoặc rút gọn. (2) Đề có đủ 3 phần: Từ vựng và chữ (文字・語彙), Ngữ pháp và đọc hiểu (文法・読解), Nghe (聴解). (3) Mỗi phần có thời gian làm lớn hơn 0. (4) Mọi câu trong đề cùng cấp với đề và không mang cờ "bị gỡ"; nhóm câu hỏi được đưa vào nguyên nhóm. (5) Đề rút gọn có ít nhất 5 câu mỗi phần. (6) Đề đầy đủ có thời gian và số câu mỗi phần đúng như Phụ lục A |
| BR-24 | Hậu kiểm (D-09). (1) Content Manager đăng đề hoặc phiên bản ngữ pháp không qua duyệt; nội dung mới đăng mang nhãn "chưa hậu kiểm". (2) Hàng chờ hậu kiểm của Admin xếp nội dung có nguồn "AI hỗ trợ" trước, rồi theo thời gian đăng. (3) Admin đánh dấu "đã kiểm", hoặc gỡ kèm lý do (chuyển HIDDEN), vào bất kỳ lúc nào, kể cả với nội dung đã kiểm. Gỡ nhầm thì Admin khôi phục. (4) Đề PUBLISHED không sửa được; muốn sửa thì nhân bản thành đề DRAFT mới. (5) Đề HIDDEN hoặc ARCHIVED không hiện ở kho đề cho lượt mới, nhưng lượt đang làm vẫn nộp được. Ngoại lệ: bài giao đang dùng đề bị gỡ vẫn chạy, và học viên của bài giao đó vẫn bắt đầu và nộp lượt mới được; Teacher nhận thông báo và tự quyết có đóng bài giao không. (6) Điểm ngữ pháp có phiên bản đang dùng bị gỡ thì không hiện cho người học và ra khỏi hàng đợi ôn cho tới khi có phiên bản mới được đăng; mức thuộc vẫn giữ. Bài giao bộ ngữ pháp có điểm bị gỡ thì điểm đó được bỏ khỏi tiêu chí hoàn thành (BR-31). (7) Admin gỡ được một câu hỏi hoặc một nhóm câu hỏi riêng lẻ: đặt cờ "bị gỡ" kèm lý do, và bỏ cờ khi gỡ nhầm. Câu hoặc nhóm bị gỡ không được đưa vào đề mới, đề nhân bản hay đề sinh tự động. Đề đang chứa câu đó không tự đổi trạng thái; hệ thống liệt kê các đề này để Admin quyết định có gỡ cả đề không |
| BR-25 | Chấm đề theo thang JLPT N4–N5. (1) Phần Từ vựng và chữ cộng phần Ngữ pháp và đọc hiểu được quy về 0–120 điểm. (2) Phần Nghe quy về 0–60 điểm. (3) Tổng tối đa 180. Đỗ khi đủ cả ba điều kiện: tổng ≥ 80 với N5 hoặc ≥ 90 với N4; điểm hai phần đầu ≥ 38; điểm Nghe ≥ 19. Điểm quy đổi = số câu đúng ÷ số câu × điểm tối đa của nhóm phần, làm tròn tới số nguyên (P-05). Đề rút gọn chấm cùng cách, và kết quả ghi "đỗ/trượt dự kiến" (P-10). Màn kết quả ghi rõ đây là điểm luyện tập, không phải điểm JLPT chính thức |
| BR-26 | **Chế độ Luyện:** không giờ; hiện đáp án và giải thích sau mỗi câu; không báo đỗ/trượt. **Chế độ Thi thử:** (1) Làm lần lượt 3 phần, mỗi phần có giờ riêng, không phụ thuộc thiết bị. Phần đầu tính giờ từ lúc bắt đầu lượt; phần sau tính giờ ngay khi phần trước nộp, kể cả khi Learner đã rời trang. (2) Hết giờ phần nào thì phần đó tự nộp với các đáp án đã lưu. (3) Không quay lại phần đã nộp. (4) Đáp án và giải thích chỉ hiện sau khi nộp cả đề. **Cả hai chế độ:** mỗi người học có tối đa một lượt IN_PROGRESS cho một đề ở mỗi chế độ; số lượt không giới hạn. Learner bỏ được lượt đang làm: lượt chuyển ABANDONED, không chấm, không cộng XP, không tính cho bài giao |
| BR-27 | Một điểm ngữ pháp có mã cố định, thuộc một cấp, có số thứ tự bài trong cấp, và có các phiên bản. Điểm ngữ pháp không dùng chủ đề của kanji và từ. Chỉ đăng được một phiên bản khi có cấu trúc, giải thích, ít nhất 1 ví dụ có furigana, ít nhất 2 bài tập, và trường Nguồn. Bài tập ngữ pháp thuộc riêng phiên bản đó: dùng hai dạng của BR-22, nhưng không nằm trong ngân hàng câu hỏi đề thi và không có trường phần. Phiên bản ở PUBLISHED, HIDDEN hoặc ARCHIVED không sửa được. Hậu kiểm theo BR-24. Phiên bản mới được đăng thì thay phiên bản đang dùng: phiên bản cũ (PUBLISHED hoặc HIDDEN) chuyển ARCHIVED, còn mức thuộc của người học giữ nguyên. Mỗi điểm có tối đa một phiên bản ở DRAFT; bản nháp xóa được. Lịch ôn theo BR-13 |

### 7.4 Giáo viên và lớp học

| ID | Quy tắc |
| --- | --- |
| BR-28 | Chỉ Learner có tài khoản ACTIVE được nộp đơn giáo viên. Người đang có đơn PENDING, APPROVED hoặc SUSPENDED không nộp đơn mới; giáo viên bị tạm ngưng chỉ trở lại khi Admin khôi phục. Đơn bị từ chối thì được nộp lại; Admin thấy lý do từ chối lần trước. Khi giáo viên bị SUSPENDED: hồ sơ bị ẩn, mọi lớp chuyển ARCHIVED, học viên vẫn xem được kết quả cũ. Khi được khôi phục, lớp không tự mở lại |
| BR-29 | Hồ sơ giáo viên chỉ công khai các trường mà giáo viên chọn công khai. Hệ thống không thu phí và không xử lý tiền giữa giáo viên và học viên. Liên hệ đi qua kênh mà giáo viên khai |
| BR-30 | Mỗi lớp có đúng một Teacher sở hữu. Mã tham gia gồm 6 ký tự; Teacher đổi mã được, và mã cũ hết hiệu lực. Lớp có tối đa 50 học viên (P-07). Teacher không tham gia lớp của chính mình. Lớp ARCHIVED không nhận thành viên mới và không nhận bài giao mới. Khi lớp chuyển ARCHIVED, mọi bài giao OPEN của lớp tự chuyển CLOSED |
| BR-31 | Quy tắc bài giao. (1) Bài giao phải có hạn nộp ở tương lai. (2) Học viên vào lớp khi bài đang OPEN vẫn nhận bài đó. (3) Nộp sau hạn vẫn được nhận, gắn cờ "Trễ"; bài CLOSED thì bài làm chưa nộp chuyển MISSED. (4) Tiêu chí hoàn thành theo loại bài: **đề JLPT** làm ở chế độ Thi thử; lượt tính điểm là lượt đầu tiên bắt đầu sau lúc giao và được nộp; **bộ kana hoặc kanji** hoàn thành khi mọi chữ trong bộ có lượt Nhớ viết, Thử thách hoặc Nghe rồi viết đạt sau lúc giao; **bộ ngữ pháp** hoàn thành khi mọi điểm trong bộ có lượt đạt (BR-35) sau lúc giao, không cần đến hạn ôn; điểm đang bị gỡ không tính (BR-24 ý 6). (5) Bộ chữ và bộ ngữ pháp tự chuyển SUBMITTED khi đạt tiêu chí. (6) Lượt làm hoặc lượt nộp sau khi bài giao đã CLOSED không tính cho bài giao. (7) Khi bài giao còn OPEN, Teacher sửa được hạn nộp, miễn là hạn mới ở tương lai. Bài giao CLOSED không mở lại được; muốn giao tiếp thì tạo bài giao mới |
| BR-32 | Sinh đề tự động. (1) Teacher chọn cấp và số câu mỗi phần, tối thiểu như đề rút gọn. (2) Hệ thống lấy ngẫu nhiên từ các câu hỏi và nhóm câu hỏi cùng cấp đang nằm trong ít nhất một đề PUBLISHED và không mang cờ "bị gỡ" (BR-24 ý 7). (3) Không đủ câu thì hệ thống báo phần thiếu và không tạo đề. (4) Đề sinh tự động không vào hàng chờ hậu kiểm, vì chỉ dùng câu đã đăng. (5) Đề chỉ thuộc bài giao đó: không hiện ở kho đề chung, không nhân bản được. (6) Cả lớp làm cùng một đề |
| BR-33 | Học viên rời lớp hoặc bị Teacher xóa khỏi lớp thì không còn thấy lớp. Học viên bị xóa không tự vào lại lớp đó bằng mã cho tới khi Teacher bỏ chặn. Teacher vẫn thấy kết quả cũ với nhãn "Đã rời lớp". Teacher chỉ thấy dữ liệu của học viên trong lớp mình, gồm bài làm và tổng quan tiến độ (streak, % thuộc cấp). Học viên được báo điều này trước khi vào lớp |

## 8. Yêu cầu chức năng

73 yêu cầu chia theo 9 tính năng: 49 Must, 14 Should, 10 Could. Các yêu cầu không phụ thuộc cấp; mức nội dung N5 và N4 theo mục 2.2.

### F1 Tài khoản

| ID | Hệ thống cho phép | Ưu tiên | BR liên quan |
| --- | --- | --- | --- |
| FR-101 | Guest đăng ký Learner bằng họ tên, email, mật khẩu | Must | BR-01, BR-02, BR-06 |
| FR-102 | Đăng nhập bằng email và mật khẩu, chuyển tới dashboard theo role. Teacher vào dashboard Teacher và chuyển được sang phần học như Learner | Must | BR-03, BR-04, BR-05 |
| FR-103 | Đăng nhập và đăng ký bằng Google | Should | BR-04, BR-08 |
| FR-104 | Đăng xuất | Must | — |
| FR-105 | Đặt lại mật khẩu bằng OTP gửi qua email | Must | BR-05, BR-06, BR-07 |
| FR-106 | Đổi mật khẩu; bắt buộc đổi ở lần đăng nhập đầu với tài khoản do Admin tạo | Must | BR-02, BR-06 |
| FR-107 | Hồ sơ và cài đặt học: tên, ảnh đại diện, cấp đang học, mục tiêu ngày, bật/tắt furigana, bật/tắt âm Hán-Việt, kiểu lưới viết (có hoặc không có đường chữ thập), bật/tắt gợi ý nét và âm thanh | Must | BR-16 |
| FR-108 | Yêu cầu xóa tài khoản, và hủy yêu cầu trong 30 ngày | Should | BR-03, BR-10 |
| FR-109 | Xuất dữ liệu học của mình ra JSON | Could | — |
| FR-110 | Admin xem, lọc, tìm tài khoản; tạo Content Manager và Admin; vô hiệu hóa, kích hoạt lại, mở khóa tạm | Must | BR-02, BR-04, BR-09, BR-34 |
| FR-111 | Admin xem nhật ký thao tác, lọc theo người làm, loại thao tác, thời gian | Should | BR-34 |
| FR-112 | Người dùng đã đăng nhập gửi góp ý chung; Content Manager xử lý | Could | BR-21 |

### F2 Kana, kanji, từ vựng và tra cứu

| ID | Hệ thống cho phép | Ưu tiên | BR liên quan |
| --- | --- | --- | --- |
| FR-201 | Bảng hiragana và katakana theo hàng, gồm âm cơ bản, âm có dấu, âm ghép; bấm vào chữ để nghe, xem cách viết và mức thuộc | Must | BR-12 |
| FR-202 | Tra cứu kanji và từ theo chữ Nhật, kana, romaji, nghĩa tiếng Việt, âm Hán-Việt; Guest cũng dùng được | Must | BR-11 |
| FR-203 | Trang chi tiết kanji: nghĩa, âm on, âm kun, âm Hán-Việt, bộ thủ, số nét, hoạt ảnh thứ tự nét, từ thường gặp, cấp JLPT, chủ đề, mức thuộc của mình | Must | BR-12 |
| FR-204 | Trang chi tiết từ: cách viết, cách đọc, nghĩa, từ loại, câu ví dụ có furigana, phát âm | Must | BR-12 |
| FR-205 | Xem kanji và từ theo cấp và chủ đề, kèm mức thuộc từng mục, % thuộc từng chủ đề, và gợi ý chủ đề nên học tiếp (không khóa) | Must | BR-12, BR-18 |
| FR-206 | Content Manager nhập kanji và từ từ file CSV hoặc JSON, nhận báo cáo dòng lỗi | Must | BR-19 |
| FR-207 | Content Manager sửa nghĩa, âm Hán-Việt, chủ đề, ví dụ; xác nhận nghĩa "chưa kiểm"; xem lịch sử sửa | Must | BR-20 |
| FR-208 | Learner báo lỗi kanji, từ, câu hỏi, đề hoặc điểm ngữ pháp; Content Manager hoặc Admin xử lý theo BR-21 | Must | BR-21 |
| FR-209 | Mẹo nhớ cho kanji: Content Manager soạn, Learner xem ở trang chi tiết | Could | BR-20 |
| FR-210 | Content Manager tạo, sửa, sắp thứ tự chủ đề trong một cấp; gán kanji và từ vào chủ đề | Must | BR-19 |

### F3 Luyện viết

| ID | Hệ thống cho phép | Ưu tiên | BR liên quan |
| --- | --- | --- | --- |
| FR-301 | Viết kana hoặc kanji ở chế độ Tô: hiện nét mờ, viết theo từng nét | Must | BR-14 |
| FR-302 | Viết kana hoặc kanji ở chế độ Nhớ viết: không hiện nét, chấm từng nét | Must | BR-14 |
| FR-303 | Viết ở chế độ Thử thách, có giới hạn thời gian | Should | BR-14 |
| FR-304 | Luyện viết từ: viết lần lượt từng chữ của một từ | Should | BR-14, BR-35 |
| FR-305 | Phản hồi từng nét: báo đúng hay sai, hiện gợi ý sau 3 lần sai cùng một nét, đếm lỗi | Must | BR-14 |
| FR-306 | Ghi kết quả lượt viết; cập nhật mức thuộc, hạn ôn và XP | Must | BR-13, BR-17, BR-35 |
| FR-307 | Chế độ Nghe rồi viết: nghe phát âm, viết chữ tương ứng | Could | BR-14 |

### F4 Ôn tập và nhận diện

| ID | Hệ thống cho phép | Ưu tiên | BR liên quan |
| --- | --- | --- | --- |
| FR-401 | Quiz kana gồm 5, 10 hoặc 20 câu: xem kana chọn romaji; nghe chọn kana | Must | BR-13, BR-15 |
| FR-402 | Quiz kanji gồm 5, 10 hoặc 20 câu: xem kanji chọn nghĩa; xem từ có kanji chọn cách đọc | Must | BR-13, BR-15 |
| FR-403 | Hàng đợi ôn hôm nay: gom mọi mục đến hạn (kana, kanji, từ, ngữ pháp), ôn bằng viết hoặc quiz | Must | BR-13, BR-35 |
| FR-404 | Xem mức thuộc từng mục và % thuộc của mỗi cấp | Must | BR-12, BR-18 |
| FR-405 | Quiz từ vựng gồm 5, 10 hoặc 20 câu: từ chọn nghĩa, nghĩa chọn từ, nghe chọn từ | Must | BR-13, BR-15, BR-35 |

### F5 Ngữ pháp

| ID | Hệ thống cho phép | Ưu tiên | BR liên quan |
| --- | --- | --- | --- |
| FR-501 | Content Manager soạn điểm ngữ pháp: cấp, số thứ tự bài trong cấp, cấu trúc, giải thích, ví dụ có furigana, nguồn; xóa phiên bản nháp | Must | BR-27 |
| FR-502 | Content Manager soạn bài tập ngữ pháp 2 dạng: chọn đáp án, sắp xếp thành phần câu. Bài tập thuộc phiên bản ngữ pháp, không nằm trong ngân hàng câu hỏi đề thi | Must | BR-22, BR-27 |
| FR-503 | Learner xem điểm ngữ pháp theo cấp, lọc theo đến hạn hoặc đã thuộc, học, làm bài tập và ôn theo lịch Leitner | Must | BR-12, BR-13, BR-35 |
| FR-505 | Content Manager tạo phiên bản mới cho điểm ngữ pháp đã đăng hoặc đã bị gỡ (đăng theo FR-604); xem các phiên bản cũ | Must | BR-27 |

### F6 Ngân hàng câu hỏi và đề thi JLPT

| ID | Hệ thống cho phép | Ưu tiên | BR liên quan |
| --- | --- | --- | --- |
| FR-601 | Content Manager tạo câu hỏi: cấp, phần, dạng, nội dung có furigana, audio hoặc ảnh, đáp án, giải thích, nguồn | Must | BR-22 |
| FR-602 | Content Manager tạo nhóm câu hỏi: đoạn văn, audio hoặc hình dùng chung, rồi thêm câu hỏi vào nhóm | Must | BR-22 |
| FR-603 | Content Manager tạo đề: cấp, loại (đầy đủ hoặc rút gọn), thời gian từng phần, chọn câu và nhóm câu cho từng phần; xóa đề nháp | Must | BR-23 |
| FR-604 | Content Manager đăng đề hoặc phiên bản ngữ pháp khi đủ điều kiện | Must | BR-23, BR-24, BR-27, BR-34 |
| FR-605 | Nhân bản đề, câu hỏi hoặc nhóm câu hỏi để sửa | Must | BR-22, BR-24 |
| FR-606 | Lưu trữ đề hoặc điểm ngữ pháp | Should | BR-13, BR-24, BR-34 |
| FR-607 | Learner chọn cấp, loại đề, chế độ Luyện hoặc Thi thử, làm đề. Đáp án lưu ngay khi chọn; mở lại thì tiếp tục lượt đang làm; bỏ lượt đang làm | Must | BR-26 |
| FR-608 | Chấm tự động; xem điểm theo phần, đỗ hay trượt (chỉ chế độ Thi thử), xem lại đáp án và giải thích | Must | BR-25, BR-26 |
| FR-609 | Xem lịch sử các lượt làm và điểm cao nhất của mỗi đề | Should | — |
| FR-610 | Admin xem hàng chờ hậu kiểm (lọc chưa hậu kiểm, nguồn AI hỗ trợ), kiểm theo danh sách ở BF-04, đánh dấu đã kiểm, gỡ kèm lý do (cả câu hỏi và nhóm câu hỏi riêng lẻ), khôi phục nội dung gỡ nhầm | Must | BR-24, BR-34 |

### F7 Giáo viên và lớp học

| ID | Hệ thống cho phép | Ưu tiên | BR liên quan |
| --- | --- | --- | --- |
| FR-701 | Learner nộp đơn giáo viên, xem trạng thái đơn, rút đơn đang chờ | Must | BR-28 |
| FR-702 | Admin xem danh sách đơn, duyệt, từ chối kèm lý do; tạm ngưng và khôi phục giáo viên | Must | BR-28, BR-34 |
| FR-703 | Bảng giáo viên công khai: lọc theo khu vực và chuyên môn, xem hồ sơ, mở kênh liên hệ | Should | BR-29 |
| FR-704 | Teacher tạo, sửa, lưu trữ, khôi phục lớp; xem và đổi mã tham gia | Must | BR-30 |
| FR-705 | Learner vào lớp bằng mã (xem thông báo về dữ liệu giáo viên thấy) và rời lớp; Teacher xóa học viên khỏi lớp và bỏ chặn học viên đã xóa | Must | BR-30, BR-33 |
| FR-706 | Teacher giao bài cho lớp kèm hạn nộp: bộ kana, bộ kanji, đề JLPT trong kho hoặc bộ ngữ pháp; sửa hạn nộp khi bài còn OPEN; Teacher đóng bài giao | Must | BR-31 |
| FR-707 | Teacher sinh đề JLPT tự động cho bài giao | Should | BR-32 |
| FR-708 | Learner xem bài được giao, trạng thái bài làm và hạn nộp; làm và nộp bài | Must | BR-31 |
| FR-709 | Teacher xem trạng thái bài làm của từng học viên (chưa làm, đang làm, đã nộp, trễ, bỏ lỡ), bảng điểm và tổng quan tiến độ (streak, % thuộc cấp); nhận xét từng học viên; xuất CSV | Must | BR-31, BR-33 |
| FR-710 | Gửi email cho học viên khi có bài mới và trước hạn nộp 24 giờ | Could | NFR-03 |
| FR-711 | Chế độ đấu nhóm trên máy chiếu: 2–5 đội thi nhận diện kana hoặc kanji, không lưu tên | Could | — |

### F8 Tiến độ, động lực, thông báo và dashboard

| ID | Hệ thống cho phép | Ưu tiên | BR liên quan |
| --- | --- | --- | --- |
| FR-801 | Hiện streak hiện tại và kỷ lục | Must | BR-16 |
| FR-802 | Hiện XP và cấp người học | Should | BR-17 |
| FR-803 | Huy hiệu theo mốc: streak 7 ngày, xong bảng hiragana, xong bảng katakana, xong một chủ đề, hoàn thành N5; giữ vĩnh viễn. Xong một bảng = mọi kana của bảng có mức ≥ 4; xong một chủ đề hay một cấp = mọi kanji và từ trong đó có mức ≥ 4 (ngữ pháp không tính, giống BR-18) | Could | BR-16, BR-18 |
| FR-804 | Thống kê hoạt động 7, 30 và 90 ngày: số lượt, số mục mới thuộc | Should | BR-12 |
| FR-805 | Dashboard Learner: streak, mục tiêu ngày, số mục đến hạn, % thuộc cấp đang học, chủ đề đang học (chủ đề đầu tiên theo thứ tự có % thuộc dưới 100), bài giao sắp hết hạn | Must | BR-13, BR-16, BR-18 |
| FR-806 | Dashboard Teacher: lớp, số học viên, bài giao đang mở, số bài chưa nộp | Should | BR-31 |
| FR-807 | Dashboard Content Manager: nội dung của mình bị gỡ, báo lỗi kanji, từ và góp ý OPEN, nghĩa "chưa kiểm", số câu hỏi theo cấp và phần | Should | BR-20, BR-21, BR-24 |
| FR-808 | Dashboard Admin: tài khoản theo role, đơn giáo viên chờ duyệt, nội dung chưa hậu kiểm, báo lỗi nội dung OPEN, số người học hoạt động mỗi ngày | Must | BR-21, BR-24, BR-28 |
| FR-809 | Thông báo trong ứng dụng, có đánh dấu đã đọc. Sự kiện: đơn giáo viên được duyệt hoặc từ chối; bị tạm ngưng hoặc được khôi phục; nội dung của mình bị gỡ hoặc được khôi phục; đề đang dùng trong bài giao bị gỡ (gửi Teacher); báo lỗi hoặc góp ý đã xử lý; có bài giao mới; bài giao sắp hết hạn; bị xóa khỏi lớp | Must | BR-21, BR-24, BR-28, BR-31 |

### F9 Phát âm và tài nguyên

| ID | Hệ thống cho phép | Ưu tiên | BR liên quan |
| --- | --- | --- | --- |
| FR-901 | Hướng dẫn phát âm: trường âm, âm ngắt (っ), âm mũi (ん), kèm ví dụ nghe được | Should | — |
| FR-902 | Bài nghe phân biệt cặp dễ nhầm (ví dụ おばさん và おばあさん), chọn đáp án đúng | Could | BR-15 |
| FR-903 | Content Manager quản lý tài nguyên tham khảo theo cấp (tài liệu, kênh nghe), mỗi mục có nguồn; gỡ khi chủ sở hữu yêu cầu | Could | — |
| FR-904 | Một trò chơi ngắn ôn kana, kết quả tính như quiz | Could | BR-15, BR-17 |
| FR-905 | Trang ghi nguồn dữ liệu và giấy phép, kèm tuyên bố không liên kết với tổ chức thi JLPT | Must | NFR-09 |

## 9. Yêu cầu phi chức năng

| ID | Yêu cầu | Cách kiểm |
| --- | --- | --- |
| NFR-01 Hiệu năng | Tra cứu và trang chi tiết phản hồi dưới 1 giây ở phân vị 95. Dữ liệu nét của một chữ tải xong dưới 300 ms | Test tải với đủ dữ liệu N5–N4 và 1.000 người học giả lập |
| NFR-02 Bảo mật | (1) Chỉ chạy HTTPS. (2) Mật khẩu lưu dạng băm một chiều (bcrypt). (3) Access token hết hạn ngắn. (4) Không trả đáp án đúng khi đang làm đề Thi thử. (5) Kiểm quyền theo bản ghi: người học chỉ thấy dữ liệu của mình; Teacher chỉ thấy học viên lớp mình; chỉ Admin gỡ và khôi phục nội dung | Mỗi API có ca test truy cập dữ liệu của người khác và ca test không có token. Có test cho kịch bản chiếm tài khoản ở BR-08 |
| NFR-03 Đúng dữ liệu | Hệ thống thực thi mọi quy tắc ở mục 7. Gửi lặp một lượt luyện hoặc một lượt nộp không tạo bản ghi trùng. Gửi email lỗi thì ghi log, không hủy thao tác | Mỗi BR có ít nhất một ca test chạy ở mỗi PR |
| NFR-04 Vận hành | Chạy trên AWS hoặc Azure. CSDL dạng managed, sao lưu tự động hằng ngày. Bí mật nằm trong GitHub Secrets. File audio và ảnh lưu ở object storage | Kiểm cấu hình cloud; repo không có chuỗi kết nối hay khóa bí mật |
| NFR-05 Giao diện | Chạy trên Chrome, Edge, Safari bản mới, màn hình từ 360 px. Viết được bằng chuột, ngón tay và bút cảm ứng. Giao diện tiếng Việt. Chữ Nhật hiển thị bằng font hỗ trợ đủ kanji, không lẫn glyph tiếng Trung. Audio phát được trên mọi trình duyệt trên mà không phụ thuộc giọng đọc cài trên máy | Kiểm tay các màn Must trên máy tính, điện thoại và máy tính bảng |
| NFR-06 Thời gian | Lưu giờ UTC; hiển thị và tính ngày theo giờ Việt Nam | Test streak và hạn ôn quanh mốc 0 giờ |
| NFR-07 Khả năng bảo trì | API viết trong OpenAPI trước khi code. Lỗi trả về dạng {error_code, message, request_id}. CI bằng GitHub Actions chạy test ở mỗi PR | CI fail nếu endpoint nằm ngoài OpenAPI hoặc test đỏ |
| NFR-08 Dữ liệu cá nhân | Chỉ thu thập trường cần cho nghiệp vụ. Ảnh JPG hoặc PNG tối đa 2 MB, kiểm loại file theo nội dung. Audio câu hỏi MP3 tối đa 5 MB. Xóa tài khoản theo BF-01. Nhật ký thao tác giữ 180 ngày rồi xóa | Test upload file sai loại và quá cỡ; test xóa hẳn sau 30 ngày |
| NFR-09 Bản quyền dữ liệu | Chỉ dùng dữ liệu có giấy phép cho phép, và có trang ghi nguồn (FR-905). KanjiVG, JMdict, KANJIDIC2 và JmdictFurigana dùng giấy phép CC BY-SA: phải ghi nguồn, và chia sẻ phần dữ liệu đã sửa theo cùng giấy phép. Tatoeba yêu cầu ghi nguồn. Không dùng đề JLPT thật hay giáo trình có bản quyền (ví dụ Minna no Nihongo). Tuyên bố không liên kết với Japan Foundation hay JEES | Review danh sách nguồn và giấy phép trước khi nạp dữ liệu |

## 10. Quyết định và giả định

### 10.1 Đã chốt (06/12/2026)

| ID | Quyết định | Hệ quả |
| --- | --- | --- |
| D-01 | Bỏ đề tài LMS; làm ứng dụng học ngôn ngữ theo đề xuất của giảng viên | Tài liệu này là đầu vào duy nhất cho các bước sau |
| D-02 | Không có thanh toán ở phase 1 | Mục 2.3; BR-29 |
| D-03 | Có 4 role nghiệp vụ (Learner, Teacher, Content Manager, Admin) và khách xem thử | Mục 4; BF-03, BF-04, BF-05 |
| D-04 | Ngôn ngữ tiếng Nhật, mục tiêu JLPT. N5 làm đầy đủ (Must); N4 có đủ dữ liệu, ngữ pháp cơ bản, 1 đề (Should). Thay cho phạm vi HSK 1–6 đã chốt trước đó | Mục 2.2; BR-19, BR-25 |
| D-05 | Bắt đăng nhập để học; khách chỉ xem thử | BR-11 |
| D-06 | (Cập nhật 15/12/2026) Bắt buộc xác minh email bằng mã OTP 6 số (10 phút, tối đa 5 lần sai) khi đăng ký bằng email (tự bật khi có cấu hình SMTP; tắt trong test tự động qua `Accounts:RequireEmailVerification=false`). Google OAuth mặc định đã xác minh email; vẫn giữ BR-08 chống chiếm tài khoản | BF-01, BR-07, BR-08 |
| D-07 | Giữ nguyên toàn bộ scope, kể cả luồng lớp học | Mục 2.1, F7 |
| D-08 | Được dùng AI tạo nháp nội dung. Nội dung AI tạo phải ghi nguồn "AI hỗ trợ" và được ưu tiên hậu kiểm; không dùng AI chép đề thật | BF-03, BF-04, BR-20, BR-22, BR-24, BR-27 |
| D-09 | Đổi kiểm duyệt trước sang hậu kiểm: Content Manager đăng ngay; Admin hậu kiểm và xử lý báo lỗi nội dung. Thay cho P-06 (v1.1) | BF-04, 6.3, BR-21, BR-24, FR-208, FR-610 |
| D-10 | (08/12/2026) Chia lại 5 luồng theo mảng nội dung để mỗi thành viên phụ trách một luồng đi trọn từ người tạo dữ liệu tới người dùng. Thay cho cách chia cũ, khi BF-02 quá lớn còn BF-04 chỉ có 3 FR. Sau khi đếm transaction, nhóm chuyển thêm 4 cụm cho đều tải (khoảng 29–32 transaction mỗi người): quiz kanji và quiz từ sang BF-02; học ngữ pháp sang BF-02; duyệt đơn giáo viên sang BF-01; Admin xử lý báo lỗi đề, câu hỏi, ngữ pháp sang BF-03 | Mục 5; mục 10.5 bước 7 |
| D-11 | (08/12/2026) Bịt 7 chỗ hở trước khi thiết kế CSDL: câu hỏi gỡ riêng được; xóa được bản nháp; phiên bản ngữ pháp đã đăng không sửa được; bài giao dùng nội dung bị gỡ vẫn làm và hoàn thành được; lượt nộp sau khi bài giao đóng không tính; bài tập ngữ pháp tách khỏi ngân hàng câu hỏi đề thi; điểm ngữ pháp không dùng chủ đề của kanji và từ | 6.3, BR-23, BR-24, BR-27, BR-31, BR-32 |

### 10.2 Đề xuất đã chốt (06/12/2026)

Nhóm đồng ý cả 10 đề xuất. Cột cuối ghi phương án đã cân nhắc và không chọn, để giải thích khi được hỏi.

| ID | Đã chốt | Ở đâu | Phương án không chọn |
| --- | --- | --- | --- |
| P-01 | Lịch ôn Leitner 5 mức, khoảng ôn 1, 2, 4, 8, 16 ngày; thuộc = mức ≥ 4 | BR-13 | SM-2 hoặc FSRS: chính xác hơn nhưng khó giải thích và khó test |
| P-02 | Lượt viết đạt khi tổng nét sai ≤ 2 và không xem gợi ý | BR-14 | Bắt buộc 0 lỗi: khắt khe với người mới |
| P-03 | Streak tăng khi có ít nhất 1 lượt luyện trong ngày | BR-16 | Phải đạt mục tiêu ngày: tạo động lực hơn nhưng dễ mất streak |
| P-04 | Bảng XP; giới hạn 3 lượt có XP mỗi mục mỗi ngày; đề chỉ cộng XP lượt đầu trong ngày | BR-17 | Không giới hạn: người học có thể cày XP |
| P-05 | Quy đổi điểm tuyến tính theo số câu đúng | BR-25 | JLPT thật dùng thang chuẩn hóa không công bố, nên không thể làm giống hoàn toàn |
| P-06 | Thay bằng D-09 ở v1.1. Bản cũ: người duyệt nội dung phải là Content Manager khác người tạo | BR-24 | Content Manager đăng ngay, Admin hậu kiểm: phương án này được chọn ở v1.1 |
| P-07 | Lớp tối đa 50 học viên; nộp trễ vẫn nhận nhưng ghi "Trễ" | BR-30, BR-31 | Chặn nộp sau hạn |
| P-08 | Giao diện chỉ tiếng Việt ở phase 1 | NFR-05 | Song ngữ Việt–Anh: gấp đôi việc văn bản giao diện |
| P-09 | Điểm ngữ pháp có mã cố định và nhiều phiên bản, để sửa nội dung mà không mất tiến độ người học | BR-27 | Cho sửa nhỏ nội dung đã PUBLISHED mà không cần duyệt lại: đơn giản hơn nhưng mất luồng duyệt cho các sửa đó |
| P-10 | Đề rút gọn tối thiểu 5 câu mỗi phần, chấm cùng thang, ghi "đỗ/trượt dự kiến" | BR-23, BR-25 | Đề rút gọn chỉ hiện % đúng, không báo đỗ/trượt |

### 10.3 Giả định

- **Kana:** mỗi bảng có 46 chữ cơ bản và 25 chữ có dấu là mục học; âm ghép chỉ có trong bảng và quiz.
- **Kanji và từ vựng:**
  - Theo danh sách cộng đồng, N5 có khoảng 100 kanji và 700–800 từ.
  - N4 thêm khoảng 200 kanji và khoảng 700 từ, tổng khoảng 300 kanji và 1.500 từ.
  - JLPT không công bố danh sách chính thức từ năm 2010, nên nhóm chọn một danh sách và ghi nguồn. Chủ đề do nhóm tự chia.
- **Nghĩa tiếng Việt:** JMdict và KANJIDIC2 chỉ có nghĩa tiếng Anh. Nghĩa tiếng Việt được dịch có AI hỗ trợ, mang nhãn "chưa kiểm" cho tới khi Content Manager xác nhận (BR-20).
- **Âm Hán-Việt:** lấy từ trường cách đọc tiếng Việt của KANJIDIC2. Kanji Nhật có dạng viết khác chữ Hán (ví dụ 学/學, 気/氣) cần đối chiếu tay.
- **Câu ví dụ:** lấy từ Tatoeba hoặc tự soạn. Furigana lấy từ JmdictFurigana.
- **Đề thi và ngữ pháp:** nhóm tự soạn, có AI hỗ trợ theo D-08. Mức tối thiểu để demo theo mục 2.2, được dùng đề rút gọn.
- **Hậu kiểm:** Admin đọc được tiếng Nhật từ trình độ N4 để hậu kiểm đề và ngữ pháp.
- **Audio:** mọi audio dùng trong đề và bài nghe được sinh sẵn bằng TTS (hoặc thu âm), rồi tải lên. Hệ thống không đọc trực tiếp lúc người học làm bài.
- **Chấm nét (rủi ro kỹ thuật lớn nhất):** thư viện chấm nét phổ biến (Hanzi Writer) không đọc trực tiếp dữ liệu KanjiVG. Nhóm làm spike ở tuần 1: chấm thử 10 kana và 10 kanji. Nếu không đạt, phương án dự phòng là chấm theo thứ tự nét và hướng nét đơn giản.

### 10.4 Ngoài phase 1 (backlog)

- JLPT N3 trở lên.
- Thanh toán học phí lớp; gói trả phí.
- Giáo viên tự soạn câu hỏi riêng.
- Chấm phát âm.
- Gõ tiếng Nhật trong bài tập.
- Học qua video phụ đề.
- Trò chơi thứ hai trở đi.
- Bưu thiếp, sticker mở khóa theo mốc.
- Giao diện đổi màu theo giờ.
- Ứng dụng di động gốc.

### 10.5 Bước tiếp theo

1. Đã xong: rà soát và đóng băng v1.0 (06/12/2026).
2. Spike chấm nét kana và kanji (tuần 1, song song với bước 3).
3. Chọn và kiểm tra giấy phép bộ dữ liệu (NFR-09).
4. Thiết kế CSDL: thực thể lấy từ mục 3 và 6, ràng buộc lấy từ mục 7.
5. Viết OpenAPI từ mục 8.
6. Viết kế hoạch test: mỗi BR có ít nhất một ca.
7. Đã xong (v1.3): chia việc theo 5 luồng ở mục 5, mỗi thành viên một luồng. Mỗi người thiết kế bảng, API và ca test cho các FR của luồng mình; chủ sở hữu thành phần dùng chung viết API của thành phần đó trước.

## 11. Lịch sử thay đổi

| Phiên bản | Ngày | Nội dung |
| --- | --- | --- |
| 0.2 | 06/12/2026 | Bản đầu cho tiếng Nhật, JLPT N5 (Must) và N4 (Should) |
| 0.3 | 06/12/2026 | Áp báo cáo rà soát lần 1 (bảng dưới) |
| 0.4 | 06/12/2026 | Nhóm chốt P-01 đến P-10 |
| 0.5 | 06/12/2026 | Áp báo cáo rà soát lần 2 (bảng cuối mục) |
| 1.0 | 06/12/2026 | Rà lần 3; sửa câu chữ BF-02, BF-04; đóng băng |
| 1.1 | 06/12/2026 | Đổi sang hậu kiểm (D-09, thay P-06). Sửa BF-03, sơ đồ luồng, 6.3, 6.7, BR-13, BR-20 đến BR-24, BR-27, BR-32, BR-34, FR-208 (lên Must), FR-505, FR-604, FR-807 đến FR-809, NFR-02; thêm FR-610. CSDL bị ảnh hưởng: bảng nội dung (bỏ trạng thái chờ duyệt và từ chối, thêm HIDDEN và nhãn hậu kiểm), bảng báo lỗi (thêm loại nội dung và người xử lý) |
| 1.2 | 08/12/2026 | Chỉ thêm sơ đồ, không đổi BR, FR, NFR. Mục 5: thay sơ đồ tổng hợp bằng sơ đồ quan hệ 5 luồng và bảng tóm tắt; thêm sơ đồ chi tiết cho BF-01 đến BF-05 (theo vai trò). Mục 6: thêm sơ đồ trạng thái cho 6.1 đến 6.7. Không ảnh hưởng CSDL |
| 1.3 | 08/12/2026 | Chia lại 5 luồng theo mảng nội dung (D-10): BF-01 Tài khoản và quản trị, BF-02 Kana, luyện viết và ôn tập, BF-03 Kanji, từ vựng và báo lỗi, BF-04 Ngữ pháp và đề JLPT, BF-05 Giáo viên và lớp học. Mỗi luồng một thành viên; mỗi FR thuộc một luồng (FR-702 tách hai phần); bảng phân luồng có số transaction ước lượng mỗi người (tổng khoảng 152, 120 Must); thêm bảng thành phần dùng chung; thêm sơ đồ BF-01b (đăng nhập), viết lại sơ đồ BF-02a, BF-03, BF-04a. Các mã BF ở các dòng lịch sử cũ hơn dùng cách đánh số cũ. Bịt chỗ hở (D-11): 6.3 (xóa DRAFT, HIDDEN sang ARCHIVED, cờ bị gỡ cho câu hỏi), BR-13, BR-23, BR-24 (ý 5–7), BR-27, BR-31 (ý 6–7), BR-32, BR-35, FR-102, FR-501, FR-502, FR-603, FR-610, FR-706, FR-803. CSDL bị ảnh hưởng: câu hỏi và nhóm câu hỏi thêm cờ bị gỡ và lý do; điểm ngữ pháp bỏ chủ đề, thêm số thứ tự trong cấp; bài tập ngữ pháp gắn với phiên bản ngữ pháp, tách khỏi ngân hàng câu hỏi đề thi; bài giao cho sửa hạn nộp |

### Thay đổi ở v0.3 so với v0.2

| Nhóm | Thay đổi |
| --- | --- |
| Bảo mật | Thêm cờ email đã xác minh; Google liên kết vào tài khoản chưa xác minh thì xóa mật khẩu cũ (BR-07, BR-08) |
| Ưu tiên | Ngữ pháp FR-501, FR-502, FR-503 lên Must cho khớp mục 2.2. Nhân bản (FR-605) lên Must. FR-207 thêm việc xác nhận nghĩa do AI dịch |
| Mô hình nội dung | Thêm nhóm câu hỏi (BR-22, FR-602); đề rút gọn (BR-23, BR-25, P-10); phiên bản ngữ pháp giữ nguyên tiến độ (BR-27, FR-505, P-09); trường Nguồn |
| Tiến độ học | Thêm bảng lượt đạt theo loại mục (BR-35); mục ở mức 0 làm sai vẫn ở mức 0 (BR-13); quiz cách đọc hỏi theo từ (BR-15); định nghĩa lượt luyện cho streak (mục 3, BR-16); chặn cày XP bằng đề (BR-17); quiz chọn 5, 10 hoặc 20 câu |
| Thi thử | Mỗi chế độ một lượt đang làm; làm lần lượt từng phần, không quay lại (BR-26) |
| Lớp học | Thêm vòng đời bài làm (6.6) và tiêu chí hoàn thành cho bộ ngữ pháp (BR-31); đề sinh tự động không cần duyệt, chỉ dùng trong lớp (BR-32); báo trước dữ liệu giáo viên thấy (BR-33); khôi phục giáo viên không tự mở lại lớp (BR-28) |
| Quản trị | Nhật ký thao tác 180 ngày (BR-34, FR-111); thông báo trong ứng dụng (FR-809); góp ý chung (FR-112) |
| Học từ trang tham khảo | Chủ đề làm chặng, gợi ý thứ tự nhưng không khóa (BF-02, FR-205); chế độ Nghe rồi viết (FR-307); mẹo nhớ kanji (FR-209); kiểu lưới viết (FR-107); trang ghi nguồn và tuyên bố không liên kết JLPT (FR-905) |
| Dữ liệu | Nguồn nghĩa tiếng Việt, câu ví dụ, furigana, âm Hán-Việt; audio sinh sẵn; spike chấm nét (mục 4, 10.3) |

### Thay đổi ở v0.5 (sau khi rà v0.4)

| Nhóm | Thay đổi |
| --- | --- |
| Luồng Must không phụ thuộc Should | Quiz từ vựng FR-405 lên Must; ôn ngữ pháp gộp vào FR-503 (xóa FR-504); thêm FR-210 quản lý chủ đề (Must). FR-604, FR-606 áp cho cả ngữ pháp |
| Lỗ hổng | Giáo viên bị tạm ngưng không nộp đơn mới (BR-28); nhập lại không ghi đè dữ liệu đã sửa tay (BR-19); Google không đăng nhập vào tài khoản Content Manager, Admin (BR-08); Admin cuối cùng không xóa được (BR-09); học viên bị xóa không tự vào lại lớp (BR-33) |
| Thi thử | Phần sau tự tính giờ khi phần trước nộp; thêm trạng thái ABANDONED (6.4, BR-26) |
| Định nghĩa | Câu hỏi cách đọc tính cho từ (BR-15, BR-35); tiêu chí hoàn thành bài giao (BR-31); lớp lưu trữ thì đóng bài giao (BR-30); khóa sửa câu hỏi khi đề chờ duyệt (BR-22); đề đầy đủ theo Phụ lục A (BR-23) |
| Nhỏ | Sửa tham chiếu lượt đạt; định nghĩa xong bảng, chủ đề đang học; Guest xem bảng giáo viên; ngoại lệ lộ email khi đăng ký; giả định cần 2 Content Manager |

## Phụ lục A. Cấu trúc đề đầy đủ

Thời gian dưới đây theo hiểu biết của nhóm về đề JLPT hiện hành. Trang jlpt.jp đang bảo trì ngày 06/12/2026 nên chưa đối chiếu được. Nhóm phải đối chiếu và điền số câu trước khi soạn đề đầy đủ.

| Cấp | Phần | Thời gian (phút) | Số câu |
| --- | --- | --- | --- |
| N5 | Từ vựng và chữ (文字・語彙) | 20 | Cần điền theo jlpt.jp |
| N5 | Ngữ pháp và đọc hiểu (文法・読解) | 40 | Cần điền theo jlpt.jp |
| N5 | Nghe (聴解) | 30 | Cần điền theo jlpt.jp |
| N4 | Từ vựng và chữ (文字・語彙) | 25 | Cần điền theo jlpt.jp |
| N4 | Ngữ pháp và đọc hiểu (文法・読解) | 55 | Cần điền theo jlpt.jp |
| N4 | Nghe (聴解) | 35 | Cần điền theo jlpt.jp |
