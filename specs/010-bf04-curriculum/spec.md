# 010 · BF-04 Ngữ pháp, ngân hàng câu hỏi và đề JLPT

**Trạng thái:** Draft để nhóm review. Nguồn chuẩn: requirement v1.3, screen-plan v1.3, constitution, frontend DESIGN/architecture và các hợp đồng OpenAPI BF-04 đã duyệt.

## Mục tiêu

Hoàn thiện phần BF-04 chưa nối API: Content Manager soạn nội dung qua API thật và Admin hậu kiểm riêng câu/nhóm. Giữ các luồng Learner đã nối API; chỉ sửa chúng nếu kiểm tra phát hiện lệch hợp đồng hoặc requirement.

## Phạm vi

- Content Manager tạo/sửa/xóa bản nháp, tạo phiên bản mới, nhân bản, đăng và lưu trữ ngữ pháp, câu hỏi, nhóm câu và đề theo hợp đồng.
- Admin xem hàng chờ, đánh dấu đã kiểm, gỡ có lý do và khôi phục đề/phiên bản ngữ pháp; xem, gỡ hoặc khôi phục câu/nhóm, kèm danh sách đề bị ảnh hưởng.
- Learner tiếp tục dùng nội dung, bài tập, lượt làm đề và lịch sử qua API BF-04 hiện có.
- Frontend dùng feature API module, JavaScript/JSX, design token, shared UI và các trạng thái tải/rỗng/lỗi/không quyền.
- Bổ sung chủ đề BF-04 theo V003 đã được người phụ trách duyệt. Mỗi câu mới có một chủ đề cùng cấp; câu cũ có thể chưa gán. Đề chọn được câu từ nhiều chủ đề. Bài tập ngữ pháp không gán chủ đề.
- Khi soạn đề, Content Manager chọn ngẫu nhiên số câu muốn thêm theo cấp, phần và chủ đề. Giữ lựa chọn hiện có, chọn nguyên nhóm cùng chủ đề và báo nếu không đủ số câu.

## Hợp đồng nguồn chuẩn

- `docs/api/bf04-content.openapi.yaml`
- `docs/api/bf04-grammar-exercises.openapi.yaml`
- `docs/api/bf04-exam-attempts.openapi.yaml`
- `docs/api/bf04-authoring.openapi.yaml`
- `docs/api/bf04-moderation.openapi.yaml`

Không đổi endpoint, JSON, error code hoặc schema. Không gọi HTTP trực tiếp từ page/component. Backend kiểm quyền và validation ở ranh giới API.

## Ràng buộc nghiệp vụ

- **BR-22:** Câu đề có đúng dạng khách quan theo hợp đồng; có 4 lựa chọn, đúng 1 đáp án. Câu và nhóm có nguồn; audio phần Nghe phải có ở câu hoặc nhóm. Không sửa câu/nhóm đã được dùng trong đề PUBLISHED, HIDDEN hoặc ARCHIVED; phải nhân bản.
- **BR-23:** Đề phải đủ ba phần, thời gian từng phần lớn hơn 0, cùng cấp, không chứa câu/nhóm bị gỡ và phải đưa nguyên nhóm; SHORT có ít nhất 5 câu mỗi phần. FULL theo bảng đã chốt dưới đây.
- **BR-24:** Đề/phiên bản mới đăng không qua duyệt trước và mang nhãn chưa hậu kiểm. Admin ưu tiên AI_ASSISTED, đánh dấu, gỡ kèm lý do hoặc khôi phục. Gỡ câu/nhóm không tự đổi trạng thái đề; trả các đề bị ảnh hưởng. Nội dung bị gỡ không được dùng cho nội dung mới.
- **BR-25, BR-26:** Giữ chấm điểm, thời gian phía server, khóa phần đã nộp, đáp án và giải thích chỉ hiện sau khi nộp cả đề ở chế độ MOCK; bỏ lượt không tính điểm/XP.
- **BR-27:** Mỗi điểm ngữ pháp có mã/cấp cố định, nhiều phiên bản và tối đa một DRAFT. Chỉ đăng phiên bản có cấu trúc, giải thích, ít nhất một ví dụ, ít nhất hai bài tập và nguồn. Phiên bản đã đăng/gỡ/lưu trữ không sửa được. Đăng bản mới lưu trữ bản đang dùng; không xóa mastery.
- **BF-02 ownership:** BF-02 tiếp tục sở hữu mastery, XP, hạn ôn và hàng đợi ôn. Không tạo logic thay thế trong BF-04.
- **BF-03 ownership:** Không sửa hoặc mở rộng code/hợp đồng BF-03 trong task này.

## Tiêu chí nghiệm thu

1. Khi Content Manager mở từng màn soạn, frontend tải dữ liệu từ API authoring; các thao tác tạo/sửa/xóa/nhân bản/đăng/lưu trữ gửi đúng request theo OpenAPI, không lưu dữ liệu nghiệp vụ vào `localStorage`.
2. Khi thao tác authoring bị từ chối, UI giữ dữ liệu người dùng, hiển thị lỗi API và cho phép thử lại; lỗi 401/403 có trạng thái không quyền phù hợp.
3. Khi đăng grammar, hệ thống từ chối nội dung thiếu trường bắt buộc, ví dụ hoặc bài tập; phiên bản cũ được lưu trữ theo BR-27 và mastery hiện có không bị xóa.
4. Khi đăng đề SHORT, hệ thống kiểm tra đủ ba phần, thời gian, cấp, số câu tối thiểu, trạng thái bị gỡ và nguyên nhóm; lỗi trả theo hợp đồng, không tạo trạng thái PUBLISHED một phần.
5. Khi Admin mở hàng chờ, thứ tự, bộ lọc, phân trang, chi tiết, đánh dấu, gỡ và khôi phục tiếp tục đúng hợp đồng moderation hiện có.
6. Khi Admin mở chi tiết câu/nhóm, UI hiển thị trạng thái và các đề bị ảnh hưởng. Gỡ cần lý do/xác nhận; gỡ hoặc khôi phục không tự gỡ/khôi phục đề. Thao tác ghi audit theo hợp đồng.
7. Learner chỉ đọc được nội dung đã đăng; các màn bài tập ngữ pháp, thi thử/luyện và lịch sử tiếp tục gọi API thật. Thi thử không lộ đáp án trước khi nộp cả đề.
8. Các màn mới dùng token, hoạt động ở 360 px, bàn phím truy cập được, có focus rõ và trạng thái tải/rỗng/lỗi/không quyền.
9. Test tập trung kiểm các quy tắc và request/response; build, lint, test và kiểm tra ranh giới import chạy đạt.

## Ngoài phạm vi

- Báo lỗi và thông báo do BF-03 cung cấp. BF-04 dùng hợp đồng hiện có, nối màn học và hậu kiểm, không sửa BF-03.
- Sửa API/OpenAPI, migration/schema, code BF-02/BF-03, upload media, hoặc thành phần `shared` thuộc chủ sở hữu khác.
- Thay thế các màn Learner đã live nếu không phát hiện lỗi cụ thể.

## Cấu trúc FULL đã chốt

Người phụ trách xác nhận dùng số câu cố định theo mức tham khảo JLPT để đăng đề. Thời gian theo Phụ lục A của requirement v1.3.

| Cấp | Từ vựng (câu / phút) | Ngữ pháp và đọc (câu / phút) | Nghe (câu / phút) |
| --- | --- | --- | --- |
| N5 | 21 / 20 | 22 / 40 | 24 / 30 |
| N4 | 28 / 25 | 29 / 55 | 28 / 35 |

Nguồn tham khảo [thông báo JLPT](https://www.jlpt.jp/sp/e/topics/202009091599642827.html) và [bảng đối chiếu](https://nihongopass.com/blog/jlpt-test-format). Số câu JLPT thực tế có thể dao động.

## Kiểm chứng

- Frontend, chạy tại `frontend/`: `npm.cmd run lint`, `npm.cmd test`, `npm.cmd run check:architecture`, `npm.cmd run build`.
- Backend, chạy tại `backend/`: `dotnet build Komorebi.sln`, `dotnet test Komorebi.sln --no-build`.
- Hành vi PostgreSQL kiểm trên database cục bộ; không kết nối database cloud. Không thêm dependency mới.
# Nhập Excel vào form soạn nội dung

Content Manager tải mẫu `.xlsx` trong màn soạn ngữ pháp hoặc ngân hàng câu hỏi.
Hệ thống đọc và kiểm tra tại trình duyệt. Người dùng chọn mục và xác nhận điền form,
kiểm tra rồi lưu bằng API hiện có. Import không tự lưu hoặc đăng.

- Ngữ pháp dùng các sheet `Grammar`, `Examples`, `Exercises`.
- Ngân hàng dùng `Groups`, `Questions`. Tạo và lưu nhóm trước, sau đó điền mã nhóm đã có vào `group_id` của câu cùng cấp và phần.
- Mỗi lần điền một mục. Tệp tối đa 10 MB, không hỗ trợ công thức hoặc tệp có mật khẩu.
