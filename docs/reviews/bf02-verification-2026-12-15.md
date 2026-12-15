# BF-02 — Kiểm thử backend và phần còn thiếu của Writing

Ngày 15/12/2026, giờ Việt Nam. Kiểm tra trên working tree gồm phần tích hợp chưa commit từ phiên trước. Không sửa source, rules, schema, API contracts hoặc dependency trong đợt kiểm thử này.

## Kết quả thực tế

| Kiểm tra | Kết quả |
|---|---|
| Frontend npm.cmd test | 107/107 PASS, 0 skipped |
| Backend dotnet test Release lần đầu | 26 PASS, 9 SKIP do thiếu KOMOREBI_TEST_ADMIN |
| Backend với PostgreSQL tạm tách biệt | 35/35 PASS, 0 skipped, 0 failed; thời gian test khoảng 12 giây |
| API ứng dụng thật | Khởi động được tại 127.0.0.1:5182, đọc PostgreSQL qua cấu hình User Secrets hiện hữu |
| Sáu tổ hợp script/group của Kana | HTTP 200: mỗi bảng có BASIC 46, VOICED 25, COMBO 33; tổng hai bảng 208 |
| Kana với script không hợp lệ | HTTP 400 INVALID_KANA_FILTER, có request_id |
| account/me, study/progress, study/review không đăng nhập | HTTP 401 AUTHENTICATION_REQUIRED, có request_id |
| Browser→API→DB thật, Guest Kana | Bảng tải được; mở chữ あ, tải SVG và hiện thứ tự nét 3/3; không ghi nhận console error trong luồng đã kiểm |

35 ca backend gồm các ca HTTP/authorization và 9 ca PostgreSQL cho Leitner, XP quota/retry/concurrency/rollback, hàng ôn 100+42, daily goal, streak/ngày Việt Nam, phần trăm mastery, ngữ pháp và phân tách người học. Fixture chỉ nằm trong database thử nghiệm được tạo riêng; không dùng chúng làm nội dung production hay bằng chứng Writing đã hoàn thành.

Lần khởi động PostgreSQL tạm trong sandbox gặp lỗi Windows restricted-token. Sau khi hệ thống cho phép chạy ngoài sandbox, bộ test đầy đủ đã chạy thành công. Cụm tạm chỉ nghe 127.0.0.1:55432. Kiểm tra sau test cho thấy 0 database komorebi_bf02_test_* còn lại; cụm tạm đã dừng. Không kết nối cloud hoặc sửa database ứng dụng. Các tệp cụm thử nghiệm được sinh trong thư mục Temp riêng, không trong repo.

API chính khởi động dưới sandbox có log Windows DPAPI/Event Log; các GET nêu trên vẫn trả đúng. Bộ test HTTP có đăng nhập đã chạy ngoài sandbox thành công. Chưa dùng tài khoản hiện hữu của người dùng để kiểm toàn bộ chuỗi browser→API→DB có đăng nhập trên database ứng dụng. Không xóa khóa cookie hoặc thay cấu hình bảo mật để né lỗi môi trường.

## Chạy local và phần người dùng có thể hỗ trợ

Không còn blocker thiếu .NET/PostgreSQL/config cho các kiểm tra đã chạy: SDK .NET 8 có sẵn, PostgreSQL 16 đang chạy và API có kết nối localhost trong User Secrets. Không cần gửi password/connection string qua chat.

Từ repo root, terminal Windows của người dùng:

```powershell
dotnet run --project backend/src/Komorebi.Api --launch-profile Komorebi.Api
```

Trong terminal khác:

```powershell
npm.cmd run dev --prefix frontend
```

Frontend dùng proxy mặc định tới API 127.0.0.1:5182. Mở địa chỉ Vite in ra. Để nghiệm thu browser có đăng nhập trên dữ liệu ứng dụng thật, người dùng có thể đăng nhập Learner/Teacher của mình trực tiếp trong UI; không đưa mật khẩu vào báo cáo. Nội dung kanji/từ/ngữ pháp cần tồn tại ở môi trường đó. Phiên kiểm thử này không tự thêm nội dung hoặc tài khoản thử vào database ứng dụng.

Để tái chạy 9 integration cases, cần KOMOREBI_TEST_ADMIN trỏ PostgreSQL **localhost thử nghiệm** với quyền CREATE DATABASE. Test tự tạo database UUID từ các migration hiện hữu và tự dọn database đó. Không dùng connection cloud hoặc cấp quyền quản trị thêm cho tài khoản ứng dụng chỉ để chạy test. Phiên này dùng một cụm tạm riêng, không đổi quyền PostgreSQL đang chạy của người dùng.

## FR-301/302/305/306 cần hoàn thiện

Contract bf02-writing.openapi.yaml hiện có hai operation và ghi "no XP writes before gate approval". specs/012-bf02-writing-must/tasks.md T003/T004 vẫn pending. Không thiếu một quyết định cho phép sửa schema/contract; phần cần thiết là bằng chứng bộ chấm rồi implementation đúng hợp đồng đã có.

| FR | Implementation và tiêu chí còn phải đạt |
|---|---|
| FR-301 — Tô | Lấy mẫu của đúng item ID thật; hiện nét mờ; chỉ chấp nhận nét đúng theo thứ tự và hoàn tất khi đủ tất cả nét. Tô không đổi mastery/hạn ôn; lượt hoàn tất nhận 2 XP trong quota chung. |
| FR-302 — Nhớ viết | Không hiện nét chuẩn ban đầu; kiểm hình dạng/vị trí/hướng/thứ tự từng nét. Đạt khi đủ nét, tổng lỗi ≤2 và không dùng gợi ý. Thiếu nét không được tính đạt; không ghi lượt rỗng. |
| FR-305 — Phản hồi nét | Phản hồi đúng/sai ngay sau từng nét; sai không chuyển nét. Giữ tổng lỗi và lỗi ở nét hiện tại. Ba lần sai cùng nét tự bật gợi ý; HINT hoặc gợi ý tự động khiến Nhớ viết không đạt. |
| FR-306 — Lưu kết quả | Implement GET writing-reference và POST writing-attempts theo contract hiện có; backend replay transcript và tự quyết định điểm/lỗi/gợi ý, không tin client score. Transaction ghi practice_attempt và áp mastery/Leitner/XP/streak theo schema hiện hữu; chống ghi/cộng lặp, quota 3 lượt có XP/mục/ngày Việt Nam, rollback; Guest không ghi. |

Sau cổng chất lượng: đóng gói tài nguyên chuẩn cho backend; đồng nhất thuật toán JS/C# qua bộ test đối chiếu; nối màn Tô/Nhớ viết thay đường demo/localStorage; xử lý tải/lỗi/quyền/retry giữ UUID/body; kiểm Guest và hai Learner, giờ Việt Nam, cạnh tranh quota, mất response và rollback; nghiệm thu browser với API/DB thật. Tích hợp hoàn tất bài giao bộ chữ BF-05 là phần phối hợp riêng, không tự tuyên bố xong theo Writing.

## Bằng chứng cần người viết thật

Công cụ đã có tại frontend/tools/writing-spike/capture.html, chạy trên dev server Vite và độc lập backend. Mở đường dẫn /tools/writing-spike/capture.html tại địa chỉ Vite in ra.

1. Thu 10 Kana: あ い う え お か き く け こ; 10 Kanji: 日 月 火 水 木 金 土 人 山 川. Thu bằng chuột/chạm/bút thật theo thiết bị có thể kiểm chứng; không tự động hóa con trỏ rồi gọi đó là mẫu người thật.
2. Chọn tập Điều chỉnh hoặc Nghiệm thu độc lập trước khi viết. Thu chữ tự nhiên và các tình huống cố ý đảo hướng, sai thứ tự, thiếu nét, nét ngẫu nhiên; có thể lặp lại với nhiều người viết. Không dùng tập nghiệm thu để chỉnh ngưỡng.
3. Bấm Giữ mẫu, rồi Xuất JSON. Công cụ chỉ lưu tọa độ/thứ tự/loại pointer; reviewer_label và reviewer để người đánh giá độc lập điền. Yêu cầu viết được chọn không tự trở thành nhãn đúng/sai thực tế.
4. Đánh giá tỷ lệ nhận đúng và từ chối sai theo chữ/thiết bị; chốt bộ mẫu, thuật toán/ngưỡng và duyệt kết quả. Spec đang đề xuất ≥90% nhận mẫu đúng, ≥95% từ chối mẫu sai, không chấp nhận thiếu nét để đạt; đây chưa là kết quả đã đạt hoặc ngưỡng đã nghiệm thu bằng người thật.

Chưa có corpus đã đánh giá trong repo nên không thể tuyên bố bộ chấm đạt. Backend hiện hữu chạy được không tự làm hoàn thành bốn Writing FR.

## Self-check theo hiến pháp 1.0.0

Lớp 1: DATA-01/02 PASS (không đổi schema/SQL của ứng dụng); API-01 PASS (không đổi contract); SEC-01 PASS (không in/lưu credential vào repo); SEC-03 có bằng chứng HTTP/ownership trong bộ test đầy đủ, chưa đại diện mọi luồng browser của dữ liệu production.

Lớp 2: ARCH-01/02/03 được kiểm theo các ca backend hiện có; ARCH-06/08 N/A (không sửa implementation); ARCH-09 giữ nguyên cổng Writing. Lớp 3: không thêm dependency hoặc thay stack. Không commit/push, không sửa rules. Các tiến trình API/frontend phục vụ kiểm tra được dừng sau khi kiểm xong; PostgreSQL ứng dụng hiện hữu không bị dừng.
