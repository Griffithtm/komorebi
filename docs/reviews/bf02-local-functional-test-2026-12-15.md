# BF-02 — Kiểm thử local sau phản hồi người dùng

## Phạm vi và kết quả

Người dùng yêu cầu kiểm lỗi phiên quiz, bổ sung nội dung/database test, giải thích phần trăm/Writer/thoát quiz và sidebar. Không sửa file rules hoặc API contract. Chỉ chỉnh cách chọn quiz/thông báo và thêm fixture local theo yêu cầu; không đổi schema, thuật toán chấm, thời hạn phiên hoặc luật XP/mastery.

Database được ghi đúng localhost:5432/komorebi bằng role jlpt_app. Script riêng `tools/local-db/seed-bf02-local.mjs` sinh `bf02-local-test-data.sql`, không đặt trong migration. Nội dung được gắn nhãn test local, không tuyên bố bộ học liệu JLPT đã được biên tập/kiểm duyệt đầy đủ. Giữ nguyên attempts/mastery cũ; chỉ thêm tiến độ mẫu nếu chưa có. Tài khoản A được đặt cấp N5 để xem phần trăm cấp; tài khoản B không được thêm tiến độ mẫu.

| Dữ liệu | Đã có sau nạp |
|---|---|
| Kana |208, không thay seed gốc|
| Kanji |N5:20 có reference đóng gói; N4:10 có reference|
| Từ |N5:20; N4:20, có nghĩa/cách đọc; dùng các glyph có audio mẫu hiện có|
| Ngữ pháp |N5:2, N4:1; mỗi bài2 câu (chọn đáp án và vị trí★), ví dụ tự soạn|
| Chủ đề |2 chủ đề TEST local|
| Mastery mẫu A |4 mục N5 mức4 và4 mục mức3 đến hạn;4 Kana và3 ngữ pháp đến hạn|

N5 đủ test mọi mode/5/10/20 câu. N4 Kanji chỉ10 mục nên không hứa test20 câu Kanji N4. Phạm vi người dùng hiện tại là Must, ưu tiên N5.

## Chứng cứ mới

- Login HTTP với cookie và cùng session tạo Kana quiz thành công. Vocabulary trước nạp trả409 VOCABULARY_QUIZ_DATA_MISSING, không phải lỗi auth.
- Sau nạp: cả5 mode N5 KANJI_MEANING/WORD_READING/WORD_MEANING/MEANING_WORD/LISTEN_WORD đều tạo được20 câu qua API thật. Due API trả11 mục đủ4 loại; grammar N5 trả2 bài, mỗi bài2 câu.
- Browser thật localhost:5173: login A, menu Quiz Kanji, bắt đầu5 câu hiển thị水; trả lời nước đúng rồi thoát. Database giữ attempt32 QUIZ/pass/+10XP và mastery item212 mức4. Progress hiện N5 12% (5/40), từ10% (4/40) trước câu trả lời; hàng ôn còn10 mục. Không xóa kết quả kiểm thử này.
- Browser thật mở bài TEST · Giới thiệu với は／です, hiện detail/mastery và2 câu đã nạp.
- Katakana API:イ ID73, stroke_svg_key kanjivg/030a4.svg. Fixture browser kiểm load đúng tài nguyên này,2 paths, không lấy03044.svg củaい.
- Browser fixture23/23 PASS; một ca Katakana ban đầu thiếu chờ response.text, đã sửa fixture/restart tool và chạy lại đạt. Không sửa renderer để né test.
- Frontend130/130 PASS,0skip; lint150files/architecture132modules/buildPASS. Bundle570.53kB, cảnh báo >500kB còn. Không sửa backend nên không gắn kết quả44 backend từ lượt trước thành test mới.

## Cách test lại

1. Ctrl+F5 frontend; đăng nhập lại A trên cùng host/port đang dùng, không đổi qua lại localhost/127.0.0.1. Cookie hiện hết hạn15phút, không gia hạn trượt. Header Học viên là vai trò route, không chứng minh cookie còn hiệu lực. Quiz401 nay có giải thích và không render form hoạt động; không tự kéo dài phiên.
2. Menu có Quiz Kana, Quiz Kanji, Quiz từ vựng riêng, mỗi link cùng screen với query đúng contract và active sidebar riêng. Quiz Kanji chỉ2 mode, từ chỉ3 mode. Quiz Kana vẫn là Kana; game là vòng nhanh5 câuREAD, cố ý tái dùng cách chấm/XP quiz, không thêm trò chơi mới.
3. FR405: menu Quiz từ vựng, N5,5câu. Chạy lần lượt Xem từ chọn nghĩa / Xem nghĩa chọn từ / Nghe chọn từ. Bật âm thanh trong Hồ sơ cho mode nghe. API LISTEN_WORD trả audio_glyph;20từ N5 đều có MP3 mẫu trong assets. Chọn câu trả lời thấy đúng/sai, sau câu cuối xem tổng; tải lại tiến độ để xem XP.
4. Ôn hôm nay: có Kana/Kanji/WORD/GRAMMAR. Chọn mục mức3 đến hạn, trả lời đúng để lên4 và quan sát phần trăm N5 tăng. Phần trăm = floor(mastered/items*100), chỉ mức4–5; cấpN5/N4 gồmKanji+WORD, khôngKana/ngữ pháp. Luyện đúng trước hạn không tăng mức; Tô không tăng mức. Không sửa quy tắc để tăng % sau mỗi lần viết.
5. Ngữ pháp: mở2 bàiN5 có nhãnTEST, hoặc1bàiN4. Đáp án bàiは: câu1 は (lựa chọn2), câu2 は (lựa chọn3). Bàiの: câu1 の (2), câu2 は (3). Bàiことができる: câu1 こと (2), câu2 は (3). Chọn tất cả đúng, nộp: +5XP nếu cònquota, mastery/hạnôn thay đổi theoserver. Lưuý câu2 là bàiSTAR_ORDER chung để testUI, không phải ngân hàng đề thật.
6. Writing: gợi ý3lỗi tính trong một lượt/cùng nét. Viết đúng nét1 củaい, vẽ sai nét2 ba lần liên tiếp, không bấmBắt đầu lượt mới ở giữa. Bộ đếm lỗi/hint phải tăng; bấmBắt đầu lượt mới reset transcript/lỗi/hint. UI giải thích này đã được thêm.
7. Writing có thể làm nhiều lượt. Máy chủ xác nhậnĐãlưu mới có dữ liệu; phản hồi tức thời trêncanvas chưa ghi. TRACE+2, passedRECALL+10, tốiđa3lượt cóXP/item/ngày chunghoạtđộng. Hint hoặc chưa đạt không+XPRecall; nhiều lượt vẫn lưu dù hếtquota. Lượt đang vẽ chưa bấm lưu không tự ghi. Không cần chờ duyệt quality mới mỗi lượt, phiên bản hiện tại đã được cấu hình duyệt; giữ kiểm version serverside.
8. Xemthứtựnét: nét tương lai mờ là guide, nét được phát đậm dần theo thứtự. ReduceMotion hiện tấtcả khi bấm; không phải chấmviết. Nay có nhãnHiragana/Katakana+glyph trêndetail/svg. Chưa tái hiện trườnghợpKatakana dùng hìnhHiragana; giữ bằngchứngmapping và regression thay vì khẳngđịnh đã sửa lỗi không tái hiện.
9. Quiz ghi từng đápán khi server trảthànhcông. Thoát sau1câu giữ1attempt,XP/mastery của câu đó;4câu còn lại chưa ghi. Bắt đầuquiz không tự ghi toànbộphiên, không có finishendpoint mới. Đã kiểmthực tế với水.

## Self-check / review

DATA01/02 PASS (khôngDDL/migration); API01 PASS (khôngcontractdiff); SEC01 PASS (không lưu mật khẩu vào script/tài liệu); ARCH06 dùng public readers và UI sẵn có, sửa sidebar theo yêu cầu trực tiếp; ARCH08 PASS. ENG06 PASS, không package. Rules/CLAUDE/constitution khôngdiff. Khôngcommit/push.

What this change does: Quiz links now show the right kind of questions and select the matching sidebar entry. Local test data makes the review queue, mastery and grammar screens testable. Verdict: Ship for local testing. Not checked: remote deployment, full curriculum correctness, independent handwriting holdout; N4 Kanji20questions needs more data.
