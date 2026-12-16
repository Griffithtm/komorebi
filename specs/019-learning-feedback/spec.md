# Phản hồi học tập ngày 16/12/2026

Người dùng duyệt kế hoạch trong chat, bổ sung bỏ công tắc âm thanh và bỏ danh sách học liệu phát âm hardcode.

- Luôn cho phép chủ động nghe; không tự phát. Giữ trường sound_enabled của hợp đồng cũ để tương thích, gửi true khi lưu hồ sơ.
- Phát âm dùng API Kana và từ điển hiện có, lọc cấp/từ khóa và phân trang; dùng audio_key của mục từ, audio đóng gói hoặc giọng Nhật đã sẵn sàng. Không tạo CMS hay endpoint mới.
- Quiz có lựa chọn Kana/Kanji/Từ vựng, giữ API quiz hiện tại và preset từ hàng ôn.
- Minh họa nét chạy theo đường bút, số thứ tự và điều khiển bước, hỗ trợ reduced motion.
- URL giữ bài ngữ pháp/cấp/bộ lọc qua F5. Bản nháp và token lượt nộp lưu trong sessionStorage theo tài khoản, bài và phiên bản; kết quả và tiến độ chính thức luôn lấy từ server.
- Hạn ôn hiển thị ngày và khoảng ngày theo Việt Nam; giải thích mục tiêu, mức thuộc và chủ đề trên UI.
- Trò chơi thêm flashcard từ API Kana, không cộng XP/mastery khi tự lật thẻ.
- Báo lỗi và sửa/gỡ ngữ pháp đã được người dùng loại khỏi phạm vi ở lượt tiếp theo; các thay đổi riêng về báo lỗi của task này đã gỡ.
- Người dùng hủy phần nhắc ôn notification; đã hoàn tác toàn bộ worker, migration và kiểm thử liên quan. Không thay schema.

Phạm vi: frontend account/practice/dictionary, test và fixture tương ứng, tài liệu quyết định. Không đổi schema/API/dependency.

Kiểm: npm test, npm run lint, npm run check:architecture, npm run build; browser fixture cho lifecycle/audio/nét/flashcard. Không tuyên bố đã kiểm PostgreSQL khi chỉ sửa giao diện.

Ôn hôm nay: phân biệt mục quá hạn (`due_on` trước ngày Việt Nam hiện tại) và đến hạn hôm nay; hiển thị số lượng của các mục đã tải, ghi rõ khi còn trang chưa tải. Bộ lọc hạn kết hợp với bộ lọc loại, có trạng thái rỗng, giữ lựa chọn khi tải thêm hoặc tải lỗi. Không ghi tiến độ, tự dời hạn, đổi mức thuộc hay thay hợp đồng API/schema.

Ghép cặp Kana–romaji: chế độ riêng trong Trò chơi Kana, dùng API Kana hiện có, chọn Hiragana/Katakana. Mỗi lượt tối đa 6 cặp không trùng chữ/cách đọc; chọn ở cột nào trước cũng được. Ghép sai tăng lượt sai, ghép đúng khóa hai nút và phát MP3 qua AudioCue khi có tệp, có bộ phát nghe lại/giọng thiết bị dự phòng. Đồng hồ bắt đầu khi chọn thẻ đầu tiên, dừng khi hoàn thành; chơi lại/trộn lại hoặc đổi bảng xóa kết quả lượt cũ. Có tải/lỗi/thử lại/rỗng, dùng nút bàn phím và thông báo trạng thái. Không ghi kết quả, XP hoặc mức thuộc, không đổi schema/API/dependency.

Quiz qua F5: lưu câu hỏi, token ký sẵn, vị trí câu và lựa chọn trước khi gửi trong sessionStorage theo tài khoản, phạm vi URL và quiz/thử thách. Khôi phục lượt đang làm khi cùng tab tải lại; không tạo lượt mới. Không tin điểm/XP/đáp án đúng trong cache: phát lại lựa chọn với token cũ qua API answer có idempotency hiện tại để lấy kết quả server. Khi mạng lỗi cho thử lại, token hết hạn (20 phút theo backend) hoặc không còn hợp lệ cho bắt đầu lại; thoát/làm bài khác xóa bản lưu. Nếu storage không ghi được thì báo rõ. Không đổi schema/API.

Luyện viết chính thức qua F5: giữ chữ đang chọn trên URL; lưu các nét đã nhả chuột, HINT, chế độ và lưới trong sessionStorage theo tài khoản/chữ (Guest riêng). Khôi phục khi item, reference_version và grader_version khớp; tự chấm lại feedback, không tin grade/XP lưu trên client. Nét đang kéo dở chưa được tính. Lưu nguyên request/UUID trước khi POST; sau F5, người học bấm xác nhận lại qua API hiện có, không tự POST khi mở lại. Bắt đầu lượt mới hoặc đổi chế độ xóa nét và request cũ. Mẫu thay đổi thì không khôi phục nét không tương thích, hiển thị lý do; storage lỗi có cảnh báo. Không thay API/schema, không áp dụng cho trang viết preview.
