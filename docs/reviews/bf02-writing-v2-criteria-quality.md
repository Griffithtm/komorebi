# Writing v2 — chốt bước 1–2

Người dùng giao tự chốt tiêu chí/chất lượng và xác nhận nét quá ngắn/dài không đúng; chỉ hoàn thiện bước 1–2. Không tự mở lưu XP, không sửa rules/schema/API contracts.

## Quyết định nghiệp vụ và nhãn

- Lượt đạt cần đủ nét, đúng thứ tự và hướng, phù hợp độ dài/vị trí/hình; lỗi tổng <=2, không HINT. Giữ BR-14 và sequential replay.
- CSV mới có 19 CORRECT/59 INCORRECT, trong đó #120/#125/#140/#158 đã được người dùng sửa INCORRECT. Không tự sửa CSV nguồn.
- Xác nhận mới trong chat: #119 nét2 quá ngắn; #199 nét1 quá ngắn/nét3 chưa kéo đủ xuống dưới. Theo giao quyền chốt tiêu chí, dùng effective label INCORRECT cho hai mẫu trong báo cáo riêng, ghi rõ nguồn xác nhận chat, giữ CORRECT cũ trong cột csv_label để truy vết.
- Tập đánh giá hiệu lực: 17 CORRECT/61 INCORRECT, 78 mẫu. Loại 15 scribble theo xác nhận không viết nhóm đó, không loại mẫu nào dựa trên score.

## Tiêu chí định lượng đã chọn

Phiên bản JS/C#: **writing-mouse-v2-candidate**.

| Kiểm | Tiêu chí |
|---|---|
| Chiều dài | Tỷ lệ chiều dài đường thu/đường chuẩn từ 0.5 đến 1.8; ngoài khoảng bị loại |
| Vị trí đầu/cuối | Mỗi khoảng cách <=0.18 đường chéo toàn ô |
| Hình/vị trí | Mean aligned distance <=0.12 đường chéo toàn ô |
| Hướng | Cosine cục bộ trung bình >=0.5, có segment hợp lệ |
| Nét gần nhau | Không nhận nét khác gần hơn ít nhất 0.01 đường chéo |
| Số/thứ tự | Không gộp/tách tự động; sai nét phải retry; thiếu nét không đạt |

Chỉ siết min length 0.3→0.5. Không nới vị trí/shape để nhận #119/#199, không bỏ hướng hoặc tự căn từng nét. Tỷ lệ 50%/180% là dung sai kỹ thuật theo mẫu đang hỗ trợ, không phải định luật cách viết tiếng Nhật. Các kiểm phải cùng qua; nét dài 170% vẫn có thể bị loại bởi endpoint/shape. Giữ max1.8 vì chưa có bằng chứng cần siết thêm cho tất cả dạng nét.

Đã so phương án trên Tomoe calibration: v1=28/29; min0.5=27/29; min0.6=25/29; min0.65/max1.6=23/29. Chọn min0.5 để hạn chế từ chối biến thể quá mức so với các phương án chặt hơn, đồng thời loại nét ngắn dưới nửa chuẩn. Không tạo ngoại lệ theo chữ hoặc theo index.

Mục tiêu chất lượng kỹ thuật cho tập đã được xác minh: recall>=90%, specificity>=95%, không cho incomplete thành pass; không có lệch JS/C# trên parity; không nhận reverse/tiny trong controls. Đây là tiêu chí đã chọn theo ủy quyền hiện tại, không là phê duyệt mở XP hoặc tuyên bố phổ quát cho toàn kho.

## Kết quả và đánh đổi

| Chỉ số trên 78 mẫu, dùng cùng effective labels | v1 | v2 |
|---|---:|---:|
| TP |17|16|
| FN |0|1|
| TN |61|61|
| FP |0|0|
| Recall |100%|94.12%|
| Specificity |100%|100%|
| Precision |100%|100%|
| Accuracy |100%|98.72%|
| FAR |0%|0%|
| FRR |0%|5.88%|

V1 đã từ chối #119/#199 nhưng bằng kiểm vị trí/shape, và cho qua nét ngắn ở một số vị trí. V2 làm tiêu chí độ dài chặt hơn theo yêu cầu mới, không phải tăng accuracy. #203 川, vẫn CORRECT theo CSV, nay bị từ chối vì nét giữa chỉ dài 40.11% chuẩn. Ghi nhận FN thật, không đổi nhãn này hoặc xóa mẫu để làm đẹp chỉ số. Quyết định chấp nhận đánh đổi này cho candidate chỉ giới hạn mục tiêu tập hiện có; không mô tả là không có regression nhận dạng.

Tomoe calibration v2 27/29 (v1 28/29); comparison v2 76/109 (v1 83/109). Comparison có các chữ/số nét/biến thể chưa hỗ trợ; báo đầy đủ, không gọi 76/109 là accuracy toàn tiếng Nhật, cũng không tuyên bố đạt90% trên bộ comparison. Scorer template vẫn có giới hạn đối với các biến thể. Không có căn cứ tuyên bố mọi nét tự nhiên đều được nhận.

Tập này đã được xem và dùng giải quyết tiêu chí/nhãn trước khi thay đổi; kết quả là **DEVELOPMENT QUALIFICATION**, không giả mạo một lần nghiệm thu độc lập mới. Bộ mẫu ở đây vẫn giữ giá trị regression, nhưng không dùng như holdout chưa từng xem sau khi điều chỉnh. Dữ liệu/matrix theo mẫu, hash corpus/CSV và căn cứ nhãn ở artifact bf02-v2-quality-qualification.json ngoài repo.

## Validation

- Frontend127/127 PASS, không skip; tests biên length .49/.51/1.79/1.81 và hướng. All212 KanjiVG/964 nét, 338 parity, 322 synthetic controls vẫn PASS.
- Backend44/44 PASS, không skip, PostgreSQL16 tạm; kiểm biên min/max, canonical/reverse/tiny, HTTP/auth/retry/quota/mastery/rollback. Dọn còn0 DB test, cluster tạm dừng.
- Lint150 tệp, architecture132 module, build PASS. Bundle567.30kB vẫn cảnh báo >500kB.
- Không chạy browser acceptance tài khoản thật ở đợt này. Thay phiên bản ở fixture browser cho khớp, không tự ghi pass mới.

## Trạng thái

Bước1 COMPLETE: chốt định nghĩa và ngưỡng, bổ sung nhãn từ xác nhận người dùng bằng sidecar. Bước2 IMPLEMENTED/VERIFIED: JS/C# đồng bộ v2, code + tests + báo cáo đầy đủ đánh đổi. Chất lượng đạt mục tiêu trên tập phát triển hiện có, **chưa ACCEPTED cho mở XP hoặc cho toàn bộ biến thể Kanji/Kana**. Giữ gate đóng và không thực hiện bước3–7/lưu tài khoản thật trong yêu cầu này.

Ponytail review: What this change does: V2 rejects strokes shorter than half the reference. Both graders use the same rule and version; the known false rejection is kept in the report. Verdict: Ship as candidate with writes locked. Not checked: fresh independent acceptance and live account persistence.

Self-check: DATA-01/02 PASS; API-01 PASS; SEC-01 PASS; ARCH-06/08/09 PASS; ENG-06/07 PASS. Rules/schema/contracts/JSON mẫu/CSV nguồn không sửa; chỉ spec Writing về ngưỡng/phiên bản cập nhật. Không commit/push, không đặt ApprovedGraderVersion.
