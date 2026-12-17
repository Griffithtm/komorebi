# BF-02 — Nguồn âm thanh kana và từ vựng

Theo phương án người dùng chốt trong chat: ứng dụng chạy local, Neon và R2 dùng chung. Chỉ sửa BF-02 và tài liệu/tests liên quan. Không sửa BF-03, Content Manager, schema, dữ liệu Neon hoặc tạo TTS.

## Tiêu chí nghiệm thu

- Bảng kana và quiz kana tiếp tục dùng MP3 frontend.
- Phát âm từ vựng và quiz LISTEN_WORD chỉ phát file từ kho media theo audio_key. Không chuyển sang MP3 từ vựng frontend hoặc speech synthesis khi thiếu/lỗi file.
- API quiz từ vựng trả audio_key nullable, lấy từ cùng study_item với câu hỏi; các mode không nghe trả null. API kana không đổi.
- Frontend dùng dictionaryMedia qua public export để ghép VITE_PUBLIC_MEDIA_BASE_URL với key tương đối. Không nhận URL đầy đủ trong audio_key.
- Thiếu key/cấu hình hiển thị chưa có âm thanh; lỗi tải có thông báo và thử lại; đổi câu/từ hoặc rời trang dừng âm thanh.
- Phiên quiz lưu/khôi phục audio_key; phiên cũ thiếu trường mới không được phục hồi như một phiên hợp lệ. Quy tắc chấm, ticket, XP và mastery không đổi.
- Không xóa MP3 hiện có vì luyện viết/bài học khác còn có thể dùng chúng.

## Kiểm chứng

Unit/API contract tests cho key, nguồn phát, null/sai kiểu, draft; browser fixture cho lỗi tải/thử lại/dừng âm thanh; frontend lint/architecture/build; backend PracticeQuizTests. Kiểm tra R2 bằng HEAD không xác nhận chất lượng phát âm. Test thật qua Neon/R2 không ghi điểm nếu chỉ mở từ; nộp quiz có ảnh hưởng dữ liệu chung.
