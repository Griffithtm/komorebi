# BF-02 — Hoàn thiện tích hợp Must hiện có

Người dùng duyệt kế hoạch docs/reviews/bf02-remaining-must-plan-2026-12-15.md ngày 15/12/2026. SHELL theo contract đã có; không đổi rules, schema, SQL, API hoặc dependency. Phần dictionary chỉ tích hợp trực tiếp với BF-02.

## Tiêu chí

- FR-404: Learner/Teacher xem mastery và hạn ôn cá nhân ở chi tiết kanji/từ bằng API BF-02. Lỗi không thành mức 0; có tải/thử lại/401/403/404 phù hợp. Guest không gọi API mastery riêng.
- FR-402/405: liên kết từ chi tiết sang quiz mang type/mode/level/item_id chuỗi đúng contract; không dùng chữ hiển thị làm định danh.
- FR-201 và BF-02 bước 1: Kana hiện thứ tự nét bằng tài nguyên thật đã đóng gói, qua thành phần hiện có của dictionary và public export. Có tải/lỗi/thử lại; reduced motion hiện toàn bộ nét sau thao tác. Không tạo bộ hiển thị thứ hai.
- FR-107 trong BF-02: đọc account/me qua public export của account, giữ các giá trị false và kiểm response. Lỗi tải settings không thành cấu hình mặc định cho Learner. Guest không cần account request. Áp dụng sound_enabled cho Kana/quiz/phát âm, show_furigana cho ví dụ và bài tập ngữ pháp. Bài nghe không bắt đầu khi âm thanh tắt, kể cả submit bằng Enter; quiz đọc vẫn dùng được. Preview writer nhận lưới/âm thanh của tài khoản và ghi rõ chưa có kết quả chính thức.
- Quay lại qua bfcache tải lại settings; hủy request khi rời màn. Không lưu dữ liệu cá nhân vào cache/localStorage mới.

## Giới hạn

Contract bf02-writing.openapi.yaml yêu cầu cổng spike trước lưu XP. Không thay cổng hoặc coi duyệt kế hoạch là duyệt độ chính xác bộ chấm. FR-301/302/305/306 và show_stroke_hint trong writer thật vẫn chờ corpus người thật và duyệt kết quả. Không thay đổi completion của bài giao BF-05, Should/Could hoặc bộ chấm.

Kiểm thử fixture tách khỏi trang ứng dụng, chỉ làm bằng chứng tương tác. Không coi fixture/synthetic là nghiệm thu nội dung production hoặc browser→API→DB thật.
