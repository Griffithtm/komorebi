# Test Specification: BF-01 (Tài khoản, Thông báo và Quản trị)

**Phiên bản:** 1.0.0 · **Ngày:** 15/12/2026 · **Loại:** CORE Test Spec
**Đầu vào:** `specs/004-api-bf01/spec.md` · `specs/004-api-bf01/openapi.yaml` · `.specify/memory/constitution.md` (`SEC-01..03`, `ARCH-01..08`, `ENG-05`)

---

## 1. Mục tiêu & Nguyên tắc kiểm thử

1. **Test theo Spec & Hiến pháp, không viết theo code vừa sinh (`ENG-05`):** Mỗi `BR` (`BR-01..09`, `BR-10`, `BR-16`, `BR-28`, `BR-34`) và `NFR` (`NFR-02`, `NFR-03`, `NFR-06`, `NFR-07`, `NFR-08`) của BF-01 có ít nhất 1 ca test tự động chạy ở mỗi PR.
2. **DB thật, tự dọn sạch (Zero-pollution):** Integration test chạy trực tiếp trên **PostgreSQL 16** đã nạp `V001__init.sql` + `V002__seed_kana.sql` + `roles.sql` (dùng tài khoản quyền hẹp `jlpt_app` cho code ứng dụng và `KomorebiAdmin` chỉ cho job 180 ngày & dọn rác `finally`). Mọi bản ghi tạo ra dùng hậu tố `@komorebi-test.invalid` và xóa sạch trong `finally`.
3. **Đủ 3 nhánh cho mỗi cụm chức năng:** Normal (hợp lệ) · Boundary (biên: 8/72 byte MK, 1..20 mục tiêu ngày, 2 MB ảnh, lần sai thứ 5, ngày thứ 30/31, 180/181 ngày, mốc 00:00 UTC+7) · Abnormal (sai quyền, BOLA chéo user, thiếu CSRF, race condition song song, rollback lỗi giữa chừng).

---

## 2. Cấu trúc File Test (4 lớp)

```text
backend/tests/Komorebi.Tests/
├── ProjectDependenciesTests.cs            [ĐÃ CÓ] Luật kiến trúc 4 tầng Domain ← Application ← Infrastructure ← Api
└── Accounts/
    ├── AvatarFileValidatorTests.cs        [ĐÃ CÓ] Unit test magic bytes JPG/PNG, biên 2 MB, chống path traversal
    ├── AccountSessionTests.cs             [ĐÃ CÓ] Unit test AdminPolicy, 403 FORBIDDEN, CredentialStamp Google
    ├── AccountFlowTests.cs                [XONG] DB Integration: Auth, Khóa 15p + Song song, Google BR-08(a-d), OTP, BR-10 lớp ACTIVE, Xuất JSON, Thông báo
    ├── AdminFlowTests.cs                  [XONG] DB Integration: BR-09 song song, Rollback audit_log, jlpt_app 42501, Đơn GV 3 bảng, Mốc 0h vn_date, Jobs 30/180d
    └── Bf01HttpSecurityTests.cs           [XONG] WebApplicationFactory<Program>: CSRF, 401, 403 RBAC, must_change_password, Mass Assignment, Avatar static, Rate Limit 429

frontend/tests/
└── account-bf01.test.js                   [XONG] Hợp đồng HTTP client, cancelDeletion kèm xác thực, status=ALL, chặn open-redirect link_path
```

---

## 3. Ma trận Ca kiểm thử chi tiết (51 Test Cases: `TC-BF01-01` → `TC-BF01-51`)

### Lớp 1 — Kiến trúc & Domain Unit Tests (`TC-BF01-01` .. `06`)

| Mã TC | Nguồn | Loại | Đầu vào / Thao tác | Kết quả mong đợi | Trạng thái |
|---|---|---|---|---|---|
| `TC-BF01-01` | `ARCH` | Normal | Kiểm `ProjectReference` của 4 project `src/*` | `Domain` → rỗng; `Application` → `Domain`; `Infrastructure` → `App, Domain`; `Api` → `App, Infra` | Đã có |
| `TC-BF01-02` | `ARCH-07` | Boundary | File JPEG (`FF D8 FF`) 1 KB và PNG (`89 50 4E 47...`) đúng `2_097_152` bytes | `AvatarFileValidator` trả `.jpg` / `.png` hợp lệ | Đã có |
| `TC-BF01-03` | `ARCH-07` | Abnormal | File `2_097_153` bytes (> 2 MB), file 0 byte, hoặc file HTML/GIF giả đuôi `.png` | Trả `null` → API chặn `400 INVALID_AVATAR_FILE` | Đã có |
| `TC-BF01-04` | `SEC-03` | Abnormal | Truyền `avatarKey = "../outside.jpg"` vào `LocalAvatarStorage.DeleteAsync` | Ném `InvalidOperationException`, không chạm file ngoài thư mục gốc | Đã có |
| `TC-BF01-05` | `SEC-03` | Normal/Abn | Kiểm `AdminPolicy` với 5 tổ hợp `(role, password_ready)` | Chỉ `(ADMIN, true)` đạt; `LEARNER`/`TEACHER`/`CONTENT_MANAGER` và `(ADMIN, false)` bị từ chối `403 FORBIDDEN` | Đã có |
| `TC-BF01-06` | `SEC-02` | Normal | Tính `CredentialStamp` cho TK Google-only rồi thêm `password_hash` | Stamp Google khác rỗng và tự đổi ngay khi đặt/đổi mật khẩu (thu hồi phiên cũ) | Đã có |

---

### Lớp 2 — Bảo mật Toàn tuyến HTTP Pipeline (`WebApplicationFactory` — `TC-BF01-07` .. `16`)

| Mã TC | Nguồn | Loại | Đầu vào / Thao tác | Kết quả mong đợi | Trạng thái |
|---|---|---|---|---|---|
| `TC-BF01-07` | `SEC-02/03` | Abnormal | Gọi `POST /accounts`, `POST/DELETE /auth/session`, `PATCH/DELETE /account/me`, `PATCH /notifications` **không có** header `X-Komorebi-Request: 1` | `400 INVALID_REQUEST_ORIGIN` + đủ `{ error_code, message, request_id }`, không lộ stack trace (`ARCH-01`) | Đã có |
| `TC-BF01-08` | `SEC-02` | Abnormal | Gửi `POST /api/v1/auth/session` có `X-Komorebi-Request: 1` nhưng `Sec-Fetch-Site: cross-site` | `400 INVALID_REQUEST_ORIGIN` (chặn CSRF chéo site) | Đã có |
| `TC-BF01-09` | `SEC-03` | Abnormal | Gọi **mọi** endpoint bảo vệ (`/account/me`, `/account/me/avatar`, `/notifications`, `/admin/*`) khi **không có cookie** | `401 AUTHENTICATION_REQUIRED` | Đã có |
| `TC-BF01-10` | `SEC-03` | Abnormal | Đăng nhập `LEARNER` (có cookie thật), gọi 7 endpoint `/api/v1/admin/*` (`dashboard`, `accounts`, `audit-logs`, `teacher-applications`) | Cả 7 trả `403 FORBIDDEN` | Đã có |
| `TC-BF01-11` | `BR-02` | Abnormal | Nhân sự mới tạo (`must_change_password = true`) đăng nhập xong gọi `PATCH /account/me` (sửa tên), `GET /notifications`, hoặc `GET /admin/dashboard` | Bị chặn `403 FORBIDDEN`; chỉ cho phép `GET /account/me?view=BASIC` và `PATCH /account/me` đổi `new_password` | Đã có |
| `TC-BF01-12` | `OWASP-API3` | Abnormal | Gửi `PATCH /api/v1/account/me` chứa trường lạ `{"role":"ADMIN"}` hoặc `{"status":"ACTIVE"}` hoặc body `{}` | `400 INVALID_ACCOUNT_INPUT` (chặn Mass Assignment) | Đã có |
| `TC-BF01-13` | `OWASP-API3` | Abnormal | `ADMIN` hoặc `CONTENT_MANAGER` gửi `PATCH /api/v1/account/me` sửa `daily_goal` / `current_level` hoặc gọi `DELETE /api/v1/account/me` | `403 FORBIDDEN` (nhân sự không có cài đặt học và không tự xóa mềm) | Đã có |
| `TC-BF01-14` | `SEC-02` | Normal | Đăng nhập thành công qua `POST /api/v1/auth/session`, kiểm tra header `Set-Cookie` | Cookie tên `komorebi_session` có cờ `httponly` và `samesite=strict` | Đã có |
| `TC-BF01-15` | `SEC-02` | Abnormal | Đang giữ cookie `komorebi_session` hợp lệ, Admin khóa TK sang `INACTIVE` (hoặc user đổi MK ở phiên khác), dùng lại cookie cũ gọi `GET /account/me` | `OnValidatePrincipal` bác bỏ phiên → trả `401 AUTHENTICATION_REQUIRED` ngay lập tức | Đã có |
| `TC-BF01-16` | `OWASP-API4` | Boundary | Gửi > 30 request `POST /api/v1/auth/session` trong 1 phút từ cùng IP | Request thứ 31 bị chặn `429 RATE_LIMITED` | Đã có |
| `TC-BF01-46` | `FR-105, BR-05` | Security | Gọi HTTP `POST /api/v1/auth/password-reset` với email tồn tại và email không tồn tại; và khi thiếu cấu hình `PasswordReset:Pepper` | Cả 2 email đều nhận đúng `202` với cùng `message` (chống dò email `BR-05`); thiếu cấu hình trả `503 PASSWORD_RESET_UNAVAILABLE` | Đã có |
| `TC-BF01-47` | `ARCH-07` | Normal | Upload ảnh PNG thật qua HTTP `POST /api/v1/account/me/avatar` rồi gọi `GET {avatar_url}` (`/avatars/...`) | Upload trả `200` có `avatar_url`; `GET /avatars/...` trả `200 image/png` đúng nội dung nhị phân | Đã có |

---

### Lớp 3 — Giao dịch PostgreSQL 16 ACID, Khóa dòng & Múi giờ (`TC-BF01-17` .. `39`)

| Mã TC | Nguồn | Loại | Đầu vào / Thao tác | Kết quả mong đợi | Trạng thái |
|---|---|---|---|---|---|
| `TC-BF01-17` | `BR-01, BR-06` | Boundary/Abn | Đăng ký email hợp lệ (MK 8 ký tự chữ+số) → `201`; đăng ký lại cùng email viết HOA (`USER@Test.com`) hoặc MK 73 byte UTF-8 / thiếu số | Lần 1 tạo `LEARNER` `ACTIVE` `email_verified=false`; email trùng trả `409 EMAIL_ALREADY_REGISTERED`; MK sai chuẩn trả `400` | Đã có |
| `TC-BF01-18` | `BR-04, BR-05` | Boundary | Đăng nhập sai mật khẩu 5 lần liên tiếp, lần 6 nhập **đúng** mật khẩu và thử đăng nhập Google | Khóa đúng 15 phút (`locked_until > now()`), cả MK đúng lẫn Google đều trả `401` đồng nhất (không lộ email) | Đã có |
| `TC-BF01-19` | `BR-04` | Concurrency | Bắn **10 request đăng nhập sai mật khẩu song song (`Task.WhenAll`)** vào cùng 1 email | Nhờ `SELECT ... FOR UPDATE`, `failed_login_count` đạt đúng `5` và `locked_until` được gán, không bị lost-update | Đã có |
| `TC-BF01-20` | `BR-07` | Boundary/Abn | Cấp OTP quên MK; nhập sai OTP 5 lần liên tiếp → lần 6 nhập đúng mã OTP vừa cấp | Ở lần sai thứ 5/6 hệ thống xóa sạch cả `reset_otp_hash = NULL` lẫn `reset_otp_expires_at = NULL` (thỏa `ck_user_account_otp`); mã cũ vô hiệu | Đã có |
| `TC-BF01-21` | `BR-07` | Normal | Đặt lại mật khẩu bằng OTP đúng trên tài khoản đang bị khóa tạm 15p và `email_verified = false` | Đổi hash mới, `email_verified = true`, `failed_login_count = 0`, `locked_until = NULL`; đăng nhập ngay thành công | Đã có |
| `TC-BF01-22` | `BR-08(a,b)` | Normal | Google login với email mới → tạo `LEARNER` (`email_verified=true`, `password_hash=NULL`); Google login với Learner **đã xác minh email** | Lần 1 tạo mới; lần 2 liên kết `google_sub` và **giữ nguyên** `password_hash` cũ | Đã có |
| `TC-BF01-23` | `BR-08(c)` | Security | Kẻ lạ đăng ký trước bằng `victim@test.com` (`email_verified = false`, có MK). Chủ thật đăng nhập Google bằng `victim@test.com` | Liên kết `google_sub`, bật `email_verified = true` và **xóa `password_hash = NULL`**; kẻ lạ đăng nhập lại bằng MK cũ bị chặn `401` (`NFR-02`) | Đã có |
| `TC-BF01-24` | `BR-08(d)` | Abnormal | Đăng nhập Google trùng email của `CONTENT_MANAGER` hoặc `ADMIN` | Trả `403 GOOGLE_LOGIN_FORBIDDEN`; cột `google_sub` trong DB vẫn `NULL` | Đã có |
| `TC-BF01-25` | `FR-106` | Normal | Tài khoản tạo bằng Google (`password_hash = NULL`) gọi `SetPasswordAsync` không cần `current_password` | Thiết lập mật khẩu lần đầu thành công; từ lần sau bắt buộc truyền `current_password` đúng | Đã có |
| `TC-BF01-26` | `FR-107, BR-16` | Boundary | Cập nhật cài đặt học với `daily_goal = 1` và `20` (hợp lệ), `daily_goal = 0` và `21` hoặc `writing_grid = "DOT"` (lỗi) | Biên `1` và `20` lưu thành công; `0`, `21`, `"DOT"` bị chặn `400` | Đã có |
| `TC-BF01-27` | `FR-107` | Normal | Tải ảnh đại diện lần 1 → tải ảnh mới đè lần 2 → xóa ảnh (`avatar_key: null`) | File ảnh cũ trên đĩa tự bị xóa khi ghi đè và khi xóa về mặc định (không rò rỉ dung lượng đĩa) | Đã có |
| `TC-BF01-28` | `FR-109, SEC-03` | Security | Học viên A và B cùng có dữ liệu ở `mastery` / `practice_attempt`; A gọi `GET /account/me?view=FULL` | Chạy `RepeatableRead` + `SET TRANSACTION READ ONLY`; gói JSON của A chỉ chứa đúng dữ liệu của A, 0 dòng của B (chống BOLA) | Đã có |
| `TC-BF01-29` | `FR-108, BR-03` | Boundary | Tài khoản `PENDING_DELETION` ngày thứ 5 đăng nhập (`409` → `cancel_deletion: true` khôi phục `ACTIVE`); tài khoản ngày thứ 31 đăng nhập kèm `cancel_deletion: true` | Trong 30 ngày khôi phục thành công; quá 30 ngày từ chối `401` kể cả khi `cancel_deletion = true` | Đã có |
| `TC-BF01-30` | `NFR-08` | Normal | Chạy `AccountPurgeJob.PurgeOnceAsync` với 1 TK `PENDING_DELETION` 31 ngày và 1 TK 5 ngày | TK 31 ngày chuyển `status = 'DELETED'`, `deleted_at IS NOT NULL`, 8 cột cá nhân `IS NULL`; TK 5 ngày giữ nguyên | Đã có |
| `TC-BF01-31` | `FR-809, SEC-03` | Security/Idem | User A có 2 thông báo, User B có 1 thông báo: B cố đánh dấu đọc ID của A; A đọc lặp 2 lần cùng 1 ID và đọc tất cả 2 lần; `limit=0` | B nhận `404` (chống BOLA); A đọc lặp idempotent không lỗi; `limit=0` trả `items: []` + `unread_count` chuẩn | Đã có |
| `TC-BF01-32` | `FR-110, BR-34` | Atomicity | Admin tạo nhân sự `CONTENT_MANAGER` khi `IAuditLogWriter` gặp sự cố giữa chừng | Transaction tự `ROLLBACK`: không có dòng `user_account` mồ côi nào được lưu; khi thành công ghi đủ cả 2 bảng + tìm thấy bằng `f_unaccent` | Đã có |
| `TC-BF01-33` | `BR-09` | Concurrency | Hệ thống có đúng 2 Admin `ACTIVE` (`A1`, `A2`): bắn song song `A1` khóa `A2` và `A2` khóa `A1` cùng lúc (`Task.WhenAll`) | Nhờ khóa `FOR UPDATE` tập Admin `ACTIVE`, đúng 1 lệnh thành công và lệnh còn lại bị chặn `409 LAST_ACTIVE_ADMIN` — luôn còn ít nhất 1 Admin `ACTIVE` | Đã có |
| `TC-BF01-34` | `FR-702, BR-28` | Atomicity | Admin lọc đủ 5 trạng thái đơn GV + tìm `f_unaccent`; duyệt 1 đơn và từ chối 1 đơn (thiếu lý do khi từ chối phải chặn `400`) | Giao dịch nguyên tử **3 bảng**: cập nhật `teacher_application` + ghi `audit_log` (`APPROVE`/`REJECT`) + bắn `notification` cho người nộp | Đã có |
| `TC-BF01-35` | `BR-34` | Security | Dùng kết nối ứng dụng `jlpt_app` chạy trực tiếp câu `DELETE FROM public.audit_log` hoặc `UPDATE public.audit_log` | PostgreSQL từ chối `42501 permission denied for table audit_log` (chứng minh tính bất biến ở tầng DB) | Đã có |
| `TC-BF01-36` | `NFR-08` | Normal | Chạy `AuditLogPurgeJob.PurgeOnceAsync` qua `KomorebiAdmin` với log 181 ngày và log hôm nay | Xóa đúng dòng 181 ngày, giữ nguyên dòng trong hạn 180 ngày | Đã có |
| `TC-BF01-37` | `ARCH-02` | Boundary | Ghi `practice_attempt` và `audit_log` tại `2026-12-14T17:30:00Z` (`00:30` sáng `15/12` giờ VN UTC+7) | `GetDashboardAsync(7)` và `ListAuditLogsAsync(from: 2026-12-15, to: 2026-12-15)` tính đúng vào ngày **`2026-12-15`**, không lọt sang `14/12` | Đã có |
| `TC-BF01-48` | `BR-10, BR-28, ARCH-04` | Abnormal | (a) Teacher đang có lớp `classroom.status = 'ACTIVE'` gọi xóa tài khoản (`SoftDeleteAsync`); (b) Admin duyệt lại đơn GV không còn `PENDING` | (a) Bị chặn `409 TEACHER_HAS_ACTIVE_CLASSES`, tài khoản giữ `ACTIVE`; (b) Bị chặn `409 APPLICATION_NOT_PENDING` | Đã có |
| `TC-BF01-49` | `FR-110, BR-01, BR-34` | Normal/Abn | Admin nhập danh sách Biên tập viên (`BulkCreateContentManagersAsync`) gồm email mới + email đã tồn tại trong DB | Tạo hàng loạt email mới bằng `unnest` (`must_change_password = true`), bỏ qua email đã có (`DuplicateEmails`), ghi `audit_log` đủ số dòng tạo mới | Đã có |
| `TC-BF01-50` | `FR-101, FR-105, BR-05` | Boundary | Gọi cấp lại OTP quên MK (`IssueCodeAsync`) và OTP xác minh (`IssueEmailVerificationOtpAsync`) lần 2 ngay trong 60 giây đầu | Lần 2 trả `null` (không ghi đè OTP, không gửi lại SMTP), API vẫn trả `202 Accepted` chống dò email | Đã có |
| `TC-BF01-51` | `FR-107` | Normal | Đăng nhập hợp lệ qua HTTP và gọi `GET /api/v1/account/me` | Trả đủ `has_password`, `has_google`, `last_login_at`, `created_at` khác rỗng đúng thực tế DB | Đã có |

---

### Lớp 4 — Frontend Contract & UI Sanitization (`TC-BF01-38` .. `42`)

| Mã TC | Nguồn | Loại | Đầu vào / Thao tác | Kết quả mong đợi | Trạng thái |
|---|---|---|---|---|---|
| `TC-BF01-38` | `BR-01, BR-09` | Abnormal | `adminApi.deactivateAccount` / `createStaffAccount` nhận `409` từ máy chủ | Giữ nguyên `status: 409` và `error_code` (`LAST_ACTIVE_ADMIN`, `EMAIL_ALREADY_REGISTERED`) lên UI | Đã có |
| `TC-BF01-39` | `BR-10, BR-08` | Normal/Abn | `login` nhận `409 ACCOUNT_PENDING_DELETION` → `cancelDeletion` gửi lại request | Payload gửi lên có đủ `{ email, password, cancel_deletion: true }`; nhân sự Google nhận `403 GOOGLE_LOGIN_FORBIDDEN` | Đã có |
| `TC-BF01-40` | `FR-809, FR-702` | Normal | `getUnreadNotificationCount`, `readAllNotifications`, `listTeacherApplicationsForReview({ status: 'ALL' })` | Gọi đúng `?limit=0`, `PATCH { all: true }`, và truyền tường minh `?status=ALL` | Đã có |
| `TC-BF01-41` | `SEC / XSS` | Security | Kiểm hàm `notificationPath(link_path)` với `"/learner/classes"`, `"https://evil.com"`, `"//evil.com"`, `"javascript:alert(1)"` | Chỉ chấp nhận đường dẫn nội bộ bắt đầu bằng `/<chữ-hoặc-số>`; mọi URL ngoài / `javascript:` / `//` đều trả `null` | Đã có |
| `TC-BF01-42` | `ARCH-08` | Architecture | Chạy `npm run lint`, `npm run check:architecture`, `npm run build` | 0 lỗi; không màn hình `.jsx` nào gọi `fetch`/`httpClient` trực tiếp ngoài `features/*/api/` | Đã có |

---

### Lớp 5 — Nghiệm thu End-to-End qua Proxy thật (`TC-BF01-43` .. `45`)

| Mã TC | Nguồn | Loại | Kịch bản liên hoàn | Kết quả mong đợi |
|---|---|---|---|---|
| `TC-BF01-43` | `FR-101..109` | E2E | Guest đăng ký → đăng nhập nhận cookie → lưu Onboarding `N5` → tải ảnh PNG thật → xuất JSON `view=FULL` → xóa mềm → đăng nhập lại gặp `409` → khôi phục `cancel_deletion: true` → đăng xuất | Mọi bước trả đúng HTTP status (`201 → 200 → 200 → 200 → 200 → 200 → 409 → 200 → 204`), dữ liệu khớp trong PostgreSQL |
| `TC-BF01-44` | `FR-110..111` | E2E | Admin đăng nhập → tạo `CONTENT_MANAGER` → nhân sự mới đăng nhập bị ép đổi MK lần đầu → đổi MK xong dùng được → Admin khóa rồi kích hoạt lại → kiểm `audit_log` có đủ 3 dòng (`CREATE_ACCOUNT`, `DEACTIVATE`, `REACTIVATE`) | Luồng chuyển trạng thái và nhật ký bất biến khớp 100% |
| `TC-BF01-45` | `FR-702, FR-808, FR-809` | E2E | Learner nộp đơn GV → Admin xem Dashboard thấy `pending_teacher_applications` tăng → Admin duyệt đơn → Learner mở chuông thông báo thấy `APPLICATION_APPROVED`, đánh dấu đã đọc (`unread_count = 0`) và có quyền `TEACHER` | Ba bảng `teacher_application`, `audit_log`, `notification` và view `v_teacher` đồng bộ nguyên tử |

---

## 4. Điều kiện hoàn tất (Definition of Done cho phần Test BF-01)

- [x] Tất cả **48 ca tự động (`TC-BF01-01` .. `42`, `46` .. `51`)** chạy xanh 100% qua 2 lệnh:
  1. `dotnet test backend/Komorebi.sln` (riêng cụm `Accounts`: **31/31 pass**, 0 bản ghi rác còn lại trong DB sau khi chạy).
  2. `cd frontend && npm run lint && npm run check:architecture && npm test && npm run build` (**186/186 pass**, gồm **8/8 ca BF-01** trong `frontend/tests/account-bf01.test.js`).
- [x] Vá đồng thời 1 dòng SQL `BR-08(c)` trong `PostgresAccountStore.LoginWithGoogleAsync` và kiểm tra lớp `ACTIVE` của Teacher (`BR-10`) trong `PostgresAccountStore.SoftDeleteAsync` để `TC-BF01-23` và `TC-BF01-48` PASS thực chất.
- [x] In báo cáo **Self-check theo Hiến pháp 1.0.0** đạt `PASS` toàn bộ Lớp 1, Lớp 2, Lớp 3.
