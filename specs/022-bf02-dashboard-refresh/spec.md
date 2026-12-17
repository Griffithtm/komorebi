# BF-02 — Dashboard học tập đầy đủ hơn

Loại màn hình: dashboard ứng dụng học tập đã có; dùng hệ thiết kế/token của Komorebi và bố cục nhiều vùng đã được người dùng duyệt, không áp dụng bố cục marketing toàn màn hình hoặc hiệu ứng trang trí. Người dùng duyệt trong chat: sửa trên ThanhHTHE194166, API hiện có, không schema/rules/CLAUDE.md, chưa commit/push.

## Phạm vi

Sửa LearnerDashboardPage, CSS riêng cho dashboard, helper mục tiêu/XP/ngày, tests và fixture. Dùng account/me, study/progress, dictionary/topics, classes/my-assignments và thêm GET study/review qua hook BF-02 hiện có. Không thêm package/backend/contract hoặc sửa logic học/chấm.

## Nghiệm thu

- Lời chào/tên nếu có, ngày Việt Nam từ progress.today, cấp hồ sơ. Bốn chỉ số: đến hạn, mục tiêu, streak/kỷ lục, tổng XP và tiến độ cấp XP tiếp theo; mục tiêu 6/5 vẫn hiển thị đúng, thanh dừng 100%.
- Việc nên làm tiếp theo ưu tiên hàng ôn; hết hạn ôn thì tiếp tục chủ đề, Kana cho Nhập môn hoặc quiz. Không dựng chủ đề/tiến độ khi API lỗi.
- Xem trước tối đa5 mục của trang review đầu, đúng đường ôn theo ID/loại/cấp. Không lấy số đếm trang đầu thành tổng hàng ôn; có loading/error/retry/401/403/empty riêng.
- Tiến độ đúng cấp; Nhập môn gồm hai bảng Kana; số mục còn lại và liên kết tiếp tục đúng chủ đề. Bài giao mở chưa nộp tối đa3, gần hạn trước, có cờ quá hạn/trạng thái thật.
- Bốn lối vào Quiz/Viết/Ngữ pháp/Phát âm, link theo cấp hồ sơ khi có. Không thay hồ sơ. Giải thích dài đưa vào details; bỏ placeholder thống kê/huy hiệu.
- Giữ phần Tiến độ và hàng ôn đầy đủ đang có; dùng bàn phím, responsive 360px trở lên. Chỉ frontend đọc, không ghi dữ liệu từ dashboard.

## Kiểm tra

Unit helper: mục tiêu chưa đạt/đạt/vượt, XP mốc499/500; link/profile/topic/assignment. Browser fixture: nội dung/thứ tự/giới hạn, loading/error/retry, không quyền, Nhập môn/rỗng, không phát request ghi. Kiểm tra giao diện desktop/mobile và overflow. Chạy frontend tests/lint/architecture/build, review diff/protected files.

## Kết quả kiểm tra ngày 16/12/2026

- Toàn bộ frontend tests: 189/189 đạt, không skip. Browser fixture: 42/42 đạt, gồm giới hạn 5 mục ôn/3 bài giao, ưu tiên hành động, cấp hồ sơ, XP qua mốc 500, mục tiêu vượt, lỗi/retry/phiên hết hạn và không gửi request ghi từ dashboard.
- Lint: 188 tệp đạt. Kiểm tra kiến trúc: 160 module đạt. Production build đạt; còn cảnh báo bundle JavaScript lớn hơn 500 kB, chưa tối ưu bundle trong phạm vi này.
- Kiểm tra trực tiếp bằng tài khoản test trên localhost:5173: dữ liệu thật Nhập môn, mục tiêu 6/5, 74 XP, 20 mục đến hạn; liên kết ôn mở đúng mục/cấp. Không thực hiện lượt học hoặc thay đổi hồ sơ để thử giao diện.
- Kiểm tra bố cục ở độ rộng 1440, 1024, 768, 390 và 360 px: không tràn ngang. Kiểm tra desktop/mobile, mở phần giải thích bằng phím Enter. Liên kết dashboard có vùng tương tác tối thiểu theo token control-minimum.
- Review diff và git diff --check đạt. Thay đổi chỉ ở frontend và tài liệu spec/tasks này; không sửa backend, API, schema, rules hoặc CLAUDE.md. Giữ nhánh ThanhHTHE194166, chưa commit/push.

## Tự rà soát và giới hạn

Các số liệu hiển thị lấy từ API hiện có; số tổng đến hạn lấy từ progress, không suy ra từ trang xem trước. Các phần tài khoản/chủ đề/bài giao và hàng ôn có trạng thái tải/lỗi riêng. Mục tiêu vượt vẫn giữ số thật, thanh tiến độ giới hạn 100%. Trang Tiến độ/hàng ôn đầy đủ giữ nguyên hành vi.

Các tình huống bài giao nhiều, API lỗi và XP tại ranh giới được kiểm tra bằng fixture có kiểm soát; dữ liệu thật chỉ xác nhận trạng thái hiện có của tài khoản local. Chưa kiểm tra triển khai production hoặc trên thiết bị vật lý.
