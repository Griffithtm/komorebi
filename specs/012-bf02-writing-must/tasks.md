# Tasks

## Quyết định phát hành mới

- [x] T016. Người dùng giao agent tự nghiệm thu/duyệt mở ghi, không sửa API contract. Chấp nhận bản luyện tập chuột v2 theo development qualification, pin ApprovedGraderVersion trong appsettings. Không coi là holdout độc lập; T003 lịch sử dưới đây vẫn ghi đúng phần nghiệm thu độc lập chưa làm. Evidence: docs/reviews/bf02-writing-release-approval-2026-12-15.md.
- [x] T017. Cấu hình mở lưu lượt/XP đã có trong repo, có hiệu lực khi API restart và không bị override môi trường. Không tuyên bố đã deploy/restart ứng dụng hoặc nghiệm thu nội dung production.

## Trạng thái hiện tại — chỉ dùng chuột

- [x] T015. Kiểm bổ sung Writing HTTP với Teacher/Learner riêng, cùng UUID không lẫn, progress/mastery đọc lại, TRACE không tăng mastery, HINT không đạt, logout/INACTIVE không ghi. Backend44/44 không skip; browser fixtures v2 18/18. Audit read-only142 Kana thật có reference đầy đủ; catalogue Kanji/Word N5/N4 đều0, ghi BLOCKED thay vì tạo nội dung giả. Evidence: docs/reviews/bf02-writing-remaining-validation.md.

- [x] T014. Theo ủy quyền mới, hoàn thiện bước1–2: v2 min-length0.5/max1.8, giữ hướng/số/thứ tự/shape; JS/C# đồng bộ. Nhãn #119/#199 theo xác nhận chat lưu sidecar, không sửa CSV gốc. Frontend127/backend44 không skip, lint/architecture/build đạt. Báo cáo đầy đủ FN#203 và Tomoe comparison giảm: docs/reviews/bf02-writing-v2-criteria-quality.md. Đây là candidate/development qualification, chưa duyệt gate.

- [x] T013. Sẵn sàng tự kiểm thử: phản hồi riêng hướng/độ dài/vị trí/thứ tự, chấm bắt đầu+nét đang chờ chỉ khi Tô/đã hint; không thay quyết định chấm/ngưỡng. Frontend 126/126, lint/architecture/build đạt; browser thật kiểm reverse→retry→2/2, reset và Recall không lộ guide; không console error. Hướng dẫn: docs/reviews/bf02-writing-self-test.md. Giữ gate và nhãn gốc; chưa ACCEPTED.

- [x] T012. Dùng chung bước raw→request với writer, hỗ trợ mẫu collector >256 điểm mà không sửa raw/contract; kiểm toàn bộ 212 KanjiVG/964 nét trong JS và C# (canonical/reverse/tiny), giữ parity 338 và regression Tomoe/negative. Frontend 125/125, backend 43/43 PostgreSQL riêng không skip; lint/architecture/build đạt. Không tự thay ngưỡng hoặc mở gate. Evidence: docs/reviews/bf02-shared-writer-completion-2026-12-15.md.

- [x] T011. Theo xác nhận chưa có holdout: chuẩn bị CLI nghiệm thu offline, manifest nhãn riêng/hash/phiên bản, chặn trùng calibration và thiếu duyệt tiêu chí; confusion matrix và accuracy/precision/recall/FAR/FRR. Có 4 tests mới; frontend 121/121, lint/architecture đạt. Hướng dẫn: docs/reviews/bf02-independent-mouse-acceptance-guide.md. Đây là chuẩn bị công cụ, không phải nghiệm thu độc lập hoặc duyệt gate.

- [x] T007. Đồng bộ phạm vi chuột trong spec/plan, collector và writer; loại touch/pen/right button/non-primary, bỏ nét bị hủy.
- [x] T008. Đóng gói KanjiVG thật và triển khai hai endpoint Writing đúng contract có sẵn; replay server, validation, khóa ghi mặc định, UUID, transaction, XP và mastery.
- [x] T009. Nối writer Tô/Nhớ viết theo item ID thật; feedback, hint, Guest không ghi, retry giữ nguyên request, kết quả từ server và refresh mastery. Giữ preview ngoài phạm vi Must riêng biệt.
- [x] T010. Frontend 117/117; backend 42/42 gồm PostgreSQL/HTTP riêng, không skip; parity 338 ca; browser 18/18 và kéo chuột với backend thật. Lint/architecture/build đạt. Ponytail review và self-check: docs/reviews/bf02-mouse-writing-result-2026-12-15.md.

Code được chuẩn bị theo yêu cầu hiện tại, không đồng nghĩa đã nghiệm thu chất lượng. T003/T004 vẫn pending. Các đoạn kết quả bên dưới là lịch sử từng đợt; tiêu chí chạm/bút trong các báo cáo cũ không còn thuộc gate hiện tại. Không sửa rules, schema hoặc API contracts; metadata SPEC ONLY trong contract được giữ nguyên theo yêu cầu không sửa contract.

## Lịch sử và cổng chất lượng

- [x] T001. Spec và OpenAPI đúng phạm vi đã duyệt, trạng thái endpoint chưa triển khai.
- [x] T002. Spike tự động 10 Kana + 10 Kanji, báo cáo điểm yếu và regression test.
- [ ] T003. Nghiệm thu nét người thật bằng chuột, duyệt thuật toán/ngưỡng dựa bằng chứng. Chạm/bút được bỏ khỏi phạm vi theo yêu cầu mới của người dùng.
- [ ] T004. Bật ghi lượt/XP tại ứng dụng sau khi cổng chất lượng chuột được duyệt. Code đã chuẩn bị và kiểm thử với khóa mặc định; chưa bật production.

T002 chỉ hoàn thành spike tự động với mẫu synthetic. Đã sửa 6 false accepts đảo hướng; bộ synthetic hiện 192/192 positive và 192/192 negative đúng kỳ vọng. Có công cụ thu nét tại frontend/tools/writing-spike/capture.html, nhưng chưa có mẫu người thật. T003 vẫn chưa xong, không suy synthetic thành nhận dạng người thật; T004 tiếp tục chờ cổng chất lượng.

## Cập nhật corpus người dùng gửi — 15/12/2026

Đã nhận và phân tích 113 mẫu người dùng cung cấp, đủ 20 chữ; tất cả calibration/mouse, chưa có nhãn reviewer và holdout. Người dùng xác nhận không có tệp khác. Bộ chấm nguyên trạng nhận 12/42 mẫu có yêu cầu natural, không nhận 71 mẫu có yêu cầu sai; đây không là accuracy vì requested_scenario không phải ground truth. Có 7 mẫu natural khác số nét của tài nguyên chuẩn. Đã tạo phiếu CSV và ảnh đối chiếu 113 mẫu cho đánh giá độc lập; không tự gán nhãn hoặc đổi split/ngưỡng. T003/T004 vẫn pending. Evidence: docs/reviews/bf02-human-corpus-assessment-2026-12-15.md.

## Điều chỉnh KanjiVG/Tomoe theo yêu cầu người dùng

- [x] T005. Thêm fixture Tomoe có nguồn/giấy phép, ứng viên dung sai và chống nhận nhầm nét khác; benchmark tách calibration/comparison/synthetic/corpus tự báo cáo.
- [x] T006. Kiểm mọi vị trí đảo/bỏ nét và mọi cặp đổi thứ tự; frontend 112/112, lint/architecture/build; backend hiện hữu 35/35 trên DB thử nghiệm tách biệt; self-review và báo cáo.

Ứng viên nhận 28/29 Tomoe calibration, 83/109 comparison; 322 synthetic controls đúng kỳ vọng. Corpus tự báo cáo nhận 17/42 natural, không nhận 71 mẫu theo yêu cầu sai. Đây chưa là nghiệm thu đầy đủ BR-14 hoặc thiết bị; T003/T004 chưa hoàn thành. Evidence và trạng thái từng FR: docs/reviews/bf02-writing-calibration-result-2026-12-15.md. Không sửa rules/schema/API contracts hoặc nối lưu XP trước khi cổng được duyệt.
