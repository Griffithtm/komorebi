# Writing Must spike — 15/12/2026

## Kết quả và quyết định

Chưa đủ điều kiện duyệt bộ chấm/triển khai XP. Prototype đã chạy đủ 10 Kana +10 Kanji từ SVG KanjiVG có sẵn; không có request API hoặc database. Không phải kết quả nghiệm thu Writing.

- Kana: あ い う え お か き く け こ.
- Kanji: 日 月 火 水 木 金 土 人 山 川.
- Tổng: 64 nét trong 20 chữ.
- Synthetic positive: 192/192 được chấp nhận (100%). Mỗi nét: nguyên bản, resample 24 điểm, dịch nhẹ 0.01.
- Synthetic negative sau sửa: 192/192 bị từ chối (100%). Mỗi nét: đảo chiều, dịch sai vị trí, thu nhỏ còn 5%.
- Trước sửa có 6 false accepts đảo chiều: う, え, お, 火, 金 (2 nét). Đã bổ sung kiểm hướng di chuyển cục bộ bằng cosine của các đoạn trên đường resample. Ngưỡng ứng viên trung bình >=0.5; chưa được nghiệm thu bằng nét người thật. Không thay các ngưỡng vị trí/độ dài để khớp riêng sáu nét này.
- Đổi chỗ hai nét đầu: không chữ nhiều nét nào được chấm đạt. く chỉ có một nét nên không có case đổi thứ tự.
- 20/20 chữ qua ca 0 lỗi/2 lỗi/3 lỗi cùng nét/HINT/thiếu nét/TRACE null.

Không còn false accept đảo hướng trong tập synthetic hiện có. Đây chưa là PASS cổng nghiệp vụ vì thiếu nét người thật và tập kiểm chứng độc lập. Không giảm requirement hoặc thay fallback.

## Phạm vi bằng chứng

Các nét thử được sinh từ mẫu chuẩn. Không có nét viết người thật bằng chuột, cảm ứng hay bút; không có tập kiểm chứng độc lập. Không suy tỷ lệ 100% thành độ chính xác người thật. Có regression hình học độc lập cho nét ngắn/gấp/vòng, nhưng chưa có bộ test scribble/ngẫu nhiên đại diện hoặc các chữ ngoài 20 tài nguyên này. Trạng thái chất lượng: NEED HUMAN VALIDATION.

Parser chỉ hỗ trợ M/m C/c S/s đã quan sát trong 20 SVG. Parse path cố định từ tài nguyên repo, không thực thi XML/DTD; lệnh SVG khác fail rõ. Không đưa parser này vào production trước khi rà toàn bộ tập dữ liệu. Resample cubic dùng 128 bước/đoạn là xấp xỉ spike, chưa có kiểm định sai số hình học độc lập.

## Tái hiện

Từ repo root:

    node frontend/tools/writing-spike/run.js
    node --test frontend/tests/writing-spike.test.js
    npm.cmd test --prefix frontend

Máy đọc kết quả: bf02-writing-spike-synthetic.json. Prototype: frontend/tools/writing-spike/grader.js. Dữ liệu nguồn giữ giấy phép/ghi công trong frontend/src/features/practice/assets/ATTRIBUTION.md.

## Bước tiếp theo cần duyệt

1. Đã bổ sung kiểm hướng cục bộ và regression nét ngắn/gấp/vòng; tiếp tục đánh giá nét người thật, đặc biệt nét ngắn/loop, trên tập âm độc lập.
2. Thu nét người thật 10 Kana +10 Kanji trên chuột/chạm/bút, có ground truth do người đánh giá và tách tập điều chỉnh/tập nghiệm thu.
3. Đạt W01–W13 và cổng định lượng trước triển khai reference/POST persistence. Không có controller mới, mock API hoặc XP thật trong spike.

## Kiểm tra kỹ thuật

Kiểm tra mới nhất ghi ở phần bàn giao bên dưới. Build còn cảnh báo bundle >500 kB từ ứng dụng hiện có. Schema, migration và BF-01 không thay đổi trong đợt spike. Những diff của BF-01 index từ công việc trước được giữ nguyên.

## Thu nét người thật — công cụ đã chuẩn bị

Chạy `npm.cmd run dev --prefix frontend`, mở `/tools/writing-spike/capture.html` trên origin Vite hiển thị trong terminal. Công cụ độc lập với app, không gọi API và không cộng XP. Với thiết bị cảm ứng/bút bên ngoài, cần truy cập dev server qua LAN được chủ máy cho phép; không tự mở firewall.

Thu 10 Kana +10 Kanji đã liệt kê, bằng chuột/chạm/bút thật. Chọn tập Điều chỉnh hoặc Nghiệm thu độc lập trước khi viết; giữ tập nghiệm thu khỏi quá trình chỉnh ngưỡng. Thu chữ viết tự nhiên và các mẫu cố ý đảo hướng/sai thứ tự/thiếu nét/ngẫu nhiên. Mỗi mẫu lưu loại pointer do trình duyệt cung cấp, tọa độ thô chuẩn hóa, thứ tự nét, yêu cầu viết và split. Không coi pointer_type là chứng minh phần cứng độc lập.

Bấm Giữ mẫu rồi Xuất JSON. Dữ liệu giữ trong localStorage riêng của công cụ; không dùng kho tiến độ mẫu của app. Nét cancel/lost capture bị bỏ, không ghi thành nét hoàn tất; lỗi lưu giữ nguyên bản vẽ để thử lại. Công cụ không tự gắn ground truth: reviewer_label/reviewer để null cho người đánh giá độc lập. Yêu cầu viết không phải nhãn kết quả thực tế.

Chưa có bất kỳ mẫu người thật được thu trong phiên này. Chưa chạy kiểm chứng trình duyệt hoặc thiết bị thật cho công cụ; test DOM giả chỉ xác minh xử lý sự kiện và lưu mẫu.

## Bàn giao bản sửa kiểm hướng

95/95 frontend tests PASS; lint PASS; architecture PASS; Vite build PASS; `node --check tools/writing-spike/capture.js` PASS. Bundle chính 544.83 kB, còn cảnh báo >500 kB. Kết quả run.js đã cập nhật vào bf02-writing-spike-synthetic.json. Các ngưỡng kiểm hướng là ứng viên, không phải quyết định nghiệm thu thuật toán.

Self-check theo hiến pháp 1.0.0: DATA-01/02 PASS (không đổi SQL/schema); API-01 N/A (không endpoint/caller mới); SEC-01 PASS (không ghi bí mật); ARCH-08 PASS (kiểm tự động); ARCH-09 PASS trong phạm vi công cụ spike, chưa nối dữ liệu thật; ENG-06 PASS (JavaScript, không thêm dependency). Chưa kiểm browser/device thật, corpus người thật, backend/DB E2E. Writer production, tích hợp lưu XP và nghiệm thu hai Learner chưa được thực hiện trong đợt này.
