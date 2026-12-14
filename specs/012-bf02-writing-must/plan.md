# Plan

1. Công bố spec/contract đã được user duyệt.
2. Prototype thuần tại frontend/tools/writing-spike, kiểm thử 20 tài nguyên KanjiVG có sẵn; không nối app/API/database.
3. Báo cáo synthetic riêng với nét chuột/chạm/bút thật. Không coi tỷ lệ synthetic là tỷ lệ nhận dạng người thật.
4. Chờ duyệt kết quả spike trước triển khai chấm/lưu XP. Không sửa schema, BF-01 hoặc dependency.

Đợt tiếp theo theo chỉ đạo user: sửa kiểm hướng ở grader.js; bổ sung regression trong writing-spike.test.js; tạo capture.html/capture.js và test thu nét; cập nhật evidence/tasks. Công cụ thu mẫu không nối app, không gắn nhãn người thật tự động. Sau khi có corpus đã đánh giá và duyệt chất lượng, mới chuyển thuật toán sang writer Must và backend. Các bước nghiệm thu dữ liệu thật/hai Learner giữ pending, không tạo dữ liệu thành công giả.

Lệnh: node frontend/tools/writing-spike/run.js; npm.cmd test --prefix frontend; npm.cmd run lint/check:architecture/build --prefix frontend.
