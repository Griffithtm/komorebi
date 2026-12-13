# Kế hoạch dựng khung frontend

1. Tổ chức route và layout trong `src/app/`, đặt trang mẫu trong `features/ui-preview/`.
2. Hoàn thiện Button, Badge, TextField, Select, Dialog, Table và AsyncState trong `shared/ui/`. Tập trung giá trị giao diện trong `styles/tokens.css`.
3. Củng cố HTTP client tại `shared/api/` và kiểm thử lỗi mạng, phản hồi HTTP, JSON, token và hủy yêu cầu.
4. Dùng trình phân tích cú pháp có sẵn của Vite trong lint; giữ bộ kiểm import riêng. Workflow frontend chạy với Node.js 22 và lockfile của dự án.
5. Đối chiếu với tiêu chí trong [spec](spec.md), kiểm tra định tuyến, thao tác bàn phím và bố cục 360 px.
