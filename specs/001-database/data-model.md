<<<<<<< HEAD
# Data model — CSDL phase 1 (bản gọn 26 bảng)
=======
# Data model — CSDL phase 1 (26 bảng sau V003)
>>>>>>> 3736e2896d2e91baf556b021f553355e0f60abdd

**Dự án:** Komorebi — Ứng dụng học tiếng Nhật JLPT N5–N4 (SWP391-G6)
**Nguồn yêu cầu:** Đặc tả requirement v1.3 (08/12/2026), phạm vi Must + Should
**Người thiết kế CSDL:** Lê Thành Tuyên · **Ngày:** 09/12/2026
**Hệ quản trị:** PostgreSQL 16 (Azure Database for PostgreSQL Flexible Server)

File nguồn sự thật (DB first, không sinh bảng từ code):

| File | Nội dung |
|---|---|
| `db/migration/V001__init.sql` | 25 bảng, 7 view, 2 hàm, không trigger |
| `db/migration/V002__seed_kana.sql` | 142 kana học (46 cơ bản + 25 có dấu, mỗi bảng) + 66 âm ghép |
| `db/migration/V003__question_topics.sql` | Thêm chủ đề câu hỏi BF-04, câu cũ có thể chưa gán |
| `db/roles.sql` | Tài khoản ứng dụng `jlpt_app` quyền hẹp |
| `db/migration/V003__question_topics.sql` | Thêm chủ đề câu hỏi theo cấp và khóa ngoại ghép vào ngân hàng đề |
| `db/test_schema.sql` | 116 ca kiểm thử ràng buộc (chạy trong giao dịch, ROLLBACK) |
| `specs/001-database/erd/` | ERD tổng quan + 4 ERD theo luồng (PNG, SVG) |

---

## 1. Nguyên tắc thiết kế

Ký hiệu nguồn: **[W]** Watt & Eng, *Database Design* 2nd ed. · **[K]** Karwin, *SQL Antipatterns* Vol.1.

| # | Nguyên tắc | Áp dụng trong lược đồ |
|---|---|---|
| 1 | Toàn vẹn thực thể: mọi bảng có khóa chính [W ch.9], không thêm cột `id` vô nghĩa khi đã có khóa tự nhiên [K ID Required] | Bảng giao dùng khóa ghép: `mastery (learner_id, item_id)`, `question_option (question_id, option_no)`, `class_member (classroom_id, learner_id)` |
| 2 | Toàn vẹn tham chiếu: mọi tham chiếu là khóa ngoại khai báo [W ch.9], [K Keyless Entry] | 60 khóa ngoại. Khóa ngoại ghép giữ quy tắc chéo bảng (mục 4) |
| 3 | Toàn vẹn miền: giá trị hợp lệ chặn bằng CHECK [W ch.9]; tập giá trị ít đổi dùng CHECK thay bảng tra cứu [K 31 Flavors, phần "Legitimate Uses"] | Trạng thái, loại, cấp, phần đề là CHECK |
| 4 | Chuẩn hóa tới 3NF [W ch.12]; thuộc tính đa trị cần truy vấn từng phần tử thì tách bảng [W 1NF], [K Jaywalking] | `item_meaning`, `question_option`, `assignment_item`, `exam_question` |
| 5 | Thuộc tính suy ra không lưu, tính bằng view [W ch.8] | XP, cấp người học, streak, % thuộc, điểm đề, cờ "Trễ", hàng đợi ôn |
| 6 | Không "cột loại + id" trỏ nhiều bảng [K Polymorphic Associations] | Báo lỗi, nhật ký, câu ví dụ dùng nhiều khóa ngoại thật + `CHECK (num_nonnulls(...) = 1)` |
| 7 | Không lưu thuộc tính dạng hàng [K Entity-Attribute-Value] | `item_change.field_name` chỉ là nhật ký sửa, danh sách trường cố định bằng CHECK |
| 8 | Không FLOAT cho giá trị cần chính xác [K Rounding Errors] | Điểm đề tính bằng NUMERIC rồi làm tròn |
| 9 | Không lưu mật khẩu đọc được [K Readable Passwords] | `password_hash` chỉ nhận chuỗi bcrypt (CHECK bằng regex); OTP chỉ lưu bản băm |
| 10 | File để ở object storage, CSDL lưu khóa file [K Phantom Files, phần "Legitimate Uses"] | `avatar_key`, `audio_key`, `image_key` |
| 11 | Tìm kiếm chuỗi con có chỉ mục, không `LIKE '%x%'` quét bảng [K Poor Man's Search Engine] | GIN `pg_trgm` + `unaccent` cho tra cứu (FR-202, NFR-01) |
| 12 | Chỉ mục theo truy vấn thật [K Index Shotgun, quy trình MENTOR] | Mỗi chỉ mục có comment ghi FR hoặc màn hình dùng nó |

---

## 2. Từ 44 bảng xuống 25 bảng

Bản đầu (44 bảng, 29 trigger) đúng nguyên tắc nhưng quá nặng cho nhóm 5 người và hạn trình bày. Bản gọn giữ nguyên các ràng buộc toàn vẹn khai báo, gộp những bảng mà sách cho phép gộp, và chuyển các quy tắc luồng nhiều bước sang service.

| Bản cũ | Bản gọn | Căn cứ |
|---|---|---|
| `kana`, `kana_combo`, `kanji`, `word`, `grammar_point` (+ bảng cha `study_item`) | Một bảng `study_item` có cột `item_type` | [K] chương EAV, lời giải "Single Table Inheritance": các loại con có ít cột riêng, cùng vai trò (có mức thuộc, được luyện, được giao, được báo lỗi). CHECK bảo đảm mỗi loại có đúng cột của loại đó |
| `learner_setting` | Cột trong `user_account` | [W] ch.10: quan hệ 1:1 bắt buộc gộp vào một bảng |
| `kanji_reading` | Cột `onyomi`, `kunyomi` dạng văn bản | [K] Jaywalking, "Legitimate Uses": danh sách chỉ để hiển thị và tìm chuỗi con, không truy vấn từng cách đọc |
| `kanji_meaning`, `word_meaning` | `item_meaning` | Cùng cấu trúc; giữ là bảng riêng vì BR-15 và FR-202 xét từng nghĩa |
| `word_example`, `grammar_example` | `example_sentence` | Cùng cấu trúc; 2 khóa ngoại thật + CHECK đúng một [K Polymorphic Associations] |
| `grammar_exercise`, `grammar_exercise_option` | `question`, `question_option` có `grammar_version_id` | Cùng cấu trúc câu hỏi 4 lựa chọn (BR-22, BR-27). Bài tập không có cấp và phần nên khóa ngoại ghép của `exam_question` chặn đưa bài tập vào đề |
| `exam_section`, `exam_attempt_section` | Cột `*_minutes` trong `exam`; `part1_submitted_at`, `part2_submitted_at` trong `exam_attempt` | [K] Multicolumn Attributes, "Legitimate Uses": đúng 3 phần cố định, mỗi cột là một thuộc tính khác nhau |
| `dictionary_change` | `item_change` | Đổi tên theo `study_item` |
| `jlpt_level`, `jlpt_section` | CHECK + hằng số trong service | [K] 31 Flavors, "Legitimate Uses": tập giá trị không đổi |
| `exam_blueprint` | Cấu hình service (`appsettings.json`) | Phụ lục A chưa chốt số câu (Q-06); cấu hình dễ đổi hơn bảng |
| `teacher_specialty`, `teacher_application_specialty` | Cột `specialty`, `region` dạng văn bản | Requirement không yêu cầu lọc theo danh mục chuẩn (Q-05) |
| `status_transition` + 29 trigger | Service backend + test | Xem mục 5 |

### Bổ sung sau khi đối chiếu bản thiết kế tham khảo `SWP_BL5.sql` (09/12)

Bản tham khảo (34 bảng) có vài ý đúng requirement mà bản gọn còn thiếu. Đưa vào bằng cột và ràng buộc, không thêm bảng:

| Bổ sung | Ở đâu | Yêu cầu |
|---|---|---|
| Nhóm chữ dễ nhầm (シ/ツ, ソ/ン, ね/れ/わ…), 15 nhóm, 33 chữ | `study_item.confusable_group` + seed V002 | BR-15: quiz kana ưu tiên phương án nhiễu dễ nhầm |
| Khóa file nét SVG (KanjiVG) cho kana đơn và kanji, bắt buộc có | `study_item.stroke_svg_key` | FR-201, FR-203: tô, viết, hoạt ảnh thứ tự nét |
| Nguồn nhân bản | `exam.cloned_from_id`, `question.cloned_from_id`, `question_group.cloned_from_id` | FR-605 (Must): nhân bản để sửa nội dung đã đăng hoặc đã gỡ |
| Cờ chặn tách khỏi trạng thái REMOVED | `class_member.is_blocked` | BR-33: Teacher bỏ chặn thì học viên được vào lại bằng mã |
| Bài làm trỏ tới lượt làm đề của chính học viên | `submission.exam_attempt_id` | BR-31, 6.6: kết quả bài giao đề |

Không lấy từ bản tham khảo: bảng cho tính năng Could (huy hiệu, tài nguyên tham khảo, góp ý chung), cột lặp hoặc suy ra được (`manually_edited_fields`, `last_practiced_at`, `romaji` của kanji, từ), và `audit_logs` dạng `target_type + target_id` ([K] Polymorphic Associations).

Đồng thời vá một lỗ hổng cả hai bản đều có: trước đây có thể lưu đáp án cho một câu không nằm trong đề của lượt làm. Nay `exam_answer` có thêm `exam_id` và hai khóa ngoại ghép (mục 4).

---

## 3. Danh mục 26 bảng

### BF-01 Tài khoản, thông báo, nhật ký (3 bảng)

| Bảng | Vai trò | Ràng buộc chính |
|---|---|---|
| `user_account` | Tài khoản + cài đặt học (FR-107). Teacher không phải loại tài khoản: là Learner có đơn APPROVED | Email duy nhất không phân biệt hoa thường (BR-01); bcrypt (NFR-02); CM/Admin không đăng nhập Google (BR-08d); DELETED thì không còn dữ liệu cá nhân nhưng giữ dòng (BR-10) |
| `notification` | Thông báo trong ứng dụng (FR-809) | Loại sự kiện thuộc danh sách CHECK |
| `audit_log` | Nhật ký thao tác quản trị (BR-34) | Đối tượng là đúng một trong 6 khóa ngoại; ứng dụng chỉ thêm và đọc |

### BF-02, BF-03 Mục học, tiến độ, báo lỗi (8 bảng)

| Bảng | Vai trò | Ràng buộc chính |
|---|---|---|
| `topic` | Chủ đề của kanji và từ trong một cấp (FR-210) | Thứ tự duy nhất trong cấp |
| `study_item` | Kana (gồm âm ghép), kanji, từ, điểm ngữ pháp (BR-12) | Cột theo loại (CHECK); chủ đề cùng cấp qua khóa ngoại ghép (BR-19); kana thuộc cấp INTRO; mã điểm ngữ pháp duy nhất (BR-27); kana đơn và kanji bắt buộc có dữ liệu nét; chỉ kana đơn có nhóm dễ nhầm (BR-15) |
| `item_meaning` | Nghĩa tiếng Việt, mỗi nghĩa một dòng | Không trùng nghĩa trong một mục |
| `example_sentence` | Câu ví dụ có furigana của từ hoặc của phiên bản ngữ pháp | Đúng một chủ; câu Tatoeba có mã nguồn (NFR-09) |
| `item_change` | Lịch sử sửa kanji, từ (BR-20) | Trường sửa thuộc danh sách cố định; ứng dụng chỉ thêm |
| `mastery` | Mức thuộc 1–5 và hạn ôn (BR-12, BR-13). Không có dòng = mức 0 | Mức 1–5 |
| `practice_attempt` | Lượt viết, câu quiz, lượt ôn ngữ pháp | `client_attempt_id` chống ghi trùng (NFR-03); lượt viết đạt chỉ khi nét sai ≤ 2 và không xem gợi ý (BR-14); lượt Tô không xét đạt (BR-35) |
| `content_report` | Báo lỗi nội dung (BR-21) | Đúng một nội dung; tối đa một báo lỗi OPEN mỗi người mỗi nội dung; xử lý phải có ghi chú |

### BF-04 Ngữ pháp, ngân hàng câu hỏi, đề, làm đề (9 bảng)

| Bảng | Vai trò | Ràng buộc chính |
|---|---|---|
| `grammar_version` | Phiên bản điểm ngữ pháp (BR-27) | Tối đa một DRAFT và một bản đang dùng mỗi điểm; nguồn Tham khảo phải ghi rõ (BR-22); gỡ phải có người, lúc, lý do (BR-24) |
| `question_topic` | Chủ đề câu hỏi BF-04 theo cấp | Tên không trùng trong cấp; khóa ngoại ghép bảo đảm câu cùng cấp. Câu cũ có thể chưa gán. |
| `question_group` | Đoạn văn, audio, hình dùng chung (BR-22) | Có ít nhất một tài liệu; ghi nguồn nhân bản (FR-605) |
<<<<<<< HEAD
| `question` | Câu ngân hàng đề hoặc bài tập ngữ pháp | Câu ngân hàng có cấp, phần, nguồn; bài tập thì không (và không nhân bản, sửa bằng phiên bản mới); câu Nghe đứng riêng có audio; câu trong nhóm cùng cấp, cùng phần với nhóm; chủ đề câu hỏi cùng cấp, không áp dụng cho bài tập ngữ pháp |
=======
| `question_topic` | Chủ đề câu hỏi N5 hoặc N4 (BR-22 mở rộng) | Tên không rỗng và duy nhất theo cấp sau khi bỏ khoảng trắng hai đầu và chuyển chữ thường. Không xóa khi còn câu tham chiếu. |
| `question` | Câu ngân hàng đề hoặc bài tập ngữ pháp. `question_topic_id` có thể NULL. Chỉ câu ngân hàng mới được gán một chủ đề cùng cấp (BR-27). | Câu ngân hàng có cấp, phần, nguồn; bài tập thì không (và không nhân bản, sửa bằng phiên bản mới); câu Nghe đứng riêng có audio; câu trong nhóm cùng cấp, cùng phần với nhóm |
>>>>>>> 3736e2896d2e91baf556b021f553355e0f60abdd
| `question_option` | 4 lựa chọn | Số 1–4; đúng 1 lựa chọn đúng |
| `exam` | Đề FULL, SHORT, GENERATED | Mỗi phần > 0 phút (BR-23); đề GENERATED không có trạng thái (BR-32) và không nhân bản; ghi nguồn nhân bản (FR-605) |
| `exam_question` | Câu trong đề | Câu cùng cấp với đề, đúng phần của nó (BR-23) — khóa ngoại ghép |
| `exam_attempt` | Lượt làm đề (BR-26) | Một lượt IN_PROGRESS mỗi đề mỗi chế độ; phần 2 không nộp trước phần 1; lượt bỏ không có XP |
| `exam_answer` | Đáp án đã chọn (FR-607) | Đúng đề của lượt, câu nằm trong đề đó, lựa chọn thuộc câu đó — ba khóa ngoại ghép |

### BF-05 Giáo viên và lớp học (6 bảng)

| Bảng | Vai trò | Ràng buộc chính |
|---|---|---|
| `teacher_application` | Đơn giáo viên; đơn APPROVED là hồ sơ công khai (BR-28, BR-29) | Tối đa một đơn PENDING/APPROVED/SUSPENDED mỗi người; từ chối và tạm ngưng phải có lý do |
| `classroom` | Lớp (BR-30) | Mã tham gia 6 ký tự, duy nhất |
| `class_member` | Thành viên lớp (BR-33) | ACTIVE, LEFT, REMOVED; rời thì có thời điểm; chỉ người bị xóa mới bị chặn (`is_blocked`), bỏ chặn thì vẫn ở ngoài lớp |
| `assignment` | Bài giao (BR-31, BR-32) | Hạn nộp sau lúc giao; loại đề phải có đề; đề tự sinh chỉ thuộc một bài giao |
| `assignment_item` | Chữ hoặc điểm ngữ pháp trong bộ bài giao | Bảng giao M:N |
| `submission` | Bài làm (vòng đời 6.6) | Học viên phải là thành viên lớp của bài giao — 2 khóa ngoại ghép; bài giao đề trỏ tới lượt làm đề của chính học viên đó |

### View (thuộc tính suy ra)

| View | Tính gì | Quy tắc |
|---|---|---|
| `v_teacher` | Bảng giáo viên, ẩn trường không công khai | BR-02, BR-29 |
| `v_learner_xp` | Tổng XP, cấp = XP ÷ 500 + 1 | BR-17 |
| `v_learner_streak` | Streak hiện tại và kỷ lục, theo ngày giờ Việt Nam | BR-16, NFR-06 |
| `v_due_item` | Hàng đợi ôn hôm nay, bỏ điểm ngữ pháp không còn bản PUBLISHED | BR-13, BR-24 (6) |
| `v_learner_progress` | % thuộc theo chủ đề, cấp, bảng kana | BR-18 |
| `v_exam_attempt_score` | Điểm 0–120 + 0–60, đỗ/trượt, đỗ dự kiến với đề rút gọn | BR-25, BR-26 |
| `v_submission` | Bài làm kèm cờ "Trễ" | BR-31 (3) |

---

## 4. Ba kỹ thuật giữ quy tắc chéo bảng không cần trigger

1. **Khóa ngoại ghép** — tham chiếu thêm cột ngữ cảnh để hai bảng phải khớp nhau:
   `study_item (topic_id, level_code) → topic` (chủ đề cùng cấp),
   `exam_question (question_id, level_code, section_code) → question` (câu cùng cấp, đúng phần; bài tập ngữ pháp có cấp NULL nên không khớp),
   `submission (classroom_id, learner_id) → class_member` (chỉ thành viên lớp mới có bài làm),
   `submission (exam_attempt_id, learner_id) → exam_attempt` (lượt làm đề phải của chính học viên đó),
   `exam_answer (exam_attempt_id, exam_id) → exam_attempt` và `exam_answer (exam_id, question_id) → exam_question` (chỉ trả lời câu nằm trong đề của lượt).
2. **Unique có điều kiện** — giới hạn "tối đa một … đang …":
   `ux_grammar_version_draft`, `ux_grammar_version_current`, `ux_exam_attempt_open`, `ux_teacher_application_live`, `ux_content_report_open`, `ux_question_option_correct`, `ux_assignment_generated_exam`.
3. **CHECK nhiều cột** — trạng thái kéo theo cột bắt buộc: ví dụ `status = 'HIDDEN'` thì phải có `hidden_by`, `hidden_at`, `hidden_reason`; `num_nonnulls(...) = 1` cho liên kết đúng một đối tượng.

---

## 5. Phân công CSDL và service

**CSDL giữ:** dữ liệu luôn hợp lệ dù được ghi từ đâu — khóa, khóa ngoại, unique, CHECK, quyền tài khoản.
**Service backend giữ:** luồng nhiều bước, quy tắc cần đếm hoặc so sánh nhiều dòng, và việc theo thời gian.

Đánh đổi: quy tắc ở service không được bảo đảm nếu ai đó ghi SQL trực tiếp. Bù lại bằng: (1) ứng dụng chỉ dùng tài khoản `jlpt_app` (không có quyền DDL, không sửa hay xóa nhật ký); (2) mỗi quy tắc service có unit test; (3) mỗi thao tác nhiều bước chạy trong một giao dịch `@Transactional`.

Các phần service phải làm (gợi ý tên lớp):

| Việc | Quy tắc | Gợi ý cài đặt |
|---|---|---|
| Chuyển trạng thái theo vòng đời mục 6.1–6.7 | Tài khoản, đơn GV, đề, ngữ pháp, lượt làm đề, bài làm, lớp | Một `enum` + bảng chuyển hợp lệ cho mỗi vòng đời (`AccountStatus.canMoveTo(...)`), test đủ cặp |
| Luôn còn ít nhất một Admin ACTIVE | BR-09 | `AdminGuard` đếm Admin ACTIVE trong cùng giao dịch, khóa dòng bằng `SELECT … FOR UPDATE` |
| Điều kiện đăng đề: đủ 3 phần, đủ số câu, câu chưa bị gỡ | BR-23 (2) | `ExamPublishValidator`, số câu lấy từ cấu hình |
| Đăng phiên bản ngữ pháp mới: lưu trữ bản cũ rồi đăng bản mới | BR-27 | Hai lệnh UPDATE trong một giao dịch (unique index chặn nếu quên bước 1) |
| Không sửa câu hỏi, đề, phiên bản đã đăng | BR-23, BR-27 | Service từ chối; muốn sửa thì tạo bản mới |
| Lớp tối đa 50 học viên; GV không vào lớp mình; lớp ARCHIVED chỉ đọc | BR-30 | `ClassroomService.join()` khóa dòng lớp rồi đếm |
| Chặn vào lại khi bị xóa khỏi lớp | BR-33 | Kiểm `class_member.status = 'REMOVED'` |
| Đếm sai mật khẩu, khóa tạm 15 phút, OTP | BR-04, BR-07 | `AuthService` |
| Chấm lượt luyện, tính mức thuộc và hạn ôn Leitner | BR-13, BR-14, BR-35 | `MasteryService` ghi `practice_attempt` và `mastery` trong một giao dịch |
| Tính XP (3 lượt mỗi mục mỗi ngày, chỉ lượt nộp đầu của đề) | BR-17 | `XpService` ghi `xp_awarded` lúc chấm |
| Chọn câu quiz và phương án nhiễu | BR-15 | `QuizService` dùng `item_meaning`; với kana ưu tiên chữ cùng `confusable_group` |
| Nhân bản đề, câu hỏi, nhóm câu hỏi | FR-605 | `CloneService` sao chép thành DRAFT mới, ghi `cloned_from_id` |
| Bài làm của bài giao đề trỏ tới đúng lượt làm đề của đề được giao | BR-31 | `AssignmentService` kiểm `exam_attempt.exam_id = assignment.exam_id` (CSDL chỉ bảo đảm lượt là của chính học viên) |
| Đồng hồ thi thử theo giờ máy chủ | BR-26 | `ExamAttemptService` so `started_at`, `partN_submitted_at` với số phút của đề |
| Sinh đề tự động | BR-32 | `ExamGenerator` tạo `exam` loại GENERATED + `exam_question` |
| Ghi nhật ký cho mọi thao tác quản trị | BR-34 | Cùng giao dịch với thao tác |
| Ghi lịch sử sửa kanji, từ; nhập file không ghi đè trường đã sửa tay | BR-19, BR-20 | `DictionaryImportService` tra `item_change` có `change_source = 'MANUAL'` |
| Job định kỳ | BF-01 bước 8, BR-31, NFR-08 | `@Scheduled`: xóa hẳn tài khoản sau 30 ngày; đóng bài giao quá hạn, đặt MISSED; xóa nhật ký quá 180 ngày; nhắc hạn bài giao |

---

## 6. Ma trận quy tắc nghiệp vụ

**CSDL** = ràng buộc chặn dữ liệu sai (có ca kiểm thử trong `db/test_schema.sql`). **View** = tính từ dữ liệu. **Service** = code backend ASP.NET Core (test ở backend).

| BR | Nội dung ngắn | CSDL / View | Service |
|---|---|---|---|
| BR-01 | Email duy nhất | `ux_user_account_email` (lower) | — |
| BR-02 | Tự đăng ký chỉ tạo Learner; CM/Admin do Admin tạo | `account_type` CHECK, `must_change_password` | Chỉ Admin tạo CM/Admin; không đổi loại |
| BR-03 | Trạng thái chặn đăng nhập | `status` CHECK | Luồng đăng nhập |
| BR-04 | Khóa tạm sau 5 lần sai | Cột đếm, `locked_until` | Đếm, khóa, mở khóa |
| BR-05 | Thông báo không lộ email | — | Thông báo lỗi |
| BR-06 | Độ mạnh mật khẩu | — (CSDL chỉ thấy bản băm) | Kiểm khi đặt mật khẩu |
| BR-07 | OTP 6 số, 10 phút, sai 5 lần | Một cặp cột OTP = chỉ một mã hiệu lực | Sinh, băm, kiểm |
| BR-08 | Đăng nhập Google | (d) `ck_user_account_staff_login` | (a)–(c) |
| BR-09 | Luôn còn một Admin ACTIVE | — | `AdminGuard` |
| BR-10 | Xóa hẳn vẫn giữ kết quả lớp | `ck_user_account_personal` (giữ dòng, xóa dữ liệu cá nhân) | Kiểm GV còn lớp ACTIVE |
| BR-11 | Guest không lưu kết quả | — | Không ghi khi chưa đăng nhập |
| BR-12 | Mức thuộc 0–5 mỗi mục | `mastery` 1–5, khóa (learner, item) | — |
| BR-13 | Lịch ôn Leitner | `due_on`, `v_due_item` | Tính mức và hạn |
| BR-14 | Lượt viết đạt | `ck_practice_attempt_write_pass` | Chấm nét |
| BR-15 | Quiz 4 phương án | `item_meaning` từng nghĩa; `confusable_group` cho kana | Chọn câu, nhiễu |
| BR-16 | Streak theo giờ Việt Nam | `v_learner_streak`, `vn_date()`, `daily_goal` 1–20 | — |
| BR-17 | XP và cấp | `xp_awarded`, `v_learner_xp` | Giới hạn 3 lượt/ngày, lần nộp đầu |
| BR-18 | % thuộc | `v_learner_progress` | — |
| BR-19 | Cấp và chủ đề của mục | `fk_study_item_topic`, `ck_study_item_level` | Nhập file |
| BR-20 | Lịch sử sửa từ điển | `item_change` + quyền chỉ thêm | Ghi lịch sử |
| BR-21 | Báo lỗi | Đúng một nội dung, một OPEN, xử lý có ghi chú | Ai xử lý loại nào |
| BR-22 | Dạng câu hỏi, nguồn | 4 lựa chọn đúng 1, nguồn, audio Nghe, nhóm cùng cấp/phần | Audio của nhóm Nghe khi đăng đề |
| BR-23 | Điều kiện đăng đề | (3) phút > 0, (4) cùng cấp + đúng phần | (2) đủ phần, đủ câu |
| BR-24 | Hậu kiểm, gỡ | Nhãn `reviewed_at`, cột gỡ đủ bộ, chỉ mục hàng chờ | Hàng chờ ưu tiên, gỡ kéo theo |
| BR-25 | Chấm điểm JLPT | `v_exam_attempt_score` (NUMERIC) | — |
| BR-26 | Chế độ Luyện, Thi thử | Một lượt mở, thứ tự nộp phần, bỏ lượt không XP | Đồng hồ máy chủ |
| BR-27 | Phiên bản ngữ pháp | Một DRAFT, một bản đang dùng, mã cố định | Đăng, khóa sửa |
| BR-28 | Đơn giáo viên | `ux_teacher_application_live`, lý do từ chối | Chỉ Learner ACTIVE |
| BR-29 | Hồ sơ công khai | `v_teacher` | — |
| BR-30 | Lớp | Mã 6 ký tự duy nhất, một GV sở hữu | ≤ 50, không vào lớp mình, ARCHIVED chỉ đọc |
| BR-31 | Bài giao | Hạn sau lúc giao, `v_submission.is_late` | Đóng bài, MISSED |
| BR-32 | Sinh đề | Đề GENERATED không trạng thái, thuộc một bài giao | Lấy câu ngẫu nhiên |
| BR-33 | Rời lớp, bị xóa | Bài làm chỉ của thành viên lớp, cùng lớp với bài giao; chỉ người bị xóa mới bị chặn | Từ chối vào lại khi `is_blocked`; bỏ chặn |
| BR-34 | Nhật ký | Đúng một đối tượng, ứng dụng không sửa/xóa | Ghi trong cùng giao dịch |
| BR-35 | Lượt đạt theo loại | Lượt Tô không xét đạt; ôn ngữ pháp ghi phiên bản | Quyết định đạt |

---

## 7. ERD

- `erd/erd-overview.png` — bản trước V003, 25 bảng, 60 khóa ngoại, tô màu theo luồng.
- `erd/erd-bf01.png` · `erd/erd-bf02.png` · `erd/erd-bf04.png` · `erd/erd-bf05.png` — đủ cột, kiểu, PK/FK; bảng ngoài luồng vẽ nét đứt. Cột in nghiêng là cột cho phép NULL.

Ảnh ERD hiện mô tả bản V001. Bổ sung `question_topic` và khóa ngoại từ V003 khi xuất lại ERD.

---

## 8. Câu hỏi còn mở

| Mã | Câu hỏi | Cách làm tạm |
|---|---|---|
| Q-01 | Xóa hẳn tài khoản: giữ dòng và xóa dữ liệu cá nhân (để giữ kết quả lớp theo BR-10) có được chấp nhận là "xóa"? | Giữ dòng, xóa email, tên, mật khẩu, Google, avatar |
| Q-02 | Kanji, từ vừa nhập file chưa có chủ đề thì xử lý thế nào? BR-19 yêu cầu đúng một chủ đề | Cho phép `topic_id` NULL tạm; service không hiện ở luồng học theo chủ đề cho tới khi gán |
| Q-03 | Đề tự sinh lấy thời gian từng phần từ đâu? | Dùng thời gian đề rút gọn cùng cấp |
| Q-04 | Teacher đổi hạn sau khi học viên đã nộp thì cờ "Trễ" tính theo hạn nào? | Tính theo hạn hiện tại (view tính lại) |
| Q-05 | Chuyên môn, khu vực của giáo viên có cần danh mục chuẩn để lọc? | Văn bản tự do, lọc bằng tìm chuỗi |
| Q-06 | Phụ lục A chưa có số câu từng phần | Số câu là cấu hình service |
| Q-07 | Job định kỳ chạy ở đâu khi deploy nhiều instance? | Một instance, `@Scheduled` |
| Q-08 | Tính năng Could không làm phase 1: FR-112, FR-209, FR-803, FR-902, FR-903 | Không có bảng; thêm migration sau nếu cần |

---

## 9. Cách chạy

**Máy cá nhân hoặc CI** (PostgreSQL 16):

```bash
for f in db/migration/*.sql; do psql -v ON_ERROR_STOP=1 -f "$f"; done
psql -v ON_ERROR_STOP=1 -f db/roles.sql
psql -v ON_ERROR_STOP=1 -f db/test_schema.sql     # chỉ trên CSDL thử
```

**Azure:** làm theo `specs/001-database/deploy.md` (tạo server, bật `PG_TRGM,UNACCENT`, chạy 4 file trong một giao dịch, đặt mật khẩu `jlpt_app` bằng `\password`, kiểm tra, cấu hình công cụ migration của backend). Không chạy `test_schema.sql` trên CSDL thật. Phần kiểm quyền (J) tự bỏ qua khi tài khoản không có quyền `SET ROLE jlpt_app`.

**Backend ASP.NET Core:** EF Core chỉ ánh xạ theo bảng có sẵn (scaffold từ CSDL); KHÔNG dùng EF Core migrations, KHÔNG gọi `EnsureCreated()` hay `Migrate()`.

**Đã kiểm trước V003:** PostgreSQL 16 bằng superuser (107/107 ca PASS) và bằng tài khoản không phải superuser giống Azure (101/101 ca ràng buộc PASS, 6 ca kiểm quyền bỏ qua).

**Dữ liệu nét:** `stroke_svg_key` theo quy ước tên file KanjiVG (mã Unicode 5 chữ số hex, ví dụ `kanjivg/03042.svg` cho あ, `kanjivg/05b66.svg` cho 学). Bạn deploy cần đưa thư mục SVG KanjiVG (giấy phép CC BY-SA 3.0, ghi nguồn ở trang FR-905) lên object storage hoặc thư mục tĩnh của FE.
