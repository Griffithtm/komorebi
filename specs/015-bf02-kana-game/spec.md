# Trò chơi Kana dùng pipeline quiz

Theo yêu cầu rà và hoàn thiện BF-02, ưu tiên reuse theo ponytail. FR-904 Could: trò chơi ngắn ôn Kana, kết quả tính như quiz (BR-15/17). Không thay rules/schema/contracts/dependencies hoặc BF-05.

Kế hoạch: đọc KanaQuizPage/useKanaQuiz, PracticeFlowPage, kana-quiz contract và test hiện có. Sửa hai trang BF-02: game tự luyện thành vòng READ5 câu, chọn bảng, dùng cùng hook/API quiz và kết quả server; không ghi localStorage. Giữ quiz thường 5/10/20 và các mode hiện có. Thêm browser test và trạng thái task/báo cáo. Chạy npm test/lint/architecture/build, browser fixture và backend khi backend thay đổi (không có thay đổi backend cho tính năng này).

Tiêu chí: game không nhận vocabulary/item/mode từ URL để đổi phạm vi; chỉ READ5, script chọn bằng form; câu/đáp án/XP server-owned; retry giữ token; Guest 401 có link login, không fallback demo; ngoài game thường giữ behavior cũ; trạng thái loading/error/empty/settings kế thừa quiz. Lượt chơi ghi QUIZ qua endpoint có sẵn, không tự đặt activity GAME hoặc endpoint mới. Bài giao BF-05 không đổi.
