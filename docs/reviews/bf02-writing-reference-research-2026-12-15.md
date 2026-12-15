# BF-02 — Nguồn dữ liệu chuẩn thay cho việc tự gán nhãn tiếng Nhật

Ngày 15/12/2026. Người dùng xác nhận đã thực hiện yêu cầu dropdown: mẫu natural được họ coi là viết đúng; các mẫu âm có thể đảo bất kỳ nét/cặp nét, không cố định nét đầu. Người dùng không biết tiếng Nhật và yêu cầu tìm nguồn dữ liệu làm tiêu chí chấm, giảm việc viết/gán nhãn thủ công.

Ghi nhận xác nhận này như nhãn tự báo cáo của người thu, không sửa corpus gốc, không tự điền reviewer độc lập hoặc đổi calibration thành holdout. Bộ chấm cần kiểm mọi vị trí nét và mọi cặp thứ tự phù hợp, không chỉ nét 1/2. Không có endpoint/schema/rules/dependency nào được sửa trong nghiên cứu này.

## Nguồn đã kiểm tra

| Nguồn | Dữ liệu và khả năng sử dụng | Giới hạn |
|---|---|---|
| [KanjiVG](https://kanjivg.tagaini.net/) / [format](https://kanjivg.tagaini.net/svg-format.html) | SVG path cho từng nét, thứ tự path tương ứng thứ tự viết; có hình dạng/hướng. Đang là nguồn stroke_svg_key của dự án. Giấy phép CC BY-SA 3.0. Phù hợp làm mẫu chuẩn primary và feedback từng nét. | Là mẫu vector; không tự chứng minh dung sai phù hợp chữ viết người thật. Có [biến thể](https://kanjivg.tagaini.net/variants.html), phải phân biệt biến thể hợp lệ với sai so với mẫu đang chọn. |
| [tomoe_data của Hiroyuki Komatsu](https://github.com/hiroyuki-komatsu/tomoe_data) | Tên chữ, số nét, các điểm tọa độ theo từng nét; tọa độ được tài liệu mô tả trong khoảng 0–320. Có thể làm nguồn đối chiếu ngoài để kiểm khả năng chịu biến thiên của grader. README/LICENSE cho lựa chọn Apache-2.0 hoặc CC BY 4.0. | Nguồn phục vụ nhận dạng chữ; nhãn tên chữ không tự chứng nhận mọi biến thể đều đúng với đúng một mẫu giảng dạy. Không gán cho nó nhãn đúng/sai theo BR-14 hoặc loại thiết bị nếu nguồn không có. |
| [TUAT Kuchibue/Nakayosi](https://web.tuat.ac.jp/~nakagawa/database/index.html) | Online handwriting nhiều người viết, có dữ liệu chuỗi nét; phù hợp hơn ảnh tĩnh để đánh giá biến thiên chữ người thật. | [Điều kiện cấp phép/phân phối](https://www.univcoop.jp/tuat/order/order_237.html) cần xem xét trước sử dụng; không tự đăng ký, chấp nhận điều khoản, mua hoặc tải dữ liệu hạn chế trong phiên này. |
| [ETL/AIST](https://etlcdb.db.aist.go.jp/?lang=en) / [terms](https://etlcdb.db.aist.go.jp/download2/) | Ảnh chữ có mã ký tự ground truth; phù hợp OCR/nhận dạng hình chữ. | Ảnh scan không chứa trình tự đường bút; không đủ làm tiêu chí sai hướng/thứ tự của FR-302/305. Không tải hoặc nhận điều khoản ETL trong phiên này. |

[Zinnia](https://taku910.github.io/zinnia/) nhận chuỗi tọa độ và trả các ký tự ứng viên với điểm nhận dạng; không tự trả đủ kết quả từng nét/gợi ý/quota/Leitner theo BR-14/FR-306. Không cài thêm thư viện hoặc coi nhận đúng tên chữ là hoàn thành bộ chấm của ứng dụng.

## Đối chiếu Tomoe thực tế

Đã tải văn bản all.tdic và LICENSE công khai vào thư mục phân tích ngoài repo. Không chạy mã từ nguồn tải về; không gửi corpus người dùng tới bên thứ ba. Chọn CC BY 4.0 cho bản dữ liệu phân tích, ghi công Hiroyuki Komatsu; file LICENSE nguyên bản đi kèm.

- Nguồn: https://raw.githubusercontent.com/hiroyuki-komatsu/tomoe_data/main/all.tdic.
- SHA-256: 41d50c6ae4df24bac0c53f9ddc8a3d1eb96e436c4ab544b8c5b9b61dc267e8f4.
- Kích thước: 770174 byte.
- Parse được 3048 bản ghi, 3012 nhãn khác nhau.
- Đủ cả 20 chữ trong spike, tổng 29 mẫu tham chiếu tương ứng. Điểm/số lượng tọa độ của 29 mẫu đã được kiểm tra.
- Giữ nguyên grader hiện tại, lấy KanjiVG làm mẫu chuẩn và cho 29 mẫu Tomoe vào: 22 được nhận, 7 không được nhận. Các mẫu không được nhận cần rà hình dạng, biến thể/thứ tự và ngưỡng; không tự kết luận đó là 7 lỗi của người dùng hoặc 7 false reject đã xác nhận.
- Thử riêng dùng mẫu Tomoe làm reference với grader nguyên trạng trên corpus người dùng: nhận 8/42 mẫu theo yêu cầu natural và không nhận 71 mẫu theo yêu cầu sai. Đây chỉ là diagnostic; thay bộ mẫu đơn thuần chưa giải quyết vấn đề. Không đổi primary reference trong ứng dụng.

[Kết quả từng mẫu](C:/Users/ADMIN/.codex/visualizations/2026/12/15/01a2773b-0725-77e1-9621-0853c72f18d8/bf02-tomoe-reference/assessment.json). Dữ liệu và giấy phép ở cùng thư mục phân tích.

## Cách áp dụng cho Writing

1. Giữ KanjiVG làm tiêu chí hình dạng, thứ tự/hướng và mẫu API theo spec/contract đã có; không yêu cầu người dùng tự biết tiếng Nhật để đặt lại các tiêu chí đó.
2. Dùng Tomoe làm bộ đối chiếu ngoài cho thuật toán. Tách dữ liệu điều chỉnh và đánh giá trước khi chỉnh; dữ liệu đã dùng phân tích hoặc chọn ngưỡng không được gọi lại là holdout chưa thấy. Không mặc định mọi mẫu Tomoe đúng với mọi biến thể KanjiVG.
3. Sinh ca âm có nguồn gốc rõ từ reference để kiểm đảo hướng từng nét, đổi các cặp nét khác nhau và thiếu nét. Ghi đúng đây là dữ liệu tổng hợp kiểm thuật toán, không là nét người thật. Không tự gán nhãn sai cho trường hợp đảo hai nét trùng nhau hoặc trùng một biến thể được phép.
4. Giữ nhãn người thu xác nhận cho 113 mẫu làm bằng chứng tự báo cáo và dữ liệu thiết bị chuột. Tự động báo những trường hợp chắc chắn khác mẫu chuẩn (số nét/thứ tự/hướng); chỉ đưa trường hợp mơ hồ/biến thể ra rà riêng. Không dùng chính grader đang đánh giá để tạo ground truth cho toàn bộ bộ nghiệm thu.
5. Có thể giảm việc thu và gán nhãn thủ công bằng nguồn tham chiếu ngoài. Việc chạy đúng trên chuột/chạm/bút, đáp ứng W01–W13 và duyệt cổng chất lượng vẫn cần bằng chứng theo specs/012; không tự mở cổng Writing từ việc có dataset.

Đây là khuyến nghị sử dụng nguồn dữ liệu và kết quả diagnostic đã chạy, chưa là thay đổi thuật toán/ngưỡng hoặc quyết định nghiệm thu. Mẫu tên chữ, reference chuẩn, nhãn tự báo cáo và nhãn đúng/sai độc lập phải được ghi nguồn riêng.

## Self-check

Giữ nguyên rules/schema/API contracts/source production/dependency. Chỉ đọc nguồn công khai và corpus local, tải dữ liệu văn bản/giấy phép vào artifact ngoài repo, chạy parser/grader hiện hữu với assert kiểm tọa độ/số điểm, ghi báo cáo. Không mark T003/T004 hoặc FR-301/302/305/306 hoàn thành. Chưa cài thư viện, chưa tích hợp Tomoe vào production, chưa có nghiệm thu thiết bị/holdout độc lập.
