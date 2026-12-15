# Hoàn thiện Must BF-02 ngoài Writing

Phạm vi user yêu cầu: FR-201/401/402/403/404/405/503/801/805; không Writing, Statistics, Badge hoặc Game. Giữ nguyên các thay đổi đang có, không migration/dependency mới, không sửa code sở hữu BF-01/03/04/05.

## Kế hoạch thực hiện

1. Đọc requirement/BR-12/13/15/16/17/18/35, data-model, OpenAPI, các store/controller/hook và tests hiện có.
2. Sửa trong contract hiện tại: loại COMBO khỏi passed_today; giới hạn XP đúng ngày Việt Nam; chống kết quả response cũ tác động lượt quiz mới; kiểm tra grammar và dashboard/progress response. Thêm test hành vi thực tế bằng store/controller hiện có.
3. Đề nghị duyệt mở rộng API dưới đây trước khi triển khai phần phụ thuộc. Chỉ sau duyệt mới cập nhật OpenAPI và code.
4. Frontend hàng ôn: tải tiếp giữ danh sách khi lỗi, đúng loại/bảng/cấp/mục; refresh khi trở lại. Quiz mang item_id đích qua request, không lộ trong câu trả lời hoặc tự cấp điểm.
5. Backend tests: câu hỏi/đáp án theo BR-15/35, ownership tickets, idempotency; PostgreSQL integration trên DB local thử nghiệm độc lập nếu môi trường cho phép. Không tự thêm seed vào database người dùng.
6. Kiểm tra frontend tests/lint/architecture/build, backend build/test; chạy browser nếu đủ môi trường. Ghi evidence và cập nhật tasks, không tính phần chưa chạy là PASS.

## Contract đề nghị duyệt

- GET /api/v1/study/review: thêm query tùy chọn `cursor` (opaque chuỗi), giữ tối đa 100 mục/trang, thêm response `next_cursor` (string|null). Cursor biểu diễn cặp due_on/item_id; luôn lọc learner từ phiên. Thêm `script` nullable cho mỗi mục, enum HIRAGANA/KATAKANA cho Kana; non-Kana null. 400 INVALID_REVIEW_CURSOR cho cursor sai.
- POST /api/v1/study/kana-quiz và /vocabulary-quiz: thêm request `item_id` tùy chọn dạng chuỗi số nguyên dương; khi có, mục đích danh phải thuộc phạm vi script/level/mode, được hỏi đầu tiên, số câu vẫn 5/10/20. Không hỗ trợ mục hoặc không đủ câu trả 400/409 theo error codes đã có. Không thay cấu trúc answer hoặc ticket.
- Không thêm Dashboard API, không nối Writing. Không thay schema database.

## Các file dự kiến

- docs/api/bf02-study.openapi.yaml, bf02-kana-quiz.openapi.yaml, bf02-vocabulary-quiz.openapi.yaml (sau duyệt).
- backend Application/Practice, Api/Practice, Infrastructure/Practice và backend/tests/Komorebi.Tests.
- frontend features/practice api/model/pages và frontend/tests liên quan.
- specs/013-bf02-must-completion/tasks.md, docs/reviews/bf02-must-completion-2026-12-15.md.

Đầu ra: Must đã có implementation đúng quy tắc và evidence rõ; các kiểm tra môi trường thật còn thiếu được ghi cụ thể. Không tuyên bố toàn BF-02 hoàn thành khi Writing vẫn ngoài phạm vi.
