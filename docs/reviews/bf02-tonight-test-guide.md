# BF-02 — tự kiểm thử ngày 15/12/2026

## Mức sẵn sàng

Code Must có thể kiểm thử. Không đồng nghĩa toàn BF-02 đã nghiệm thu: Writing v2 đạt tiêu chí trên tập phát triển hiện có (16/17 mẫu đúng được nhận, 61/61 mẫu sai bị loại), còn FN #203 và chưa có một tập nghiệm thu mới sau điều chỉnh. Giữ nguyên quality gate ở ứng dụng thật. Không nới hướng, không đổi nhãn để làm đẹp kết quả. Chi tiết: `bf02-writing-v2-criteria-quality.md`.

FR-201/401/403/404/801/805 đã triển khai và có kiểm thử local; cần kiểm lại trên tài khoản, nội dung và thiết bị đích. Phát âm/nghe phụ thuộc audio hoặc giọng Nhật của máy. FR-301/302/305 có Tô/Nhớ viết/phản hồi từng nét; không tự đổi trạng thái thành ACCEPTED dựa trên fixture.

## Môi trường kiểm thử riêng

Tool `backend/tools/Komorebi.Bf02BrowserSandbox` dùng lại fixture của test suite, migrations chuẩn và API thật, không tạo endpoint hay schema mới. Chỉ chấp nhận PostgreSQL localhost; tự tạo DB `komorebi_bf02_test_<random>`. Chỉ API trỏ DB này được bật Writing save. Không sửa cấu hình gate ở DB/app thật.

- Frontend: http://127.0.0.1:5174/guest/account/login
- Backend: http://127.0.0.1:5183
- Tài khoản Learner A, Teacher B và mật khẩu tạm được in trong terminal lúc chạy. Không lưu credentials trong repo. Teacher cũng có quyền học theo policy hiện có; đổi vai trò xem trước không thay cho đăng nhập tài khoản B.
- Có Kana từ seed chuẩn, 20 Kanji và 20 Word ở mỗi nhãn cấp N5/N4, hai bài grammar published. **Nghĩa, cách đọc từ, phân cấp N4 và bài tập là fixture kiểm luồng; không dùng để học hoặc nghiệm thu nội dung tiếng Nhật.** Kanji viết dùng đường nét chuẩn đã đóng gói. Grammar chọn Option 1 ở cả hai câu để thử lượt đạt.
- Enter/Ctrl+C dừng API/Vite và dọn chính DB fixture. Tiến độ còn khi reload/đăng nhập lại trong phiên tool; không còn sau khi dừng tool. Không trộn tài khoản test với tài khoản app thật.

Để chạy lại, cần PostgreSQL đang hoạt động và biến môi trường `KOMOREBI_TEST_ADMIN` là chuỗi kết nối localhost tới tài khoản có quyền CREATE DATABASE. Đặt thông tin này trong môi trường terminal, không ghi vào file. Từ gốc repo:

```powershell
dotnet build backend/tools/Komorebi.Bf02BrowserSandbox/Komorebi.Bf02BrowserSandbox.csproj --configuration Release -p:UseAppHost=false
dotnet backend/tools/Komorebi.Bf02BrowserSandbox/bin/Release/net8.0/Komorebi.Bf02BrowserSandbox.dll --smoke
# Bỏ --smoke để giữ môi trường cho kiểm thử trình duyệt:
dotnet backend/tools/Komorebi.Bf02BrowserSandbox/bin/Release/net8.0/Komorebi.Bf02BrowserSandbox.dll
```

Đóng tool trước khi build lại để tránh DLL bị khóa. Cổng 5174/5183 phải trống. Windows sandbox có thể làm POST đăng nhập mất kết nối trong khi GET vẫn chạy; kiểm thử tương tác thành công khi chạy tool từ terminal Windows bình thường. Không sửa bảo mật cookie để né lỗi môi trường.

## Thứ tự tự test

1. Đăng nhập A. Mở Menu → Bảng Kana, kiểm nhóm chữ, mức thuộc và phát âm trên máy.
2. Quiz Kana: 5/10/20, Hiragana/Katakana, xem/nghe; trả lời cả đúng và sai. Game Kana: một vòng 5 câu, kiểm kết quả server.
3. Quiz → Mở quiz kanji và từ vựng: thử N5/N4, 5/10/20 và các kiểu câu. Môi trường thật phải có nội dung đã công bố, đủ mục và đáp án phân biệt; danh mục rỗng không phải lỗi cần thay bằng dữ liệu giả.
4. Ngữ pháp: N5/N4 → Mở bài → trả lời và nộp. Thử đạt, không đạt, làm lại; xem mức thuộc, hạn ôn và XP. Để nghiệm thu nội dung thật cần bài đã công bố và bài tập do người phụ trách nội dung xác minh.
5. Luyện viết: chọn ニ (item 93), Tô hai nét trái sang phải. Đảo hướng hoặc viết ngắn để xem báo lỗi; ba lần sai cùng nét phải hiện gợi ý. Lượt mới → Nhớ viết phải ẩn mẫu ban đầu. Viết đủ nét → Kết thúc và lưu lượt. Kiểm cả đạt/không đạt, gợi ý, retry lỗi mạng và hạn XP.
6. Sau mỗi hoạt động, mở Tiến độ/Dashboard/Ôn hôm nay và tải lại. Mức thuộc/hạn ôn phụ thuộc điều kiện và thời điểm ôn; không phải lượt nào cũng tăng. Lượt Tô không tăng mức thuộc.
7. Đăng xuất A, đăng nhập B bằng thông tin của terminal, kiểm B không thấy tiến độ A. Để phiên quá 15 phút, thao tác lại và kiểm thông báo đăng nhập. Thử rớt mạng trước khi lưu, kết nối lại rồi retry, kiểm không cộng trùng.

## “Lưu Writing” lưu gì?

Client gửi bản ghi sự kiện của một lượt viết; server chấm lại, kiểm gate/version/quyền, rồi lưu kết quả lượt và cập nhật tiến độ theo giao dịch. Tô đủ nét: 2 XP, không tăng mastery. Nhớ viết: đủ nét, tối đa 2 lỗi, không dùng gợi ý thì đạt, 10 XP và áp dụng quy tắc mastery/hạn ôn; không đạt 0 XP. Áp dụng hạn ba lượt có XP/mục/ngày Việt Nam dùng chung với các hoạt động theo BR-17. Retry cùng mã lượt không tạo thêm lượt hoặc XP.

Đây không phải lưu bản nháp nét để tiếp tục viết dở sau khi reload, cũng không thêm kho lưu tọa độ vào DB. Giao diện chỉ báo đã lưu khi server xác nhận. Ngoài môi trường fixture, gate chưa duyệt sẽ trả lỗi và không ghi lượt/XP/mastery.

## Bằng chứng lần này

- Console tool Release build PASS. NU1900 cảnh báo không tải được dữ liệu lỗ hổng NuGet do kết nối; không thêm package.
- Smoke trước vòng kiểm UI: danh mục đủ 20 mục/loại/cấp, đăng ký/grammar setup, đăng nhập và POST Writing thật 201; dọn DB tạm thành công. Sau sửa readiness frontend, Release build PASS và chạy tương tác PASS.
- Trình duyệt + API thật + PostgreSQL fixture: đăng nhập A, Tô ニ hai nét bằng chuột → lưu 0 lỗi/+2 XP; Tiến độ sau reload vẫn 2 XP, streak 1 ngày, mastery Tô vẫn 0. Khởi tạo quiz Kanji N4 20 câu thành công. Nộp grammar fixture 2/2 đúng → +5 XP, mastery 1/5, hạn 16/12/2026.
- Không gọi đây là nghiệm thu mọi dạng nét hoặc mọi bài quiz: chưa thực hiện toàn bộ checklist thủ công, Teacher B, audio và nội dung học thật ở đợt UI này. Frontend 127/127, lint/architecture/build và backend 44/44 là bằng chứng từ vòng trước, không giả là đã chạy lại toàn bộ trong lượt này.

## Ponytail review và self-check

What this change does: The disposable tool reuses existing fixtures and the real API. It lets one developer test Writing saves and content-dependent screens without opening the application quality gate.

Verdict: Ship for local functional testing. Fixed the login URL and verified frontend readiness before printing the test URL. No new package, shared module or production endpoint. Not checked: production quality acceptance, deployed account/content/audio and remote CI.

Self-check theo hiến pháp 1.0.0: DATA-01/02 PASS (migrations chuẩn, không sửa schema); API-01 PASS (dùng API đã có); SEC-01 PASS (credentials chỉ trong terminal); ARCH-06/08/09 PASS; ENG-06/07 PASS. Rules, contracts và file SQL Server local của người dùng giữ nguyên. Không commit/push. Fixture không được dùng để đánh dấu nghiệp vụ hoàn thành.
