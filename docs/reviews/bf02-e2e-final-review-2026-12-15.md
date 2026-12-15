# BF-02 Must — kiểm tra E2E trên ứng dụng local

Ngày 15/12/2026, giờ Việt Nam. Yêu cầu: kiểm tổng thể và báo lỗi, không sửa chức năng. Frontend localhost:5173, API localhost:5182, PostgreSQL16 localhost:5432/komorebi đều hoạt động. Không sửa rules, API contract, schema hoặc code sản phẩm trong lượt này.

## Kết luận

13 Must đã có implementation; chưa được kết luận tất cả hoàn tất E2E. FR-405 nghe chọn từ có lỗi thực tế: một số từ thiếu MP3 theo lookup đang dùng, fallback vào speechSynthesis; trên trình duyệt kiểm thử không có giọng Nhật và không phát được câu hỏi. Đây là lỗi media/integration, không phải thiếu API quiz. Các luồng còn lại đã qua các ca local ghi dưới đây, không có nghĩa đã nghiệm thu mọi biến thể chữ hoặc mọi trình duyệt.

## Lỗi xác nhận

### P1 — FR-405: bài nghe có thể không có âm thanh

- Tái hiện trên tài khoản E2E: mở `/learner/practice/quiz?type=vocabulary&mode=LISTEN_WORD&level=N5&item_id=229`, bắt đầu. Câu đầu là 日本語; giao diện không có audio element/MP3, chỉ nút Nghe phát âm.
- Bấm nghe: hiện chính xác `Mẫu này chưa có tệp âm thanh hoặc thiết bị chưa có giọng tiếng Nhật.` Câu không thể làm bằng nghe trên trình duyệt kiểm thử này.
- Đối chiếu library/assets/lookup: 6/20 từ N5 thiếu file khớp: 日本語, 毎日, 今日, 電話, 手, 店. 13/20 từ N4 cũng thiếu file khớp. Không gọi file có sẵn dưới tên khác là vắng mặt tuyệt đối; kết luận là lookup hiện không tìm được file cho các glyph này.
- Nguyên nhân: `model/audio.js` tìm `word-<unicode-codepoints>.mp3`; `AudioCue.jsx` dùng speechSynthesis nếu không có. API trả audio_glyph/audio_reading nhưng UI không dùng audio_key từ catalogue.
- Ảnh hưởng FR-405 Must và NFR-05: audio phụ thuộc giọng cài trên máy. Cần bổ sung/mapping đúng media và test không có giọng Nhật. Không cần thay contract để khắc phục lookup/tệp hiện có.
- Đính chính báo cáo local trước: câu “20 từ N5 đều có MP3” chưa đúng; lần kiểm này đã đếm và tái hiện lỗi cụ thể.

## Ma trận Must

| FR | Kết quả local mới | Bằng chứng / giới hạn |
|---|---|---|
|201|PASS các ca kiểm|API208 Kana,142 reference đúng glyph; browser đổi Katakana, mởイ, mastery, SVG đúng, xem nét; audio Kana giải mã/play thành công|
|301|PASS các ca kiểm|Dùng chuột thật vẽ2nétニ ở TRACE, UI đủ2/2, POST lưu và DB có attempt; HTTP TRACE+2 không đổi mastery|
|302|PASS các ca kiểm|Browser RECALL không lộ guide, vẽニ bằng chuột đạt và lưu; HTTP replay canonical được server chấm|
|305|PASS logic/HTTP|Sai nét2 ba lần trong cùng transcript: stroke_error_count3, used_hint=true, không đạt; phạm vi nhận dạng giữ giới hạn đã công bố|
|306|PASS các ca kiểm|Ghi thậtTRACE/RECALL, version check, retry cùngUUID chỉ1attempt, quotaXP2/10/10/0, guest401, TRACE thiếu nét400 không ghi; browser+DB xác nhận lưu|
|401|PASS các ca kiểm|Cả2bảng,READ/LISTEN,5/10/20; browser BảngKana→quiz giữKATAKANA, làm câu nghe trong10câu, audio0.9giây readyState4 không lỗi; chấm đúng|
|402|PASS N5|Hai modeKanji/word-reading,5/10/20 bằng HTTP; đúng target/correct options/record. N4Kanji hiện chỉ10 nên20câu không đủ dữ liệu|
|403|PASS các ca kiểm|HTTP215mục qua100/100/15, đủ4loại, khôngtrùng, cursor người khác400; browser tải100→200→206 sau một số lượt đã ôn, mở đúng grammar280|
|404|PASS các ca kiểm|HTTP mastery3→4 làm%N5 0→2, đúng trước hạn giữ nguyên; tài khoảnB vẫn0; browser mức/ngày và phầntrăm đọc lại đúng|
|405|PARTIAL / FAIL AUDIO|5mode tổng hợp vocabulary đã tạo20câu,3mode từ chấm/lưu quaHTTP; browser hoàn thành5câuWORD_MEANING, có kết quả. LISTEN_WORD日本語 không phát được do thiếufile/giọng|
|503|PASS các ca kiểm|HTTP list/detail/exercises/submit/retry/version/filter/mastery; browser hàngôn→bàiの, nộpđúng+5XP,mức3→4,hạn23/12; DUE loại bài và MASTERED hiện bài|
|801|PASS ngày hiện tại|HTTP/DB current/best1, browserstreak1 qua reload. Không chờ qua ngày thật trong lượt này|
|805|PASS các ca kiểm|Browser dashboard cóstreak/goal/due/%N5/chủđề đầu chưa100 và2bài giao fixture sắp hạn đúng thứ tự; reload giữ sốliệu, khôngconsoleerror|

PASS chỉ áp các ca có bằng chứng. Không gán PASS blanket cho toàn NFR/cross-browser.

## Phương pháp và dữ liệu

- Script HTTP/DB: `bf02-e2e-audit-2026-12-15.mjs`. Tạo Learner riêng, login lấy cookie; requests đi API thật; DB đọc lại attempt/mastery/view. Không giả fetch/response trong các ca này.
- Kết quả cuối:12nhómHTTP/DB PASS, gồm27cấu hình khởi tạo quiz (12Kana+15vocabulary), kiểm142references. Một lỗi đầu trong test harness tưởng due chỉ2trang đã sửa để đọc tới cursor=null; dữ liệu thực có215mục/3trang. Không sửa sản phẩm để làm xanh test.
- Tài khoản của vòng cuối: user7 `bf02-e2e-a-f0804408@example.test`, user8 `bf02-e2e-b-f0804408@example.test`; passwords tạo ngẫu nhiên trong process, không ghi vào report/script. Có tài khoản nháp ở vòng chuẩn bị/lặp test, không dùng tài khoảnA/B của người dùng.
- Để test hàngôn, chỉ thêm/cậpnhật mastery của chính userE2E; không thay mastery/attempt người dùng. Mức3 và hạn hômnay là fixture, không phải tiến độ học thật.
- Dashboard: tạo riêng một Admin fixture phải đổi mật khẩu, duyệt Teacher fixture user8, lớp `BF02 E2E dashboard fixture`, thànhviên user7 và2bàiKANA_SET gần hạn. Đây là setup fixture kiểm consumerBF02, không phải nghiệm thu nghiệp vụBF05.
- Browser dùng UI/native mouse thực: onboardingN5, Katakana/detail/audio/animation, quizKana nghe10câu, quizWORD_MEANING5câu→kếtquả, due pagination, grammar submit, writingTRACE/RECALL, dashboard/reload. Trên browser không inject API hoặc giả pointer events.
- DB xác nhận browserWriting: attempt78 TRACE/null/0XP và79 RECALL/true/0XP củauser7. 0XP đúng vì scriptHTTP đã dùng3lượt có thưởng trên cùng chữニ. Grammar browser attempt77/+5XP. Sau các thao tác browser dashboard112XP,205due,streak1; các số thay đổi đúng khi tiếp tục test, không phải ảnhbaseline cố định.

## Vấn đề/giới hạn khác

- Kho hiện tại vẫn là dữ liệu test:20Kanji+20WORDN5,10Kanji+20WORDN4,2grammarN5+1grammarN4. Không tuyên bố đủ học liệuN5/N4 chính thức. N4 không chặn phạm viMustN5 đã chốt, nhưng mànN4Kanji20câu vẫn trả thiếu dữ liệu.
- Writing đã mở và lưu thật, không còn blocker cấu hình. Chất lượng vẫn là candidate đã được duyệt có giới hạn: development94.12%recall, FN#203 còn; không có holdout độc lập mới hoặc chứng minh đúng mọi biến thể.
- Phiên15phút không sliding; không tái hiện lỗi401 ngay sau login trong lượtE2E. HeaderHọcviên làroute role, không phải trạngthái xác thực. Chưa chờ đủ15phút để test hếtphiên thực; logout→private401 đã kiểm quaAPI.
- ÔThốngkê/Huyhiệu trên dashboard vẫn làplaceholder ngoàiMust, không tính lỗiMust và không triểnkhai trong lượt này.
- Không kiểmSafari/Edge/điệnthoại/load1000users hoặc deploy. Không claim E2E toàn môi trường.

## Review / self-check

What this audit does: It exercises the local app through real HTTP, PostgreSQL and browser actions. It found a reproducible missing-audio failure in the required vocabulary listening flow. Verdict: fix the audio issue before calling all Must complete.

Self-check: rules/CLAUDE/OpenAPI/schema/productsource không sửa; testdata chỉ userfixture mới; khôngcommit/push. SQLwrites phục vụE2E có điều kiện đúngdatabase và accountprefix; không xóa dữliệu. Kếtquả không thay bằngchứng qualityholdout hoặc productionacceptance.
