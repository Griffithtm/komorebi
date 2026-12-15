# Quyết định mở ghi Writing — 15/12/2026

Người dùng giao rõ trong chat: giữ nguyên API contract, agent tự nghiệm thu chất lượng và duyệt mở lưu lượt/XP cho FR-301/302/305/306. Chỉ dẫn mới thay yêu cầu trước đây phải chờ người dùng duyệt gate. Không thay thuật toán, nhãn, schema hoặc API.

## Quyết định

Chấp nhận phiên bản `writing-mouse-v2-candidate` cho luyện tập bằng chuột với bộ tài nguyên hiện có. Đặt `Writing:ApprovedGraderVersion` trong appsettings.json bằng đúng phiên bản này. Gate phía server vẫn giữ nguyên: phiên bản thuật toán khác hoặc cấu hình override không khớp sẽ tiếp tục chặn ghi.

Đây là quyết định phát hành dựa trên qualification hiện có và ủy quyền mới, KHÔNG phải tuyên bố đã thu được holdout độc lập mới. Không đánh dấu hoàn thành nghiệm thu độc lập trong các báo cáo lịch sử.

## Căn cứ và giới hạn

- Báo cáo v2: effective labels từ người dùng, 78 mẫu; TP16/FN1/TN61/FP0, recall94.12%, specificity100%; đạt ngưỡng kỹ thuật đã chọn >=90%/>=95% trên tập phát triển này.
- FN #203 (川) còn nguyên: nét giữa dài40.11% chuẩn nên bị từ chối. Không sửa nhãn hay nới ngưỡng để làm đẹp chỉ số.
- Tomoe comparison76/109; không đạt90% trên tập đó. Các biến thể/số nét ngoài tài nguyên chuẩn có thể bị từ chối. Không suy số liệu tập phát triển thành độ chính xác toàn kho.
- Canonical/reverse/tiny,212 tài nguyên/964 nét và parity JS/C# đã có regression tests. Lượt rà liền trước đạt frontend128/128, browser fixture22/22, backend44/44 với PostgreSQL tạm, không skip.
- Không có dữ liệu holdout mới. Không có nghiệm thu nội dung N5/N4 production hoặc đầy đủ trình duyệt/thiết bị; phạm vi hiện tại chỉ chuột, không touch/pen.

## Hành vi khi mở

Tô hoàn tất lưu lượt và +2XP, không tăng mastery. Nhớ viết đủ nét, <=2 lỗi và không hint được +10XP và áp Leitner; lượt không đạt lưu0XP. Hint sau3 lỗi cùng nét vẫn có hiệu lực. Dùng quota server hiện có: tối đa3 lượt có XP/item/ngày Việt Nam, dùng chung hoạt động. Retry cùng UUID không ghi/cộng lại. Guest không ghi. Server quyết định điểm và transaction; không tin XP từ client.

## Vận hành

Cấu hình được áp dụng khi API khởi động lại; môi trường có biến `Writing__ApprovedGraderVersion` hoặc appsettings theo môi trường sẽ ưu tiên override. Lượt này chỉ sửa cấu hình repo, không tuyên bố đã restart/deploy API ứng dụng. Có thể khóa ghi lại bằng override rỗng; không cần sửa hợp đồng hoặc xóa lượt đã lưu.

FR-301/302/305/306 được chấp nhận cho bản luyện tập chuột theo quyết định này. Crossflow bài giao BF-05 và nghiệm thu độc lập/nội dung thật vẫn là việc riêng.

Self-review: giữ nguyên version pin, validation, auth, transaction, quota và idempotency. Không thay scorer hoặc frontend. Self-check DATA-01/02, API-01, SEC-01, ARCH-06 PASS; không commit/push. Không ghi vào database ứng dụng.
