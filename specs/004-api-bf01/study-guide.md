# Tài liệu Ôn tập & Bảo vệ Đồ án — BF-01 (Tài khoản, Thông báo và Quản trị)

> **Mục đích:** Gom trọn kiến thức cốt lõi (cấu trúc file Backend C#, thiết kế REST API chuẩn Google AIP, lý thuyết DB Transaction theo sách Ullman, và các quy tắc bảo mật `D-06`/`BR-04`/`BR-08`/`BR-09`/`BR-10`/`BR-34`) để ôn học và trả lời vấn đáp mạch lạc.

---

## 1. Toàn bộ các file Backend C# của BF-01 (theo kiến trúc 4 tầng)

Luật phụ thuộc một chiều (được kiểm tự động bởi `ProjectDependenciesTests.cs`):
`Komorebi.Domain` ← `Komorebi.Application` ← `Komorebi.Infrastructure` ← `Komorebi.Api`

### Tầng 1 — `Komorebi.Domain` (Logic nghiệp vụ thuần, 0 thư viện ngoài)
1. `backend/src/Komorebi.Domain/Accounts/AvatarFileValidator.cs`
   - Kiểm tra **magic bytes** thật của file ảnh (JPEG `FF D8 FF`, PNG `89 50 4E 47 0D 0A 1A 0A`) và giới hạn dung lượng `≤ 2 MB` (`NFR-08`), chống đổi đuôi `.exe`/`.html` thành `.jpg`.

### Tầng 2 — `Komorebi.Application` (Hợp đồng Interface & Record DTO nội bộ, không phụ thuộc Npgsql)
2. `backend/src/Komorebi.Application/Accounts/IAccountStore.cs`
   - Khai báo model `Account`, `AccountSettings`, `AuthResult`, `AccountExport`, `NotificationList` và các hàm đăng ký, đăng nhập Email/Google, hồ sơ, mật khẩu, avatar, xóa mềm 30 ngày, xuất JSON, thông báo.
3. `backend/src/Komorebi.Application/Accounts/IPasswordResetStore.cs`
   - Hợp đồng cấp mã OTP và đặt lại mật khẩu bằng OTP (`FR-105`).
4. `backend/src/Komorebi.Application/Accounts/IGoogleTokenVerifier.cs`
   - Hợp đồng xác minh chữ ký JWT `google_credential` từ Google (`FR-103`).
5. `backend/src/Komorebi.Application/Accounts/IAvatarStorage.cs`
   - Hợp đồng lưu / xóa file nhị phân ảnh đại diện theo `avatar_key`.
6. `backend/src/Komorebi.Application/Accounts/IAdminStore.cs`
   - Hợp đồng cho Admin: Dashboard (`FR-808`), danh sách/tạo/khóa/mở khóa tài khoản (`FR-110`), tra cứu `audit_log` (`FR-111`).
7. `backend/src/Komorebi.Application/Accounts/IAuditLogWriter.cs`
   - Thành phần dùng chung ghi `audit_log` (`BR-34`), ép đúng 1 trong 6 cột `target_*_id` qua enum `AuditTargetKind`, nhận `DbConnection` + `DbTransaction` để chạy chung transaction với các luồng khác.
8. `backend/src/Komorebi.Application/Accounts/INotificationWriter.cs`
   - Thành phần dùng chung ghi `notification` (11 `event_type` của `FR-809`), tham gia chung transaction.
9. `backend/src/Komorebi.Application/Classes/TeacherApplicationStore.cs`
   - Hợp đồng đơn đăng ký giáo viên (phần Admin lọc 5 trạng thái & duyệt/từ chối thuộc BF-01 — `FR-702`).

### Tầng 3 — `Komorebi.Infrastructure` (SQL PostgreSQL 16 `Npgsql`, Google Auth, File, Background Jobs)
10. `backend/src/Komorebi.Infrastructure/Accounts/PostgresAccountStore.cs`
    - Toàn bộ câu SQL và transaction của người dùng: đăng ký, đăng nhập khóa dòng `FOR UPDATE` + khóa 15 phút, Google OAuth, hồ sơ/cài đặt, đổi/tạo mật khẩu, avatar, xóa mềm/hủy xóa 30 ngày, xuất JSON 5 bảng (`RepeatableRead` + `SET TRANSACTION READ ONLY`), thông báo.
11. `backend/src/Komorebi.Infrastructure/Accounts/PostgresPasswordResetStore.cs`
    - SQL lưu hash OTP (hết hạn 10 phút), đếm số lần nhập sai (tối đa 5 lần hủy mã), đặt lại mật khẩu + tự mở khóa tạm + bật `email_verified = true` bằng `FixedTimeEquals` (chống timing attack).
12. `backend/src/Komorebi.Infrastructure/Accounts/GoogleTokenVerifier.cs`
    - Dùng thư viện chính chủ `Google.Apis.Auth` kiểm chữ ký RSA của Google, hạn `exp`, cờ `email_verified` và đúng `Audience = GoogleAuth:ClientId`.
13. `backend/src/Komorebi.Infrastructure/Accounts/LocalAvatarStorage.cs`
    - Lưu ảnh đại diện ra thư mục ngoài repo (`Storage:AvatarRoot`), kiểm chống tấn công leo thư mục (*path traversal* `../`).
14. `backend/src/Komorebi.Infrastructure/Accounts/PostgresAdminStore.cs`
    - SQL cho Dashboard (`vn_date()` UTC+7), tìm kiếm không dấu `f_unaccent`, tạo nhân sự CM/Admin (giao dịch 2 bảng), khóa `FOR UPDATE` kiểm `BR-09` (chống khóa Admin cuối cùng), tra cứu `audit_log` join 6 bảng đích.
15. `backend/src/Komorebi.Infrastructure/Accounts/PostgresAuditLogWriter.cs`
    - Thực thi `INSERT INTO public.audit_log`.
16. `backend/src/Komorebi.Infrastructure/Accounts/PostgresNotificationWriter.cs`
    - Thực thi `INSERT INTO public.notification`.
17. `backend/src/Komorebi.Infrastructure/Accounts/AccountPurgeJob.cs`
    - `BackgroundService` chạy mỗi 24h: quét `PENDING_DELETION` quá 30 ngày (`FOR UPDATE SKIP LOCKED`), chuyển `status = 'DELETED'` và xóa trắng đồng thời 8 cột cá nhân (thỏa `ck_user_account_personal`).
18. `backend/src/Komorebi.Infrastructure/Accounts/AuditLogPurgeJob.cs`
    - `BackgroundService` chạy mỗi 24h bằng `ConnectionStrings:KomorebiAdmin` (vì `roles.sql` thu hồi quyền `DELETE` trên `audit_log` của tài khoản app `jlpt_app`), xóa bản ghi > 180 ngày (`NFR-08`).
19. `backend/src/Komorebi.Infrastructure/Classes/PostgresTeacherApplicationStore.cs`
    - SQL lọc 5 trạng thái đơn GV + tìm `f_unaccent`, và giao dịch nguyên tử **3 bảng** (`teacher_application` + `audit_log` + `notification`) khi Admin duyệt hoặc từ chối đơn.

### Tầng 4 — `Komorebi.Api` (HTTP REST Controllers, Auth Cookie, Rate Limit, Middleware)
20. `backend/src/Komorebi.Api/Program.cs`
    - Cấu hình JSON `snake_case`, chuẩn lỗi `{ error_code, message, request_id }`, CSRF header `X-Komorebi-Request: 1`, Rate Limiter (`"Login"` 30 req/phút/IP, `"PasswordReset"` 20 req/phút/IP), static files `/avatars`.
21. `backend/src/Komorebi.Api/Accounts/AccountSession.cs`
    - Cấu hình Cookie `komorebi_session` (`HttpOnly`, `SameSite=Strict`, 15 phút), kiểm lại DB + `CredentialStamp` (`SHA256(PasswordHash ?? GoogleSub ?? "")`) trên mỗi request, định nghĩa 4 policy: `ActivePolicy`, `LearnerPolicy`, `TeacherPolicy`, `AdminPolicy`.
22. `backend/src/Komorebi.Api/Accounts/AccountController.cs`
    - 10 REST operations chuẩn (kèm alias tương thích): `POST/PATCH /accounts`, `POST/DELETE /auth/session`, `GET/PATCH/DELETE /account/me` (trả thêm `has_google`, `last_login_at`, `created_at`), `POST /account/me/avatar`, `GET/PATCH /notifications`.
23. `backend/src/Komorebi.Api/Accounts/PasswordResetController.cs`
    - 2 REST operations: `POST /auth/password-reset` (gửi mail OTP qua Gmail SMTP, cooldown 60 giây trả `202`) và `PATCH /auth/password-reset` (xác nhận OTP đổi mật khẩu).
24. `backend/src/Komorebi.Api/Accounts/AdminController.cs`
    - 6 REST operations: `GET /admin/dashboard`, `GET/POST /admin/accounts`, `POST /admin/accounts/import` (`?dry_run=true` & 3 câu SQL `unnest` bỏ qua email trùng), `PATCH /admin/accounts/{id}`, `GET /admin/audit-logs`.
25. `backend/src/Komorebi.Api/Classes/TeacherApplicationsController.cs`
    - Phần Admin 2 REST operations: `GET /admin/teacher-applications`, `PATCH /admin/teacher-applications/{id}`.

### Tầng Kiểm thử — `Komorebi.Tests`
26. `backend/tests/Komorebi.Tests/ProjectDependenciesTests.cs` — Kiểm tra kiến trúc 4 tầng.
27. `backend/tests/Komorebi.Tests/Accounts/AccountSessionTests.cs` — Test `AdminPolicy`, `403 FORBIDDEN`, `Stamp` Google, DI.
28. `backend/tests/Komorebi.Tests/Accounts/AvatarFileValidatorTests.cs` — Test magic bytes JPG/PNG, > 2 MB, chống path traversal.
29. `backend/tests/Komorebi.Tests/Accounts/AccountFlowTests.cs` — Integration test PostgreSQL: khóa 15p, mở bằng OTP, Google OAuth, hủy xóa 30 ngày, cô lập xuất JSON 5 bảng, cô lập thông báo.
30. `backend/tests/Komorebi.Tests/Accounts/AdminFlowTests.cs` — Integration test PostgreSQL: `409 LAST_ACTIVE_ADMIN`, rollback khi `audit_log` lỗi, CSV bulk import `unnest`, cooldown OTP 60s, lọc 5 trạng thái đơn GV, duyệt/từ chối nguyên tử 3 bảng, 2 job dọn dữ liệu 30/180 ngày.
31. `backend/tests/Komorebi.Tests/Accounts/Bf01HttpSecurityTests.cs` — `WebApplicationFactory<Program>` test toàn tuyến HTTP: CSRF, `401`/`403` RBAC, `must_change_password`, Mass Assignment, Avatar static, Rate Limit `429`, email OTP và metadata `PublicAccount` (`has_google`, `last_login_at`, `created_at`).

---

## 2. Tư duy thiết kế REST API chuẩn Google AIP (vì sao chỉ cần 20 API?)

Thay vì đẻ ra hàng chục URL chứa động từ (`/login`, `/logout`, `/change-password`, `/deactivate`, `/unlock`, `/read-all`, `/export`...), bộ API BF-01 tuân theo sách **Google API Improvement Proposals (AIP)**:

- **AIP-121 (Resource-oriented design):** URL là **danh từ chỉ tài nguyên**, hành vi nằm ở **HTTP Method** (`GET`, `POST`, `PATCH`, `DELETE`).
  - Đăng nhập = tạo phiên `POST /api/v1/auth/session`; Đăng xuất = xóa phiên `DELETE /api/v1/auth/session`.
- **AIP-134 (Standard Update — `PATCH`):** Gộp mọi cập nhật một phần của cùng tài nguyên vào 1 endpoint `PATCH`.
  - `PATCH /api/v1/account/me` xử lý cả sửa họ tên, sửa 7 cài đặt học, đổi/tạo mật khẩu, và xóa ảnh (`avatar_key: null`).
  - `PATCH /api/v1/admin/accounts/{id}` xử lý cả vô hiệu hóa (`status: "INACTIVE"`), kích hoạt lại (`status: "ACTIVE"`), mở khóa (`unlock: true`).
- **AIP-157 (Partial Responses / Views):** Dùng `?view=BASIC|FULL` trên `GET /api/v1/account/me` thay vì tách API `/export` riêng.
- **AIP-158 & AIP-160 (Pagination & Filtering):** Phân trang `page`, `page_size <= 50` và lọc qua query string (`q`, `status`, `account_type`, `from`, `to`).
- **AIP-164 (Soft Delete & Undelete):** `DELETE /api/v1/account/me` chuyển sang `PENDING_DELETION`; khôi phục qua cờ `cancel_deletion: true` khi tạo phiên.

---

## 3. Lý thuyết Database Transaction theo sách Ullman (*Database Systems: The Complete Book*)

Trong **Chương 6.6 ("Transactions in SQL")** và **Chương 18 ("Concurrency Control")** của Ullman – Garcia-Molina – Widom:

### 3.1. Định nghĩa Transaction
- Transaction là một đơn vị thực thi gồm **1 hoặc nhiều câu lệnh SQL chạm vào DBMS**, thỏa mãn 4 tính chất **ACID**:
  1. **Atomicity (Nguyên tử):** Hoặc thành công toàn bộ (`COMMIT`), hoặc hủy sạch (`ROLLBACK`).
     - *Ví dụ thực tế trong code:* `Admin` tạo nhân sự (`INSERT user_account` + `INSERT audit_log`) hoặc duyệt đơn GV (`UPDATE teacher_application` + `INSERT audit_log` + `INSERT notification`). Trong `AdminFlowTests`, khi giả lập `audit_log` ném lỗi, dòng `user_account` vừa `INSERT` tự động bị rollback sạch.
  2. **Consistency (Nhất quán):** Bảo toàn mọi `CHECK`, `UNIQUE`, `FOREIGN KEY` và bất biến nghiệp vụ.
     - *Ví dụ:* `ck_user_account_personal` bắt buộc khi `status = 'DELETED'` thì đồng thời `deleted_at IS NOT NULL` và 8 cột thông tin cá nhân đều `IS NULL`; `ck_audit_log_target` bắt `num_nonnulls(...) = 1`.
  3. **Isolation (Cô lập):** Ngăn các giao dịch chạy song song làm sai lệch dữ liệu của nhau.
     - **Khóa dòng bi quan (`SELECT ... FOR UPDATE`):**
       - Ở `LoginAsync`: khóa dòng tài khoản đang đăng nhập để 10 request song song không vượt qua giới hạn 5 lần sai (`BR-04`).
       - Ở `UpdateAccountAsync` (`BR-09`): khóa toàn bộ các dòng `WHERE account_type = 'ADMIN' AND status = 'ACTIVE' FOR UPDATE` — nếu 2 Admin cùng bấm vô hiệu hóa nhau ở cùng một mili-giây, PostgreSQL bắt xếp hàng tuần tự, người thứ hai thấy chỉ còn 1 Admin `ACTIVE` nên bị chặn `409 LAST_ACTIVE_ADMIN`.
       - Ở `AccountPurgeJob`: dùng `FOR UPDATE SKIP LOCKED` để job chạy nền không làm nghẽn bảng và an toàn khi chạy nhiều worker.
     - **Mức cô lập `REPEATABLE READ` + `SET TRANSACTION READ ONLY` (Ullman §6.6.3):**
       - Ở `ExportAsync` (`GET /account/me?view=FULL`): đọc liên tiếp 5 bảng (`user_account`, `mastery`, `practice_attempt`, `exam_attempt`, `submission`) tại **cùng một thời điểm snapshot nhất quán**, không bao giờ bị lệch dữ liệu nếu học viên vừa xuất file vừa nộp bài ở tab khác, đồng thời DBMS tối ưu vì biết chắc giao dịch không ghi dữ liệu.
  4. **Durability (Bền vững):** Sau khi `COMMIT` trả về, WAL (Write-Ahead Log) của PostgreSQL đảm bảo dữ liệu không mất kể cả khi sập nguồn.

### 3.2. Cách đếm Transaction khi bảo vệ đồ án
- **Đếm gộp theo khối SQL độc lập trong code (quy ước `requirement-v1.3.md` dòng 164):** BF-01 hiện có **38 câu/khối giao dịch SQL riêng biệt** (vượt chỉ tiêu 29 trans của SRS nhóm).
- **Đếm theo 60 ca giao dịch cá nhân:** Lưu ý `SignOutAsync()` (xóa cookie) không chạm DB nên **không** tính là DB transaction theo Ullman; để đủ 60/60 giao dịch SQL thật trên PostgreSQL mà không sửa schema, tách rõ từng câu SQL cho: 3 API đọc chi tiết theo ID (`accounts/{id}`, `teacher-applications/{id}`, `audit-logs/{id}`), `BR-08(c)` xóa mật khẩu cũ, `BR-10` kiểm tra lớp `ACTIVE` trước khi xóa, OTP xác minh email (`reset_otp_*` + `email_verified`), và thống kê `v_teacher` / `locked_until` trên Dashboard.

---

## 4. Các câu hỏi phản biện bảo mật hay gặp nhất khi vấn đáp

### Câu 1: Đăng ký bằng Email xử lý OTP ra sao (`D-06` & `RequireEmailVerification`)? Kẻ xấu lấy email người khác đăng ký fake trước thì sao?
- **Trải nghiệm & Cấu hình linh hoạt:** Hỗ trợ cấu hình `Accounts:RequireEmailVerification` (tự bật khi có cấu hình SMTP/Pepper): khi tắt, người học mới vào chọn cấp độ học thử trong 10 giây (zero-friction); khi bật, hệ thống cấp OTP 6 số (HMAC-SHA256) qua `PATCH /api/v1/accounts` kèm **cooldown 60 giây** trả `202 Accepted` chống spam/dò email. Hệ thống phase 1 không có thanh toán (`D-02`) và quyền Teacher phải qua Admin duyệt.
- **Chống chiếm tài khoản (*Pre-hijacking*) bằng `BR-08(c)`:** Tài khoản đăng ký bằng mật khẩu mang cờ `email_verified = false`. Ngay khi **chủ thật của email đó** đăng nhập bằng Google (hoặc đặt lại mật khẩu qua OTP gửi về hộp thư thật), hệ thống bật `email_verified = true` và **xóa mật khẩu cũ (`password_hash = NULL`)**, đá kẻ đăng ký fake ra ngoài vĩnh viễn.

### Câu 2: Tại sao không lưu JWT vào `localStorage` mà dùng Cookie `komorebi_session` + `CredentialStamp`?
- `localStorage` bị đọc trộm nếu dính lỗi XSS. Cookie `HttpOnly` + `SameSite=Strict` chặn JS đọc token và chặn gửi chéo site, kết hợp middleware kiểm tra header `X-Komorebi-Request: 1` + `Sec-Fetch-Site != cross-site` chống CSRF hai lớp.
- Mỗi request, `OnValidatePrincipal` đối chiếu `CredentialStamp = SHA256(PasswordHash ?? GoogleSub ?? "")` với DB: hễ người dùng đổi mật khẩu hoặc Admin khóa tài khoản (`status = 'INACTIVE'`), **mọi phiên cũ trên các máy khác bị vô hiệu hóa ngay lập tức**.

### Câu 3: Tại sao phải có 2 chuỗi kết nối DB (`Komorebi` và `KomorebiAdmin`)?
- Theo nguyên tắc **Least Privilege** trong `db/roles.sql`: ứng dụng web chạy bằng tài khoản quyền hẹp `jlpt_app`, đã bị `REVOKE UPDATE, DELETE ON audit_log` để đảm bảo nhật ký quản trị là **bất biến (append-only — `BR-34`)** ngay cả khi tầng app có bug.
- Chỉ riêng `AuditLogPurgeJob` (xóa log quá 180 ngày theo luật lưu trữ `NFR-08`) mới dùng kết nối quản trị `KomorebiAdmin`.

### Câu 4: 2 cấu hình Google lưu ở đâu và hoạt động thế nào?
1. **Google OAuth (`ClientId`):** Lưu ở `frontend/.env.local` (`VITE_GOOGLE_CLIENT_ID`) và `dotnet user-secrets` (`GoogleAuth:ClientId`). Trình duyệt mở popup Google lấy JWT ID Token → gửi lên `POST /api/v1/auth/session` → `GoogleTokenVerifier` kiểm chữ ký RSA của Google và đúng `ClientId` trước khi tạo/đăng nhập tài khoản.
2. **Gmail SMTP + App Password:** Chỉ lưu ở `dotnet user-secrets` của Backend (`PasswordReset:*`). Dùng để gửi mã OTP 6 số tới hộp thư người dùng; mã OTP không lưu trần trong DB mà băm `HMAC-SHA256(Pepper, lower(email) + ":" + otp)`.
