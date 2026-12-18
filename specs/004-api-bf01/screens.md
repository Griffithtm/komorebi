# Spec màn hình: BF-01 Tài khoản, Thông báo và Quản trị

**Phiên bản:** 0.3.0 · **Trạng thái:** Implemented · **Ngày:** 17/12/2026
**Người viết:** Thành viên 1 (BF-01) · **Người duyệt:** Chủ luồng BF-01
**Tính năng:** `features/account` *(và tái sử dụng `TeacherApplicationReviewPage` qua `features/classes/index.js`)*
**FR:** FR-101..FR-111, FR-702 (duyệt/từ chối), FR-808, FR-809 · **BR:** BR-01..BR-10, BR-16, BR-28, BR-34
**Spec lõi:** `specs/004-api-bf01/spec.md` · **Mở rộng luồng:** `specs/020-bf01-flow-extension/spec.md` · **OpenAPI:** `specs/004-api-bf01/openapi.yaml`, `docs/api/bf01-account.openapi.yaml`, `docs/api/bf01-password-reset.openapi.yaml`, `docs/api/bf05-teacher-applications.openapi.yaml`

---

## 1. Mục tiêu

Bao quát toàn bộ **13 màn hình (`S01`–`S13`)** của luồng BF-01 theo kiến trúc `GuestLayout` 2 cột + `WorkspaceLayout` khép kín 6 bước: Khách đăng ký (kèm xác minh OTP), đăng nhập (email/mật khẩu, hủy xóa 30 ngày hoặc Google) và khôi phục mật khẩu OTP (cooldown 60s); 4 vai trò sau đăng nhập quản lý hồ sơ/avatar/cài đặt học, đổi mật khẩu, dữ liệu & quyền riêng tư (`/:role/account/privacy`), xem và lọc thông báo chuẩn vai trò; Admin điều phối từ Dashboard sang 5 tab Quản lý tài khoản (kèm Bulk Actions), màn riêng Nhập Biên tập viên CSV Staging CRUD, Duyệt đơn giáo viên và Nhật ký thao tác (`audit_log`).

---

## 2. Màn hình

| Mã | Tên | Route | Vai trò thấy | FR | Endpoint dùng |
|---|---|---|---|---|---|
| S01 | Đăng nhập (+ xác minh OTP khi `403`, Hủy xóa 30 ngày) | `/guest/account/login` | Guest | FR-102, FR-103, FR-108 | `POST /api/v1/auth/session`, `PATCH /api/v1/accounts` |
| S02 | Đăng ký & Xác minh OTP email (cooldown 60s) | `/guest/account/register` | Guest | FR-101, FR-103 | `POST /api/v1/accounts`, `PATCH /api/v1/accounts`, `POST /api/v1/auth/session` |
| S03 | Quên mật khẩu & OTP (cooldown 60s) | `/guest/account/recover` | Guest | FR-105 | `POST /api/v1/auth/password-reset`, `PATCH /api/v1/auth/password-reset` |
| S04 | Thiết lập học tập lần đầu (Onboarding) | `/learner/account/onboarding` | Learner (`current_level = null`) | FR-107 | `GET /api/v1/account/me`, `PATCH /api/v1/account/me` |
| S05 | Hồ sơ, Ảnh đại diện, Bảo mật & Cài đặt học | `/:role/account/profile` | Learner, Teacher, CM, Admin | FR-104, FR-107 | `GET /api/v1/account/me`, `PATCH /api/v1/account/me`, `POST /api/v1/account/me/avatar`, `DELETE /api/v1/auth/session` |
| S06 | Đổi mật khẩu (thường / bắt buộc lần đầu / Google) | `/:role/account/change-password` | Learner, Teacher, CM, Admin | FR-106 | `PATCH /api/v1/account/me` |
| S07 | Trung tâm Thông báo (lọc Role, anti-switch) & Chuông Topbar | `/:role/account/notifications` + Topbar | Learner, Teacher, CM, Admin | FR-809 | `GET /api/v1/notifications`, `PATCH /api/v1/notifications` |
| S08 | Dashboard Admin (Trạm điều phối + 5 nhật ký gần đây) | `/admin/account/dashboard` | Admin | FR-808 | `GET /api/v1/admin/dashboard`, `GET /api/v1/admin/accounts`, `GET /api/v1/admin/audit-logs` |
| S09 | Quản lý tài khoản (5 Tab bảo mật + Chi tiết + Bulk Actions) | `/admin/account/admin` | Admin | FR-110 | `GET /api/v1/admin/accounts`, `PATCH /api/v1/admin/accounts/{id}`, `GET /api/v1/admin/audit-logs` |
| S10 | Nhập Biên tập viên từ Excel/CSV (Staging Grid CRUD & Lịch sử) | `/admin/account/import` | Admin | FR-110 | `POST /api/v1/admin/accounts/import?dry_run=true`, `POST /api/v1/admin/accounts/import`, `GET /api/v1/admin/audit-logs` |
| S11 | Xét đơn giáo viên (Danh sách & Duyệt / Từ chối) | `/admin/account/teacher-requests` | Admin | FR-702 | `GET /api/v1/admin/teacher-applications`, `PATCH /api/v1/admin/teacher-applications/{id}` |
| S12 | Nhật ký thao tác (`audit_log`) & Xuất CSV | `/admin/account/audit` | Admin | FR-111 | `GET /api/v1/admin/audit-logs` |
| S13 | Dữ liệu & Quyền riêng tư (JSON/CSV & Xóa 30 ngày 2 bước) | `/:role/account/privacy` | Learner, Teacher | FR-108, FR-109 | `GET /api/v1/account/me?view=FULL`, `DELETE /api/v1/account/me` |

---

## 3. Luồng

### 3.1. Xác thực & Tài khoản cá nhân (`S01`–`S07`, `S13`)

```mermaid
flowchart TD
  HOME["Trang chủ Guest (/)"] -->|"Đăng nhập"| S01["S01 Đăng nhập"]
  HOME -->|"Bắt đầu học"| S02["S02 Đăng ký & OTP"]

  S02 -->|"Tạo TK / Xác minh OTP"| S01
  S01 -->|"Quên mật khẩu?"| S03["S03 Quên MK & OTP"]
  S03 -->|"Đặt lại MK xong"| S01

  S01 -->|"409 ACCOUNT_PENDING_DELETION"| DLG["Dialog Hủy xóa 30 ngày"]
  DLG -->|"Hủy yêu cầu xóa"| DASH["Dashboard theo Role"]
  DLG -->|"Quay lại"| S01

  S01 -->|"must_change_password = true"| S06["S06 Đổi MK bắt buộc lần đầu"]
  S06 -->|"Đổi xong"| DASH

  S01 -->|"Learner current_level = null"| S04["S04 Onboarding"]
  S04 -->|"Bắt đầu hành trình"| DASH

  S01 -->|"Đăng nhập thành công"| DASH
  DASH -->|"Teacher chuyển chế độ"| L_DASH["Không gian học (Learner)"]

  DASH --> S05["S05 Hồ sơ, Bảo mật & Cài đặt"]
  S05 -->|"Lối tắt Đổi MK"| S06
  S05 -->|"Mở Dữ liệu & Quyền riêng tư"| S13["S13 Dữ liệu & Quyền riêng tư"]
  DASH --> S07["S07 Thông báo theo Role"]

  S13 -->|"Xóa 30 ngày / Đăng xuất"| HOME
  S07 -->|"Bấm Mở nội dung (safeNotificationLink)"| LINK["Đích link_path đúng vai trò"]
```

### 3.2. Quản trị hệ thống — Admin (`S08`–`S12`)

```mermaid
flowchart TD
  S08["S08 Dashboard Admin (FR-808)"] -->|"Deep-link 5 nhóm bảo mật (?tab=)"| S09["S09 Quản lý tài khoản (5 Tab + Bulk)"]
  S08 -->|"Menu / Nhập Biên tập viên"| S10["S10 Nhập CSV Staging Grid CRUD"]
  S08 -->|"Đơn GV chờ duyệt (?status=PENDING)"| S11["S11 Xét đơn giáo viên"]
  S08 -->|"Xem 5 nhật ký mới / Toàn bộ"| S12["S12 Nhật ký thao tác"]
  S08 -->|"Nội dung chưa hậu kiểm"| MOD["Hậu kiểm nội dung (BF-04)"]
  S08 -->|"Báo lỗi OPEN"| REP["Báo lỗi nội dung (BF-03)"]

  S09 -->|"Bấm Chi tiết / Vô hiệu hóa / Mở khóa / Bulk"| DLG1["Panel Chi tiết & Dialog lý do"]
  S09 -->|"Xem toàn bộ nhật ký tài khoản này (?target_user_id=)"| S12
  S10 -->|"Kiểm tra dry_run -> Xác nhận tạo -> Lịch sử CSV"| S12
  S11 -->|"Duyệt / Từ chối (3 bảng atomic)"| S07["Bắn Notification & cập nhật badge"]
```

---

## 4. Chi tiết từng màn

### S01 Đăng nhập & Hủy xóa 30 ngày
- **Hiện gì:** `GuestLayout` 2 cột (`authSplit`, không sidebar, không footer). Cột trái: tiêu đề *"Chào bạn trở lại"*, banner xác nhận khi có `?registered`, `?verified` hoặc `?expired=1`, ô Email, ô Mật khẩu kèm *Hiện/Ẩn* và link *Quên mật khẩu?*, nút chính *Đăng nhập*, nút Google Identity Services, link sang S02. Khi nhận `403 EMAIL_NOT_VERIFIED` sẽ mở form nhập OTP 6 số + gửi lại mã ngay tại đây; khi nhận `409 ACCOUNT_PENDING_DELETION` sẽ mở Dialog *Hủy yêu cầu xóa* (30 ngày). Cột phải: thẻ Kanji `日` (`lang="ja"`).
- **Làm được gì:** Đăng nhập email/mật khẩu hoặc Google, xác minh OTP nếu chưa xác thực, khôi phục tài khoản chờ xóa, sang S02/S03. **Nút chính duy nhất:** `Đăng nhập`.
- **Trạng thái:** tải: disable nút submit · rỗng: không áp dụng · lỗi: hiện `message` dưới form (không lộ email tồn tại theo BR-05), giữ lại email · không quyền: nếu đã có phiên thì tự chuyển Dashboard theo role.
- **Kiểm nhập:** `email` ≤ 254; `password` ≤ 72 byte UTF-8.
- **Dùng lại:** `Button`, `TextField`, `Dialog` (`shared/ui`); `GuestLayout`.

### S02 Đăng ký & Xác minh OTP email
- **Hiện gì:** `GuestLayout` 2 cột (`authSplit`). Cột trái: tiêu đề *"Tạo tài khoản"*, ô Họ và tên, ô Email, ô Mật khẩu (nút *Hiện/Ẩn* + checklist độ mạnh real-time), nút chính *Tạo tài khoản*, nút Google, link sang S01. Khi tạo xong (bật xác minh OTP): bước nhập OTP 6 số kèm đồng hồ đếm ngược 10:00 và nút *Gửi lại mã* có **cooldown 60 giây** lưu `sessionStorage`. Cột phải: thẻ Kanji `日`.
- **Làm được gì:** Tạo Learner mới bằng email/mật khẩu hoặc Google và xác minh OTP. **Nút chính duy nhất:** `Tạo tài khoản`.
- **Trạng thái:** tải: disable nút · lỗi: hiện `message` (`EMAIL_ALREADY_REGISTERED`, `INVALID_ACCOUNT_INPUT`) dưới form, giữ lại tên & email.
- **Kiểm nhập:** `full_name` 1–100; `email` ≤ 254; `password` ≥ 8 ký tự, chữ + số, ≤ 72 byte.
- **Dùng lại:** `Button`, `TextField` (`shared/ui`).

### S03 Quên mật khẩu & OTP
- **Hiện gì:** `GuestLayout` căn giữa (`authRecover`). Bước 1: ô Email + nút *Gửi mã xác nhận* (sau gửi hiện *Gửi lại mã sau Xs* theo cooldown 60 giây + thông báo chung không lộ email). Bước 2: ô OTP 6 số (`inputMode="numeric"`), ô Mật khẩu mới kèm checklist độ mạnh mật khẩu real-time, nút chính *Đặt lại mật khẩu*. Khi xong: thông báo + link về S01.
- **Làm được gì:** Yêu cầu OTP, gửi lại mã mới (cooldown 60s), xác nhận đặt lại mật khẩu. **Nút chính duy nhất:** `Gửi mã xác nhận` / `Đặt lại mật khẩu`.
- **Trạng thái:** tải: disable nút · lỗi: hiện `message` (`INVALID_RESET_CODE`, `RATE_LIMITED`) cạnh form.
- **Kiểm nhập:** `email` ≤ 254; `otp` `[0-9]{6}`; `new_password` ≥ 8 ký tự, chữ + số, ≤ 72 byte.
- **Dùng lại:** `Button`, `TextField` (`shared/ui`).

### S04 Onboarding lần đầu (`/learner/account/onboarding`)
- **Hiện gì:** `WorkspaceLayout`: Họ tên, *Cấp đang học* (`Nhập môn`, `N5`, `N4` — bắt buộc), *Mục tiêu mỗi ngày* (`1–20`), tùy chọn đọc/viết, nút chính *Bắt đầu hành trình*.
- **Làm được gì:** Lưu thiết lập ban đầu và chuyển sang không gian học Learner. **Nút chính duy nhất:** `Bắt đầu hành trình`.
- **Trạng thái:** tải: `AsyncState(loading)` · lỗi: `AsyncState(error)` + *Thử lại* · không quyền: chỉ Learner; 401 → link S01.
- **Kiểm nhập:** `current_level` ∈ `{INTRO, N5, N4}`; `daily_goal` `1..20`.
- **Dùng lại:** `AsyncState`, `Button`, `Select`, `TextField` (`shared/ui`).

### S05 Hồ sơ, Bảo mật & Cài đặt học (`/:role/account/profile`)
- **Hiện gì:**
  - *Thông tin tài khoản & Bảo mật:* ảnh đại diện (đồng bộ góc trên phải `PortalLayout`), input chọn file `.png,.jpg,.jpeg` (≤ 2 MB), nút **Đổi mật khẩu** (lối tắt sang S06), nút *Xóa ảnh*, `<Badge>` xác minh email và phương thức đăng nhập (`Mật khẩu` / `Google OAuth` / `Mật khẩu & Google` từ `has_google`), ngày *Đăng nhập gần nhất* (`last_login_at`), *Ngày tham gia* (`created_at`), nút chuyển chế độ Teacher ↔ Learner (nếu `is_teacher = true`).
  - *Tùy chọn học tập:* Họ tên, Cấp đang học, thanh trượt `1..20`, 2 nút kiểu Lưới viết (`CROSS`/`PLAIN`), checkbox hiển thị/gợi nét, nút chính *Lưu cài đặt*, nút *Đặt lại mặc định*, nút *Đăng xuất*; thẻ liên kết nhanh sang **Dữ liệu & Quyền riêng tư (S13)** (với `learner`/`teacher`).
- **Làm được gì:** Upload/xóa avatar, sửa hồ sơ & 7 cài đặt học, chuyển chế độ GV ↔ HV, đi tới Đổi mật khẩu hoặc Quyền riêng tư, đăng xuất. **Nút chính duy nhất:** `Lưu cài đặt` (hoặc `Lưu hồ sơ`).
- **Trạng thái:** tải: disable input/nút tương ứng · lỗi: hiện `message` (`INVALID_AVATAR_FILE`) · không quyền: 401 → S01; `must_change_password = true` → S06.
- **Kiểm nhập:** `full_name` 1–100; `daily_goal` `1..20`; `writing_grid` ∈ `{CROSS, PLAIN}`; JPG/PNG ≤ 2 MB.
- **Dùng lại:** `Badge`, `Button`, `ButtonLink`, `Select`, `TextField`, `AsyncState` (`shared/ui`).

### S06 Đổi mật khẩu (`/:role/account/change-password`)
- **Hiện gì:** `WorkspaceLayout`. Khi `must_change_password = true`, `PortalLayout` khóa toàn bộ thanh bên chỉ giữ *Đổi mật khẩu* và *Đăng xuất*. Form: ô *Mật khẩu hiện tại* (ẩn nếu `has_password = false`), ô *Mật khẩu mới* + `PasswordChecklist`, nút chính *Đổi mật khẩu* (hoặc *Tạo mật khẩu*), nút *Tiếp tục*, nút *Đăng xuất*.
- **Làm được gì:** Đổi mật khẩu, hoàn tất đổi MK bắt buộc lần đầu, hoặc đặt MK cho tài khoản Google. **Nút chính duy nhất:** `Đổi mật khẩu`.
- **Trạng thái:** tải: disable nút · lỗi: hiện `message` dưới form · không quyền: 401 → S01.
- **Kiểm nhập:** `current_password` bắt buộc khi `has_password = true`; `new_password` ≥ 8 ký tự, chữ + số, ≤ 72 byte.
- **Dùng lại:** `AsyncState`, `Button`, `TextField` (`shared/ui`).

### S07 Trung tâm Thông báo & Chuông Topbar (`/:role/account/notifications`)
- **Hiện gì:** Biểu tượng chuông trên Topbar hiện badge chưa đọc (tự poll 60 giây khi tab hiển thị) + popover xem nhanh 5 thông báo mới nhất. Trang chính: 1 hàng lọc gọn trên desktop (`.noticeFilterRow`: tìm theo nội dung không dấu, trạng thái đọc, dropdown `event_type` lọc theo đúng 4 vai trò), nút *Đánh dấu tất cả đã đọc*, danh sách chỉ hiển thị sự kiện thuộc vai trò hiện tại kèm nút mở nội dung được bảo vệ qua `safeNotificationLink`.
- **Làm được gì:** Tìm, lọc đúng vai trò, tự đánh dấu đã đọc khi mở nội dung (`openNotification`), đánh dấu tất cả đã đọc, chuyển chế độ Giáo viên an toàn nếu `is_teacher = true`. **Nút chính duy nhất:** không có.
- **Trạng thái:** tải: `AsyncState(loading)` · rỗng: `AsyncState(empty)` · lỗi: `AsyncState(error)` + *Thử lại* · không quyền: 401 → S01.
- **Dùng lại:** `AsyncState`, `Badge`, `Button`, `Select`, `TextField` (`shared/ui`); `notificationGuards.js`; `shared/lib/formatDate`.

### S08 Dashboard Admin (`/admin/account/dashboard`)
- **Hiện gì:** Trạm điều phối Admin gồm thanh tỷ lệ vai trò, badge KPI tách bạch có link nhảy thẳng sang tab tương ứng của S09/S11 (*Hoạt động*, *Tạm khóa 15p* `?tab=locked`, *Bị khóa INACTIVE* `?tab=inactive`, *Chờ xóa 30 ngày* `?tab=pending-deletion`, *Chưa đổi MK* `?tab=first-login`, *Đơn GV* `?status=PENDING`), biểu đồ cột DAU 7/30 ngày (SVG thuần + chế độ bảng), **5 thao tác quản trị gần đây** và nút *Xuất báo cáo (.csv)* + *Làm mới*.
- **Làm được gì:** Xem nhanh 5 chỉ số, chuyển `days=7|30`, nhảy đúng màn/tab lọc sẵn, xuất CSV. **Nút chính duy nhất:** không có.
- **Kiểm nhập:** `days` ∈ `{7, 30}`.
- **Dùng lại:** `AsyncState`, `Badge`, `Button`, `Table` (`shared/ui`); `shared/lib/formatDate`.

### S09 Quản lý tài khoản — 5 Tab bảo mật (`/admin/account/admin`)
- **Hiện gì:** Đã hợp nhất *Kiểm tra bảo mật* thành **5 Tab nghiệp vụ** kèm số đếm trực tiếp và đồng bộ URL `?tab=` qua `history.replaceState`: `Tất cả`, `Tạm khóa 15p` (có nút *Mở khóa tất cả*), `Bị khóa INACTIVE`, `Chưa đổi MK`, `Chờ xóa 30 ngày` (badge đỏ **Sắp xóa ≤ 3 ngày**). Có thanh tìm không dấu, lọc vai trò/trạng thái, cột checkbox chọn nhiều tài khoản → **Bulk Actions** (*Mở khóa / Kích hoạt / Vô hiệu hóa hàng loạt*), nút *Xuất CSV* toàn bộ các trang lọc (`collectAllPages`), bảng `<Table>`, panel Chi tiết kèm liên kết *"Xem toàn bộ nhật ký tài khoản này"* sang S12 (`?target_user_id=`).
- **Làm được gì:** Tìm, lọc theo 5 tab bảo mật, thao tác đơn lẻ hoặc hàng loạt (`BR-09`), xem chi tiết & nhật ký, xuất CSV toàn bộ. **Nút chính duy nhất:** không có (các nút nhập CSV chuyển hẳn sang S10).
- **Kiểm nhập:** `q` ≤ 100; lý do vô hiệu hóa ≤ 1000.
- **Dùng lại:** `AsyncState`, `Badge`, `Button`, `Dialog`, `Select`, `Table`, `TextField` (`shared/ui`).

### S10 Nhập Biên tập viên từ Excel/CSV (`/admin/account/import`)
- **Hiện gì:** Toolbar tải file mẫu `.csv`, chọn tệp Excel `.csv` (≤ 1 MB, ≤ 100 dòng), **+ Thêm dòng**, quay lại S09; dải filter trạng thái (`Tất cả · Tạo mới · Bỏ qua · Lỗi · Chưa kiểm`), ô tìm nhanh, nút *Xuất dòng lỗi/trùng (.csv)*, *Xóa dòng lỗi & trùng*, *Kiểm tra lại (Dry-run)*, *Xác nhận tạo N Biên tập viên*; bảng Staging cho phép sửa trực tiếp `full_name`, `email`, `temporary_password` và nút *Xóa* từng dòng (`.rowDeleteButton`); bên dưới là bảng **Lịch sử các lần nhập CSV gần đây** gom từ `audit_log` kèm `<Dialog>` xem chi tiết từng đợt.
- **Làm được gì:** CRUD đầy đủ trên danh sách Staging trước khi lưu, chạy `POST /api/v1/admin/accounts/import?dry_run=true` kiểm trùng DB/file, xác nhận tạo hàng loạt (`unnest`), tra lịch sử đợt nhập. **Nút chính duy nhất:** `Xác nhận tạo N Biên tập viên`.
- **Dùng lại:** `AsyncState`, `Badge`, `Button`, `ButtonLink`, `Dialog`, `Table`, `TextField` (`shared/ui`); `csvImportHelpers.js`.

### S11 Xét đơn giáo viên (`/admin/account/teacher-requests`)
- **Hiện gì:** Tái sử dụng `TeacherApplicationReviewPage` (`features/classes/index.js`). Bố cục 2 cột: cột trái lọc 5 trạng thái (`PENDING` mặc định hoặc qua deep-link `?status=PENDING` từ S08) + tìm tên/chuyên môn/khu vực; cột phải chi tiết đơn (gắn nhãn *riêng tư*, lịch sử từ chối trước đó) + form duyệt/từ chối cho đơn `PENDING`.
- **Làm được gì:** Lọc/tìm đơn, duyệt hoặc từ chối đơn `PENDING` (3 bảng atomic). **Nút chính duy nhất:** nút quyết định trong panel phải.
- **Kiểm nhập:** `decision` ∈ `{APPROVED, REJECTED}`; khi `REJECTED` bắt buộc `reason` 1–1000 ký tự.
- **Dùng lại:** `TeacherApplicationReviewPage` (`features/classes/index.js`).

### S12 Nhật ký thao tác — Audit Log (`/admin/account/audit`)
- **Hiện gì:** Hàng lọc 5 tiêu chí trên desktop (`.auditFilterRow`: *Người thực hiện*, *Loại thao tác* 12 mã, *Loại đối tượng* 6 mã, *Từ ngày*, *Đến ngày*), badge `?target_user_id=` khi nhảy từ S09, thanh đếm nhanh theo loại hành động, nút *Xuất CSV* gom toàn bộ trang, bảng `<Table>` chỉ đọc và `<Dialog>` xem chi tiết đầy đủ (`BR-34`).
- **Làm được gì:** Tra cứu, lọc đa tiêu chí, xem chi tiết, xuất CSV (không sửa/xóa). **Nút chính duy nhất:** không có.
- **Dùng lại:** `AsyncState`, `Badge`, `Button`, `Dialog`, `Select`, `Table`, `TextField` (`shared/ui`); `shared/lib/formatDate`.

### S13 Dữ liệu & Quyền riêng tư (`/:role/account/privacy`)
- **Hiện gì:** Màn riêng dành cho `learner` và `teacher` (tách khỏi S05): 4 thẻ KPI thống kê dữ liệu học (`mastery`, `practice_attempt`, `exam_attempt`, `submission`) từ `GET /api/v1/account/me?view=FULL`, cụm nút *Xem trước JSON*, *Tải sao lưu (.json)*, xuất CSV từng bảng, và vùng *Xóa tài khoản chờ 30 ngày* với quy trình 2 bước (nhập đúng email đang đăng nhập để xác nhận trước khi gọi `DELETE /api/v1/account/me`).
- **Làm được gì:** Kiểm tra thống kê dữ liệu học, sao lưu JSON/CSV, gửi yêu cầu xóa tài khoản 30 ngày an toàn. **Nút chính duy nhất:** không có (nút xóa dùng `variant="danger"`).
- **Dùng lại:** `AsyncState`, `Button`, `Dialog`, `TextField` (`shared/ui`).

---

## 5. Tiêu chí nghiệm thu (EARS)

- [x] WHEN người dùng mở S01/S02 THE UI SHALL hiển thị `GuestLayout` 2 cột không có sidebar và không hiện dropdown đổi vai trò xem trước.
- [x] IF `POST /api/v1/auth/session` trả `401 INVALID_CREDENTIALS` THEN THE UI SHALL hiển thị `message` dưới form và giữ lại ô Email.
- [x] IF `POST /api/v1/auth/session` trả `409 ACCOUNT_PENDING_DELETION` THEN THE UI SHALL mở Dialog cho phép bấm *Hủy yêu cầu xóa* (`cancel_deletion: true`).
- [x] WHEN người dùng bấm nút Google trên S01/S02 THE UI SHALL gọi `POST /api/v1/auth/session` kèm `google_credential`; IF API trả `403 GOOGLE_LOGIN_FORBIDDEN` THEN THE UI SHALL hiển thị `message` giải thích tài khoản nhân sự chỉ dùng mật khẩu.
- [x] WHILE `must_change_password = true` THE UI SHALL chuyển người dùng sang S06 và chặn truy cập S05/S13 cho tới khi đổi mật khẩu xong.
- [x] WHEN tài khoản Google chưa có mật khẩu mở S06 THE UI SHALL ẩn ô *Mật khẩu hiện tại*.
- [x] WHEN người dùng chọn ảnh > 2 MB hoặc sai định dạng ở S05 THE UI SHALL báo lỗi ngay cạnh ô tải ảnh và không gửi request.
- [x] WHEN người dùng xác nhận xóa tài khoản 2 bước ở S13 THE UI SHALL gọi `DELETE /api/v1/account/me`, xóa phiên và chuyển về S01; WHEN bấm *Tải dữ liệu (JSON)* THE UI SHALL gọi `GET /api/v1/account/me?view=FULL` và tải tệp `.json` về máy.
- [x] WHEN người dùng bấm *Đánh dấu tất cả đã đọc* ở S07 THE UI SHALL gọi `PATCH /api/v1/notifications` (`{ all: true }`) và đưa badge chưa đọc trên topbar về `0`; thông báo chỉ hiển thị sự kiện thuộc vai trò hiện tại.
- [x] WHEN Admin mở `/admin/account/dashboard` THE UI SHALL hiển thị S08 Dashboard Admin với đủ 5 nhóm số liệu kèm deep-link sang 5 tab của S09 và S11.
- [x] IF `PATCH /api/v1/admin/accounts/{id}` trả `409 LAST_ACTIVE_ADMIN` THEN THE UI SHALL hiển thị `message` trong dialog và giữ nguyên trạng thái `ACTIVE`.
- [x] WHEN Admin lọc S11 sang trạng thái khác `PENDING` THE UI SHALL hiển thị chi tiết ở chế độ chỉ đọc; WHEN duyệt/từ chối đơn `PENDING` thành công THE UI SHALL giảm badge số đơn chờ đi `1`.
- [x] WHEN Admin lọc S12 theo `actor`, `action`, `target_user_id`, `from`–`to` THE UI SHALL gọi `GET /api/v1/admin/audit-logs`, hiển thị thời gian UTC+7 và không có bất kỳ nút sửa/xóa nào.
- [x] WHILE đang tải ở bất kỳ màn nào THE UI SHALL hiển thị `AsyncState(loading)` tĩnh (không shimmer) và vô hiệu hóa nút submit.

---

## 6. Ngoài phạm vi

- Màn hình Góp ý chung (`FR-112` — chưa có bảng DB trong phase 1).
- Tạm ngưng/khôi phục giáo viên (`FR-702` phần 2 — thuộc BF-05), hậu kiểm nội dung (`FR-610` — BF-04), báo lỗi nội dung (`FR-208` — BF-03).

---

## Câu hỏi mở

| # | Câu hỏi | Trả lời |
|---|---|---|
| 1 | Khi chạy chưa có backend, có ẩn dropdown *"Vai trò xem trước"* ở màn Auth Guest không? | **Đã chốt:** `GuestLayout` `authSplit` trên S01/S02/S03 luôn ẩn sidebar và dropdown xem trước; chỉ giữ preview cục bộ cho luồng học khi offline. |
| 2 | Có tái sử dụng `TeacherApplicationReviewPage` ở `features/classes/index.js` không? | **Đã chốt:** giữ nguyên nguồn tại `features/classes/index.js` (thuộc ranh giới BF-05), `AccountFlowPage` / `router.jsx` gọi lại trực tiếp và deep-link từ Dashboard với `?status=PENDING`. |
