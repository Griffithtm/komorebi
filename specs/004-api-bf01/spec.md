# Spec: BF-01 Tài khoản, Phân quyền, Thông báo và Quản trị — CORE

**Phiên bản:** 0.3.0 · **Trạng thái:** Implemented · **Ngày:** 17/12/2026
**Người viết:** Thành viên 1 (BF-01) · **Người duyệt:** Chủ luồng BF-01 · **Luồng:** BF-01
**Nguồn:** `docs/requirements/requirement-v1.3.md` mục 5 (BF-01), mục 6.1, mục 7–9; `FR-101`–`FR-111`, `FR-702` (duyệt/từ chối), `FR-808`, `FR-809`; `BR-01`–`BR-10`, `BR-28`, `BR-34`; `NFR-01`, `NFR-02`, `NFR-08`; `db/migration/V001__init.sql`. · **Mở rộng luồng UI:** `specs/020-bf01-flow-extension/spec.md`.

---

## 1. Bối cảnh và mục tiêu

BF-01 là tầng dùng chung cung cấp xác thực, phiên đăng nhập, phân quyền theo vai trò, hồ sơ và cài đặt học, thông báo trong ứng dụng, nhật ký thao tác và cụm quản trị Admin cho toàn bộ 5 luồng của Komorebi.

Spec này chốt **hành vi nghiệp vụ lõi**, **máy trạng thái**, **bảng mã lỗi** và **60 DB transactions (theo chuẩn ACID trong Ullman)** cho toàn bộ BF-01 trên đúng schema 25 bảng hiện có (**không sửa CSDL**), đồng bộ với hợp đồng OpenAPI (`specs/004-api-bf01/openapi.yaml`, `docs/api/bf01-account.openapi.yaml`, `docs/api/bf01-password-reset.openapi.yaml`, `docs/api/bf05-teacher-applications.openapi.yaml`) và spec mở rộng luồng khép kín (`specs/020-bf01-flow-extension/spec.md`).

---

## 2. Actor

| Actor | Làm gì với phần này |
|---|---|
| **Guest** | Đăng ký Learner (email/mật khẩu hoặc Google), đăng nhập (email/mật khẩu hoặc Google), đặt lại mật khẩu bằng OTP qua email. |
| **Learner** | Hoàn tất onboarding lần đầu, quản lý hồ sơ/ảnh đại diện/cài đặt học, đổi mật khẩu (hoặc đặt mật khẩu lần đầu cho tài khoản Google), xem và đánh dấu thông báo, xuất dữ liệu học JSON, yêu cầu xóa và hủy xóa tài khoản trong 30 ngày, đăng xuất. |
| **Teacher** | Toàn bộ quyền của Learner (`BR-02`) + chuyển chế độ làm việc Teacher ↔ Learner dựa trên trạng thái đơn `APPROVED` trong `v_teacher`. |
| **Content Manager** | Đăng nhập mật khẩu (không dùng Google theo `BR-08`), bắt buộc đổi mật khẩu ở lần đăng nhập đầu (`BR-02`), quản lý hồ sơ, đổi mật khẩu, xem và đánh dấu thông báo, đăng xuất. |
| **Admin** | Toàn bộ quyền tài khoản cá nhân (chỉ mật khẩu, bắt buộc đổi lần đầu) + Dashboard Admin (`FR-808`), quản lý tài khoản (`FR-110`), xem và duyệt/từ chối đơn giáo viên (`FR-702`), xem và lọc nhật ký thao tác (`FR-111`). |
| **Hệ thống (Background Jobs & Internal Services)** | Ghi `notification` và `audit_log` cho các luồng BF-01..BF-05; chạy job xóa hẳn tài khoản `PENDING_DELETION` quá 30 ngày (`BR-10`); chạy job dọn `audit_log` quá 180 ngày (`NFR-08`). |

---

## 3. Yêu cầu chức năng (EARS)

### 3.1. Đăng ký, Đăng nhập, Phiên & Google OAuth (`FR-101`–`FR-104`)

| Mã | Yêu cầu | Nguồn |
|---|---|---|
| R-01 | WHEN Guest gửi họ tên, email hợp lệ và mật khẩu đúng chuẩn (≥ 8 ký tự, có chữ và số, ≤ 72 byte UTF-8) THE system SHALL tạo `user_account` với `account_type = 'LEARNER'`, `status = 'ACTIVE'`, `email_verified = FALSE`, băm mật khẩu bằng bcrypt (`$2a$`/`$2b$`/`$2y$`). | FR-101, BR-01, BR-06 |
| R-02 | IF email đã tồn tại (không phân biệt hoa thường) THEN THE system SHALL từ chối đăng ký với `409 EMAIL_ALREADY_REGISTERED`. | FR-101, BR-01, BR-05 |
| R-03 | WHEN người dùng gửi email và mật khẩu để đăng nhập THE system SHALL khóa dòng `user_account` trong transaction, luôn kiểm mật khẩu (dùng dummy hash nếu không thấy email để tránh timing leak), kiểm `status` và `locked_until`. | FR-102, BR-03, BR-04, BR-05 |
| R-04 | IF tài khoản đang bị khóa tạm (`locked_until > now`) OR `status` là `INACTIVE`/`DELETED` THEN THE system SHALL từ chối đăng nhập; thông báo lỗi không tiết lộ email có tồn tại hay không. | FR-102, BR-03, BR-04, BR-05 |
| R-05 | WHEN mật khẩu sai trên tài khoản `ACTIVE` không bị khóa THE system SHALL tăng `failed_login_count` (nếu vừa hết hạn khóa cũ thì đặt lại bằng `1` và xóa `locked_until`); WHEN `failed_login_count` đạt `5` THE system SHALL đặt `locked_until = now + 15 phút`. | FR-102, BR-04 |
| R-06 | WHEN mật khẩu đúng trên tài khoản `ACTIVE` không bị khóa THE system SHALL đặt `failed_login_count = 0`, `locked_until = NULL`, `last_login_at = now`, cấp cookie phiên `HttpOnly` và trả thông tin tài khoản (gồm vai trò, `is_teacher` từ `v_teacher`, `has_password`, `has_google`, `last_login_at`, `created_at`). | FR-102, BR-02 |
| R-07 | WHEN tài khoản `PENDING_DELETION` đăng nhập hợp lệ trong hạn 30 ngày THE system SHALL trả trạng thái chờ xác nhận hủy yêu cầu xóa trước khi vào hệ thống. | FR-108, BR-03 |
| R-08 | WHEN người dùng đăng nhập hoặc đăng ký qua Google OAuth hợp lệ THE system SHALL: (a) nếu `google_sub` chưa có và email chưa có → tạo Learner mới (`email_verified = TRUE`, `password_hash = NULL`); (b) nếu trùng email Learner sẵn có → liên kết `google_sub` và đặt `email_verified = TRUE`; (c) nếu tài khoản đang bị khóa 15 phút (`locked_until > now`) hoặc là `CONTENT_MANAGER`/`ADMIN` → từ chối. | FR-103, BR-04, BR-08 |
| R-09 | WHEN người dùng đã đăng nhập gọi đăng xuất THE system SHALL hủy phiên hiện tại (`204 No Content`). | FR-104 |
| R-10 | WHILE tài khoản có `must_change_password = TRUE` THE system SHALL chỉ cho phép gọi đọc phiên, đổi mật khẩu và đăng xuất; mọi thao tác nghiệp vụ khác trả `403 PASSWORD_CHANGE_REQUIRED`. | FR-106, BR-02 |

### 3.2. Quên mật khẩu & Đổi mật khẩu (`FR-105`, `FR-106`)

| Mã | Yêu cầu | Nguồn |
|---|---|---|
| R-11 | WHEN Guest yêu cầu OTP quên mật khẩu hoặc gửi lại OTP xác minh email THE system SHALL luôn trả `202 Accepted` với thông báo chung (không lộ email có tồn tại hay không); nếu email thuộc tài khoản `ACTIVE` hợp lệ và **đã qua thời gian chờ 60 giây** (`reset_otp_expires_at IS NULL OR reset_otp_expires_at <= now() + interval '9 minutes'`) thì sinh OTP 6 chữ số, lưu `reset_otp_hash` (HMAC-SHA256 kèm pepper), `reset_otp_expires_at = now + 10 phút`, `reset_otp_failed_count = 0` và gửi email SMTP (trong 60 giây đầu sẽ âm thầm bỏ qua gửi SMTP mà vẫn trả `202`). | FR-105, BR-05, BR-07 |
| R-12 | WHEN Guest gửi lại OTP sau thời gian chờ 60 giây THE system SHALL thay thế `reset_otp_hash` cũ bằng mã mới và đặt lại `reset_otp_failed_count = 0`. | FR-105, BR-07 |
| R-13 | WHEN Guest xác thực OTP sai THE system SHALL tăng `reset_otp_failed_count`; IF chạm ngưỡng tối đa (5 lần) OR quá hạn `reset_otp_expires_at` THEN THE system SHALL xóa đồng thời `reset_otp_hash = NULL` và `reset_otp_expires_at = NULL`. | FR-105, BR-07 |
| R-14 | WHEN Guest xác thực OTP đúng kèm mật khẩu mới hợp lệ THE system SHALL cập nhật `password_hash`, `email_verified = TRUE`, xóa `reset_otp_hash` & `reset_otp_expires_at`, đặt `failed_login_count = 0` và `locked_until = NULL` trong cùng 1 transaction. | FR-105, BR-06, BR-07, BR-08 |
| R-15 | WHEN người dùng đổi mật khẩu (hoặc đổi bắt buộc lần đầu) THE system SHALL kiểm mật khẩu hiện tại, cập nhật `password_hash` mới và đặt `must_change_password = FALSE`. | FR-106, BR-02, BR-06 |
| R-16 | WHERE tài khoản đăng ký bằng Google chưa có mật khẩu (`password_hash IS NULL`) WHEN người dùng thiết lập mật khẩu lần đầu THE system SHALL lưu `password_hash` hợp lệ mà không yêu cầu mật khẩu cũ. | FR-103, FR-106, BR-06 |

### 3.3. Onboarding, Hồ sơ, Cài đặt, Xóa tài khoản & Xuất JSON (`FR-107`–`FR-109`)

| Mã | Yêu cầu | Nguồn |
|---|---|---|
| R-17 | WHEN Learner có `current_level IS NULL` lưu onboarding THE system SHALL cập nhật `current_level` (`INTRO`/`N5`/`N4`), `daily_goal` (`1..20`), `show_furigana`. | FR-107, BR-16 |
| R-18 | WHEN người dùng cập nhật hồ sơ và cài đặt học THE system SHALL lưu `full_name` (không rỗng, ≤ 100 ký tự) và 7 cột cài đặt học (`current_level`, `daily_goal`, `show_furigana`, `show_han_viet`, `writing_grid`, `show_stroke_hint`, `sound_enabled`). | FR-107, BR-16 |
| R-19 | WHEN người dùng tải ảnh đại diện THE system SHALL kiểm định dạng JPG/PNG theo magic bytes và dung lượng ≤ 2 MB, lưu file vào object storage và cập nhật `avatar_key`; WHEN người dùng xóa ảnh đại diện THE system SHALL đặt `avatar_key = NULL`. | FR-107, NFR-08 |
| R-20 | WHEN người dùng yêu cầu xóa tài khoản THE system SHALL đặt `status = 'PENDING_DELETION'`, `deletion_requested_at = now` và hủy phiên đăng nhập; WHEN người dùng hủy yêu cầu xóa trong vòng 30 ngày THE system SHALL đặt `status = 'ACTIVE'`, `deletion_requested_at = NULL`. | FR-108, BR-03, BR-10 |
| R-21 | WHEN job định kỳ hằng ngày phát hiện tài khoản `PENDING_DELETION` quá 30 ngày THE system SHALL chuyển `status = 'DELETED'`, `deleted_at = now`, `deletion_requested_at = NULL` và xóa trắng `email`, `full_name`, `password_hash`, `google_sub`, `avatar_key`, `reset_otp_hash`, `reset_otp_expires_at` trong cùng 1 transaction (giữ bản ghi để bảo toàn kết quả lớp học). | FR-108, BR-10, NFR-08 |
| R-22 | WHEN người dùng yêu cầu xuất dữ liệu cá nhân THE system SHALL chạy 1 read-only snapshot transaction đọc `user_account`, `mastery`, `practice_attempt`, `exam_attempt`, `submission` của chính người dùng đó và trả tệp JSON. | FR-109 |

### 3.4. Quản trị tài khoản, Duyệt đơn giáo viên, Nhật ký & Dashboard Admin (`FR-110`, `FR-111`, `FR-702`, `FR-808`)

| Mã | Yêu cầu | Nguồn |
|---|---|---|
| R-23 | WHEN Admin truy vấn danh sách tài khoản THE system SHALL hỗ trợ tìm theo tên/email (`f_unaccent`/không phân biệt hoa thường), lọc theo `account_type`, `status`, cờ `locked_only` (`locked_until > now`), sắp xếp và phân trang; WHEN Admin mở chi tiết 1 tài khoản THE system SHALL trả hồ sơ tài khoản, trạng thái đơn GV mới nhất và lịch sử `audit_log` tác động lên tài khoản đó. | FR-110 |
| R-24 | WHEN Admin nhập danh sách `CONTENT_MANAGER` từ Excel (`.csv`, tối đa 100 dòng, ≤ 1 MB, 3 cột `full_name,email,temporary_password`) qua `POST /api/v1/admin/accounts/import` THE system SHALL hỗ trợ `?dry_run=true` phân loại từng dòng (`VALID` / `SKIPPED` trùng email / `ERROR` sai chuẩn) trước tại màn Staging Grid; khi xác nhận tạo (`dry_run=false`) THE system SHALL tự động bỏ qua email đã tồn tại và chèn toàn bộ dòng mới hợp lệ (`must_change_password = TRUE`, `email_verified = TRUE`, `google_sub = NULL`) VÀ ghi `audit_log` (`CREATE_ACCOUNT`) bằng batch SQL (`unnest`) trong **1 transaction ACID**. *(API đơn lẻ `POST /api/v1/admin/accounts` hỗ trợ tạo `CONTENT_MANAGER` hoặc `ADMIN`.)* | FR-110, BR-01, BR-02, BR-06, BR-08, BR-34 |
| R-25 | WHEN Admin vô hiệu hóa tài khoản THE system SHALL kiểm tra không tự vô hiệu hóa chính mình và không vô hiệu hóa Admin `ACTIVE` cuối cùng (`BR-09`), sau đó cập nhật `status = 'INACTIVE'` VÀ ghi `audit_log` (`DEACTIVATE`, kèm `reason`) trong cùng 1 transaction. | FR-110, BR-09, BR-34 |
| R-26 | WHEN Admin kích hoạt lại tài khoản `INACTIVE` THE system SHALL cập nhật `status = 'ACTIVE'` VÀ ghi `audit_log` (`REACTIVATE`) trong cùng 1 transaction. | FR-110, BR-34 |
| R-27 | WHEN Admin mở khóa tạm tài khoản đang bị khóa 15 phút THE system SHALL đặt `failed_login_count = 0`, `locked_until = NULL` VÀ ghi `audit_log` (`UNLOCK`) trong cùng 1 transaction. | FR-110, BR-04, BR-34 |
| R-28 | WHEN Admin xem danh sách đơn giáo viên THE system SHALL hỗ trợ lọc theo 5 trạng thái (`PENDING`, `APPROVED`, `REJECTED`, `WITHDRAWN`, `SUSPENDED`), tìm theo tên/chuyên môn/khu vực, đếm số đơn `PENDING`, và xem chi tiết 1 đơn kèm lý do từ chối lần trước (nếu có). | FR-702, BR-28 |
| R-29 | WHEN Admin duyệt hoặc từ chối đơn `PENDING` THE system SHALL chạy 1 transaction nguyên tử 3 bảng: cập nhật `teacher_application` (`status`, `decided_by`, `decided_at`, và bắt buộc `decision_reason` khi `REJECTED`), ghi `notification` (`APPLICATION_APPROVED` hoặc `APPLICATION_REJECTED`), VÀ ghi `audit_log` (`APPROVE` hoặc `REJECT`). | FR-702, BR-28, BR-34 |
| R-30 | WHEN Admin xem nhật ký thao tác THE system SHALL trả danh sách `audit_log` chỉ đọc, phân trang theo `created_at DESC`, cho lọc theo `actor_id`, `action` (12 loại), khoảng thời gian (`from`, `to`), và xem chi tiết 1 bản ghi kèm thông tin đối tượng từ 6 cột `target_*_id`. | FR-111, BR-34 |
| R-31 | WHEN job định kỳ dọn nhật ký chạy (bằng tài khoản quản trị DB) THE system SHALL xóa các dòng `audit_log` có `created_at < now - 180 ngày`. | FR-111, NFR-08 |
| R-32 | WHEN Admin mở Dashboard Admin THE system SHALL trả 5 nhóm số liệu: tài khoản theo `account_type`/`status`, số đơn GV `PENDING`, số nội dung `PUBLISHED` chưa hậu kiểm (`exam` & `grammar_version` có `reviewed_at IS NULL`), số `content_report` đang `OPEN`, và số người học hoạt động mỗi ngày (DAU theo `vn_date`). | FR-808 |

### 3.5. Thông báo trong ứng dụng (`FR-809`)

| Mã | Yêu cầu | Nguồn |
|---|---|---|
| R-33 | WHEN người dùng đã đăng nhập mở thông báo THE system SHALL trả danh sách thông báo của chính người đó (`recipient_id = current_user`) và `unread_count`; UI lọc theo vai trò hiện tại, ẩn thông báo ngoài vai trò, chặn `link_path` chuyển nhầm role (`safeNotificationLink`), tự đánh dấu đã đọc khi mở và poll nhẹ mỗi 60 giây trên Topbar. | FR-809 |
| R-34 | WHEN người dùng đánh dấu đã đọc 1 thông báo (hoặc đánh dấu tất cả đã đọc) THE system SHALL cập nhật `read_at = now` idempotent (`WHERE read_at IS NULL`) chỉ trên các bản ghi thuộc `recipient_id = current_user`. | FR-809, ARCH-03 |
| R-35 | WHEN bất kỳ luồng BF-01..BF-05 phát 1 trong 11 sự kiện thông báo hợp lệ THE system SHALL cung cấp hàm nội bộ ghi `notification` tham gia chung transaction của luồng gọi. | FR-809 |

| R-36 | WHEN người dùng đã đăng nhập chưa hoàn tất đổi mật khẩu lần đầu (`must_change_password = TRUE`) THE system SHALL chặn mọi API nghiệp vụ với `403 PASSWORD_CHANGE_REQUIRED` và khóa toàn bộ điều hướng FE về duy nhất màn Đổi mật khẩu (kèm Đăng xuất) cho tới khi đổi xong. | FR-106, BR-02 |
| R-37 | WHEN người dùng sử dụng hệ thống 13 màn BF-01 THE UI SHALL hỗ trợ đầy đủ (không đổi DB): cooldown OTP 60s lưu `sessionStorage`; Hồ sơ (`has_google`, `last_login_at`, `created_at`, nút lối tắt *Đổi mật khẩu*); màn riêng *Dữ liệu & Quyền riêng tư* (5 bảng `view=FULL`, JSON/CSV, xóa 30 ngày 2 bước); Dashboard tách badge *Tạm khóa 15p* / *Bị khóa INACTIVE* / *Chưa đổi MK* / *Chờ xóa 30 ngày* với deep-link đồng bộ URL `?tab=`; *Quản lý tài khoản* 5 tab + Bulk Actions + xuất CSV toàn bộ; màn riêng *Nhập Biên tập viên* Staging Grid CRUD + xuất dòng lỗi + lịch sử đợt nhập CSV; và *Nhật ký thao tác* lọc `target_type`/`target_user_id` + xuất CSV. | FR-107, FR-109, FR-110, FR-111, FR-808, FR-809 |

---

## 4. Yêu cầu phi chức năng

- **Bảo mật (`NFR-02`, `SEC-01`–`SEC-03`):** Mật khẩu băm **BCrypt cost 11**; OTP băm **HMAC-SHA256** kèm pepper (`PasswordReset:Pepper` ≥ 32 byte); cookie phiên `HttpOnly`, `SameSite=Strict`, `Secure` ngoài môi trường Development; mọi request ghi `/api/v1/*` bắt buộc header `X-Komorebi-Request: 1` (chống CSRF); rate limit theo IP cho `PasswordReset` (20 req/phút) và `Login` (30 req/phút).
- **Thời gian (`ARCH-02`):** Lưu và truyền UTC (`TIMESTAMPTZ` / `DATETIMEOFFSET(6)`); thống kê DAU tính theo ngày giờ Việt Nam qua `vn_date()` (UTC+7).
- **Hiệu năng (`NFR-01`):** API đọc/ghi tài khoản & quản trị p95 ≤ 500 ms nhờ các index có sẵn (`ux_user_account_email`, `ix_user_account_type_status`, `ix_notification_recipient`, `ix_audit_log_time`, `ix_audit_log_actor`, `ix_exam_review_queue`, `ix_grammar_version_review_queue`, `ix_content_report_queue`).
- **Idempotency (`ARCH-03`):** Đánh dấu đã đọc thông báo, hủy yêu cầu xóa khi đã `ACTIVE`, mở khóa khi đã hết khóa, và đăng xuất phải an toàn khi gọi lặp lại.
- **Tương thích DB (`V001__init.sql` vs `Komorebi_SQLServer_Local (1).sql`):**
  - Không thay đổi bất kỳ bảng/cột/constraint nào.
  - PostgreSQL dùng `SELECT ... FOR UPDATE`, `now()`, `lower(email)`.
  - SQL Server local (`KomorebiLocal`) dùng `WITH (UPDLOCK, ROWLOCK)`, `TODATETIMEOFFSET(SYSUTCDATETIME(), '+00:00')`, `[action]`, `dbo.vn_date()`, `dbo.f_unaccent()`.

---

## 5. Dữ liệu, Trạng thái và Danh mục 60 DB Transactions (Ullman)

### 5.1. Máy trạng thái tài khoản (`user_account.status`)

```mermaid
stateDiagram-v2
  [*] --> ACTIVE: Đăng ký / Admin tạo
  ACTIVE --> INACTIVE: Admin vô hiệu hóa (BR-09)
  INACTIVE --> ACTIVE: Admin kích hoạt lại
  ACTIVE --> PENDING_DELETION: Người dùng yêu cầu xóa
  PENDING_DELETION --> ACTIVE: Hủy xóa trong 30 ngày
  PENDING_DELETION --> DELETED: Job sau 30 ngày (xóa trắng 8 cột)
  DELETED --> [*]
```

*(Khóa tạm 15 phút `locked_until` và `email_verified` là thuộc tính của `user_account`, không phải trạng thái.)*

### 5.2. Bảng tác động (không sửa DB)
- **Bảng chính BF-01:** `user_account` (27 cột), `notification` (11 `event_type`), `teacher_application` (5 `status`), `audit_log` (12 `action`, 6 `target_*_id`).
- **View dùng:** `v_teacher` (kiểm quyền Teacher `APPROVED` + `ACTIVE`).
- **Bảng đọc chéo (read-only):** `exam`, `grammar_version`, `content_report`, `practice_attempt`, `exam_attempt` (cho `FR-808` Dashboard Admin); `mastery`, `practice_attempt`, `exam_attempt`, `submission` (cho `FR-109` Xuất JSON).

### 5.3. Danh mục 60 DB Transactions (chuẩn ACID — Ullman)

| # | Mã | Tên Transaction | Loại | Bảng chính | Ghi chú ACID / Lock | Trạng thái hiện tại |
|---|---|---|---|---|---|---|
| 1 | T01 | Đăng ký Learner (email/mật khẩu) | Write | `user_account` | Unique index `email` | Đã có (`AccountController`) |
| 2 | T02 | Đăng nhập email/mật khẩu thành công | R/W | `user_account`, `v_teacher` | Row lock `FOR UPDATE` / `UPDLOCK` | Đã có |
| 3 | T03 | Đăng nhập sai mật khẩu & khóa 15 phút (lần 5) | R/W | `user_account` | Row lock chống race condition | Đã có |
| 4 | T04 | Tự mở khóa khi hết 15 phút lúc đăng nhập | R/W | `user_account` | Reset `locked_until`, `failed_login_count` | Đã có |
| 5 | T05 | Đăng ký mới bằng Google OAuth | Write | `user_account` | Unique `google_sub`, `email_verified=TRUE` | Đã có (`PostgresAccountStore`) |
| 6 | T06 | Đăng nhập bằng Google đã tồn tại | R/W | `user_account`, `v_teacher` | Kiểm `locked_until`, cập nhật `last_login_at` | Đã có (`PostgresAccountStore`) |
| 7 | T07 | Liên kết Google vào tài khoản email có sẵn | R/W | `user_account` | Kiểm `account_type='LEARNER'` (`BR-08`) | Đã có (`PostgresAccountStore`) |
| 8 | T08 | Đọc phiên hiện tại & xác định quyền Teacher | Read | `user_account`, `v_teacher` | Single read transaction | Đã có |
| 9 | T09 | Kiểm tra quyền chuyển chế độ Teacher ↔ Learner | Read | `v_teacher` | Xác nhận `APPROVED` & `ACTIVE` | Đã có (`PostgresAccountStore`) |
| 10 | T10 | Đăng xuất / thu hồi phiên | Write | Session | Idempotent | Đã có |
| 11 | T11 | Yêu cầu gửi OTP quên mật khẩu | R/W | `user_account` | Ghi `reset_otp_hash`, `expires_at`, reset đếm, cooldown 60s | Đã có (`PostgresPasswordResetStore`) |
| 12 | T12 | Gửi lại OTP mới (ghi đè mã cũ sau 60s) | R/W | `user_account` | Thay `reset_otp_hash`, `failed_count=0` | Đã có |
| 13 | T13 | Xác thực OTP sai & hủy OTP khi chạm ngưỡng | R/W | `user_account` | Row lock; xóa cả 2 cột OTP khi vượt ngưỡng | Đã có |
| 14 | T14 | Đặt lại mật khẩu bằng OTP thành công | R/W | `user_account` | Atomic: đổi hash + verify email + mở khóa | Đã có |
| 15 | T15 | Đổi mật khẩu chủ động | R/W | `user_account` | Kiểm hash cũ + ghi hash mới | Đã có |
| 16 | T16 | Đổi mật khẩu bắt buộc lần đầu (CM/Admin) | R/W | `user_account` | Atomic: đổi hash + `must_change_password=FALSE` | Đã có |
| 17 | T17 | Đặt mật khẩu lần đầu cho tài khoản Google | R/W | `user_account` | Điều kiện `password_hash IS NULL` | Đã có (`PostgresAccountStore`) |
| 18 | T18 | Kiểm tra trạng thái onboarding | Read | `user_account` | Đọc `current_level IS NULL` | Đã có |
| 19 | T19 | Lưu cấu hình onboarding lần đầu | Write | `user_account` | Cập nhật `current_level`, `daily_goal`, `show_furigana` | Đã có |
| 20 | T20 | Đọc hồ sơ cá nhân | Read | `user_account` | Read-only (kèm `has_google`, `last_login_at`, `created_at`) | Đã có |
| 21 | T21 | Cập nhật họ tên hồ sơ | Write | `user_account` | Kiểm `TRIM(full_name) <> ''` | Đã có |
| 22 | T22 | Tải lên / cập nhật ảnh đại diện | Write | `user_account` | Cập nhật `avatar_key` sau kiểm magic bytes | Đã có (`PostgresAccountStore`) |
| 23 | T23 | Xóa ảnh đại diện | Write | `user_account` | Đặt `avatar_key = NULL` | Đã có (`PostgresAccountStore`) |
| 24 | T24 | Đọc 7 cài đặt học tập | Read | `user_account` | Read-only | Đã có |
| 25 | T25 | Cập nhật 7 cài đặt học tập | Write | `user_account` | Kiểm `daily_goal 1..20`, `writing_grid` | Đã có |
| 26 | T26 | Yêu cầu xóa tài khoản (chờ 30 ngày) | R/W | `user_account` | Atomic: `PENDING_DELETION` + `deletion_requested_at` (kiểm lớp `ACTIVE` GV) | Đã có (`PostgresAccountStore`) |
| 27 | T27 | Hủy yêu cầu xóa tài khoản trong 30 ngày | R/W | `user_account` | Atomic: `ACTIVE` + `deletion_requested_at=NULL` | Đã có (`PostgresAccountStore`) |
| 28 | T28 | Xuất dữ liệu học cá nhân JSON | Read | `user_account`, `mastery`, `practice_attempt`, `exam_attempt`, `submission` | `REPEATABLE READ` / `SNAPSHOT` read-only | Đã có (`PostgresAccountStore`) |
| 29 | T29 | Job xóa hẳn tài khoản quá 30 ngày | Write | `user_account` | Atomic: `DELETED` + xóa trắng 8 cột cá nhân (`FOR UPDATE SKIP LOCKED`) | Đã có (`AccountPurgeJob`) |
| 30 | T30 | Admin: Danh sách tài khoản phân trang | Read | `user_account` | Dùng `ix_user_account_type_status` | Đã có (`PostgresAdminStore`) |
| 31 | T31 | Admin: Tìm kiếm tài khoản theo tên / email | Read | `user_account` | Dùng `f_unaccent` / `email` | Đã có (`PostgresAdminStore`) |
| 32 | T32 | Admin: Lọc tài khoản theo role & status | Read | `user_account` | Dùng `ix_user_account_type_status` | Đã có (`PostgresAdminStore`) |
| 33 | T33 | Admin: Lọc tài khoản đang khóa tạm / chờ xóa | Read | `user_account` | `locked_until > now` / `PENDING_DELETION` | Đã có (`PostgresAdminStore`) |
| 34 | T34 | Admin: Xem chi tiết 1 tài khoản | Read | `user_account`, `teacher_application`, `audit_log` | Join thông tin đơn GV & lịch sử log | Đã có (`PostgresAdminStore`) |
| 35 | T35 | Admin: Tạo tài khoản `CONTENT_MANAGER` (đơn lẻ & CSV `unnest`) | Write | `user_account`, `audit_log` | 2-table ACID (`CREATE_ACCOUNT`), bỏ qua email trùng khi nhập CSV | Đã có (`PostgresAdminStore`) |
| 36 | T36 | Admin: Tạo tài khoản `ADMIN` | Write | `user_account`, `audit_log` | 2-table ACID (`CREATE_ACCOUNT`) | Đã có (`PostgresAdminStore`) |
| 37 | T37 | Admin: Vô hiệu hóa tài khoản | R/W | `user_account`, `audit_log` | 2-table ACID + khóa kiểm `BR-09` (Admin cuối) | Đã có (`PostgresAdminStore`) |
| 38 | T38 | Admin: Kích hoạt lại tài khoản | R/W | `user_account`, `audit_log` | 2-table ACID (`REACTIVATE`) | Đã có (`PostgresAdminStore`) |
| 39 | T39 | Admin: Mở khóa tạm tài khoản | R/W | `user_account`, `audit_log` | 2-table ACID (`UNLOCK`) | Đã có (`PostgresAdminStore`) |
| 40 | T40 | Admin: Danh sách đơn giáo viên theo trạng thái | Read | `teacher_application`, `user_account` | Lọc đủ 5 `status` + `ALL` | Đã có (`PostgresTeacherApplicationStore`) |
| 41 | T41 | Admin: Tìm kiếm đơn GV theo tên/chuyên môn/khu vực | Read | `teacher_application`, `user_account` | `f_unaccent` | Đã có (`PostgresTeacherApplicationStore`) |
| 42 | T42 | Admin: Xem chi tiết 1 đơn GV (+ lịch sử từ chối) | Read | `teacher_application`, `user_account` | Read-only | Đã có |
| 43 | T43 | Admin: Duyệt đơn giáo viên | R/W | `teacher_application`, `notification`, `audit_log` | 3-table ACID (`APPROVE`) | Đã có |
| 44 | T44 | Admin: Từ chối đơn giáo viên kèm lý do | R/W | `teacher_application`, `notification`, `audit_log` | 3-table ACID (`REJECT` + bắt buộc `reason`) | Đã có |
| 45 | T45 | Admin: Đếm số đơn `PENDING` (badge menu) | Read | `teacher_application` | `COUNT(*)` | Đã có (`PostgresTeacherApplicationStore`) |
| 46 | T46 | Admin: Danh sách `audit_log` phân trang | Read | `audit_log`, `user_account` | Dùng `ix_audit_log_time` | Đã có (`PostgresAdminStore`) |
| 47 | T47 | Admin: Lọc `audit_log` theo actor, action, thời gian | Read | `audit_log`, `user_account` | Dùng `ix_audit_log_actor`, `ix_audit_log_time` | Đã có (`PostgresAdminStore`) |
| 48 | T48 | Admin: Xem chi tiết 1 dòng `audit_log` | Read | `audit_log` + 6 bảng target | Resolve đúng cột `target_*_id` khác NULL | Đã có (`PostgresAdminStore`) |
| 49 | T49 | Internal: Ghi `audit_log` dùng chung | Write | `audit_log` | Tham gia transaction của BF-01/BF-04/BF-05 | Đã có (`PostgresAuditLogWriter`) |
| 50 | T50 | Job: Dọn `audit_log` quá 180 ngày | Write | `audit_log` | Chạy bằng `KomorebiAdmin` (`roles.sql`) | Đã có (`AuditLogPurgeJob`) |
| 51 | T51 | Đếm số thông báo chưa đọc | Read | `notification` | `recipient_id` + `read_at IS NULL` | Đã có (`PostgresAccountStore`) |
| 52 | T52 | Xem danh sách thông báo phân trang | Read | `notification` | Dùng `ix_notification_recipient` | Đã có |
| 53 | T53 | Lọc thông báo theo trạng thái đọc & `event_type` | Read | `notification` | Lọc 11 `event_type` | Đã có (`PostgresAccountStore`) |
| 54 | T54 | Đánh dấu 1 thông báo đã đọc | Write | `notification` | Idempotent, kiểm sở hữu `recipient_id` | Đã có |
| 55 | T55 | Đánh dấu tất cả thông báo đã đọc | Write | `notification` | Idempotent theo `recipient_id` | Đã có (`PostgresAccountStore`) |
| 56 | T56 | Internal: Tạo thông báo dùng chung (11 sự kiện) | Write | `notification` | Tham gia transaction của BF-01..BF-05 | Đã có (`PostgresNotificationWriter`) |
| 57 | T57 | Dashboard Admin: Thống kê tài khoản theo role/status | Read | `user_account` | `GROUP BY account_type, status` | Đã có (`PostgresAdminStore`) |
| 58 | T58 | Dashboard Admin: Đếm đơn GV chờ duyệt | Read | `teacher_application` | `WHERE status = 'PENDING'` | Đã có (`PostgresAdminStore`) |
| 59 | T59 | Dashboard Admin: Đếm nội dung chưa hậu kiểm & báo lỗi `OPEN` | Read | `exam`, `grammar_version`, `content_report` | Dùng `ix_*_review_queue`, `ix_content_report_queue` | Đã có (`PostgresAdminStore`) |
| 60 | T60 | Dashboard Admin: Thống kê DAU theo giờ Việt Nam | Read | `practice_attempt`, `exam_attempt` | Dùng `vn_date()` trong 7/30 ngày gần nhất | Đã có (`PostgresAdminStore`) |

---

## 6. Lỗi

Mọi lỗi tuân theo `ARCH-01`: `{ "error_code": "...", "message": "...", "request_id": "..." }`.

| Tình huống | HTTP | `error_code` | `message` (tiếng Việt) |
|---|---|---|---|
| Dữ liệu đầu vào sai định dạng / thiếu trường | 400 | `INVALID_ACCOUNT_INPUT` | Dữ liệu yêu cầu không hợp lệ. |
| Thiếu header `X-Komorebi-Request: 1` | 400 | `INVALID_REQUEST_ORIGIN` | Yêu cầu chưa có thông tin xác nhận nguồn gửi. |
| Tệp CSV nhập rỗng hoặc không có dòng hợp lệ | 400 | `INVALID_IMPORT_FILE` | Không có dòng hợp lệ nào để tạo tài khoản. |
| Email đã tồn tại khi đăng ký / tạo nhân sự | 409 | `EMAIL_ALREADY_REGISTERED` | Email này đã được dùng. |
| Sai email/mật khẩu, đang khóa tạm, hoặc `INACTIVE`/`DELETED` | 401 | `INVALID_CREDENTIALS` | Email hoặc mật khẩu không đúng, hoặc tài khoản hiện không thể đăng nhập. |
| Chưa đăng nhập / phiên hết hạn | 401 | `AUTHENTICATION_REQUIRED` | Vui lòng đăng nhập để tiếp tục. |
| Token Google không hợp lệ hoặc hết hạn | 401 | `INVALID_GOOGLE_CREDENTIAL` | Phiên xác thực Google không hợp lệ hoặc đã hết hạn. |
| Tài khoản chưa xác minh email (khi bật kiểm tra) | 403 | `EMAIL_NOT_VERIFIED` | Kiểm tra email để xác nhận tài khoản bằng mã OTP 6 số trước khi đăng nhập. |
| Tài khoản `PENDING_DELETION` đăng nhập lại | 409 | `ACCOUNT_PENDING_DELETION` | Tài khoản đang trong thời gian chờ xóa 30 ngày. Xác nhận khôi phục để tiếp tục đăng nhập. |
| Nhân sự chưa đổi mật khẩu lần đầu | 403 | `PASSWORD_CHANGE_REQUIRED` | Bạn cần đổi mật khẩu lần đầu trước khi sử dụng hệ thống. |
| Không đủ quyền vai trò | 403 | `FORBIDDEN` | Bạn không có quyền thực hiện thao tác này. |
| Nhân sự (CM/Admin) đăng nhập bằng Google | 403 | `GOOGLE_LOGIN_FORBIDDEN` | Tài khoản quản trị và kiểm duyệt chỉ đăng nhập bằng mật khẩu. |
| OTP quên MK / OTP xác minh sai hoặc hết hạn | 400 | `INVALID_RESET_CODE` / `INVALID_VERIFICATION_CODE` | Mã xác nhận sai hoặc đã hết hạn. |
| Vượt giới hạn tần suất (Login / OTP) | 429 | `RATE_LIMITED` | Bạn thao tác quá nhiều lần. Vui lòng thử lại sau ít phút. |
| Ảnh đại diện sai định dạng hoặc > 2 MB | 400 | `INVALID_AVATAR_FILE` | Ảnh đại diện phải là JPG hoặc PNG, tối đa 2 MB. |
| Admin tự vô hiệu hóa hoặc khóa Admin hoạt động cuối | 409 | `LAST_ACTIVE_ADMIN` | Không thể tự vô hiệu hóa hoặc vô hiệu hóa quản trị viên hoạt động cuối cùng. |
| Giáo viên còn lớp `ACTIVE` yêu cầu xóa tài khoản | 409 | `TEACHER_HAS_ACTIVE_CLASSES` | Vui lòng kết thúc các lớp đang hoạt động trước khi xóa tài khoản. |
| Tài khoản/thông báo không tồn tại | 404 | `ACCOUNT_NOT_FOUND` / `NOTIFICATION_NOT_FOUND` | Không tìm thấy tài khoản hoặc thông báo. |
| Đơn giáo viên không còn ở trạng thái `PENDING` | 409 | `APPLICATION_NOT_PENDING` | Đơn đã được xử lý trước đó. |

---

## 7. Tiêu chí nghiệm thu

Ca test đặt tại `backend/tests/Komorebi.Tests/Accounts/` (**31/31 PASS**) và `frontend/tests/` (**186/186 PASS** toàn repo).

- [x] R-01, R-02: Đăng ký thành công tạo `LEARNER` `ACTIVE` `email_verified=false`; email trùng (khác hoa/thường) trả `409 EMAIL_ALREADY_REGISTERED`.
- [x] R-03..R-06: Sai mật khẩu 5 lần liên tiếp khóa đúng 15 phút (kể cả khi gửi song song); đúng mật khẩu sau 15 phút tự mở khóa, reset bộ đếm và trả `has_google`, `last_login_at`, `created_at`.
- [x] R-07, R-20, R-21: Yêu cầu xóa chuyển `PENDING_DELETION` (chặn GV còn lớp `ACTIVE`); đăng nhập lại và hủy xóa trong 30 ngày khôi phục `ACTIVE`; job sau 30 ngày xóa trắng 8 cột và đặt `DELETED`.
- [x] R-08, R-16: Google tạo Learner mới, liên kết Learner cũ (`email_verified=true`), chặn khi đang khóa 15p, chặn CM/Admin (`403 GOOGLE_LOGIN_FORBIDDEN`); tài khoản Google đặt mật khẩu lần đầu thành công.
- [x] R-10, R-15, R-36: Tài khoản do Admin tạo bị chặn `403 PASSWORD_CHANGE_REQUIRED` cho tới khi đổi mật khẩu thành công.
- [x] R-11..R-14: Gửi OTP không lộ email, thực thi cooldown 60 giây trả `202 Accepted`; sai 5 lần hủy OTP; đặt lại thành công tự mở khóa tạm và xác minh email.
- [x] R-17..R-19: Lưu onboarding, 7 cài đặt học; upload JPG/PNG ≤ 2 MB thành công, từ chối file giả đuôi hoặc > 2 MB; xóa avatar đặt `avatar_key=NULL`.
- [x] R-22: Xuất JSON (`GET /api/v1/account/me?view=FULL`) chỉ chứa dữ liệu của chính người gọi.
- [x] R-23..R-27: Admin tìm/lọc/phân trang/xem chi tiết; tạo CM/Admin (kể cả nhập `.csv` `?dry_run=true` & `unnest` bỏ qua email trùng), vô hiệu hóa, kích hoạt, mở khóa đều ghi `audit_log` trong cùng transaction; chặn tự khóa và khóa Admin cuối (`409 LAST_ACTIVE_ADMIN`).
- [x] R-28, R-29: Admin lọc đủ 5 trạng thái đơn GV; duyệt/từ chối cập nhật 3 bảng nguyên tử; từ chối thiếu lý do trả `400`.
- [x] R-30, R-31: Admin lọc `audit_log` theo actor/action/`target_user_id`/thời gian; job xóa log > 180 ngày chạy bằng `KomorebiAdmin` và không xóa log mới hơn.
- [x] R-32: Dashboard Admin trả chính xác 5 nhóm số liệu khớp trạng thái DB và ngày giờ Việt Nam (`vn_date`).
- [x] R-33..R-35, R-37: Đếm chưa đọc, lọc theo vai trò & `event_type`, chặn chuyển hướng sai role (`safeNotificationLink`), đánh dấu 1 mục và tất cả đã đọc idempotent và cô lập theo `recipient_id`.

---

## 8. Ngoài phạm vi

- `FR-112` Góp ý chung (chưa có bảng trong `V001__init.sql` / `Komorebi_SQLServer_Local (1).sql`, không thêm bảng DB trong phạm vi này).
- Tạm ngưng / khôi phục quyền Giáo viên (`FR-702` phần 2 — thuộc BF-05).
- Xử lý báo lỗi nội dung (`FR-208` — thuộc BF-03) và hậu kiểm gỡ/khôi phục nội dung (`FR-610` — thuộc BF-04).
- Thiết kế chi tiết giao diện từng màn hình (thuộc `specs/004-api-bf01/screens.md`).

---

## Câu hỏi mở

| # | Câu hỏi | Người trả lời | Trả lời |
|---|---|---|---|
| Q-01 | Backend BF-01 chạy trên PostgreSQL hay SQL Server local? | Thành viên 1 | **Đã chốt:** chạy **PostgreSQL 16** (`Npgsql` theo `V001__init.sql`). |
| Q-02 | Ảnh đại diện (`avatar_key`) ở môi trường local lưu ở đâu? | Thành viên 1 | **Đã chốt:** lưu ở thư mục cục bộ cấu hình qua `Storage:AvatarRoot` (`LocalAvatarStorage`), phát qua `/avatars`. |
| Q-03 | Google OAuth (`FR-103`) dùng luồng nào? | Thành viên 1 | **Đã chốt:** Google Identity Services trả ID Token phía FE, Backend kiểm chữ ký RSA bằng `Google.Apis.Auth` (`GoogleTokenVerifier`). |

---

## Lịch sử

| Phiên bản | Ngày | Thay đổi |
|---|---|---|
| 0.3.0 | 17/12/2026 | Đồng bộ với mã nguồn hoàn thiện (nhập CSV `?dry_run=true`, cooldown OTP 60s, `has_google`/`last_login_at`/`created_at`, chuẩn mã lỗi thật và 60 transaction `Đã có`). |
| 0.1.0 | 14/12/2026 | Bản nháp đầy đủ BF-01 CORE (35 yêu cầu EARS, máy trạng thái, 60 DB transactions chuẩn Ullman, 15 mã lỗi, tiêu chí nghiệm thu) |
