# Walkthrough BF-01: từ màn hình tới CSDL (13 màn · luồng khép kín 6 bước)

Ngày đối chiếu: 17/12/2026. Nhánh: `Cuongphhe`.
Tài liệu bám đúng code thực tế sau khi hợp nhất *Kiểm tra bảo mật* vào **5 Tab nghiệp vụ** trong *Quản lý tài khoản* và thêm 2 màn mới (`Nhập Biên tập viên`, `Dữ liệu & Quyền riêng tư`), **0 đổi CSDL, 0 thêm API endpoint mới**.

---

## Đường đi chung

```mermaid
flowchart LR
  Browser[Trang React *.jsx] --> Hook[use*.js Model] --> Api[accountApi.js / adminApi.js] --> Http[httpClient + CSRF] --> Controller[*Controller.cs] --> Store[Postgres*Store.cs] --> DB[(PostgreSQL)]
```

- **HTTP & Bảo mật nền:** `httpClient.js` tự gửi cookie `HttpOnly`, gắn `X-Komorebi-Request: 1` với mọi lệnh ghi (`POST`/`PATCH`/`DELETE`), và phát sự kiện `komorebi:unauthorized` khi session đang đăng nhập gặp `401 AUTHENTICATION_REQUIRED`.
- **Khóa đổi mật khẩu lần đầu:** `AccountSession.cs` chỉ cấp claim `password_ready = "1"` khi `must_change_password = false`; phía FE `PortalLayout.jsx` khóa toàn bộ điều hướng về `/<role>/account/change-password`.
- **Tái sử dụng:** Giữ nguyên **20 HTTP operations** BF-01 (`specs/004-api-bf01/openapi.yaml`), dùng `shared/ui` và `AccountFlow.module.css`.

---

## 1. Cổng vào & Tự phục vụ (S01–S06, S13)

- **Màn/route:** Đăng nhập (`/guest/account/login`), Đăng ký OTP (`/guest/account/register`), Quên mật khẩu (`/guest/account/recover`), Hồ sơ (`/account/profile`), Đổi MK (`/account/change-password`), **Dữ liệu & Quyền riêng tư (`/<role>/account/privacy`)**.
- **Frontend:**
  - `LiveAccountPage.jsx` + `useLiveAccount.js` + `otpCooldown.js` (cổng vào, hồ sơ hiển thị `has_google`/`last_login_at`/`created_at` & nút lối tắt *Đổi mật khẩu*).
  - `PasswordResetPage.jsx` + `usePasswordReset.js` + `otpCooldown.js` (quên mật khẩu + đếm ngược 60s lưu `sessionStorage`).
  - `AccountPrivacyPage.jsx` (`S13`): thống kê 4 nhóm dữ liệu (`mastery`, `practice_attempt`, `exam_attempt`, `submission`), xem/tải JSON tổng hợp, xuất CSV từng bảng, quy trình xóa 30 ngày xác nhận nhập lại đúng email.
- **Backend & SQL:**
  - `AccountController.cs` + `PostgresAccountStore.cs` (`RegisterAsync`, `IssueEmailVerificationOtpAsync`, `VerifyEmailOtpAsync`, `LoginAsync`, `LoginWithGoogleAsync`, `ExportAsync`, `UpdateAsync`, `SetPasswordAsync`, `SetAvatarAsync`, `SoftDeleteAsync`).
  - `PasswordResetController.cs` + `PostgresPasswordResetStore.cs` (`IssueCodeAsync`, `ResetPasswordAsync`).
- **Luật chính (`BR-01`..`BR-08`, `BR-10`):** Email duy nhất không phân biệt hoa thường; mật khẩu băm BCrypt cost 11 (`≥ 8` ký tự có chữ + số ≤ 72 byte UTF-8); sai 5 lần khóa 15p; OTP HMAC-SHA256 TTL 10p có cooldown **60 giây** ở DB (`reset_otp_expires_at <= now() + interval '9 minutes'`) giữ nguyên `202 Accepted` chống dò email (`BR-05`); Google cấm CM/Admin; upload Avatar kiểm **Magic Bytes** JPG/PNG ≤ 2 MB; xuất JSON chạy `RepeatableRead READ ONLY`; xóa 30 ngày chặn Giáo viên còn lớp `ACTIVE`.

---

## 2. Trạm điều phối Dashboard Admin (S08)

- **Route:** `/admin/account/dashboard`.
- **Frontend:** `AdminDashboardPage.jsx` + `useAdminDashboard.js` (`buildAdminDeepLink`).
- **Endpoint tái sử dụng:** `GET /api/v1/admin/dashboard?days=7|30`, `GET /api/v1/admin/accounts?locked_only=true&page_size=1`, `GET /api/v1/admin/audit-logs?page=1&page_size=5`.
- **Backend:** `AdminController.cs` → `PostgresAdminStore.cs` (`GetDashboardAsync`).
- **Điểm trình bày:** Tách rõ badge bấm được **Hoạt động**, **Tạm khóa 15p (`?tab=locked`)**, **Bị khóa INACTIVE (`?tab=inactive`)**, **Chờ xóa 30 ngày (`?tab=pending-deletion`)**, **Chưa đổi MK (`?tab=first-login`)**, **Đơn GV (`?status=PENDING`)**; DAU tính theo ngày giờ VN (`vn_date`); bảng **5 thao tác quản trị gần đây**.

---

## 3. Quản lý tài khoản 5 Tab bảo mật (S09)

- **Route:** `/admin/account/admin`.
- **Frontend:** `AdminAccountsPage.jsx` + `useAdminAccounts.js` + `csvExport.js` (`collectAllPages`, `downloadCsv`).
- **Endpoint tái sử dụng:** `GET /api/v1/admin/accounts`, `PATCH /api/v1/admin/accounts/{id}`, `GET /api/v1/admin/audit-logs?target_user_id=`.
- **Backend:** `AdminController.cs` → `PostgresAdminStore.cs` (`ListAccountsAsync`, `UpdateAccountAsync`).
- **5 Tab hợp nhất trên 1 màn:**
  1. `Tất cả`: tìm không dấu (`f_unaccent`), lọc vai trò/trạng thái/khóa tạm, phân trang `LIMIT/OFFSET` (tie-breaker `user_id DESC`).
  2. `Tạm khóa 15p`: hiện số lần sai + mốc hết khóa, nút **Mở khóa tất cả**.
  3. `Bị khóa INACTIVE`: danh sách bị Admin vô hiệu hóa, nút **Kích hoạt lại**.
  4. `Chưa đổi MK`: theo dõi nhân sự chưa hoàn tất đổi MK lần đầu.
  5. `Chờ xóa 30 ngày`: tính số ngày còn lại (`getDeletionCountdown`), tự gắn badge đỏ **Sắp xóa** khi `≤ 3 ngày`.
- **Điểm nổi bật:** Đồng bộ `?tab=` lên URL bằng `history.replaceState` (F5 không mất tab), checkbox **Bulk Actions** (Mở khóa / Kích hoạt / Vô hiệu hóa hàng loạt, giữ khóa dòng `FOR NO KEY UPDATE` bảo vệ Admin cuối `BR-09`), **Xuất CSV toàn bộ bộ lọc** qua `collectAllPages`, và nút *"Xem toàn bộ nhật ký tài khoản này"* nhảy thẳng sang S12.

---

## 4. Nhập Biên tập viên từ Excel/CSV — Staging Grid CRUD & Lịch sử (S10)

- **Route:** `/admin/account/import`.
- **Frontend:** `AdminCsvImportPage.jsx` + `csvImportHelpers.js`.
- **Endpoint tái sử dụng:** `POST /api/v1/admin/accounts/import?dry_run=true`, `POST /api/v1/admin/accounts/import`, `GET /api/v1/admin/audit-logs?action=CREATE_ACCOUNT&page_size=50`.
- **Backend:** `AdminController.cs` → `PostgresAdminStore.cs` (`FindExistingEmailsAsync`, `BulkCreateContentManagersAsync`).
- **Luật chính & Hiệu năng:** Upload `.csv` (≤ 1 MB, ≤ 100 dòng) → sửa nóng từng dòng ngay trên bảng (`+ Thêm dòng`, sửa trực tiếp, nút `Xóa` một dòng `.rowDeleteButton`, lọc `Tạo mới/Bỏ qua/Lỗi`), **Xuất dòng lỗi/trùng (.csv)** gửi sửa lại Excel, bấm **Kiểm tra lại** (dựng CSV trong RAM gọi `?dry_run=true`), bấm **Xác nhận tạo** (email trùng DB/file tự động bỏ qua `SKIPPED`, backend chạy **3 câu SQL cố định với `unnest`**, không N+1). Bảng dưới tự gom đợt nhập CSV gần đây từ `audit_log`.

---

## 5. Xét đơn giáo viên (S11) & Thông báo chuẩn Role (S07)

- **Đơn GV:** Nối từ Dashboard sang `/admin/account/teacher-requests?status=PENDING`; duyệt/từ chối nguyên tử 3 bảng (`teacher_application`, `audit_log`, `notification`) theo `BR-28`.
- **Thông báo (`/account/notifications` & Chuông Topbar):**
  - `NotificationsPage.jsx` + `useNotifications.js` + `notificationGuards.js` + `PortalLayout.jsx`.
  - Lọc cả dropdown `event_type` lẫn danh sách hiển thị theo đúng 4 vai trò (`getAllowedNotificationEvents`, giữ `APPLICATION_APPROVED`/`APPLICATION_REJECTED` cho `admin`) và lấy `is_teacher` thật từ `getAccount()`.
  - `safeNotificationLink` chặn nhảy sai vai trò (riêng GV ở chế độ Học viên hiện nhãn rõ *"Mở ở chế độ Giáo viên"*), chặn Open-Redirect/XSS (`TC-BF01-41`).
  - Bấm mở tự đánh dấu đã đọc (`PATCH /notifications`), ô tìm kiếm không dấu, và Topbar tự poll nhẹ mỗi 60 giây khi tab đang mở.

---

## 6. Nhật ký thao tác chỉ đọc (S12)

- **Route:** `/admin/account/audit`.
- **Frontend:** `AuditLogPage.jsx` + `useAuditLogs.js`.
- **Endpoint:** `GET /api/v1/admin/audit-logs`.
- **Luật chính (`BR-34`):** Hỗ trợ `?target_user_id=` từ S09, lọc theo người thực hiện (`f_unaccent`), 12 mã hành động, loại đối tượng (`target_type`), khoảng ngày VN (`vn_date`), thanh đếm nhanh theo hành động, **Xuất CSV toàn bộ**; quyền DB `jlpt_app` chỉ được `SELECT`/`INSERT` trên `audit_log` (PostgreSQL chặn `UPDATE`/`DELETE` mã `42501`), `AuditLogPurgeJob` dọn sau 180 ngày.

---

## Nếu hội đồng yêu cầu sửa live

1. **"Đổi số dòng mỗi trang của bảng Tài khoản từ 10 sang 5":** mở `frontend/src/features/account/model/useAdminAccounts.js`, sửa `page_size: 10` → `5` (và `?? 10` ở `totalPages`).
2. **"Đổi cooldown gửi lại OTP từ 60 giây lên 2 phút (120 giây)":** sửa `interval '9 minutes'` → `interval '8 minutes'` ở `PostgresPasswordResetStore.cs` & `PostgresAccountStore.cs`, và `COOLDOWN_SECONDS = 60` → `120` trong `otpCooldown.js`.
3. **"Tăng số trang tối đa khi xuất CSV từ 20 lên 50":** sửa `maxPages = 20` → `50` ở `collectAllPages` trong `csvExport.js`.

## Câu hỏi hội đồng hay hỏi

1. **Làm sao chống spam OTP Quên mật khẩu mà không làm lộ email đã đăng ký?**
   - Dựa vào `reset_otp_expires_at` (TTL 10p): chưa qua 60 giây (`> now() + 9p`) thì SQL `UPDATE ... RETURNING` không khớp, server âm thầm bỏ qua gửi SMTP nhưng vẫn trả `202 Accepted` chung (`BR-05`), kết hợp UI khóa nút 60s lưu `sessionStorage`.
2. **Nhập CSV 100 Biên tập viên có bị N+1 query không? Nếu file có email đã tồn tại thì sao?**
   - Không. Backend kiểm trùng 1 lần bằng `ANY(@emails)`, chèn hàng loạt bằng `unnest(@emails, @names, @hashes) RETURNING ...`, và ghi nhật ký hàng loạt bằng `unnest(@ids)` — cố định **3 câu SQL** trong 1 transaction. Email đã có tự chuyển `SKIPPED`, chỉ tạo tài khoản mới hợp lệ.
3. **Thông báo làm sao tránh bấm nhầm bị nhảy sang role khác?**
   - `safeNotificationLink` kiểm tra segment role đầu tiên trong `link_path`; khác vai trò hiện tại thì ẩn nút chuyển trang, trừ cặp Learner ↔ Teacher của chính Giáo viên thì ghi nhãn cảnh báo chuyển chế độ.

## Bằng chứng và giới hạn kiểm

- **Backend:** `dotnet test "backend\Komorebi.sln" --filter "FullyQualifiedName~Accounts"` — **31/31 đạt** (đã kiểm `has_google`, `last_login_at`, `created_at` trên `/api/v1/account/me` cả qua `Bf01HttpSecurityTests` và `curl.exe` tới `http://127.0.0.1:5182`).
- **Frontend:** `npm run lint` **193 tệp đạt**, `npm run check:architecture` **166 module đạt**, `npm test` **186/186 đạt**, `npm run build` **934ms đạt** (sau lần sửa CSS `.rowDeleteButton`).
- **CSDL:** `git diff origin/main -- db/` **rỗng** (0 thay đổi schema/seed).
- **Giới hạn chưa kiểm:** Chưa bấm kiểm tra trực quan qua trình duyệt sau lượt sửa nút Xóa CSV và chưa chụp ảnh `evidence/*.jpg`.
