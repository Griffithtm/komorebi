# Tasks — BF-02 R2 audio

- [x] Đọc code/spec/callers; xác nhận URL R2 trả 200 audio/mpeg, 7344 bytes; xác định phạm vi BF-02.
- [x] Cập nhật hợp đồng và backend quiz để lấy audio_key từ study_item.
- [x] Nối bộ phát R2 riêng cho Phát âm và Quiz nghe từ vựng; giữ kana và nơi gọi khác.
- [x] Kiểm thử nguồn phát, lỗi/retry, draft và backend quiz; lint/architecture/build.
- [x] Ghi kết quả, giới hạn kiểm chứng và hướng dẫn demo.

Evidence: docs/reviews/bf02-r2-audio-2026-12-18.md. Frontend 191/191, backend quiz 28/28, browser fixtures 9/9. Chưa nghiệm thu âm thanh trong phiên học viên hoặc toàn bộ file R2.

- [x] Đối chiếu lại 60 audio_key Neon với MP3 gốc; tạo CSV manifest và gom 60 file upload riêng (783168 bytes), không upload tự động hoặc sửa Neon.
- [x] Rà phạm vi/schema/rules và mô phỏng merge với origin/main c719db5; không có conflict văn bản. Chuẩn bị commit theo chức năng trên ThanhHTHE194166 theo yêu cầu người dùng.
