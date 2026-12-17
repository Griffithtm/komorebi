# Implementation Plan: BF-01 mở rộng luồng khép kín, Staging Import & Tự động hóa

**Spec:** `specs/020-bf01-flow-extension/spec.md` · **Nhánh triển khai dự kiến:** `Cuongphhe`
**Ngày lập:** 17/12/2026

---

## 1. Nguyên tắc kiến trúc & Tái sử dụng

- **0 đổi CSDL:** Dùng nguyên 4 bảng BF-01 (`user_account`, `notification`, `teacher_application`, `audit_log`) và `v_teacher`.
- **0 thêm API endpoint:** Tái sử dụng 100% các endpoint BF-01 sẵn có:
  - `POST /api/v1/auth/password-reset` & `PATCH /api/v1/accounts` (bổ sung kiểm tra cooldown 60s trên cột `reset_otp_expires_at` sẵn có).
  - `GET /api/v1/notifications` & `PATCH /api/v1/notifications`.
  - `GET /api/v1/account/me?view=FULL` & `DELETE /api/v1/account/me`.
  - `GET /api/v1/admin/dashboard`, `GET /api/v1/admin/accounts`, `PATCH /api/v1/admin/accounts/{id}`, `POST /api/v1/admin/accounts/import` (với `?dry_run=true` và lưu thật), `GET /api/v1/admin/audit-logs`, `GET /api/v1/admin/teacher-applications`.
- **Kiến trúc Frontend (`ARCH-08`):** Toàn bộ lời gọi API nằm trong `features/account/api/accountApi.js` và `adminApi.js`; không gọi `fetch` trực tiếp trong page/hook; mọi page dùng lại `shared/ui` và `AccountFlow.module.css`.
- **Tối giản (`ponytail`):** Ưu tiên hàm helper thuần dùng chung (ví dụ `roleNotifications.js`, `csvExport.js` nâng cấp phân trang), tránh thêm state rườm rà hay thư viện ngoài.

---

## 2. Phạm vi file dự kiến chạm

### Backend (`backend/`)
- `src/Komorebi.Infrastructure/Accounts/PostgresPasswordResetStore.cs` & `PostgresAccountStore.cs`: kiểm tra điều kiện cooldown 60s (`reset_otp_expires_at IS NULL OR reset_otp_expires_at <= now() + interval '9 minutes'`) trước khi ghi đè OTP mới; controller giữ nguyên `202 Accepted` theo `BR-05`.
- `tests/Komorebi.Tests/Accounts/AdminFlowTests.cs`: bổ sung test kiểm tra cooldown 60s cho quên mật khẩu và gửi lại OTP đăng ký.

### Frontend (`frontend/`)
- `src/shared/api/httpClient.js` *(hoặc listener ở shell)*: phát tín hiệu khi nhận `401 AUTHENTICATION_REQUIRED` ngoài màn auth để tự động điều hướng về `/login` kèm thông báo.
- `src/app/portalRoutes.js`: đăng ký route menu cho 2 màn mới `import` (**Nhập Biên tập viên**, nhóm Quản trị của `admin`) và `privacy` (**Dữ liệu & Quyền riêng tư**, nhóm Tài khoản của `learner`/`teacher`).
- `src/features/account/model/routes.js` & `pages/AccountFlowPage.jsx`: map `import` → `AdminCsvImportPage.jsx` và `privacy` → `AccountPrivacyPage.jsx`.
- `src/features/account/model/`:
  - `usePasswordReset.js` & `useLiveAccount.js`: cooldown 60s lưu `sessionStorage`, OTP verify ngay tại màn login khi gặp `403 EMAIL_NOT_VERIFIED`.
  - `useNotifications.js` & helper lọc role / `safeNotificationHref`: lọc `event_type` theo Role, chặn link khác Role, auto-read khi mở, poll nhẹ 60s, tìm kiếm từ khóa.
  - `useAdminDashboard.js`, `useAdminAccounts.js`, `useAuditLogs.js`, `csvExport.js`: gọi thêm `locked_only=true&page_size=1`, URL query sync, Bulk Actions tuần tự có báo lỗi từng dòng, gom xuất CSV nhiều trang.
- `src/features/account/pages/`:
  - `PasswordResetPage.jsx`, `LiveAccountPage.jsx`: UI cooldown 60s, verify OTP tại login, tách phần Dữ liệu & Xóa TK sang `AccountPrivacyPage.jsx`.
  - `NotificationsPage.jsx` & `src/app/PortalLayout.jsx`: áp dụng bộ lọc theo Role, guard `link_path`, poll 60s và auto-read.
  - `AdminDashboardPage.jsx`: thẻ Tạm khóa 15p vs Bị khóa (`INACTIVE`), deep-link KPI, khối 5 thao tác gần đây.
  - `AdminAccountsPage.jsx`: gộp màn Kiểm tra bảo mật thành **5 Tab nghiệp vụ** (`Tất cả · Tạm khóa 15p · Bị khóa INACTIVE · Chưa đổi MK · Chờ xóa 30 ngày`), thêm *Mở khóa tất cả*, cảnh báo đỏ ≤ 3 ngày, checkbox Bulk Actions, Xuất CSV toàn bộ theo tab/bộ lọc, và link *"Xem toàn bộ nhật ký tài khoản này"*.
  - `AdminCsvImportPage.jsx` *(mới)*: Staging Grid CRUD (từ CSV + thêm/sửa/xóa/kiểm lại `?dry_run=true` + **Xuất dòng lỗi/trùng**) + Lịch sử đợt nhập CSV.
  - `AuditLogPage.jsx`: nhận URL query (`?target_user_id=`), lọc `target_type`, thanh thống kê nhanh theo hành động, Xuất CSV toàn bộ.
  - `AccountPrivacyPage.jsx` *(mới)*: thống kê 4 nhóm dữ liệu `view=FULL`, tải JSON/CSV, quy trình xóa 30 ngày 2 bước xác nhận email.

---

## 3. Lộ trình thực hiện 6 Task lát dọc

1. **T001 — Cổng vào an toàn:** Cooldown OTP 60s (BE + FE `sessionStorage`) + Verify OTP ngay từ màn Đăng nhập + Auto-redirect khi `401`.
2. **T002 — Thông báo chuẩn Role & Tự động hóa:** Lọc `event_type` theo Role + Chặn nhảy sai trang/đổi Role (`safeNotificationLink`) + Auto-read + Tìm kiếm + Poll 60s Topbar.
3. **T003 — Trạm điều phối Dashboard Admin & URL Sync:** Tách chỉ số Tạm khóa 15p vs Bị khóa (`INACTIVE`), deep-link mọi thẻ KPI sang đúng Tab ở `AdminAccountsPage`, khối 5 thao tác gần đây, URL query sync.
4. **T004 — Màn mới Nhập Biên tập viên Staging Grid (`/admin/account/import`):** CRUD đầy đủ trên dữ liệu CSV trước khi lưu (`+ Thêm dòng`, sửa trực tiếp & kiểm lại `?dry_run=true`, **Xuất dòng lỗi/trùng**, xóa dòng, lọc trạng thái) + bảng Lịch sử các đợt nhập CSV từ `audit_log`.
5. **T005 — Hợp nhất 5 Tab Quản lý tài khoản & Bulk Actions:** Gộp màn Kiểm tra bảo mật vào 5 Tab của `AdminAccountsPage` (thêm *Mở khóa tất cả*, cảnh báo xóa ≤ 3 ngày), Bulk Unlock/Deactivate/Reactivate, Xuất CSV toàn bộ bộ lọc, nút nối sang Nhật ký.
6. **T006 — Màn mới Dữ liệu & Quyền riêng tư (`/account/privacy`), Nhật ký & Nghiệm thu:** Tách màn S13, Xuất CSV toàn bộ Nhật ký, lọc `target_type` + tóm tắt Nhật ký, kiểm đầu-cuối, viết `walkthrough.md`.

---

## 4. Rủi ro & Hoàn tác (Rollback)

- **Rủi ro lớn nhất:** Poll thông báo 60s hoặc `401` auto-redirect có thể làm gián đoạn thao tác khi ở trang Guest/Login → *Biện pháp:* chỉ poll khi đã có phiên đăng nhập và `document.visibilityState === 'visible'`; bỏ qua auto-redirect khi đang gọi API `/auth/session`, `/accounts`, `/auth/password-reset`.
- **Rủi ro Bulk Actions gặp Admin cuối (`BR-09`):** Backend khóa từng giao dịch độc lập; FE phải tổng hợp báo cáo rõ *"Thành công X, bỏ qua/lỗi Y (kèm lý do từng dòng)"* thay vì nuốt lỗi.
- **Hoàn tác:** Mỗi task là 1 commit gọn trên nhánh `Cuongphhe`; không đụng `db/` nên có thể `git revert <commit>` sạch bất kỳ bước nào.
