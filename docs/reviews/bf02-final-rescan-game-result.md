# Rà và hoàn thiện BF-02 sau Writing v2

Base8502b40, ngày15/12/2026. Yêu cầu rà toàn BF-02 và hoàn thiện phần có thể làm trong giới hạn rules/schema/contracts. Giữ nguyên file SQL Server local có sẵn, không commit/push hoặc mở Writing gate.

## Phần thiếu đã xử lý

FR-904: game trước đây đi vào QuizPage/usePracticePage demo, tự tạo câu từ library và chấm/lưu cục bộ. Đã chuyển route game tự luyện sang KanaQuizPage/useKanaQuiz, dùng POST Kana quiz/answer có sẵn. Một vòng5 câu READ, chọn Hiragana/Katakana; bỏ ảnh hưởng query vocabulary/item/mode. Câu và điểm từ server, token/retry/quota/mastery dùng chung pipeline quiz. Không thêm GAME activity hoặc API mới.

Chỉ sửa PracticeFlowPage/KanaQuizPage và browser verification trong BF-02; bài giao BF-05 không đổi. Game là vòng nhận diện5 câu tối giản, không thêm timer hoặc luật tính thưởng riêng. Guest gặp401 phải đăng nhập, không được fallback dữ liệu demo. Tính năng IMPLEMENTED/VERIFIED, chưa tự gán ACCEPTED trên tài khoản thật.

## Kiểm thử mới

- Frontend127/127 PASS,0skip; lint150 tệp; architecture132 module PASS; build PASS (bundle567.63kB vẫn cảnh báo>500kB).
- Browser fixture20/20 PASS. Ca game kiểm URL vocabulary không đổi game, form chỉ5, script KATAKANA, modeREAD, start/answer đúng endpoint,5 token theo thứ tự, tổng XP từ response và Guest401 không sinh kết quả local. Fixture score không được coi là dữ liệu nghiệp vụ hoặc account acceptance.
- Không đổi backend nên không chạy lại backend44 test chỉ vì thay frontend; kết quả44/44 từ đợt trước vẫn được dẫn như evidence lịch sử. Logic quiz server đã có test HTTP và DB riêng.

## Phần còn thiếu sau rà

| Mục | Trạng thái / lý do |
|---|---|
| 9 Must ngoài Writing |Code và local tests có; còn browser/account/content ở môi trường đích, không suy unchecked task lịch sử thành thiếu code|
| FR-301/302/305/306 Writing |v2 code/test có, quality development16/17 CORRECT/61of61 INCORRECT, FN#203 còn. Gate/independent acceptance chưa xong; không tự cấu hình mở XP|
| Kanji/Word catalogue thật |Kiểm public GET lại: Kanji N5/N4 đều200 với0items/has_morefalse; chưa có dữ liệu public để test thực tế. Lần audit trước Word cũng0; không thêm nội dung demo|
| FR-303 Thử thách / FR-307 Nghe rồi viết |Preview. Contract Writing chỉTRACE/RECALL; không tự thêm activity/request/timing ngoài contract|
| FR-804 thống kê7/30/90 |Chưa có response/endpoint thống kê đủ trong contract; không đặt API riêng hoặc dùng localStorage để báo thật|
| FR-803 huy hiệu vĩnh viễn |Chưa có nguồn award bền vững/contract phù hợp; không thay schema hoặc suy progress hiện tại thành award đã lưu|
| FR-901 hướng dẫn phát âm |Có nội dung và TTS;6 ví dụ đang không khớp tên MP3 lookup, phụ thuộc giọng ja của thiết bị. Có6 MP3 lesson riêng nhưng chưa xác minh đầy đủ nội dung để tự gán nhầm audio cho glyph. Không báo nội dung/audio nghiệm thu đầy đủ|
| FR-902 cặp nghe dễ nhầm |Chưa có bài/contract phù hợp; quiz nghe thông thường không thay bài cặp đối chiếu|
| BF-05 bài giao viết |Nhánh assignment vẫn preview; không tự sửa nghiệp vụ BF-05|
| FR-802 XP/cấp |Đã dùng progress server thật, không tính là thiếu code|

FR-304 viết cả từ thuộc BF-03, ngoài21 FR BF-02. Không xóa hoặc hạ priority những mục chưa làm; đánh dấu BLOCKED khi thiếu contract/nguồn/chấp thuận. Không thể báo toàn bộ BF-02 hoàn tất chỉ vì test xanh.

## Ponytail/self-check

What this change does: The Kana game now reuses the real quiz flow. It has five questions and uses server replies for scores and XP.

Verdict: Ship implementation for account testing. Reused the existing page, hook, APIs and rules; no extra packages or abstractions.

Not checked: live account game acceptance, all pronunciation audio, remote CI/deploy or Writing gate approval.

Self-check: DATA-01/02 PASS; API-01 PASS; SEC-01 PASS; ARCH-06/08/09 PASS; ENG-06 PASS. Backend quyền/quota dùng nguyên pipeline đã có, không client-owned grading. Rules/schema/contracts không có diff. Không ghi database ứng dụng trong lượt này.
