# Spec màn hình: BF-01 Tài khoản, Thông báo và Quản trị

**Phiên bản:** 0.2.0 · **Trạng thái:** Updated · **Ngày:** 17/12/2026
**Người viết:** Thành viên 1 (BF-01) · **Người duyệt:** <chưa duyệt>
**Tính năng:** `features/account` *(và tái sử dụng `TeacherApplicationReviewPage` qua `features/classes/index.js`)*
**FR:** FR-101..FR-111, FR-702 (duyệt/từ chối), FR-808, FR-809 · **BR:** BR-01..BR-10, BR-16, BR-28, BR-34
**Spec lõi:** `specs/004-api-bf01/spec.md` · **OpenAPI:** `docs/api/bf01-account.openapi.yaml`, `docs/api/bf01-password-reset.openapi.yaml`, `docs/api/bf01-admin.openapi.yaml`, `docs/api/bf05-teacher-applications.openapi.yaml`

---

## 1. Mục tiêu

Bao quát toàn bộ **15 màn hình (`S01`–`S15`)** của luồng BF-01 theo bố cục mới (`GuestLayout` 2 cột + `WorkspaceLayout`): Khách đăng ký, đăng nhập (email/mật khẩu hoặc Google) và khôi phục mật khẩu OTP; 4 vai trò sau đăng nhập quản lý hồ sơ/avatar/cài đặt học, đổi mật khẩu, xem và lọc thông báo, xuất JSON và yêu cầu/hủy xóa tài khoản 30 ngày; Admin theo dõi Dashboard 5 chỉ số, quản lý tài khoản, duyệt đơn giáo viên và tra cứu nhật ký thao tác (`audit_log`).

---

## 2. Màn hình

| Mã | Tên | Route | Vai trò thấy | FR | Endpoint dùng |
|---|---|---|---|---|---|
| S01 | Đăng nhập | `/guest/account/login` | Guest | FR-102, FR-103 | `POST /api/v1/auth/session` |
| S02 | Đăng ký & Xác minh OTP email | `/guest/account/register` | Guest | FR-101, FR-103 | `POST /api/v1/accounts`, `PATCH /api/v1/accounts`, `POST /api/v1/auth/session` |
| S03 | Quên mật khẩu & OTP | `/guest/account/recover` | Guest | FR-105 | `POST /api/v1/auth/password-reset`, `PATCH /api/v1/auth/password-reset` |
| S04 | Đổi mật khẩu (thường / bắt buộc lần đầu / Google) | `/:role/account/change-password` | Learner, Teacher, CM, Admin | FR-106 | `PATCH /api/v1/account/me` *(hoặc `POST /api/v1/account/password`)* |
| S05 | Hủy yêu cầu xóa tài khoản (Dialog 30 ngày) | `/guest/account/login` *(dialog khi `409`)* | TK `PENDING_DELETION` | FR-108 | `POST /api/v1/auth/session` (`cancel_deletion: true`) |
| S06 | Onboarding chọn cấp & mục tiêu | `/learner/account/onboarding` | Learner (`current_level = null`) | FR-107 | `GET /api/v1/account/me`, `PATCH /api/v1/account/me` |
| S07 | Hồ sơ, Ảnh đại diện & Trạng thái bảo mật | `/:role/account/profile` *(khối Hồ sơ)* | Learner, Teacher, CM, Admin | FR-107 | `GET /api/v1/account/me`, `PATCH /api/v1/account/me`, `POST /api/v1/account/me/avatar` |
| S08 | Cài đặt học, Xem trước/Xuất JSON & Xóa tài khoản | `/:role/account/profile` *(khối Cài đặt & Dữ liệu)* | Learner, Teacher, CM, Admin | FR-104, FR-107, FR-108, FR-109 | `PATCH /api/v1/account/me`, `GET /api/v1/account/me?view=FULL`, `DELETE /api/v1/account/me`, `DELETE /api/v1/auth/session` |
| S09 | Trung tâm Thông báo & Chuông xem nhanh Topbar | `/:role/account/notifications` + Topbar | Learner, Teacher, CM, Admin | FR-809 | `GET /api/v1/notifications`, `PATCH /api/v1/notifications` |
| S10 | Dashboard Admin (5 chỉ số, Biểu đồ DAU SVG, Xuất CSV) | `/admin` | Admin | FR-808 | `GET /api/v1/admin/dashboard` |
| S11 | Danh sách tài khoản, Nhập CM (`.csv`) & Xuất CSV | `/admin/account/admin` | Admin | FR-110 | `GET /api/v1/admin/accounts`, `POST /api/v1/admin/accounts/import`, `PATCH /api/v1/admin/accounts/{id}` |
| S12 | Chi tiết tài khoản & Lịch sử thao tác | `/admin/account/admin` *(panel chi tiết)* | Admin | FR-110 | `GET /api/v1/admin/accounts`, `GET /api/v1/admin/audit-logs` |
| S13 | Danh sách đơn giáo viên | `/admin/account/teacher-requests` | Admin | FR-702 | `GET /api/v1/admin/teacher-applications` |
| S14 | Chi tiết & Duyệt / Từ chối đơn GV | `/admin/account/teacher-requests` *(panel phải)* | Admin | FR-702 | `GET /api/v1/admin/teacher-applications/{id}`, `PATCH /api/v1/admin/teacher-applications/{id}` |
| S15 | Nhật ký thao tác (Audit Log) & Xuất CSV | `/admin/account/audit` | Admin | FR-111 | `GET /api/v1/admin/audit-logs` |

---

## 3. Luồng

### 3.1. Xác thực & Tài khoản cá nhân (`S01`–`S09`)

```mermaid
flowchart TD
  HOME["Trang chủ Guest (/)"] -->|"Đăng nhập"| S01["S01 Đăng nhập"]
  HOME -->|"Bắt đầu học"| S02["S02 Đăng ký"]

  S02 -->|"Tạo TK xong"| S01
  S01 -->|"Quên mật khẩu?"| S03["S03 Quên MK & OTP"]
  S03 -->|"Đặt lại MK xong"| S01

  S01 -->|"409 ACCOUNT_PENDING_DELETION"| S05["S05 Dialog Hủy xóa 30 ngày"]
  S05 -->|"Hủy yêu cầu xóa"| DASH["Dashboard theo Role"]
  S05 -->|"Quay lại"| S01

  S01 -->|"must_change_password = true"| S04["S04 Đổi MK bắt buộc lần đầu"]
  S04 -->|"Đổi xong"| DASH

  S01 -->|"Learner current_level = null"| S06["S06 Onboarding"]
  S06 -->|"Bắt đầu hành trình"| DASH

  S01 -->|"Đăng nhập thành công"| DASH
  DASH -->|"Teacher chuyển chế độ"| L_DASH["Không gian học (Learner)"]

  DASH --> S07["S07 Hồ sơ & Ảnh đại diện"]
  S07 --> S08["S08 Cài đặt, Xuất JSON & Xóa TK"]
  DASH --> S04
  DASH --> S09["S09 Trung tâm Thông báo"]

  S08 -->|"Gửi yêu cầu xóa / Đăng xuất"| HOME
  S09 -->|"Bấm Mở nội dung"| LINK["Đích link_path (BF-02..05)"]
```

### 3.2. Quản trị hệ thống — Admin (`S10`–`S15`)

```mermaid
flowchart TD
  S10["S10 Dashboard Admin (FR-808)"] -->|"Xem tài khoản"| S11["S11 Danh sách tài khoản"]
  S10 -->|"Đơn GV chờ duyệt"| S13["S13 Danh sách đơn giáo viên"]
  S10 -->|"Xem nhật ký"| S15["S15 Nhật ký thao tác"]
  S10 -->|"Nội dung chưa hậu kiểm"| MOD["Hậu kiểm nội dung (BF-04)"]
  S10 -->|"Báo lỗi OPEN"| REP["Báo lỗi nội dung (BF-03)"]

  S11 -->|"Bấm tên TK / Chi tiết"| S12["S12 Chi tiết 1 tài khoản"]
  S11 -->|"Bấm Tạo nhân sự"| S12M["S12 Modal Tạo CM / Admin"]
  S12 -->|"Vô hiệu hóa / Kích hoạt / Mở khóa"| DLG1["Dialog xác nhận hành động"]
  DLG1 -->|"Ghi audit_log"| S11

  S13 -->|"Chọn 1 đơn"| S14["S14 Chi tiết & Duyệt / Từ chối đơn GV"]
  S14 -->|"Duyệt / Từ chối"| DLG2["Cập nhật 3 bảng + Giảm badge"]
  DLG2 --> S13

  S15 -->|"Bấm Chi tiết"| S15D["Dialog Chi tiết 1 dòng Audit Log"]
```

---

## 4. Chi tiết từng màn

### S01 Đăng nhập
- **Hiện gì:** `GuestLayout` 2 cột (`authSplit`, không sidebar, không footer). Cột trái: tiêu đề *"Chào bạn trở lại"*, banner xác nhận nếu có `?registered`, ô Email, ô Mật khẩu kèm nút *Hiện/Ẩn* và link *Quên mật khẩu?*, nút chính *Đăng nhập*, nút phụ *Tiếp tục với Google*, link chuyển sang S02. Cột phải: thẻ minh họa Kanji `日` (`lang="ja"`).
- **Làm được gì:** Đăng nhập email/mật khẩu hoặc Google, ẩn/hiện mật khẩu, sang S02/S03. **Nút chính duy nhất:** `Đăng nhập`.
- **Trạng thái:** tải: disable nút submit · rỗng: không áp dụng · lỗi: hiện `message` dưới form (không lộ email tồn tại theo BR-05), giữ lại email · không quyền: nếu đã có phiên thì tự chuyển Dashboard theo role.
- **Kiểm nhập:** `email` ≤ 254; `password` ≤ 72 byte UTF-8.
- **Dùng lại:** `Button`, `TextField`, `Dialog` (`shared/ui`); `GuestLayout`.

### S02 Đăng ký & Xác minh OTP email
- **Hiện gì:** `GuestLayout` 2 cột (`authSplit`). Cột trái: tiêu đề *"Tạo tài khoản"*, ô Họ và tên, ô Email, ô Mật khẩu (nút *Hiện/Ẩn* + **checklist độ mạnh mật khẩu real-time**: `≥ 8 ký tự`, `Có chữ`, `Có số`, `≤ 72 byte`), nút chính *Tạo tài khoản*, nút Google Identity Services, link sang S01. Sau khi tạo xong (khi bật SMTP): bước nhập OTP 6 số kèm **đồng hồ đếm ngược 10:00** và nút *Gửi lại mã*. Cột phải: thẻ Kanji `日`.
- **Làm được gì:** Tạo Learner mới bằng email/mật khẩu hoặc Google. **Nút chính duy nhất:** `Tạo tài khoản`.
- **Trạng thái:** tải: disable nút · rỗng: không áp dụng · lỗi: hiện `message` (`EMAIL_ALREADY_EXISTS`, `INVALID_INPUT`) dưới form, giữ lại tên & email · không quyền: không áp dụng.
- **Kiểm nhập:** `full_name` 1–100; `email` ≤ 254; `password` ≥ 8 ký tự, chữ + số, ≤ 72 byte.
- **Dùng lại:** `Button`, `TextField` (`shared/ui`).

### S03 Quên mật khẩu & OTP
- **Hiện gì:** `GuestLayout` căn giữa (`authRecover`). Bước 1: ô Email + nút *Gửi mã xác nhận* (sau gửi đổi thành nút phụ *Gửi mã mới* + **đếm ngược 10:00** + thông báo chung không lộ email). Bước 2: ô OTP 6 số (`inputMode="numeric"`), ô Mật khẩu mới kèm **checklist độ mạnh mật khẩu real-time**, nút chính *Đặt lại mật khẩu*. Khi xong: thông báo + link về S01.
- **Làm được gì:** Yêu cầu OTP, gửi lại mã mới, xác nhận đặt lại mật khẩu. **Nút chính duy nhất:** `Gửi mã xác nhận` / `Đặt lại mật khẩu`.
- **Trạng thái:** tải: disable nút · rỗng: không áp dụng · lỗi: hiện `message` (`INVALID_OR_EXPIRED_OTP`, `RATE_LIMITED`) cạnh form · không quyền: không áp dụng.
- **Kiểm nhập:** `email` ≤ 254; `otp` `[0-9]{6}`; `new_password` ≥ 8 ký tự, chữ + số, ≤ 72 byte.
- **Dùng lại:** `Button`, `TextField` (`shared/ui`).

### S04 Đổi mật khẩu (thường / lần đầu / Google)
- **Hiện gì:** `WorkspaceLayout`. Banner giải thích nếu `must_change_password = true` (ẩn các mục điều hướng khác). Form: ô *Mật khẩu hiện tại* (**ẩn** nếu tài khoản Google có `has_password = false`), ô *Mật khẩu mới*, nút chính *Đổi mật khẩu* (hoặc *Tạo mật khẩu*), nút phụ *Tiếp tục*, nút chữ *Đăng xuất*.
- **Làm được gì:** Đổi mật khẩu, hoàn tất đổi lần đầu, hoặc đặt mật khẩu cho acc Google. **Nút chính duy nhất:** `Đổi mật khẩu`.
- **Trạng thái:** tải: disable nút · rỗng: không áp dụng · lỗi: hiện `message` dưới form · không quyền: 401 → `AsyncState(forbidden)` + link S01.
- **Kiểm nhập:** `current_password` bắt buộc khi `has_password = true`; `new_password` ≥ 8 ký tự, chữ + số, ≤ 72 byte.
- **Dùng lại:** `AsyncState`, `Button`, `TextField` (`shared/ui`).

### S05 Hủy yêu cầu xóa tài khoản (Dialog trên S01)
- **Hiện gì:** Native `<dialog>` mở trên S01 khi nhận `409 ACCOUNT_PENDING_DELETION`: tiêu đề *"Tài khoản đang chờ xóa"*, mốc gửi yêu cầu & hạn cuối hủy (UTC+7), nút phụ *Quay lại đăng nhập* và nút chính *Hủy yêu cầu xóa*.
- **Làm được gì:** Hủy yêu cầu xóa để khôi phục `ACTIVE` và vào Dashboard, hoặc đóng dialog. **Nút chính duy nhất:** `Hủy yêu cầu xóa`.
- **Trạng thái:** tải: disable 2 nút · lỗi: hiện `message` trong dialog · không quyền: đóng dialog nếu quá hạn 30 ngày.
- **Kiểm nhập:** Nhấn Esc đóng dialog.
- **Dùng lại:** `Dialog`, `Button` (`shared/ui`); `shared/lib/formatDate`.

### S06 Onboarding lần đầu
- **Hiện gì:** `WorkspaceLayout` (`/learner/account/onboarding`): Họ tên, *Cấp đang học* (`Nhập môn`, `N5`, `N4` — bắt buộc), *Mục tiêu mỗi ngày* (`1–20`), tùy chọn đọc/viết, nút chính *Bắt đầu hành trình*.
- **Làm được gì:** Lưu thiết lập ban đầu và chuyển sang Dashboard Learner. **Nút chính duy nhất:** `Bắt đầu hành trình`.
- **Trạng thái:** tải: `AsyncState(loading)` · rỗng: không áp dụng · lỗi: `AsyncState(error)` + *Thử lại* · không quyền: chỉ Learner; 401 → link S01.
- **Kiểm nhập:** `current_level` ∈ `{INTRO, N5, N4}`; `daily_goal` `1..20`.
- **Dùng lại:** `AsyncState`, `Button`, `Select`, `TextField` (`shared/ui`).

### S07 Hồ sơ, Ảnh đại diện & Trạng thái bảo mật
- **Hiện gì:** Khối đầu tiên của `/:role/account/profile`: ảnh đại diện hiện tại (đồng bộ lên góc trên phải `PortalLayout`), input chọn file (`accept=".png,.jpg,.jpeg"`, JPG/PNG ≤ 2 MB), nút phụ *Xóa ảnh*, họ tên, email, `<Badge>` xác minh email, **Thẻ trạng thái bảo mật** (phương thức đăng nhập `Mật khẩu` / `Google`, đăng nhập gần nhất `last_login_at`, ngày tham gia `created_at`), và nút chuyển chế độ Teacher ↔ Learner (nếu `is_teacher = true`).
- **Làm được gì:** Upload/xóa ảnh đại diện, xem trạng thái xác minh, đổi chế độ Teacher ↔ Learner. **Nút chính duy nhất:** dành cho nút *Lưu cài đặt* ở S08.
- **Trạng thái:** tải: disable input khi upload · rỗng: avatar mặc định · lỗi: hiện `message` (`INVALID_AVATAR_FILE`) cạnh ô tải ảnh · không quyền: 401 → link S01; `must_change_password = true` → S04.
- **Kiểm nhập:** Kiểm định dạng JPG/PNG và ≤ 2 MB phía client (backend kiểm magic bytes).
- **Dùng lại:** `Badge`, `Button`, `TextField`, `AsyncState` (`shared/ui`).

### S08 Cài đặt học, Xem trước/Xuất JSON & Xóa tài khoản
- **Hiện gì:** Khối 2 & 3 của `/:role/account/profile`:
  - *Tùy chọn học tập:* Họ tên, Cấp đang học, **Thanh trượt Mục tiêu mỗi ngày (`1..20`)**, **2 nút chọn kiểu Lưới viết** (`Đường chữ thập` / `Lưới trống`), các checkbox hiển thị/gợi nét, nút chính *Lưu cài đặt*, nút phụ *Đặt lại mặc định*, nút phụ *Đăng xuất*.
  - *Dữ liệu cá nhân:* nút phụ *Xem trước dữ liệu JSON* (mở `<Dialog>` xem cấu trúc 5 bảng) + *Tải dữ liệu (JSON)*, nút nguy hiểm *Yêu cầu xóa tài khoản* mở `<Dialog>` xác nhận.
- **Làm được gì:** Lưu 7 cài đặt học, tải tệp `.json`, đăng xuất, gửi yêu cầu xóa tài khoản. **Nút chính duy nhất:** `Lưu cài đặt`.
- **Trạng thái:** tải: disable nút tương ứng · lỗi: hiện `message` cạnh khối thao tác · không quyền: 401 → link S01.
- **Kiểm nhập:** `full_name` 1–100; `daily_goal` 1–20; `writing_grid` ∈ `{CROSS, PLAIN}`.
- **Dùng lại:** `Button`, `Dialog`, `Select`, `TextField` (`shared/ui`).

### S09 Trung tâm Thông báo & Chuông Topbar
- **Hiện gì:** `WorkspaceLayout` (`/notifications`), kèm **badge số chưa đọc** trên icon chuông Topbar (bấm mở **popover xem nhanh 5 thông báo mới nhất** + nút *Đọc tất cả* + link *Xem tất cả*). Trang chính: bộ lọc trạng thái (*Tất cả* / *Chưa đọc*), bộ lọc nhóm `event_type` (11 loại), nút phụ *Đánh dấu tất cả đã đọc*, danh sách kèm thời gian UTC+7 và link `link_path`.
- **Làm được gì:** Lọc, đánh dấu 1 mục hoặc tất cả đã đọc, điều hướng theo `link_path`. **Nút chính duy nhất:** không có.
- **Trạng thái:** tải: `AsyncState(loading)` · rỗng: `AsyncState(empty)` *"Bạn chưa có thông báo nào."* (hoặc *"Không có thông báo khớp bộ lọc."* + *Xóa bộ lọc*) · lỗi: `AsyncState(error)` + *Thử lại* · không quyền: 401 → link S01.
- **Kiểm nhập:** `unread_only` (bool), `event_type` (11 mã hợp lệ), `page`, `page_size`.
- **Dùng lại:** `AsyncState`, `Badge`, `Button`, `Select` (`shared/ui`); `shared/lib/formatDate`.

### S10 Dashboard Admin (`FR-808`)
- **Hiện gì:** Trang chủ Admin (`/admin`, `data-theme="admin"`), gồm 5 khối số liệu kèm **thanh tỷ lệ vai trò**, **biểu đồ cột DAU 7/30 ngày (SVG thuần)** (kèm chế độ xem bảng) và nút phụ **Xuất báo cáo (.csv)** + *Làm mới*.
- **Làm được gì:** Xem nhanh 5 chỉ số, chuyển khoảng DAU `7`/`30` ngày, bấm vào từng hàng đợi, làm mới. **Nút chính duy nhất:** không có (chỉ có nút phụ *Làm mới*).
- **Trạng thái:** tải: `AsyncState(loading)` · rỗng: hiện số `"0"`, DAU rỗng ghi *"Chưa có hoạt động trong khoảng thời gian này."* · lỗi: `AsyncState(error)` + *Thử lại* · không quyền: 403 → `AsyncState(forbidden)`.
- **Kiểm nhập:** `days` ∈ `{7, 30}`.
- **Dùng lại:** `AsyncState`, `Badge`, `Button`, `Table` (`shared/ui`); `shared/lib/formatDate`.

### S11 Danh sách tài khoản, Nhập CM (`.csv`) & Xuất CSV (`FR-110`)
- **Hiện gì:** Nút phụ *Tải file mẫu (.csv)*, nút phụ *Xuất CSV*, và nút chính *Nhập Biên tập viên (.csv)* (tạo hàng loạt `CONTENT_MANAGER` nguyên tử 1 transaction, hiển thị bảng lỗi từng dòng nếu có). Bộ lọc: ô tìm tên/email, select *Vai trò*, select *Trạng thái*, checkbox *Chỉ tài khoản đang khóa tạm*. Bảng `<Table>` + thao tác *Vô hiệu hóa* / *Kích hoạt* / *Mở khóa tạm* + phân trang.
- **Làm được gì:** Tìm, lọc đa tiêu chí, phân trang, mở S12, nhập hàng loạt `CONTENT_MANAGER` từ Excel (`.csv`), xuất CSV, thao tác trạng thái có xác nhận. **Nút chính duy nhất:** `Nhập Biên tập viên (.csv)`.
- **Trạng thái:** tải: `AsyncState(loading)` · rỗng: `AsyncState(empty)` *"Không có tài khoản khớp bộ lọc."* + *Xóa bộ lọc* · lỗi: `AsyncState(error)` + *Thử lại* · không quyền: 403 → `AsyncState(forbidden)`.
- **Kiểm nhập:** `q` ≤ 100; lý do vô hiệu hóa ≤ 1000.
- **Dùng lại:** `AsyncState`, `Badge`, `Button`, `Dialog`, `Select`, `Table`, `TextField` (`shared/ui`).

### S12 Chi tiết tài khoản (`FR-110`)
- **Hiện gì:** Panel Chi tiết hiển thị họ tên, email, vai trò, trạng thái, `email_verified`, `must_change_password`, số lần sai MK & `locked_until` (UTC+7), `last_login_at`, `created_at`, trạng thái đơn GV mới nhất, bảng `audit_log` gần nhất lên user này, cụm nút hành động (*Vô hiệu hóa* / *Kích hoạt lại* / *Mở khóa tạm*).
- **Làm được gì:** Xem đầy đủ lịch sử/trạng thái tài khoản và thực hiện khóa/mở khóa. **Nút chính duy nhất:** không có.
- **Trạng thái:** tải: `AsyncState(loading)` · lỗi: hiện `message` (`EMAIL_ALREADY_EXISTS`, `LAST_ACTIVE_ADMIN`) ngay trong modal/panel, giữ dữ liệu đã nhập · không quyền: 403 → `AsyncState(forbidden)`.
- **Kiểm nhập:** `full_name` 1–100; `email` ≤ 254; `account_type` ∈ `{CONTENT_MANAGER, ADMIN}`; `temporary_password` ≥ 8 ký tự, chữ + số, ≤ 72 byte.
- **Dùng lại:** `AsyncState`, `Badge`, `Button`, `Dialog`, `Select`, `Table`, `TextField` (`shared/ui`); `shared/lib/formatDate`.

### S13 & S14 Danh sách & Chi tiết Duyệt đơn giáo viên (`FR-702`)
- **Hiện gì:** Bố cục 2 cột + badge đếm số đơn `PENDING` trên menu. Cột trái (S13): lọc đủ 5 trạng thái (`PENDING` mặc định, `APPROVED`, `REJECTED`, `SUSPENDED`, `WITHDRAWN`, `Tất cả`) + ô tìm kiếm tên/chuyên môn/khu vực + danh sách đơn. Cột phải (S14): chi tiết đơn (gắn nhãn *riêng tư* cho trường ẩn, lý do từ chối lần trước nếu có); riêng đơn `PENDING` hiện form chọn *Duyệt đơn* / *Từ chối*, ô *Lý do* (bắt buộc khi từ chối), nút chính đổi nhãn rõ theo lựa chọn (*Duyệt đơn* / *Từ chối đơn*).
- **Làm được gì:** Lọc/tìm đơn ở mọi trạng thái, xem chi tiết, duyệt hoặc từ chối đơn `PENDING`. **Nút chính duy nhất:** nút quyết định trong S14.
- **Trạng thái:** tải: `AsyncState(loading)` riêng cho danh sách & chi tiết · rỗng: `AsyncState(empty)` *"Không có đơn giáo viên khớp bộ lọc."* · lỗi: `AsyncState(error)` + *Thử lại* · không quyền: 403 → `AsyncState(forbidden)`.
- **Kiểm nhập:** `decision` ∈ `{APPROVED, REJECTED}`; khi `REJECTED` bắt buộc `reason` 1–1000 ký tự.
- **Dùng lại:** `AsyncState`, `Badge`, `Button`, `Select`, `TextField` (`shared/ui`); `TeacherApplicationReviewPage` qua `features/classes/index.js`.

### S15 Nhật ký thao tác — Audit Log (`FR-111`)
- **Hiện gì:** Bộ lọc 3 tiêu chí tách biệt: (1) *Người thực hiện*, (2) *Loại thao tác* (12 mã `action`), (3) *Khoảng thời gian* (`Từ ngày` – `Đến ngày` UTC+7) + nút *Xóa bộ lọc* + nút phụ **Xuất CSV**. Bảng `<Table>` chỉ đọc: Thời gian, Người thao tác, Hành động (`<Badge>`), Đối tượng (từ 6 cột `target_*_id`), Lý do rút gọn, nút chữ *Chi tiết* mở `<Dialog>` xem đầy đủ. Thanh phân trang.
- **Làm được gì:** Tra cứu, lọc, phân trang, xem chi tiết 1 log (không có thao tác sửa/xóa theo `BR-34`). **Nút chính duy nhất:** không có.
- **Trạng thái:** tải: `AsyncState(loading)` · rỗng: `AsyncState(empty)` *"Chưa có nhật ký thao tác khớp bộ lọc."* + *Xóa bộ lọc* · lỗi: `AsyncState(error)` + *Thử lại* · không quyền: 403 → `AsyncState(forbidden)`.
- **Kiểm nhập:** `from <= to`; `action` thuộc 12 mã hợp lệ; `page >= 1`.
- **Dùng lại:** `AsyncState`, `Badge`, `Button`, `Dialog`, `Select`, `Table`, `TextField` (`shared/ui`); `shared/lib/formatDate`.

---

## 5. Tiêu chí nghiệm thu (EARS)

- [ ] WHEN người dùng mở S01/S02 THE UI SHALL hiển thị `GuestLayout` 2 cột không có sidebar và không hiện dropdown đổi vai trò xem trước.
- [ ] IF `POST /api/v1/auth/login` trả `401 INVALID_CREDENTIALS` THEN THE UI SHALL hiển thị `message` dưới form và giữ lại ô Email.
- [ ] IF `POST /api/v1/auth/login` trả `409 ACCOUNT_PENDING_DELETION` THEN THE UI SHALL mở Dialog S05 cho phép bấm *Hủy yêu cầu xóa*.
- [ ] WHEN người dùng bấm *Tiếp tục với Google* trên S01/S02 THE UI SHALL gọi `POST /api/v1/auth/google`; IF API trả `403 GOOGLE_LOGIN_NOT_ALLOWED` THEN THE UI SHALL hiển thị `message` giải thích tài khoản nhân sự chỉ dùng mật khẩu.
- [ ] WHILE `must_change_password = true` THE UI SHALL chuyển người dùng sang S04 và chặn truy cập S07/S08 cho tới khi đổi mật khẩu xong.
- [ ] WHEN tài khoản Google chưa có mật khẩu mở S04 THE UI SHALL ẩn ô *Mật khẩu hiện tại*.
- [ ] WHEN người dùng chọn ảnh > 2 MB hoặc sai định dạng ở S07 THE UI SHALL báo lỗi ngay cạnh ô tải ảnh và không gửi request.
- [ ] WHEN người dùng xác nhận xóa tài khoản ở S08 THE UI SHALL gọi `POST /api/v1/account/deletion`, xóa phiên và chuyển về S01; WHEN bấm *Xuất dữ liệu học (JSON)* THE UI SHALL tải tệp `.json` về máy.
- [ ] WHEN người dùng bấm *Đánh dấu tất cả đã đọc* ở S09 THE UI SHALL gọi `PATCH /api/v1/notifications/read-all` và đưa badge chưa đọc trên topbar về `0`.
- [ ] WHEN Admin mở `/admin` THE UI SHALL hiển thị S10 Dashboard Admin với đủ 5 nhóm số liệu từ `GET /api/v1/admin/dashboard`.
- [ ] IF `POST /api/v1/admin/accounts/{id}/deactivate` trả `409 LAST_ACTIVE_ADMIN` THEN THE UI SHALL hiển thị `message` trong dialog và giữ nguyên trạng thái `ACTIVE`.
- [ ] WHEN Admin lọc S13 sang trạng thái khác `PENDING` THE UI SHALL hiển thị chi tiết S14 ở chế độ chỉ đọc; WHEN duyệt/từ chối đơn `PENDING` thành công THE UI SHALL giảm badge số đơn chờ đi `1`.
- [ ] WHEN Admin lọc S15 theo `actor`, `action`, `from`–`to` THE UI SHALL gọi `GET /api/v1/admin/audit-logs`, hiển thị thời gian UTC+7 và không có bất kỳ nút sửa/xóa nào.
- [ ] WHILE đang tải ở bất kỳ màn nào THE UI SHALL hiển thị `AsyncState(loading)` tĩnh (không shimmer) và vô hiệu hóa nút submit.

---

## 6. Ngoài phạm vi

- Màn hình Góp ý chung (`FR-112` — chưa có bảng DB trong phase 1).
- Tạm ngưng/khôi phục giáo viên (`FR-702` phần 2 — thuộc BF-05), hậu kiểm nội dung (`FR-610` — BF-04), báo lỗi nội dung (`FR-208` — BF-03).

---

## Câu hỏi mở

| # | Câu hỏi | Trả lời |
|---|---|---|
| 1 | Khi chạy chưa có backend, có bật/tắt dropdown *"Vai trò xem trước"* bằng biến môi trường `VITE_ENABLE_PREVIEW_ROLES` không? | *(chờ chốt)* |
| 2 | Có giữ `TeacherApplicationReviewPage` ở `features/classes/index.js` và xóa bản demo trùng trong `AdminPage.jsx` không? | *(chờ chốt)* |
