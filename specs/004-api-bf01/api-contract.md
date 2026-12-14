# Hợp đồng REST API BF-01 — Tối giản kịch trần theo Google AIP

**File OpenAPI duy nhất:** `specs/004-api-bf01/openapi.yaml`
**Quy mô:** **12 URL paths · 18 HTTP operations** thuần `GET` / `POST` / `PATCH` / `DELETE` (**0 custom verb**), phủ đủ **60 DB transactions (`T01`–`T60`)**.

---

## 1. Cách sách Google AIP nén từ 30 API → 18 API

| Chương Google AIP | Quy tắc trong sách | Áp vào BF-01 | Số API giảm |
|---|---|---|---|
| **AIP-121** *Resource-oriented* | Gom quanh tài nguyên (danh từ), ưu tiên 5 method chuẩn thay vì đẻ verb RPC | Toàn bộ BF-01 gom về đúng **8 tài nguyên**: `accounts`, `session`, `password-reset`, `account/me`, `notifications`, `admin/dashboard`, `admin/accounts`, `admin/teacher-applications`, `admin/audit-logs` | Nền tảng |
| **AIP-121 / 164** *Session & Undelete* | Tạo phiên = `POST /auth/session` (nhận email/pw hoặc Google + `cancel_deletion`), đóng phiên = `DELETE /auth/session` | Gộp `/login`, `/google`, `/logout`, `/restore` thành **1 path `/auth/session`** (`POST`, `DELETE`) | **−2 API** |
| **AIP-134** *Partial Update (`PATCH`)* | `PATCH` cập nhật bất kỳ tập con trường nào của tài nguyên | Gộp sửa tên, 7 cài đặt, đổi/tạo mật khẩu, và xóa avatar (`avatar_key: null`) vào **1 `PATCH /account/me`**; gộp khóa/mở/kích hoạt Admin vào **1 `PATCH /admin/accounts/{id}`**; gộp duyệt/từ chối đơn vào **`PATCH /admin/teacher-applications/{id}`** | **−4 API** |
| **AIP-157** *View Enumeration* | Dùng `?view=BASIC\|FULL` trên `GET` thay vì tạo endpoint `/export` riêng | `GET /account/me?view=FULL` chạy snapshot xuất trọn gói JSON 5 bảng | **−1 API** |
| **AIP-158** *Collection Metadata* | Trả kèm metadata tổng hợp ngay trên `List` | `GET /notifications` trả kèm `unread_count` (`?limit=0` cho badge); `GET /admin/teacher-applications` trả kèm `pending_count` & đủ trường chi tiết | **−3 API** |
| **AIP-160** *Filtering* | Mở rộng bộ lọc trên collection có sẵn thay vì mở sub-endpoint | Thêm `target_user_id` vào `GET /admin/audit-logs` + trả đủ cột trong `GET /admin/accounts` & `GET /admin/audit-logs` (bỏ `GET /admin/accounts/{id}` & `GET /admin/audit-logs/{id}`) | **−2 API** |

**Vì sao 18 là ngưỡng tối giản kịch trần (không cắt thêm được nữa):** 18 operations này tương ứng đúng ranh giới phân quyền (`Guest` vs `Logged-in` vs `Admin`), ranh giới định dạng (`application/json` vs `multipart/form-data` cho file ảnh), và ranh giới HTTP method chuẩn. Ép nhỏ hơn 18 sẽ biến REST thành 1 hàm "God RPC" nhồi `if/else`, trái hẳn `AIP-121`.

---

## 2. Bản đồ 18 HTTP Operations ↔ 60 DB Transactions (`T01`–`T60`)

| # | Method & Path | HTTP OK | Idempotent | Transactions (`spec.md`) |
|---|---|---|---|---|
| 1 | `POST /api/v1/accounts` | `201` | Không | `T01` |
| 2 | `POST /api/v1/auth/session` | `200` | Không | `T02`, `T03`, `T04`, `T05`, `T06`, `T07`, `T27` |
| 3 | `DELETE /api/v1/auth/session` | `204` | Có | `T10` |
| 4 | `POST /api/v1/auth/password-reset` | `202` | Không | `T11`, `T12` |
| 5 | `PATCH /api/v1/auth/password-reset` | `204` | Không | `T13`, `T14` |
| 6 | `GET /api/v1/account/me` *(?view=BASIC\|FULL)* | `200` | Có | `T08`, `T09`, `T18`, `T20`, `T24`, `T28` |
| 7 | `PATCH /api/v1/account/me` | `200` | Có *(trừ đổi MK)* | `T15`, `T16`, `T17`, `T19`, `T21`, `T23`, `T25` |
| 8 | `DELETE /api/v1/account/me` | `200` | Có | `T26` |
| 9 | `POST /api/v1/account/me/avatar` | `200` | Không | `T22` |
| 10 | `GET /api/v1/notifications` | `200` | Có | `T51`, `T52`, `T53` |
| 11 | `PATCH /api/v1/notifications` | `200` | Có | `T54`, `T55` |
| 12 | `GET /api/v1/admin/dashboard` | `200` | Có | `T57`, `T58`, `T59`, `T60` |
| 13 | `GET /api/v1/admin/accounts` | `200` | Có | `T30`, `T31`, `T32`, `T33` |
| 14 | `POST /api/v1/admin/accounts` | `201` | Không | `T35`, `T36` |
| 15 | `PATCH /api/v1/admin/accounts/{id}` | `200` | Có | `T37`, `T38`, `T39` |
| 16 | `GET /api/v1/admin/teacher-applications` | `200` | Có | `T40`, `T41`, `T42`, `T45` |
| 17 | `PATCH /api/v1/admin/teacher-applications/{id}` | `200` | Không | `T43`, `T44` |
| 18 | `GET /api/v1/admin/audit-logs` | `200` | Có | `T34`, `T46`, `T47`, `T48` |

**4 Transactions nội bộ / Background Job (không mở HTTP endpoint):** `T29` (Job xóa hẳn 30 ngày), `T49` (`IAuditLogWriter`), `T50` (Job dọn `audit_log` 180 ngày), `T56` (`INotificationWriter`).
