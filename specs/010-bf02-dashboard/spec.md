# BF-02 — Dashboard Learner và tiến độ

Phạm vi được người dùng duyệt trong chat ngày 15/12/2026. FR-404, FR-805; BR-18; ARCH-02/06/08.

## Nguồn dữ liệu

Dùng contract hiện có: bf01-account, bf02-study, bf03-catalog, bf05-assignments trong docs/api. Không sửa hợp đồng.
Route /learner và /learner/practice/progress. Đọc cấp từ /api/v1/account/me; scopes từ /api/v1/study/progress; tên và sort_order từ /api/v1/dictionary/topics; bài giao từ /api/v1/classes/my-assignments.

## Nghiệm thu

- Cấp đang học theo tài khoản. INTRO hiển thị cả hai bảng Kana; không chọn cấp theo thứ tự response.
- Chủ đề đầu tiên chưa thuộc trong cấp theo sort_order; hiển thị tên thật. Không suy tiến độ khi thiếu scope.
- Chỉ liệt kê bài OPEN có submission_status NOT_STARTED hoặc IN_PROGRESS, theo hạn tăng dần; hiển thị giờ Việt Nam. Không tự đặt ngưỡng số ngày sắp hạn.
- Mỗi nguồn phụ có trạng thái tải, lỗi, hết phiên và thử lại; không dựng dữ liệu thay thế.
- Dùng lại module qua public index của chủ sở hữu.

## Ngoài phạm vi

Chấm/lưu lượt viết, thống kê 7/30/90 ngày, cấp huy hiệu chưa có contract đủ: chưa hoàn thành. Không thay schema, migration, API, dependency. Không đánh dấu toàn bộ BF-02 hoàn thành.
