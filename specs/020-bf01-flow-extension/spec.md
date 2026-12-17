# Spec: BF-01 mở rộng luồng khép kín, Staging Import & Tự động hóa

**Phiên bản:** 0.2.0 · **Trạng thái:** Implemented · **Ngày:** 17/12/2026
**Người viết:** Thành viên 1 (BF-01) · **Người duyệt:** Chủ luồng BF-01
**Tính năng:** `features/account` · **FR:** FR-101 đến FR-111, FR-702 (duyệt/từ chối), FR-808, FR-809 · **BR:** BR-01 đến BR-10, BR-28, BR-34
**Hợp đồng API tái sử dụng:** `specs/004-api-bf01/openapi.yaml`, `docs/api/bf01-account.openapi.yaml`, `docs/api/bf01-password-reset.openapi.yaml`, `docs/api/bf05-teacher-applications.openapi.yaml`
**Nền:** `specs/004-api-bf01/` (nhánh `Cuongphhe`, đã cài đặt tới commit `be2b138`). Spec này **không đổi CSDL** và **không tạo thêm API endpoint mới**.

---

## 1. Mục tiêu

BF-01 hiện đã có 12 màn hình nhưng còn vận hành rời rạc: các thẻ trên Dashboard chưa bấm nhảy sang màn lọc sẵn; nhập CSV Biên tập viên mới dừng ở popup xem trước chỉ đọc (sai phải quay về Excel sửa); chưa tách rõ trực quan **tài khoản bị tạm khóa 15 phút** vs **tài khoản bị khóa (`INACTIVE`)**; gửi lại OTP chưa có cooldown 60 giây; và màn Thông báo chưa lọc `event_type` theo vai trò dẫn tới nguy cơ bấm `link_path` bị nhảy sai trang hoặc đổi vai trò.

Spec này hoàn thiện BF-01 thành **13 màn hình** (11 màn cốt lõi đã gộp gọn *Kiểm tra bảo mật* vào **5 tab nghiệp vụ** trên *Quản lý tài khoản* + **2 màn mới** là *Nhập Biên tập viên* và *Dữ liệu & Quyền riêng tư*) theo kiến trúc **Hub-and-Spoke khép kín 6 bước** (giống `015-bf03-flow-extension`), tăng CRUD trên dữ liệu Staging nhập CSV & thao tác hàng loạt trên tài khoản, sửa triệt để lỗi điều hướng thông báo, và bổ sung các cơ chế tự động hóa — **0 sửa CSDL, 0 thêm endpoint mới**.

---

## 2. Màn hình (13 màn: 11 hiện có hợp nhất + 2 mới)

| Mã | Tên | Route | Vai trò | Trạng thái |
|---|---|---|---|---|
| S01 | Đăng nhập | `/guest/account/login` | Guest | Nâng cấp (OTP 403 + auto-401 `?expired=1`) |
| S02 | Đăng ký & Xác minh OTP | `/guest/account/register` | Guest | Nâng cấp (Cooldown OTP 60s) |
| S03 | Quên mật khẩu | `/guest/account/recover` | Guest | Nâng cấp (Cooldown OTP 60s) |
| S04 | Thiết lập học tập lần đầu | `/learner/account/onboarding` | Learner | Giữ nguyên |
| S05 | Hồ sơ & Cài đặt | `/:role/account/profile` | Đã đăng nhập | Gọn lại (trả `has_google`, `last_login_at`, `created_at`, nút lối tắt *Đổi mật khẩu*, tách Dữ liệu & Xóa TK sang S13) |
| S06 | Đổi mật khẩu (bắt buộc lần đầu) | `/:role/account/change-password` | Đã đăng nhập | Giữ nguyên |
| S07 | Thông báo cá nhân (+ Chuông Topbar) | `/:role/account/notifications` | Đã đăng nhập | Nâng cấp (lọc danh sách & dropdown theo Role, giữ `APPLICATION_APPROVED`/`APPLICATION_REJECTED` cho Admin, nhận diện `is_teacher`, khóa `link_path`, auto-read + poll 60s) |
| S08 | Dashboard Admin (Trạm điều phối) | `/admin/account/dashboard` | Admin | Nâng cấp (tách Tạm khóa vs Bị khóa + deep-link sang 5 tab S09 + 5 nhật ký mới) |
| S09 | Quản lý tài khoản (5 Tab bảo mật) | `/admin/account/admin` | Admin | Hợp nhất S10 cũ thành 5 Tab (`Tất cả`, `Tạm khóa 15p`, `Bị khóa INACTIVE`, `Chưa đổi MK`, `Chờ xóa 30 ngày`) + sync URL `?tab=` qua `history.replaceState` + Bulk Actions + Xuất toàn bộ + link Nhật ký |
| **S10** | **Nhập Biên tập viên từ Excel/CSV** | `/admin/account/import` | Admin | **Mới** (Staging Grid CRUD + Xuất dòng lỗi/trùng + Lịch sử đợt nhập CSV) |
| S11 | Xét đơn giáo viên | `/admin/account/teacher-requests` | Admin | Deep-link `?status=PENDING` từ Dashboard (code giữ nguyên ở `features/classes` của BF-05) |
| S12 | Nhật ký thao tác (`BR-34`) | `/admin/account/audit` | Admin | Nâng cấp (URL `?target_user_id=` + lọc `target_type` + tóm tắt theo hành động + Xuất CSV toàn bộ) |
| **S13** | **Dữ liệu & Quyền riêng tư** | `/:role/account/privacy` | Learner, Teacher | **Mới** (Thống kê dữ liệu học từ `view=FULL`, tải JSON/CSV từng bảng, quy trình xóa 30 ngày 2 bước) |

---

## 3. Luồng trình bày 1 mạch (Hub-and-Spoke khép kín 6 bước)

```mermaid
flowchart TD
  B1[Bước 1 · Cổng vào & Tự phục vụ: S01-S03 · S05 Hồ sơ · S13 Dữ liệu & Xóa 30 ngày] -->|Tạo tài khoản chờ xóa / khóa 15p| B0[Bước 2 · Trạm Dashboard Admin S08]
  B0 -->|Bấm thẻ KPI sang đúng tab| B3[Bước 3 · Quản lý tài khoản 5 Tab S09: Tất cả · Tạm khóa · Bị khóa · Đổi MK · Chờ xóa]
  B0 -->|Bấm mở hàng đợi đơn GV| B5[Bước 5 · Xét đơn giáo viên S11]
  B3 -->|Bấm Xem nhật ký tài khoản| B6[Bước 6 · Nhật ký thao tác BR-34 S12]
  B4[Bước 4 · Nhập CSV Staging Grid CRUD + Xuất dòng lỗi + Lịch sử S10] -->|Tạo CM must_change_password=true| B1
  B5 -->|Duyệt / Từ chối atomic| B7[Bước 5b · Chuông Topbar & Thông báo theo Role S07]
  B5 --> B6
```

**Kịch bản demo liên hoàn khi bảo vệ (~5–6 phút, không trùng màn):**
1. **Cổng vào & Tự phục vụ (Bước 1):** Minh họa cooldown OTP 60s, đăng nhập → Hồ sơ (`S05`) → **Dữ liệu & Quyền riêng tư (`S13`)** tải JSON/CSV và bấm yêu cầu xóa 30 ngày.
2. **Trạm Dashboard Admin (Bước 2):** Thấy ngay 4 thẻ/chip KPI tách bạch (*Hoạt động · Tạm khóa 15p · Bị khóa INACTIVE · Chờ xóa 30 ngày · Đơn GV*), DAU 7/30 ngày và khối **5 thao tác gần đây**.
3. **Quản lý tài khoản 5 Tab (Bước 3):** Bấm thẻ từ Dashboard mở thẳng đúng Tab (**Tạm khóa 15p** có *Mở khóa tất cả*, **Bị khóa INACTIVE** có *Kích hoạt lại*, **Chưa đổi MK**, **Chờ xóa 30 ngày** cảnh báo đỏ ≤ 3 ngày), dùng **Bulk Actions** và **Xuất CSV toàn bộ bộ lọc**.
4. **Nhập Biên tập viên từ Excel/CSV (Bước 4):** Upload `.csv`, sửa trực tiếp dòng lỗi ngay trên bảng, xuất dòng lỗi hoặc xóa dòng thừa, thêm dòng mới, bấm **Kiểm tra lại (`?dry_run=true`)**, xác nhận tạo, xem **Lịch sử đợt nhập CSV**, rồi đăng nhập CM mới để thấy bị khóa bắt buộc đổi mật khẩu lần đầu (`S06`).
5. **Xét đơn GV & Thông báo theo Role (Bước 5):** Bấm từ Dashboard sang **Xét đơn giáo viên (`S11`)** → duyệt đơn → Chuông Topbar & **Thông báo (`S07`)** tự cập nhật, lọc theo đúng vai trò và không nhảy sai role.
6. **Chốt sổ tại Nhật ký thao tác (Bước 6):** Bấm *"Xem toàn bộ nhật ký tài khoản này"* ở S09 nhảy thẳng sang **Nhật ký (`S12`)** thấy đủ dấu vết không xóa/sửa (`BR-34`).

---

## 4. Chi tiết mở rộng theo từng nhóm chức năng (0 API mới, 0 đổi DB)

> Ký hiệu: **Đ** = Đọc, **G** = Ghi, **TĐ** = Tự động hóa. Mọi mục chỉ dùng lại **20 HTTP operations BF-01** hiện có trong `specs/004-api-bf01/openapi.yaml` (kèm query/body sẵn có hoặc xử lý phía Client/BE nội bộ).

| Mã | Màn hình | Chức năng & Hành vi | Loại | API BF-01 tái sử dụng |
|---|---|---|---|---|
| E01 | S01, S02, S03 | **Cooldown OTP 60 giây chống spam:** FE khóa nút đếm ngược `60s → 0s` lưu `sessionStorage` theo email (F5 không reset); BE kiểm tra `reset_otp_expires_at <= now() + interval '9 minutes'` (TTL 10p), âm thầm không gửi lại SMTP khi chưa qua 60s nhưng vẫn trả `202 Accepted` cho cả quên MK lẫn gửi lại OTP đăng ký để bảo toàn chống dò email (`BR-05`). | G / TĐ | `POST /auth/password-reset`, `PATCH /accounts` |
| E02 | S01 | **Xác minh OTP ngay tại Đăng nhập:** Khi `POST /auth/session` trả `403 EMAIL_NOT_VERIFIED`, mở ngay form nhập OTP 6 số + gửi lại mã ngay tại màn Đăng nhập. | G | `PATCH /accounts` |
| E03 | S01 (chung) | **Tự động bắt phiên hết hạn / bị khóa (`401`):** Khi gọi API nghiệp vụ (không phải lúc đang login/guest) nhận `401 AUTHENTICATION_REQUIRED`, chuyển về `/login` kèm thông báo nguyên nhân rõ ràng. | TĐ | `httpClient.js` + `GET /account/me` |
| E04 | S07 (Thông báo) | **Lọc `event_type` theo Role (dropdown & danh sách):** Dropdown loại sự kiện và danh sách thông báo chỉ hiển thị đúng tập mã thuộc vai trò hiện tại (`learner`, `teacher`, `content-manager`, `admin`; riêng `admin` gồm `APPLICATION_APPROVED`, `APPLICATION_REJECTED`, `REPORT_HANDLED`, `CONTENT_TAKEN_DOWN`, `CONTENT_RESTORED`). | Đ | `GET /notifications` |
| E05 | S07 (Thông báo) | **Chặn nhảy sai trang / đổi Role ngoài ý muốn:** Kiểm tra prefix `/<role>/...` của `link_path`. Không đúng vai trò hiện tại (và không phải `/account/...`) thì ẩn nút `Mở nội dung`; nếu tài khoản có `is_teacher = true` (đọc thực tế từ `getAccount()`) đang ở chế độ `learner` mà mở link `/teacher/...`, hiển thị nhãn rõ *"Mở ở chế độ Giáo viên"*. | TĐ / Bảo mật | `GET /notifications`, `GET /account/me` |
| E06 | S07 + Topbar | **Tự động đánh dấu đã đọc khi mở + Poll nhẹ 60s + Tìm kiếm từ khóa:** Bấm `Mở nội dung` tự gọi `PATCH /notifications` rồi mới điều hướng; Topbar poll `GET /notifications?limit=5` mỗi 60s khi tab hiển thị (`visibilityState === 'visible'`); thêm ô tìm theo nội dung `message` không phân biệt dấu trên danh sách đã tải. | Đ / G / TĐ | `GET /notifications`, `PATCH /notifications` |
| E07 | S08 (Dashboard) | **Tách 2 chỉ số Tạm khóa 15p vs Bị khóa (`INACTIVE`) + Deep-link KPI sang 5 Tab S09:** Gọi song song `GET /admin/accounts?locked_only=true&page_size=1` để tách biệt thẻ **Đang tạm khóa 15p** (`?tab=locked`) với **Đang bị khóa (`INACTIVE`)** (`?tab=inactive`); thẻ **Chờ xóa 30 ngày** mở `?tab=pending-deletion`; liên kết **Chưa đổi MK lần đầu** mở `?tab=first-login`. | Đ | `GET /admin/dashboard`, `GET /admin/accounts` |
| E08 | S08 (Dashboard) | **Khối "5 thao tác quản trị gần đây":** Hiển thị 5 bản ghi mới nhất ngay trên Dashboard kèm liên kết sang Nhật ký đầy đủ (`S12`). | Đ | `GET /admin/audit-logs?page=1&page_size=5` |
| E09 | S09 (Accounts) | **Hợp nhất 5 Tab bảo mật + URL Query Sync + Liên kết sang Nhật ký:** Hợp nhất màn Kiểm tra bảo mật trước đây thành 5 tab trên S09 (`Tất cả · Tạm khóa 15p · Bị khóa INACTIVE · Chưa đổi MK · Chờ xóa 30 ngày`) kèm số đếm trực tiếp và đồng bộ `?tab=` lên URL bằng `history.replaceState` (F5 không mất tab); tab *Tạm khóa 15p* có nút **Mở khóa tất cả**; tab *Chờ xóa 30 ngày* gắn badge đỏ **Sắp xóa (≤ 3 ngày)**; panel chi tiết có nút *"Xem toàn bộ nhật ký tài khoản này"*. | Đ / G / TĐ | `GET /admin/accounts`, `PATCH /admin/accounts/{id}`, `GET /admin/audit-logs` |
| E10 | S09 (Accounts) | **Bulk Actions trên bảng tài khoản:** Checkbox chọn nhiều tài khoản → **Mở khóa hàng loạt**, **Vô hiệu hóa hàng loạt** (nhập 1 lý do chung), **Kích hoạt hàng loạt**. FE lặp gọi `PATCH /admin/accounts/{id}` và báo riêng từng tài khoản bị chặn (`BR-09`). | G | `PATCH /admin/accounts/{id}` |
| E11 | S09 (Accounts) | **Xuất CSV toàn bộ kết quả khớp tab/bộ lọc:** Tự động gom qua các trang `page_size=50` (tối đa 20 trang) rồi xuất 1 file CSV chuẩn UTF-8 BOM. | Đ | `GET /admin/accounts` |
| E12 | **S10 (Mới — Import)** | **Staging Grid CRUD nhập Biên tập viên từ Excel/CSV + Xuất dòng lỗi:** Upload `.csv` → kiểm tra qua `?dry_run=true` → bảng làm việc tại `/admin/account/import` cho phép **Thêm dòng mới**, **Lọc/Tìm**, **Sửa trực tiếp** & kiểm lại `?dry_run=true`, **Xuất dòng lỗi/trùng (.csv)** để gửi sửa lại Excel, **Xóa dòng / Xóa hết dòng lỗi & trùng**, rồi bấm **Xác nhận tạo**. | Đ / G | `POST /admin/accounts/import?dry_run=true`, `POST /admin/accounts/import` |
| E13 | **S10 (Mới — Import)** | **Lịch sử các lần nhập CSV gần đây:** Bên dưới Staging Grid hiển thị danh sách đợt nhập CSV gom theo `(actor_id, phút)` từ `audit_log` (`action=CREATE_ACCOUNT`, `reason` chứa `'CSV'`), bấm vào xem danh sách tài khoản đã tạo trong đợt đó. | Đ | `GET /admin/audit-logs?action=CREATE_ACCOUNT&page_size=50` |
| E14 | S11 (Teacher Req) | **Deep-link Đơn giáo viên:** Bấm từ Dashboard mở `/admin/account/teacher-requests?status=PENDING` (giữ nguyên mã nguồn BF-05 tại `features/classes`). | Đ | `GET /admin/teacher-applications` |
| E15 | S12 (Audit Logs) | **Nhận `?target_user_id=`, lọc `target_type`, tóm tắt theo hành động & Xuất CSV toàn bộ:** Hỗ trợ mở từ S09 với `?target_user_id=`, lọc nhanh theo `target_type` và thanh đếm nhanh theo hành động; nút Xuất CSV tải đủ các trang khớp bộ lọc. | Đ | `GET /admin/audit-logs` |
| E16 | **S13 (Mới — Privacy)** | **Màn Dữ liệu & Quyền riêng tư (`/account/privacy`):** Tách khỏi S05. Thống kê trực quan 4 nhóm dữ liệu (`mastery`, `practice_attempt`, `exam_attempt`, `submission`) từ `view=FULL`, tải JSON tổng hợp hoặc xuất CSV từng bảng, kèm quy trình yêu cầu xóa 30 ngày 2 bước (nhập lại email xác nhận). | Đ / G | `GET /account/me?view=FULL`, `DELETE /account/me` |

---

## 5. Luật nghiệp vụ & Ràng buộc bất biến

1. **0 đổi DB (`DATA-01`/`DATA-02`):** Không sửa `db/migration/V001__init.sql`, `V002__seed_kana.sql`, không thêm bảng/cột/constraint/view.
2. **0 tạo thêm API endpoint mới:** Toàn bộ **16 mở rộng (`E01`–`E16`)** chỉ tái sử dụng **20 HTTP operations** sẵn có trong `specs/004-api-bf01/openapi.yaml`.
3. **Bảo toàn toàn bộ luật bảo mật gốc:**
   - `BR-01` (email unique không phân biệt hoa thường), `BR-02` (`must_change_password = true` với nhân sự do Admin tạo), `BR-04` (sai 5 lần khóa 15p), `BR-05` (quên MK không lộ email tồn tại — kể cả khi bị cooldown 60s), `BR-06` (mật khẩu ≥ 8 ký tự có chữ + số ≤ 72 byte UTF-8), `BR-08` (CM/Admin cấm Google), `BR-09` (bảo vệ Admin `ACTIVE` cuối cùng kể cả khi thao tác hàng loạt), `BR-34` (`audit_log` chỉ đọc với `jlpt_app`).
4. **Ranh giới mã nguồn (`ARCH-08`):** Chỉ sửa file thuộc BF-01 (`backend/*/Accounts/`, `frontend/src/features/account/`), tối thiểu cho menu/route chung (`frontend/src/app/portalRoutes.js`, `App.jsx` nếu cần điều hướng 401 hoặc trong `httpClient.js`).
5. **Giao diện chuẩn thiết kế Komorebi:** Tiếng Việt có dấu, giờ Việt Nam (`Asia/Ho_Chi_Minh`, `UTC+7`), tái sử dụng `shared/ui` & `AccountFlow.module.css`, giữ nút bị khóa khi đang gọi API và giữ dữ liệu nhập khi lỗi.

---

## 6. Tiêu chí nghiệm thu

- **Kiểm thử tự động:** `dotnet test` toàn bộ test `Accounts` (31/31 PASS) đạt 100%; `npm run lint`, `npm run check:architecture`, `npm test` (186/186 PASS), `npm run build` đạt 100%.
- **Kiểm chứng không đổi DB & API:** `git diff origin/main -- db/` rỗng; số lượng endpoint trong `AccountController`, `PasswordResetController`, `AdminController` giữ nguyên **20 HTTP operations** chuẩn.
- **Đối chiếu luồng 6 bước:** `walkthrough.md` đối chiếu từng màn từ React → Hook → API → Controller → Store → PostgreSQL (`evidence/*.jpg` bổ sung khi hoàn tất chụp màn hình demo).
