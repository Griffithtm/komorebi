# Kiểm tra phản hồi học tập — 16/12/2026

Cập nhật hoàn tác theo chỉ đạo người dùng: đã xóa toàn bộ producer/worker nhắc ôn, migration V003 và test/tài liệu riêng của tính năng này. Program.cs, db/test_schema.sql và data-model.md khớp HEAD; không còn thay đổi backend hoặc schema trong working tree. Không thực hiện DDL trên database ứng dụng. Build Release sau hoàn tác PASS, 0 warning/error. Các sửa lỗi học tập frontend giữ nguyên; CLAUDE.md, README và file rule không có diff.

Repo `komorebi`, nhánh `ThanhHTHE194166`, nền `7c65d7f`. Thay đổi trong working tree, chưa commit/push/deploy. Không thay database, API server hoặc dependency.

## Kết quả

| Kiểm tra | Kết quả |
| --- | --- |
| `npm test` | 140/140 PASS, 0 skip |
| `npm run lint` | PASS, 155 tệp JS/JSX/CSS |
| `npm run check:architecture` | PASS, 137 module |
| `npm run build` | PASS; cảnh báo bundle JS khoảng 585 kB, chưa chia bundle trong task này |
| `node tools/verify-practice-ui.js` + trình duyệt IAB `/__bf02_tests` | 27/27 PASS, dữ liệu fixture riêng |
| `git diff --check` | PASS |

Browser fixture xác nhận: tài khoản cũ sound_enabled=false vẫn làm bài nghe; bài ngữ pháp/cấp/bộ lọc giữ qua unmount/remount mô phỏng F5; đáp án nháp giữ theo tài khoản/bài/phiên bản; xem lại bài đã nộp gửi đúng token và body cũ, không tạo token mới; mất response vẫn retry cùng token. Kết quả/XP chính thức luôn lấy từ server, không phục hồi điểm từ cache.

Nét chữ: dùng SVG Kana/Kanji thực tế trong repo; chạy đường bút chuẩn hóa pathLength, số theo tọa độ nhãn KanjiVG; có nút dừng/từng nét/reset. Reduced motion dùng bước thủ công. Test Hiragana あ và Katakana イ, xác nhận tọa độ nhãn nét đầu của あ là x=22.51.

Phát âm: đọc API từ điển với kind=WORD/level/limit/offset, tìm kiếm và chọn detail để lấy audio_key; nếu không có URL hợp lệ dùng tệp đóng gói hoặc giọng Nhật. Nguồn Kana dùng API bảng chữ, bao gồm BASIC/VOICED/COMBO. Browser kiểm lỗi/retry, nội dung mới từ API, audio, phân trang và rỗng. Unit kiểm voiceschanged trễ ở lần bấm đầu và abort. Không tự phát âm thanh.

Flashcard: đọc API Kana, lật đọc/ẩn, nghe, tiến/lùi, trộn, đổi bảng xóa deck cũ; không POST kết quả hoặc tự cộng XP/mastery. Vẫn có lựa chọn thử thách quiz thật 5 câu.

Quiz dùng API cũ nhưng UI chia Kana (2 kiểu), Kanji (2 kiểu, gồm cách đọc từ có kanji), Từ vựng (3 kiểu). Các link hàng ôn giữ mode/cấp/định danh; ôn Kanji và ôn Từ hiển thị riêng khi cả hai có mặt. Cách đọc từ vẫn tính mức thuộc cho từ theo BR-35.

Ngữ pháp hiện ngày kèm còn/quá hạn/hôm nay theo UTC+7. UI giải thích mục tiêu distinct/ngày, mức thuộc >=4, % theo bảng/cấp và chủ đề đầu tiên chưa đủ 100%. Tắt âm thanh đã bỏ khỏi cả hồ sơ thật, preview và writer thử; trường API cũ giữ để tương thích.

Cập nhật phạm vi sau phản hồi: đã gỡ thay đổi báo lỗi ngữ pháp, nút quay lại báo lỗi từ điển và URL mục từ liên quan. Không sửa luồng báo lỗi/hậu kiểm của thành viên khác. Test hồ sơ không có công tắc âm thanh vẫn giữ.

## Giới hạn

- Theo chỉ đạo mới, không triển khai báo lỗi/sửa/gỡ ngữ pháp hoặc nhắc ôn notification. Đã hoàn tác worker, migration V003, test và thay đổi data-model; phần backend/SQL trở lại trạng thái ban đầu.
- Bản nháp dùng sessionStorage trong tab; đóng tab hoặc trình duyệt chặn lưu trữ có thể mất bản nháp. UI báo khi ghi storage thất bại. Kết quả nộp thật vẫn trong backend; xem lại sau F5 dùng replay cùng token.
- Chưa chạy API/PostgreSQL thật hoặc xác nhận âm thanh nghe thực tế trên loa/thiết bị. Browser fixture kiểm phản hồi/render/lifecycle, không thay nghiệm thu âm thanh từng tệp.
- Chưa sửa CMS biên soạn bài hướng dẫn phát âm chuyên sâu. Kho mẫu phát âm hiện tự đọc từ dữ liệu từ điển/Kana; thêm/cập nhật dữ liệu kho sẽ thay nội dung màn hình.

## Self-check theo hiến pháp 1.0.0

Lớp 1: DATA-01 PASS | DATA-02 PASS | API-01 PASS (chỉ dùng API đã có) | SEC-01 PASS | SEC-02/03/04 N/A (không sửa backend) | GIT-01 PASS (không push/merge) | GIT-02 PASS cho frontend, backend/DB N/A.

Lớp 2: ARCH-01 PASS (giữ envelope) | ARCH-02 PASS (test UTC+7) | ARCH-03 PASS ở client (giữ token replay; server không sửa) | ARCH-04/05/07 N/A | ARCH-06 PASS (dùng thành phần nét và public API export có sẵn) | ARCH-08 PASS | ARCH-09 PASS | ARCH-10 PASS (token, animation phục vụ nét chữ, reduced motion).

Lớp 3: ENG-01 PASS | ENG-02/03 N/A | ENG-04 PASS (JSON API không đổi, ID chuỗi) | ENG-05 PASS trong phạm vi frontend | ENG-06 PASS | ENG-07 N/A | ENG-08 PASS (chưa commit).

Đã chạy: test/lint/architecture/build và browser fixture như bảng trên.
Chưa kiểm: backend/PostgreSQL thật, nghe âm thực tế, triển khai; các đề xuất backend đã hủy.
