# Hợp đồng REST API BF-01 — Tối giản theo Google AIP

**File OpenAPI duy nhất:** `specs/004-api-bf01/openapi.yaml`
**Quy mô:** **13 URL paths · 20 HTTP operations** thuần `GET` / `POST` / `PATCH` / `DELETE` (kèm alias tương thích cũ khi cần), phủ đủ **60 DB transactions (`T01`–`T60`)**, xác minh email OTP (cooldown 60s) và nhập Biên tập viên `.csv` có `?dry_run=true`.

---

## 1. Cách sách Google AIP nén từ 30+ API → 20 API

| Chương Google AIP | Quy tắc trong sách | Áp vào BF-01 | Số API giảm |
|---|---|---|---|
| **AIP-121** *Resource-oriented* | Gom quanh tài nguyên (danh từ), ưu tiên 5 method chuẩn thay vì đẻ verb RPC | Toàn bộ BF-01 gom về đúng **9 nhóm tài nguyên**: `accounts`, `auth/session`, `auth/password-reset`, `account/me`, `notifications`, `admin/dashboard`, `admin/accounts` (+ `/import`), `admin/teacher-applications`, `admin/audit-logs` | Nền tảng |
| **AIP-121 / 164** *Session & Undelete* | Tạo phiên = `POST /auth/session` (nhận email/pw hoặc Google + `cancel_deletion`), đóng phiên = `DELETE /auth/session` | Gộp `/login`, `/google`, `/logout`, `/restore` thành **1 path `/auth/session`** (`POST`, `DELETE`) | **−2 API** |
| **AIP-134** *Partial Update (`PATCH`)* | `PATCH` cập nhật bất kỳ tập con trường nào của tài nguyên | Gộp xác minh OTP / gửi lại OTP (cooldown 60s) vào **`PATCH /accounts`**; gộp sửa tên, 7 cài đặt, đổi/tạo MK, và xóa avatar vào **`PATCH /account/me`**; gộp khóa/mở/kích hoạt Admin vào **`PATCH /admin/accounts/{id}`**; gộp duyệt/từ chối đơn vào **`PATCH /admin/teacher-applications/{id}`** | **−5 API** |
| **AIP-157** *View Enumeration* | Dùng `?view=BASIC\|FULL` trên `GET` thay vì tạo endpoint `/export` riêng | `GET /account/me?view=FULL` chạy snapshot xuất trọn gói JSON 5 bảng | **−1 API** |
| **AIP-158** *Collection Metadata* | Trả kèm metadata tổng hợp ngay trên `List` | `GET /notifications` trả kèm `unread_count` (`?limit=0` cho badge); `GET /admin/teacher-applications` trả kèm `pending_count` & đủ trường chi tiết | **−3 API** |
| **AIP-160 & Custom Dry-run** | Mở rộng lọc/xem trước qua query param thay vì mở thêm controller riêng | `target_user_id` trên `GET /admin/audit-logs`; `?dry_run=true` dùng chung endpoint `POST /admin/accounts/import` cho bảng Staging CRUD | **−3 API** |

**Vì sao 20 là ngưỡng tối giản gọn nhất hiện tại:** 20 operations này khớp ranh giới phân quyền (`Guest` vs `Logged-in` vs `Admin`), ranh giới định dạng (`application/json` vs `multipart/form-data` upload avatar/CSV), và ranh giới HTTP method chuẩn.

---

## 2. Bản đồ 20 HTTP Operations ↔ 60 DB Transactions (`T01`–`T60`)

| # | Method & Path | HTTP OK | Idempotent | Transactions (`spec.md`) |
|---|---|---|---|---|
| 1 | `POST /api/v1/accounts` | `201` | Không | `T01` (+ gửi OTP xác minh khi bật `RequireEmailVerification`) |
| 2 | `PATCH /api/v1/accounts` | `200` / `202` | Không | Xác minh email OTP (`email_verified = true`) / gửi lại OTP (cooldown 60s) |
| 3 | `POST /api/v1/auth/session` | `200` | Không | `T02`, `T03`, `T04`, `T05`, `T06`, `T07`, `T27` |
| 4 | `DELETE /api/v1/auth/session` | `204` | Có | `T10` |
| 5 | `POST /api/v1/auth/password-reset` | `202` | Không | `T11`, `T12` (cooldown 60s, không lộ email theo `BR-05`) |
| 6 | `PATCH /api/v1/auth/password-reset` | `204` | Không | `T13`, `T14` |
| 7 | `GET /api/v1/account/me` *(?view=BASIC\|FULL)* | `200` | Có | `T08`, `T09`, `T18`, `T20`, `T24`, `T28` |
| 8 | `PATCH /api/v1/account/me` | `200` | Có *(trừ đổi MK)* | `T15`, `T16`, `T17`, `T19`, `T21`, `T23`, `T25` |
| 9 | `DELETE /api/v1/account/me` | `200` | Có | `T26` |
| 10 | `POST /api/v1/account/me/avatar` | `200` | Không | `T22` |
| 11 | `GET /api/v1/notifications` | `200` | Có | `T51`, `T52`, `T53` |
| 12 | `PATCH /api/v1/notifications` | `200` | Có | `T54`, `T55` |
| 13 | `GET /api/v1/admin/dashboard` | `200` | Có | `T57`, `T58`, `T59`, `T60` |
| 14 | `GET /api/v1/admin/accounts` | `200` | Có | `T30`, `T31`, `T32`, `T33` |
| 15 | `POST /api/v1/admin/accounts` | `201` | Không | `T35`, `T36` |
| 16 | `POST /api/v1/admin/accounts/import` *(?dry_run=true\|false)* | `200` / `201` | Không | Nhập hàng loạt `CONTENT_MANAGER` (`unnest`, bỏ qua email trùng, ghi `audit_log`) |
| 17 | `PATCH /api/v1/admin/accounts/{id}` | `200` | Có | `T37`, `T38`, `T39` |
| 18 | `GET /api/v1/admin/teacher-applications` | `200` | Có | `T40`, `T41`, `T42`, `T45` |
| 19 | `PATCH /api/v1/admin/teacher-applications/{id}` | `200` | Không | `T43`, `T44` |
| 20 | `GET /api/v1/admin/audit-logs` | `200` | Có | `T34`, `T46`, `T47`, `T48` |

**4 Transactions nội bộ / Background Job (không mở HTTP endpoint):** `T29` (Job xóa hẳn 30 ngày), `T49` (`IAuditLogWriter`), `T50` (Job dọn `audit_log` 180 ngày), `T56` (`INotificationWriter`).
