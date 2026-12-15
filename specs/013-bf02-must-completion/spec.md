# Must BF-02 ngoài Tô/Viết

Nguồn: requirement-v1.3 FR-201/401/402/403/404/405/503/801/805, BR-12/13/15/16/17/18/35. User duyệt kế hoạch và mở rộng contract trong chat ngày 15/12/2026. Không thay requirement, dữ liệu học chuẩn, schema hoặc luồng Writing.

## Tiêu chí nghiệm thu

- Khi đọc tiến độ, passed_today đếm DISTINCT mục có lượt đạt trong ngày Việt Nam; không tính COMBO. Lượt sai vẫn góp streak, không góp goal. Dữ liệu của tài khoản khác không được lộ.
- Khi đọc hàng ôn, trả tối đa 100 mục/trang theo due_on/item_id. next_cursor null khi hết; cursor sai hoặc của learner khác trả 400 INVALID_REVIEW_CURSOR. Mỗi query luôn lọc learner từ cookie. Không dùng cursor làm credential.
- Khi user chọn mục ôn Kana, giữ đúng script và item_id. Kanji/từ giữ level/mode/item_id; grammar giữ level/status/item. Thêm query/response fields đúng OpenAPI1.1.0 đã duyệt.
- Khi có item_id tạo quiz, mục đó phải thuộc phạm vi script/level/mode, được hỏi đầu tiên, tổng câu vẫn 5/10/20. Không đủ dữ liệu trả lỗi, không âm thầm bỏ mục đích danh hoặc tạo quiz thiếu câu.
- Khi thay phạm vi/mode trên form, bỏ target cũ; không gửi target ngoài scope. Đáp án/ticket vẫn do server chấm, chỉ server quyết định XP và mastery.
- Khi tải trang tiếp theo thất bại, giữ trang trước và cho retry cùng cursor. 401/403 xóa danh sách riêng khỏi màn hình. Khôi phục trang từ bfcache phải làm mới hàng ôn.
- Khi retry quiz/ngữ pháp sau lỗi mạng, giữ token hoặc UUID/body của lần gửi trước; không nhân đôi điểm hiển thị. Phản hồi của request cũ không được mở khóa hoặc thay kết quả request mới.
- Khi response progress/review/grammar/dashboard không đúng schema cần dùng, hiển thị lỗi có khả năng thử lại, không coi là dữ liệu rỗng/mức0/thành công giả.
- Lịch Leitner/XP/streak/% thuộc vẫn tuân BR-13/16/17/18. Atomic attempt/mastery: lỗi giữa transaction phải rollback; gửi trùng không ghi/cộng thưởng lại; khóa learner ngăn vượt quota do request cạnh tranh.
- FR-503: chỉ nội dung PUBLISHED; mọi bài tập đúng mới đạt; retry không lưu thêm; đọc lại mastery và bộ lọc; bài bị gỡ/archived khỏi queue; grammar pass đủ điều kiện bài giao tự SUBMITTED qua pipeline BF-05 hiện có.
- FR-805: ghép account/progress/topics/assignments qua public exports. Hiển thị đủ sáu nhóm thông tin; chủ đề đầu tiên đúng cấp có percent<100; bài OPEN chưa nộp xếp gần hạn trước; mỗi nguồn có lỗi riêng.

## Giới hạn và kiểm chứng

Continuation không phải snapshot cố định: nếu kết quả học hoặc ngày thay đổi trong lúc phân trang, user tải lại để có danh sách hiện tại. Không hứa lịch sử/phát lại tiến độ.

Backend tests dùng PostgreSQL16 riêng từ canonical V*.sql, có dữ liệu fixture đánh dấu rõ, không thay dữ liệu chuẩn hoặc seed database ứng dụng. Browser fixture tests không được gọi là backend E2E. Safari/Edge/thiết bị thật/nội dung N4/audio thực tế và CI remote cần evidence riêng.
