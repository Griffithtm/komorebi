# BF-02 — Cấp mặc định theo hồ sơ

Người dùng duyệt phương án trong chat ngày 16/12/2026. Triển khai trên nhánh ThanhHTHE194166 sau fast-forward từ main 70f7c94. Không sửa schema, backend, API contract, file rules hoặc CLAUDE.md.

## Tiêu chí nghiệm thu

- Quiz Kanji/từ, danh sách Ngữ pháp và Phát âm từ vựng ưu tiên level=N5/N4 hợp lệ trong URL; thiếu hoặc không hợp lệ thì dùng current_level của tài khoản. INTRO/null mặc định N5.
- Dùng account/me hiện có qua learningSettingsApi. Thiếu/sai kiểu current_level hoặc lỗi cài đặt hiển thị lỗi/retry hiện có, không âm thầm tạo mặc định cho learner khi chưa đọc được hồ sơ.
- Lựa chọn N5/N4 trên từng màn vẫn hoạt động và không PATCH tài khoản. Không thay câu hỏi/ticket, kết quả hoặc khóa draft của quiz đã khôi phục.
- Quiz Kana và game không đổi phạm vi bảng chữ. Guest tiếp tục dùng mặc định công khai.
- Cấp được chọn chỉ khởi tạo khi mở màn; không dùng effect ép cấp hồ sơ trở lại sau mỗi thao tác người học.

## Kiểm chứng

Unit/SSR kiểm N4/N5/INTRO/null, ưu tiên URL và validation. Browser fixture kiểm cấp trong request đầu, đổi cấp thủ công, lỗi/retry cài đặt và quiz draft. Chạy frontend test, lint, architecture và build. Không thêm dependency hoặc thay cấu hình.

Kết quả local: `node --test --test-concurrency=1` 186/186 PASS, 0 skipped; browser fixture `verify-practice-ui.js` 38/38 PASS, gồm ma trận ba màn × URL/hồ sơ/Nhập môn/null, lựa chọn thủ công, cài đặt lỗi/retry và draft quiz khi đổi cấp hồ sơ. Lint 187 tệp, architecture 160 module, production build PASS. Build vẫn có cảnh báo bundle 717.12 kB vượt 500 kB; không thay đổi cấu hình chia bundle trong task này.

Review dữ liệu: các màn dùng cài đặt đã tải qua gate hiện có; không đọc profile lần hai hoặc gửi PATCH tài khoản. Chỉ khởi tạo cấp một lần, dùng lại các handler chọn cấp và khóa quiz draft hiện có. Không sửa backend, OpenAPI, schema/migration, rules hoặc CLAUDE.md. Chưa kiểm môi trường deploy hoặc gọi API production; browser fixtures không được coi là backend E2E.

Self-check theo hiến pháp 1.0.0: DATA-01/02 PASS; API-01 PASS (tái sử dụng current_level có sẵn); SEC-01 PASS; ARCH-06/08/09 PASS; ENG-05/06/07 PASS hoặc N/A cho backend. Không commit/push. Quyết định được ghi tại spec theo chỉ dẫn của người dùng giữ nguyên CLAUDE.md.
