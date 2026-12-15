# Plan

1. Công bố spec/contract đã được user duyệt.
2. Prototype thuần tại frontend/tools/writing-spike, kiểm thử 20 tài nguyên KanjiVG có sẵn; không nối app/API/database.
3. Theo phạm vi mới được người dùng yêu cầu: chỉ nhận và nghiệm thu chuột. Báo cáo synthetic riêng với nét chuột thật; không coi tỷ lệ synthetic là tỷ lệ nhận dạng người thật.
4. Chuẩn bị writer/server và kiểm thử trên DB riêng theo yêu cầu hoàn thiện; giữ khóa ghi tại ứng dụng thật trước khi duyệt kết quả spike. Không sửa schema, BF-01 hoặc dependency.

Kế hoạch triển khai hiện tại: docs/reviews/bf02-mouse-writing-plan-2026-12-15.md. Dùng chung bộ chấm JS giữa spike và writer, kiểm parity C#; dữ liệu KanjiVG đóng gói 32 điểm/nét. Đúng GET/POST trong contract đã có; cấu hình Writing:ApprovedGraderVersion mặc định thiếu sẽ chặn lưu với 503 WRITING_REFERENCE_UNAVAILABLE. Không bật cấu hình ở database ứng dụng khi chưa duyệt chất lượng. Công cụ thu mẫu chỉ nhận chuột, không gắn nhãn người thật tự động. Nghiệm thu corpus còn pending; kiểm hai Learner được chạy trên DB thử riêng, không tạo bằng chứng chất lượng giả.

Lệnh: node frontend/tools/writing-spike/run.js; npm.cmd test --prefix frontend; npm.cmd run lint/check:architecture/build --prefix frontend.
