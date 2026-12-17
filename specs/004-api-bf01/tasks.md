# Tasks: Backend BF-01 (20 API · 60 Transactions)

**Spec:** `specs/004-api-bf01/spec.md` · **OpenAPI:** `specs/004-api-bf01/openapi.yaml` · **Plan:** `specs/004-api-bf01/plan.md` · **Mở rộng UI:** `specs/020-bf01-flow-extension/tasks.md`

---

## Nhóm 0 — Chuẩn bị môi trường & nền tảng chung

- [x] **T001 — Chuẩn bị DB PostgreSQL 16 local & .NET 8 SDK** *(≤ 1h)*
  - Cài .NET 8 SDK, tạo DB `komorebi` trên PostgreSQL 16 local, chạy `V001__init.sql` + `V002__seed_kana.sql`, kiểm tra `dotnet build` và `dotnet test` trên `backend/Komorebi.sln` xanh.
- [x] **T002 — Thêm `AdminPolicy`, `Login` rate limit và 2 writer dùng chung (`IAuditLogWriter`, `INotificationWriter`)** *(≤ 2h)*
  - Sửa `AccountSession.cs` (thêm `AdminPolicy`, cập nhật `Stamp` hỗ trợ tài khoản Google), thêm policy `"Login"` trong `Program.cs`, cài `PostgresAuditLogWriter` (`T49`) và `PostgresNotificationWriter` (`T56`).
  - *Xong khi:* `ProjectDependenciesTests` xanh, `AdminPolicy` chặn non-Admin trả `403 FORBIDDEN`.

---

## Nhóm 1 — Xác thực, Hồ sơ, Avatar, Xóa 30 ngày & Thông báo (`AccountController`, `PasswordResetController`)

- [x] **T003 — Đồng bộ route Auth & thêm Google OAuth, OTP xác minh + cooldown 60s & Hủy xóa 30 ngày (`T01`–`T14`, `T27`)** *(≤ 4h)*
  - Cập nhật `AccountController` & `PasswordResetController` theo `openapi.yaml` (`POST/PATCH /accounts`, `POST/DELETE /auth/session`, `POST/PATCH /auth/password-reset` kèm cooldown 60 giây).
  - Cài `GoogleTokenVerifier` + `PostgresAccountStore` cho `T05`–`T07` (tạo mới, đăng nhập, liên kết `BR-08`, chặn CM/Admin `403`, chặn khóa 15p) và `409 ACCOUNT_PENDING_DELETION` + `cancel_deletion: true` (`T27`).
  - *Xong khi:* Test pass đủ nhánh khóa 15p, cooldown OTP 60s, Google tạo/liên kết/chặn nhân sự, và hủy xóa trong 30 ngày.
- [x] **T004 — Nâng cấp `GET/PATCH/DELETE /account/me` + `POST /account/me/avatar` (`T15`–`T28`)** *(≤ 4h)*
  - Hỗ trợ `GET /account/me?view=FULL` (`RepeatableRead` + `READ ONLY` xuất JSON 5 bảng — `T28`).
  - Hỗ trợ `PATCH /account/me` cập nhật từng phần (`full_name`, 7 cài đặt, đổi/tạo MK cho acc Google `T17`, xóa ảnh `avatar_key: null` `T23`).
  - Hỗ trợ `DELETE /account/me` (`PENDING_DELETION` — `T26`), `AvatarFileValidator` + `LocalAvatarStorage` + `POST /account/me/avatar` (`T22`).
  - *Xong khi:* `AvatarFileValidatorTests` xanh (chặn file giả đuôi & > 2 MB); export JSON cô lập đúng user.
- [x] **T005 — Nâng cấp `GET/PATCH /notifications` (`T51`–`T55`)** *(≤ 2h)*
  - `GET /notifications` hỗ trợ `unread_only`, `event_type` (11 mã), `limit` (kể cả `limit=0`) và trả `{ items, unread_count }`.
  - `PATCH /notifications` hỗ trợ đọc 1 mục (`notification_id`) hoặc đọc tất cả (`all: true`) idempotent.
  - *Xong khi:* Đọc lặp không lỗi, không đọc chéo thông báo của tài khoản khác.

---

## Nhóm 2 — Quản trị Admin & Đơn giáo viên (`AdminController`, `TeacherApplicationsController`)

- [x] **T006 — Cài `AdminController` & `PostgresAdminStore`: Dashboard (`FR-808`) và Quản lý tài khoản (`FR-110`) (`T30`–`T39`, `T57`–`T60`)** *(≤ 4h)*
  - `GET /admin/dashboard?days=7|30`: 5 nhóm chỉ số + DAU theo `vn_date()`.
  - `GET /admin/accounts`: tìm `f_unaccent`, lọc `account_type`, `status`, `locked_only`, phân trang (`page_size <= 50`).
  - `POST /admin/accounts`: tạo CM/Admin (`must_change_password=true`) + `audit_log` (`CREATE_ACCOUNT`) trong 1 transaction.
  - `POST /admin/accounts/import`: hỗ trợ `?dry_run=true` xem trước, bỏ qua email đã tồn tại và tạo hàng loạt `CONTENT_MANAGER` bằng 3 câu SQL `unnest` trong 1 transaction.
  - `PATCH /admin/accounts/{id}`: `INACTIVE` (khóa `FOR UPDATE` kiểm `BR-09` Admin cuối + `DEACTIVATE`), `ACTIVE` (`REACTIVATE`), `unlock: true` (`UNLOCK`).
  - *Xong khi:* `AdminFlowTests` xanh nhánh `409 LAST_ACTIVE_ADMIN` và xác nhận `audit_log` rollback khi lỗi.
- [x] **T007 — Cài `GET /admin/audit-logs` (`T34`, `T46`–`T48`) và nâng cấp `TeacherApplicationsController` (`T40`–`T45`)** *(≤ 3h)*
  - `GET /admin/audit-logs`: lọc `actor`, `action` (12 mã), `target_user_id`, `from`–`to` theo `vn_date()`, phân trang, resolve `target_label` từ 6 cột `target_*_id`.
  - `TeacherApplicationsController`: nâng cấp `GET /admin/teacher-applications` hỗ trợ lọc 5 trạng thái + `q` + `pending_count` + trả đủ trường đơn; đồng bộ `PATCH /admin/teacher-applications/{id}`.
  - *Xong khi:* Lọc đủ 5 trạng thái đơn GV, duyệt/từ chối ghi nguyên tử 3 bảng.

---

## Nhóm 3 — Background Jobs & Kiểm thử tổng kết

- [x] **T008 — Cài 2 Background Job (`T29` 30 ngày, `T50` 180 ngày) & kiểm thử toàn luồng** *(≤ 3h)*
  - `AccountPurgeJob`: xóa trắng 8 cột cá nhân & set `status='DELETED'` cho `PENDING_DELETION` > 30 ngày (thỏa `ck_user_account_personal`).
  - `AuditLogPurgeJob`: xóa `audit_log` > 180 ngày bằng `ConnectionStrings:KomorebiAdmin`.
  - Chạy toàn bộ `dotnet test` (**31/31 Accounts pass**), đối chiếu với `specs/004-api-bf01/openapi.yaml` và chạy thử end-to-end với `frontend` trên `http://localhost:5173`. *(Phần mở rộng luồng UI 13 màn xem `specs/020-bf01-flow-extension/tasks.md`.)*
