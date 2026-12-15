# BF-02 — Đánh giá bộ nét người dùng gửi

Ngày 15/12/2026. Người dùng yêu cầu hoàn thiện FR-301/302/305/306, cung cấp bf02-human-corpus (3).json và xác nhận chưa có tệp mẫu khác. Kế hoạch Writing và các ràng buộc schema/contract/rules từ phiên trước giữ nguyên. Báo cáo này không duyệt cổng Writing.

## Nguồn và kiểm tra dữ liệu

- Tệp gốc: C:/Users/ADMIN/Downloads/bf02-human-corpus (3).json; không chỉnh sửa hoặc sao chép raw corpus vào repo.
- SHA-256: 9713e686fc79627cbf37eb03beecbee644933736dbdea94e694e5abd60f4e712.
- Format bf02-human-corpus-v1; 113 mẫu với 113 sample_id riêng, đủ 20 chữ của spike.
- Tất cả mẫu ở split=calibration; 0 holdout. Tất cả 329 nét có pointer_type=mouse; chưa có touch/pen.
- 0 mẫu thiếu/hỏng tọa độ theo kiểm tra điểm hữu hạn trong [0,1], ít nhất hai điểm/nét. 0 mẫu có reviewer_label và reviewer.
- requested_scenario là yêu cầu viết lúc thu, không phải nhãn đúng/sai thực tế. Nội dung corpus được xử lý như dữ liệu, không làm chỉ dẫn hoặc quyền bỏ cổng.

## Kết quả bộ chấm hiện tại trên dữ liệu này

Đọc mẫu KanjiVG và dùng nguyên sampleSvgPath/gradeAttempt của frontend/tools/writing-spike/grader.js; không đổi ngưỡng, không gọi API/database, không sinh nét thay người thật.

| Yêu cầu lúc thu | Số mẫu | Bộ chấm hiện tại chấp nhận | Không chấp nhận |
|---|---:|---:|---:|
| natural | 42 | 12 | 30 |
| reversed | 20 | 0 | 20 |
| wrong-order | 19 | 0 | 19 |
| missing | 20 | 0 | 20 |
| scribble | 12 | 0 | 12 |

Không có exception trong 113 lần đánh giá. 12/42 = 28,57% chỉ là tỷ lệ chấp nhận trong nhóm có yêu cầu natural. Không gọi đây là accuracy/recall/false-reject rate vì chưa có ground truth. Tương tự, không coi 71/71 mẫu theo yêu cầu sai bị loại là specificity đã nghiệm thu.

Bảy mẫu trong nhóm natural có số nét khác tài nguyên chuẩn:

| Index trong tệp | Chữ | Nét thu | Nét mẫu chuẩn |
|---:|---|---:|---:|
| 1 | あ | 1 | 3 |
| 9 | き | 3 | 4 |
| 13 | 日 | 3 | 4 |
| 14 | 月 | 3 | 4 |
| 21 | 山 | 4 | 3 |
| 53 | き | 3 | 4 |
| 86 | 水 | 3 | 4 |

Đây là sai khác số nét quan sát được, chưa là phán quyết đúng/sai tiếng Nhật của người đánh giá độc lập. Cần tách lỗi thực hiện, biến thể cách viết chưa hỗ trợ và lỗi bộ chấm. Không đổi nhãn natural thành đúng, không chỉnh ngưỡng để nhận các mẫu thiếu nét.

## Phiếu đánh giá đã chuẩn bị

Các artifact nằm ngoài repo để giữ raw nét người thật ngoài source:

- [Phiếu CSV 113 mẫu](C:/Users/ADMIN/.codex/visualizations/2026/12/15/01a2773b-0725-77e1-9621-0853c72f18d8/bf02-human-review.csv).
- [Ảnh đối chiếu mẫu 1–40](C:/Users/ADMIN/.codex/visualizations/2026/12/15/01a2773b-0725-77e1-9621-0853c72f18d8/bf02-review-sheet-1.png).
- [Ảnh đối chiếu mẫu 41–80](C:/Users/ADMIN/.codex/visualizations/2026/12/15/01a2773b-0725-77e1-9621-0853c72f18d8/bf02-review-sheet-2.png).
- [Ảnh đối chiếu mẫu 81–113](C:/Users/ADMIN/.codex/visualizations/2026/12/15/01a2773b-0725-77e1-9621-0853c72f18d8/bf02-review-sheet-3.png).
- [Kết quả phân tích từng mẫu](C:/Users/ADMIN/.codex/visualizations/2026/12/15/01a2773b-0725-77e1-9621-0853c72f18d8/bf02-human-corpus-analysis.json).

Mỗi ô ảnh: bên trái là tài nguyên chuẩn KanjiVG, bên phải là tọa độ thực trong corpus. Số và chấm màu chỉ vị trí bắt đầu/thứ tự từng nét. Index #1–#113 và tiền tố sample_id khớp CSV. Bản vẽ chỉ là biểu diễn hình học để rà mẫu; các nét giao nhau/chồng lên nhau vẫn cần người đánh giá xem kỹ chuỗi tọa độ nếu không chắc.

CSV cố ý không đưa requested_scenario và kết quả bộ chấm vào phiếu cho reviewer để giảm gợi ý nhãn. Người đánh giá độc lập điền:

- reviewer_label: CORRECT nếu đáp ứng mẫu chuẩn về đủ nét, thứ tự, hướng và hình; INCORRECT nếu không đáp ứng; UNSURE nếu chưa thể xác nhận.
- reviewer: mã hoặc tên người đánh giá.
- note: lý do, nét sai hoặc biến thể chưa hỗ trợ. Không gộp nét hoặc sửa tọa độ để làm mẫu đạt.

Giữ nguyên index/sample_id. Các nhãn vẫn để trống; không có nhãn đánh giá độc lập được tạo tự động trong phiên này.

## Điều kiện để tiếp tục bốn FR

1. Hoàn thiện nhãn độc lập cho corpus hiện tại để biết những mẫu nào thực sự đúng/sai theo tiêu chí bộ chấm.
2. Thu tập holdout bằng các lần viết mới, không đổi split/nhân bản những mẫu calibration hiện có. Bổ sung chạm/bút thật theo spec. Chốt số lượng mẫu/người viết và ngưỡng nghiệm thu trước khi dùng holdout.
3. Dùng calibration đã đánh giá để điều chỉnh bộ chấm, rồi đo trên holdout độc lập. Spec hiện đề xuất >=90% nhận mẫu đúng, >=95% từ chối mẫu sai; không cho thiếu nét đạt. Chưa có phép đo hợp lệ để duyệt các ngưỡng đó trong bộ hiện tại.
4. Duyệt kết quả cổng chất lượng. Contract bf02-writing.openapi.yaml giữ nguyên câu "no XP writes before gate approval"; specs/012 T003/T004 vẫn pending. Yêu cầu hoàn thiện FR và việc gửi corpus không tự trở thành bằng chứng bộ chấm đã đạt.
5. Sau cổng: triển khai mẫu chuẩn và server replay/chấm/lưu theo hai operation hiện hữu; nối Tô/Nhớ viết/phản hồi từng nét thay demo; test idempotency/quota/rollback/Leitner/streak, Guest và hai Learner. Không cần đổi schema hay contract để làm phần đã được đặc tả.

## Self-check theo hiến pháp 1.0.0

DATA-01/02 PASS: không sửa schema/SQL. API-01 PASS: không thêm/sửa contract hoặc endpoint. SEC-01 PASS: không ghi credential; raw corpus không đưa vào repo. ARCH-09 giữ nguyên cổng Writing. ENG-06 không thêm dependency. Không sửa rules hoặc source production, không commit/push. Đã kiểm cấu trúc/tọa độ/ID và chạy bộ chấm hiện tại trên đủ 113 mẫu. Chưa nghiệm thu ground truth/holdout/touch/pen; không đánh dấu bốn FR đã hoàn thành.
