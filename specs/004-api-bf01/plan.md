# Backend Plan: BF-01 Tài khoản, Thông báo và Quản trị

**Ngày:** 17/12/2026 · **Ngăn xếp:** ASP.NET Core (.NET 8) + PostgreSQL 16 (`Npgsql`, không sửa `V001__init.sql`)
**Đầu vào:** `specs/004-api-bf01/spec.md` (60 transactions) · `specs/004-api-bf01/openapi.yaml` (20 HTTP operations) · `specs/002-backend-skeleton/spec.md` · `specs/020-bf01-flow-extension/spec.md`

---

## 1. Cấu trúc file C# theo 4 tầng (`Domain ← Application ← Infrastructure ← Api`)

```text
backend/
├── src/
│   ├── Komorebi.Domain/
│   │   └── Accounts/
│   │       └── AvatarFileValidator.cs        [MỚI] Kiểm magic bytes JPG/PNG & giới hạn ≤ 2 MB (NFR-08)
│   │
│   ├── Komorebi.Application/
│   │   └── Accounts/
│   │       ├── IAccountStore.cs              [SỬA] Thêm Google login/link, soft delete/restore, avatar, export JSON, filter/read-all notifications
│   │       ├── IAdminStore.cs                [MỚI] Dashboard (FR-808), list/create/patch accounts (FR-110), list audit_log (FR-111)
│   │       ├── IAuditLogWriter.cs            [MỚI] Hàm ghi audit_log dùng chung (T49) tham gia chung transaction
│   │       ├── INotificationWriter.cs        [MỚI] Hàm ghi notification dùng chung 11 event_type (T56)
│   │       ├── IAvatarStorage.cs             [MỚI] Lưu/xóa file ảnh đại diện theo avatar_key
│   │       └── IGoogleTokenVerifier.cs       [MỚI] Xác thực Google ID Token trả về (sub, email, full_name)
│   │
│   ├── Komorebi.Infrastructure/
│   │   └── Accounts/
│   │       ├── PostgresAccountStore.cs       [SỬA] Bổ sung T05–T07, T17, T22–T23, T26–T28, T51, T53, T55
│   │       ├── PostgresAdminStore.cs         [MỚI] T30–T39 (FOR UPDATE kiểm BR-09), T46–T48, T57–T60 (vn_date)
│   │       ├── PostgresAuditLogWriter.cs     [MỚI] INSERT audit_log dùng chung (T49)
│   │       ├── PostgresNotificationWriter.cs [MỚI] INSERT notification dùng chung (T56)
│   │       ├── LocalAvatarStorage.cs         [MỚI] Lưu ảnh cục bộ theo cấu hình Storage:AvatarRoot (đổi sang S3/Blob khi deploy)
│   │       ├── GoogleTokenVerifier.cs        [MỚI] Xác thực JWT Google bằng Google.Apis.Auth (hoặc JWKS chuẩn)
│   │       ├── AccountPurgeJob.cs            [MỚI] BackgroundService chạy hằng ngày xóa hẳn TK PENDING_DELETION > 30 ngày (T29)
│   │       └── AuditLogPurgeJob.cs           [MỚI] BackgroundService dọn audit_log > 180 ngày bằng connection quản trị (T50)
│   │
│   └── Komorebi.Api/
│       ├── Program.cs                        [SỬA] Thêm rate-limit policy "Login" (30 req/phút/IP), đăng ký Admin/Avatar/Jobs
│       ├── Accounts/
│       │   ├── AccountSession.cs             [SỬA] Thêm AdminPolicy; sửa Stamp dùng PasswordHash ?? GoogleSub ?? ""
│       │   ├── AccountController.cs          [SỬA] Đồng bộ 10 operations chuẩn openapi.yaml (accounts POST/PATCH, session, account/me kèm has_google/last_login_at/created_at, avatar, notifications)
│       │   ├── PasswordResetController.cs    [SỬA] Đồng bộ POST + PATCH /api/v1/auth/password-reset (kèm cooldown 60 giây)
│       │   └── AdminController.cs            [MỚI] 6 operations Admin (dashboard, accounts GET/POST/PATCH, accounts/import ?dry_run, audit-logs GET)
│       └── Classes/
│           └── TeacherApplicationsController.cs [SỬA] Đồng bộ GET (lọc 5 status + q + pending_count) & PATCH /{id}
│
└── tests/
    └── Komorebi.Tests/
        └── Accounts/
            ├── AccountSessionTests.cs        [SỬA] Unit test AdminPolicy, 403 FORBIDDEN, CredentialStamp Google
            ├── AvatarFileValidatorTests.cs   [MỚI] Unit test kiểm magic bytes JPG/PNG & file > 2 MB
            ├── AccountFlowTests.cs           [MỚI] Integration test PostgreSQL: khóa 15p (BR-04), xóa/hủy 30 ngày (BR-10), Google (BR-08), export JSON
            ├── AdminFlowTests.cs             [MỚI] Integration test PostgreSQL: BR-09 (Admin cuối), audit_log 2 bảng, CSV bulk import unnest, OTP cooldown 60s, duyệt đơn 3 bảng, DAU vn_date
            └── Bf01HttpSecurityTests.cs      [MỚI] HTTP pipeline test: CSRF, 401/403, Mass Assignment, Rate Limit, Avatar, email OTP, PublicAccount metadata
```

---

## 2. Ánh xạ 20 HTTP Operations → Controller

| Controller | Operations (`specs/004-api-bf01/openapi.yaml`) | Auth Policy |
|---|---|---|
| `AccountController` | `POST/PATCH /accounts` · `POST/DELETE /auth/session` · `GET/PATCH/DELETE /account/me` · `POST /account/me/avatar` · `GET/PATCH /notifications` | Public (register/verify/session) · `[Authorize]` / `ActivePolicy` |
| `PasswordResetController` | `POST/PATCH /auth/password-reset` | Public + `[EnableRateLimiting("PasswordReset")]` + cooldown 60s |
| `AdminController` | `GET /admin/dashboard` · `GET/POST /admin/accounts` · `POST /admin/accounts/import` · `PATCH /admin/accounts/{id}` · `GET /admin/audit-logs` | `AccountSession.AdminPolicy` |
| `TeacherApplicationsController` | `GET /admin/teacher-applications` · `PATCH /admin/teacher-applications/{id}` | `AccountSession.AdminPolicy` |

---

## 3. Ràng buộc kỹ thuật & ACID cốt lõi trên PostgreSQL 16

- **Khóa dòng chống race condition:**
  - `T02`–`T04` (đăng nhập & khóa 15p): `SELECT ... FROM user_account WHERE lower(email) = lower(@email) FOR UPDATE`.
  - `T37` (vô hiệu hóa Admin — `BR-09`): trong transaction chạy `SELECT user_id FROM user_account WHERE account_type = 'ADMIN' AND status = 'ACTIVE' FOR UPDATE`, từ chối `409 LAST_ACTIVE_ADMIN` nếu chỉ còn 1 Admin `ACTIVE` hoặc `targetId == actorId`.
- **Giao dịch đọc nhất quán (`T28` Export JSON):** `BeginTransactionAsync(IsolationLevel.RepeatableRead)` + `SET TRANSACTION READ ONLY` đọc 5 bảng theo đúng `user_id` của phiên.
- **Giao dịch nhiều bảng (`T35`–`T39`, `T43`–`T44`):** Dùng cùng `NpgsqlConnection` + `NpgsqlTransaction` truyền vào `IAuditLogWriter` và `INotificationWriter`; lỗi ở bất kỳ bảng nào tự `ROLLBACK`. Nhập hàng loạt CSV (`BulkCreateContentManagersAsync`) chạy cố định **3 câu SQL (`unnest`)** trong 1 transaction và tự bỏ qua email đã tồn tại.
- **Chống spam OTP 60 giây:** `IssueCodeAsync` và `IssueEmailVerificationOtpAsync` kiểm tra `reset_otp_expires_at IS NULL OR reset_otp_expires_at <= now() + interval '9 minutes'` (TTL 10p), vẫn trả `202 Accepted` chung theo `BR-05`.
- **Khớp cứng `CHECK` constraint của `V001__init.sql`:**
  - `T29` (xóa hẳn sau 30 ngày): cập nhật đồng thời `status='DELETED'`, `deleted_at=now()`, `deletion_requested_at=NULL`, `email=NULL`, `full_name=NULL`, `password_hash=NULL`, `google_sub=NULL`, `avatar_key=NULL`, `reset_otp_hash=NULL`, `reset_otp_expires_at=NULL`.
  - `T50` (dọn `audit_log` > 180 ngày): đọc connection string riêng `ConnectionStrings:KomorebiAdmin` (vì `roles.sql` thu hồi quyền `DELETE` trên `audit_log` của `jlpt_app`); nếu không cấu hình thì bỏ qua an toàn và log cảnh báo.
- **Chống lỗ hổng OWASP:**
  - `API1` BOLA: mọi query cá nhân lọc cứng `WHERE user_id = @sessionUserId` / `WHERE recipient_id = @sessionUserId`.
  - `API3` Mass Assignment: DTO controller chỉ nhận đúng trường trong `openapi.yaml`; kiểm tra `canStudy` không cho sửa `account_type`/`status`.
  - `API4` Resource Consumption: ép `page_size = Math.Clamp(pageSize, 1, 50)`, `[RequestSizeLimit(2_200_000)]` trên endpoint upload avatar, rate limit `"Login"` 30 req/phút/IP.

---

## 4. Cấu hình & Môi trường local

- Cài **.NET 8 SDK** (máy đã có sẵn **PostgreSQL 16** chạy tại `C:\Program Files\PostgreSQL\16`).
- Tạo DB local `komorebi` và chạy:
  1. `db/migration/V001__init.sql`
  2. `db/migration/V002__seed_kana.sql`
- Cấu hình qua `dotnet user-secrets` (không commit vào `appsettings.json` theo `SEC-01`):
  - `ConnectionStrings:Komorebi`
  - `ConnectionStrings:KomorebiAdmin` *(chỉ cần khi chạy job `T50`)*
  - `GoogleAuth:ClientId` *(cho `FR-103`)*
  - `Storage:AvatarRoot` *(mặc định thư mục cục bộ ngoài repo)*
