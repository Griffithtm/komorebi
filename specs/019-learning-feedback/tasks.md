# Tasks

- [x] Bỏ công tắc âm thanh, sửa tải giọng Nhật lần đầu và callers.
- [x] Sửa audio co về 0 px trong flex row; bổ sung 17 MP3 cho kho 60 từ hiện tại, focus mẫu phát âm sau chọn từ; kiểm phát trực tiếp và decode toàn bộ catalogue.
- [x] Fetch/kiểm main 77c3b5c về audio_key BF-03; giữ 17 MP3, ưu tiên API media, chuyển dự phòng khi nguồn lỗi và cho phép thử lại nguồn chính; không sửa BF-03/schema/rules.
- [x] Phát âm lấy học liệu động, tải/lỗi/rỗng/phân trang.
- [x] Tách phạm vi quiz và điều hướng hàng ôn.
- [x] Minh họa nét có đường chạy, số và điều khiển.
- [x] Giữ bài/bản nháp ngữ pháp qua F5 và hiện khoảng ngày.
- [x] Flashcard Kana, giải thích tiến độ; báo lỗi đã loại khỏi phạm vi theo chỉ đạo mới.
- [x] Test/lint/architecture/build/browser và self-check; ghi giới hạn API báo lỗi/nhắc ôn.

Bằng chứng: docs/reviews/learning-feedback-validation-2026-12-16.md.
- [x] Hoàn tác toàn bộ nhắc ôn notification theo chỉ đạo mới, giữ schema và luồng thông báo ban đầu. Không triển khai báo lỗi/sửa/gỡ ngữ pháp.
- [x] Thêm số lượng quá hạn/đến hạn hôm nay và bộ lọc hạn kết hợp loại mục; kiểm ngày Việt Nam, phân trang/lỗi và trạng thái rỗng; commit local, không push. Bằng chứng: docs/reviews/bf02-overdue-review-2026-12-16.md.
- [x] Thêm ghép cặp Kana–romaji, tối đa 6 cặp, audio, lượt sai/thời gian, reset/đổi bảng; kiểm thử và commit local, không push. Bằng chứng: docs/reviews/bf02-kana-matching-2026-12-16.md.
- [x] Giữ lượt quiz qua F5 theo tài khoản/phạm vi/tab; khôi phục lựa chọn và xác nhận kết quả bằng token cũ, kiểm retry/hết hạn/thoát/storage lỗi; không đổi schema/API. Bằng chứng: docs/reviews/bf02-quiz-refresh-2026-12-16.md.
- [x] Giữ bản viết chính thức qua F5, chế độ/lưới/chữ và request UUID; kiểm transcript không hợp lệ, mẫu đổi, reset và tài khoản riêng; commit local, không push. Bằng chứng: docs/reviews/bf02-writing-refresh-2026-12-16.md.
