# Sửa audio Kana và phát âm từ vựng — 16/12/2026

## Nguyên nhân đã tái hiện

- Chi tiết Kana か có audio và URL MP3 đúng, nhưng audio cùng wrapper grid bị co về 0 px bên trong flex row. Native controls không thể nhìn thấy hoặc bấm; kiểm thử cũ chỉ tìm thẻ audio nên bỏ sót lỗi kích thước.
- Kho từ vựng thực tế có 60 từ. Có 17 từ ngoài bộ MP3 trước đó, ví dụ 人/ひと, 山/やま, 川/かわ. Khi thiếu MP3, giao diện dùng SpeechSynthesis, nhưng thiết bị kiểm thử không có giọng Nhật nên không phát được.
- Mẫu từ được chọn nằm dưới danh sách; trước đây không focus mẫu sau khi tải xong nên người dùng khó thấy bộ phát.

## Thay đổi

AudioCue dùng wrapper có chiều rộng token layout-card-min và max-width 100%; audio bên trong rộng 100%. Không sửa CSS chung, schema, backend, API, CLAUDE.md, README hoặc file rule.

Bổ sung 17 MP3 bằng bộ công cụ Open JTalk/Mei + lameenc đã có ở thư mục tạm, tổng hợp từ trường reading của catalogue API. Nguồn/giấy phép giống ATTRIBUTION.md hiện có; không cài dependency cho ứng dụng. Utility frontend/tools/generate-word-audio.py đọc JSON xuất từ catalogue và chỉ tạo tệp còn thiếu. UI tiếp tục đọc dữ liệu API, không đổi sang danh sách học liệu hardcode.

Sau khi chọn từ và nhận chi tiết, focus tiêu đề mẫu giúp đưa bộ phát vào vùng nhìn thấy. Bộ dữ liệu regression frontend/tests/fixtures/pronunciation-audio.json chứa 60 cặp chữ/cách đọc xuất từ API công khai hiện tại, chỉ dùng cho kiểm thử và tạo tài nguyên.

## Xác minh

| Kiểm tra | Kết quả |
| --- | --- |
| Ứng dụng thật localhost:5173, chi tiết Kana か | Audio 240 × 44 px, nút play hiện; phát hết 0.936 giây, readyState=4, ended=true, không có MediaError |
| Ứng dụng thật, Phát âm → Từ vựng → 人（ひと） | Focus đúng mẫu; dùng word-04eba.mp3, phát hết 1.008 giây, không cần giọng thiết bị |
| Browser fixture: flex container rộng 200/320 px | Bộ phát không co, rộng tối thiểu 180 px và không vượt container |
| Browser fixture: 60 từ qua AudioCue thật | Từng URL tải được; OfflineAudioContext giải mã đủ 60, duration > 0.2 s và PCM không im lặng |
| npm test | 141/141 PASS |
| Browser fixtures | 29/29 PASS |
| lint / check:architecture / build | PASS; cảnh báo kích thước bundle đã có |

Chưa nghe thủ công từng từ của toàn bộ 60 tệp hoặc nghiệm thu ngữ điệu với người bản ngữ. Khi bổ sung từ mới ngoài catalogue này, vẫn cần tệp MP3 tương ứng, audio_key khả dụng hoặc giọng Nhật của thiết bị; utility có thể tạo thêm từ bản xuất catalogue mới. Không có dịch vụ TTS backend mới trong thay đổi này.

## Self-check theo hiến pháp 1.0.0

Lớp 1: DATA-01/02 PASS (không đổi DB/migration) | API-01 PASS (API cũ) | SEC-01 PASS | GIT-01 PASS (chưa commit/push).

Lớp 2: ARCH-06/08/09/10 PASS (dùng AudioCue cũ, token CSS, API có sẵn) | ARCH-07 PASS (nguồn giọng/giấy phép cũ).

Lớp 3: ENG-01/05/06 PASS. Backend/DB N/A. CLAUDE.md, README, file rule không đổi theo chỉ đạo người dùng.
