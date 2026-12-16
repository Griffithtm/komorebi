# BF-02 đọc audio BF-03 và giữ MP3 dự phòng — 16/12/2026

## Main đã kiểm tra

Đã fetch origin main thành công; local main, origin/main và FETCH_HEAD cùng commit `77c3b5c`. Không checkout hoặc merge main vào working tree. Thay đổi vẫn trên nhánh `ThanhHTHE194166`.

- `PostgresDictionaryStore.GetItemAsync` đọc `study_item.audio_key`; DTO `DictionaryDetail` và hợp đồng `bf03-catalog.openapi.yaml` trả `audio_key` nullable từ GET `/api/v1/dictionary/items/{item_id}`.
- BF-03 frontend có `dictionaryMedia`, dùng `VITE_PUBLIC_MEDIA_BASE_URL` để tạo URL từ khóa mp3. Đây là nguồn BF-02 tái sử dụng qua public export.
- Chưa có chức năng upload MP3/gắn audio_key trong controller quản lý, import hoặc editor của BF-03 trên main đã kiểm. IFormFile của imports nhận CSV/JSON; danh sách cột import và trường PATCH không có audio_key. Do đó có trường đọc không đồng nghĩa đã có luồng quản trị audio.
- API localhost:5182 đang chạy trả 60 từ và 0/60 chi tiết có audio_key. Đây là trạng thái database localhost tại lúc kiểm, không phải kết luận về dữ liệu của môi trường deploy main.

## Hành vi đã nối ở BF-02

Phát âm → Từ vựng đọc danh sách và chi tiết từ từ API. AudioCue chọn theo thứ tự:

1. URL từ audio_key + VITE_PUBLIC_MEDIA_BASE_URL.
2. MP3 đóng gói tương ứng với từ nếu chưa có URL hoặc nguồn chính báo MediaError.
3. Giọng Nhật của thiết bị nếu không còn tệp dùng được.

Khi nguồn chính lỗi, player chuyển sang MP3 và hiện lời nhắc bấm phát; không tự phát âm thanh. Nút thử lại nguồn kho trả về URL API. Nếu cả hai tệp lỗi, có lựa chọn giọng thiết bị và thử tải lại tệp. Không lặp vô hạn giữa các nguồn lỗi. Giữ nguyên 17 MP3 bổ sung, không xóa hay tạo thêm audio trong task này.

Để bỏ 17 MP3 sau này: cần xác nhận BF-03 đã gắn audio_key đúng, cấu hình media base URL của môi trường đã có, và các từ liên quan tải/phát được từ kho thật. Merge code đơn thuần chưa cung cấp tệp audio. Khi gỡ tệp, cập nhật kiểm thử hiện đang xác nhận tài nguyên dự phòng; không xóa MP3 Kana hoặc các tài nguyên khác cùng thư mục.

## Kiểm tra

- 142/142 Node tests PASS; kiểm ưu tiên URL API khi MP3 đóng gói cũng tồn tại, audio_key null dùng bundled.
- 30/30 browser fixtures PASS: luồng thật từ list → detail có audio_key → URL media; tải và giải mã MP3 của URL; mô phỏng nguồn chính lỗi → bundled → lỗi tiếp → giọng thiết bị; retry trả lại nguồn API; 60 tệp bundled đều giải mã được, PCM không im lặng; player không co trong flex row.
- Lint, architecture và production build PASS. Cảnh báo kích thước bundle đã có vẫn còn.
- Không đổi backend, db, data-model, CLAUDE.md, README hoặc rule. Không tạo endpoint hay dependency mới.

Chưa xác minh upload BF-03/kho media thật vì main hiện chưa có chức năng đó và localhost chưa có audio_key. Phần tích hợp có key dùng fixture riêng, không ghi dữ liệu hoặc gắn key giả vào database ứng dụng.

Self-check theo hiến pháp 1.0.0: DATA-01/02 PASS | API-01 PASS | SEC-01 PASS | ARCH-06/08/09 PASS (public API export, không sửa BF-03) | ARCH-10 PASS | ENG-01/05/06 PASS. Backend/DB N/A, chưa commit/push/merge.
