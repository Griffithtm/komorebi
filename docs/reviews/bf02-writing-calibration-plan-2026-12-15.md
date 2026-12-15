# Writing — điều chỉnh theo KanjiVG và Tomoe

Người dùng yêu cầu triển khai theo hướng KanjiVG primary/Tomoe đối chiếu và kiểm thử đầy đủ ngày 15/12/2026. Tiếp tục kế hoạch Writing đã duyệt; giữ nguyên rules, schema và API contracts.

1. Đọc grader, caller, BR-14/W01–W13, mẫu KanjiVG và Tomoe được kiểm nguồn/giấy phép. Giữ nguyên các thay đổi có sẵn của phiên trước.
2. Chỉ điều chỉnh ứng viên offline trong frontend/tools/writing-spike/grader.js; giữ KanjiVG làm chuẩn, không lấy Tomoe thay reference production. Ngưỡng ứng viên phải được ghi và đo, không chốt bằng tỷ lệ trên mẫu tự sinh.
3. Đưa tập Tomoe tương ứng 20 chữ đã phân tích vào fixture có nguồn/giấy phép. Bổ sung kiểm đổi mọi cặp nét, đảo hướng/bỏ từng nét, lỗi ở nét sau nét đầu, reset lỗi cùng nét, hint/TRACE, dữ liệu không hợp lệ.
4. Tạo benchmark tái lập, tách rõ tham chiếu ngoài, synthetic negatives và corpus mouse tự báo cáo của người dùng. Tập chữ ngoài 20 chữ không được dùng chọn ngưỡng trước khi đo. Không đổi nhãn, split hoặc tự gán thiết bị.
5. Chạy unit/benchmark, frontend test/lint/architecture/build; ghi evidence và self-review ponytail. Source thay đổi dự kiến chỉ grader, benchmark, tests/fixtures và tài liệu BF-02; không dependency/API/SQL.
6. Giữ cổng chất lượng theo contract/spec. Chỉ sau kết quả được duyệt và đủ bằng chứng theo cổng mới triển khai API reference/lưu lượt, UI thật và kiểm thử HTTP/DB. Việc duyệt hướng KanjiVG/Tomoe không thay kết quả nghiệm thu hoặc cho phép sửa cổng.

Đầu ra trước cổng: code ứng viên và kết quả đối chiếu có thể kiểm lại. Không ghi XP hoặc đánh dấu FR-301/302/305/306 hoàn thành từ fixture/benchmark.
