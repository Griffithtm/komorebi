# BF-02 — Rà và sửa Must ngày 15/12/2026

Người dùng yêu cầu rà và hoàn thiện Must BF-02, đã duyệt kế hoạch trong chat. Phạm vi: code BF-02, tests và tài liệu liên quan; giữ schema, OpenAPI và quality gate Writing. Giữ các thay đổi có sẵn trong working tree.

## Tiêu chí

- FR-805: khi trang được phục hồi từ back-forward cache, tải lại account/topics/assignments cùng với study progress; không áp dụng phản hồi của request cũ và không giữ account sau 401.
- FR-403/503: liên kết ôn ngữ pháp tải bài theo ID ngay cả khi bài không còn trong bộ lọc DUE. Giữ query MASTERED; có tải/lỗi/thử lại/thoát về danh sách khi detail chưa có hoặc đã bị gỡ.
- FR-503: khi phục hồi trang bằng Back, tải lại danh sách và nội dung phiên bản đang công bố. Không hiển thị bài tập phiên bản cũ trong lúc tải lại detail.
- FR-503: kiểm các trường danh sách/detail/ví dụ theo bf04-content.openapi.yaml trước render. Payload thiếu hoặc sai kiểu là lỗi có thể thử lại, không phải nội dung rỗng hoặc crash.
- Kiểm frontend unit/browser fixture, lint/architecture/build và backend HTTP/PostgreSQL thử nghiệm tách biệt. Báo cáo riêng implementation với nghiệm thu tài khoản/nội dung thật.

## Giới hạn

Không tự duyệt bộ chấm, mở Writing XP, gán nhãn corpus hoặc tạo nội dung production. Không sửa nghiệp vụ BF-05, thêm Should/Could, package, schema hay API. Các FR Writing chỉ hoàn tất nghiệm thu sau T003/T004 của specs/012; tests không thay phê duyệt đó.
