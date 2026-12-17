# Tasks: BF-01 mở rộng luồng khép kín, Staging Import & Tự động hóa

**Spec:** `specs/020-bf01-flow-extension/spec.md` · **Plan:** `specs/020-bf01-flow-extension/plan.md` · **Brief:** `specs/020-bf01-flow-extension/ai-brief.md`

Mỗi task là **một lát dọc hoàn chỉnh** (Test → Backend → Frontend) đi đúng phạm vi của bước đó, **0 đổi CSDL, 0 thêm API endpoint mới**. Làm tuần tự từng task một, trình kế hoạch ngắn trước khi sửa, review & chạy đủ lệnh kiểm trước khi commit trên `Cuongphhe`.

---

## T001 · Cổng vào an toàn: Cooldown OTP 60s, OTP tại Đăng nhập & Auto-401 (S01–S03)

- [x] **T001.** E01 cooldown OTP 60 giây, E02 xác minh OTP ngay tại Đăng nhập, E03 tự động đẩy về `/login` khi `401`.
  - **Backend (`PostgresPasswordResetStore.cs`, `PostgresAccountStore.cs`):**
    - Kiểm tra `reset_otp_expires_at IS NULL OR reset_otp_expires_at <= now() + interval '9 minutes'` trước khi phát mã mới (TTL gốc là 10 phút → chặn gửi lại trong 60 giây đầu mà giữ nguyên `202 Accepted` chống dò email theo `BR-05`).
  - **Test (`Komorebi.Tests/Accounts/`):** Ca test DB kiểm tra phát OTP lần 2 trong < 60 giây không đổi `reset_otp_hash`, không gửi lại; đăng ký resend lẫn quên MK đều trả `202 Accepted` theo `BR-05`.
  - **Giao diện (`PasswordResetPage.jsx`, `LiveAccountPage.jsx`, `usePasswordReset.js`, `useLiveAccount.js`, `httpClient.js`):**
    - Lưu mốc cooldown theo email vào `sessionStorage`; nút *"Gửi lại mã"* khóa và đếm ngược `Gửi lại mã sau Xs` (F5 không mất).
    - Khi đăng nhập trả `403 EMAIL_NOT_VERIFIED`, mở ngay form nhập OTP 6 số + nút gửi lại tại `LoginForm`.
    - `httpClient.js` phát sự kiện khi nhận `401 AUTHENTICATION_REQUIRED` ngoài luồng auth/guest để điều hướng gọn về `/login` kèm thông báo phiên hết hạn.

## T002 · Thông báo chuẩn Role, Chặn đổi Role & Tự động hóa Chuông Topbar (S07)

- [x] **T002.** E04 lọc `event_type` theo Role, E05 `safeNotificationHref` chặn nhảy sai trang/đổi Role, E06 tự đánh dấu đã đọc, tìm kiếm & poll 60s.
  - **Frontend (`NotificationsPage.jsx`, `useNotifications.js`, `PortalLayout.jsx`, helper lọc role mới trong `features/account/model/`):**
    - Dropdown `Loại sự kiện` chỉ liệt kê đúng tập `event_type` hợp lệ của vai trò đang đăng nhập (`learner`, `teacher`, `content-manager`, `admin`).
    - Viết hàm thuần `safeNotificationHref(linkPath, currentRole, isTeacher)`: chặn mở `link_path` của vai trò khác (ẩn nút `Mở nội dung`); riêng thông báo `/teacher/...` khi user là Giáo viên đang bật chế độ Học viên thì gắn nhãn rõ *"Mở ở chế độ Giáo viên"*.
    - Bấm mở thông báo tự động gọi `PATCH /notifications` đánh dấu đã đọc; thêm ô tìm kiếm không dấu trên danh sách thông báo; Topbar poll nhẹ `GET /notifications?limit=5` mỗi 60 giây khi tab đang mở (`visibilityState === 'visible'`).
  - **Test (`frontend` `npm test`):** Unit test cho bộ lọc `event_type` theo 4 role và `safeNotificationHref` (chặn cross-role, giữ nguyên chặn Open-Redirect/XSS).

## T003 · Trạm điều phối Dashboard Admin & URL Query Sync (S08, S09, S11, S12)

- [x] **T003.** E07 tách chỉ số Tạm khóa 15p vs Bị khóa (`INACTIVE`) + deep-link mọi thẻ KPI, E08 khối 5 thao tác gần đây, URL query sync.
  - **Giao diện (`AdminDashboardPage.jsx`, `useAdminDashboard.js`, `useAdminAccounts.js`, `useAuditLogs.js`):**
    - Dashboard gọi thêm `GET /admin/accounts?locked_only=true&page_size=1` và `GET /admin/audit-logs?page=1&page_size=5` song song với `GET /admin/dashboard`.
    - Tách 2 thẻ bấm được: **Đang tạm khóa 15p** (mở `/admin/accounts?locked_only=true` hoặc S10) và **Đang bị khóa (`INACTIVE`)** (mở `/admin/accounts?status=INACTIVE`); thẻ **Chờ xóa 30 ngày** mở `?status=PENDING_DELETION`; thẻ **Đơn GV chờ duyệt** mở `/admin/teacher-applications?status=PENDING`.
    - Hiển thị bảng **5 thao tác quản trị gần đây** ngay trên Dashboard, bấm mở chi tiết hoặc sang Nhật ký.
    - Đọc/đồng bộ query string URL (`?q=`, `?status=`, `?locked_only=`, `?target_user_id=`) khi mở S09, S11, S12.
  - **Test (`frontend` `npm test`):** Test helper dựng URL deep-link từ Dashboard khớp đúng filter của S09/S11/S12.

## T004 · Màn riêng Nhập Biên tập viên Staging Grid CRUD & Lịch sử nhập (S10)

- [x] **T004.** E12 màn `/admin/account/import` Staging Grid CRUD từ file Excel/CSV + Xuất dòng lỗi/trùng, E13 lịch sử các đợt nhập CSV.
  - **Giao diện (`portalRoutes.js`, `routes.js`, `AccountFlowPage.jsx`, `AdminCsvImportPage.jsx`):**
    - Đăng ký route `import` (nhóm Quản trị của `admin`), bỏ nút trùng thừa trên `AdminAccountsPage`.
    - Upload `.csv` → gọi `POST /admin/accounts/import?dry_run=true` → bảng Staging hỗ trợ: **+ Thêm dòng mới**, **Sửa trực tiếp**, **Xuất dòng lỗi/trùng (.csv)**, **Xóa từng dòng / Xóa hết dòng lỗi & trùng**, **Lọc/Tìm**.
    - Nút **Kiểm tra lại**: dựng chuỗi CSV chuẩn từ bảng hiện tại trong RAM và gọi lại `?dry_run=true`.
    - Bấm **Xác nhận tạo**: gọi `POST /admin/accounts/import` và tải **Các lần nhập CSV gần đây** từ `audit_log`.
  - **Test (`frontend` `npm test`):** Test hàm chuyển đổi bảng Staging → CSV giữ nguyên UTF-8/escape dấu phẩy và hàm gom nhóm lịch sử nhập CSV từ `audit_log`.

## T005 · Hợp nhất 5 Tab Quản lý tài khoản & Bulk Actions (S09)

- [x] **T005.** E09 gộp Kiểm tra bảo mật vào 5 Tab của Quản lý tài khoản (`Tất cả · Tạm khóa 15p · Bị khóa INACTIVE · Chưa đổi MK · Chờ xóa 30 ngày`) + liên kết sang Nhật ký, E10 Bulk Actions, E11 Xuất CSV toàn bộ.
  - **Giao diện (`AdminAccountsPage.jsx`, `useAdminAccounts.js`, `csvExport.js`):**
    - Xóa `AdminSecurityPage.jsx` thừa và chuyển 4 nhóm bảo mật thành 5 Tab có số đếm trên `AdminAccountsPage` (thêm nút **Mở khóa tất cả** ở tab Tạm khóa 15p và badge đỏ **Sắp xóa ≤ 3 ngày** ở tab Chờ xóa 30 ngày).
    - Thêm cột checkbox chọn nhiều tài khoản → thanh **Mở khóa hàng loạt**, **Kích hoạt hàng loạt**, **Vô hiệu hóa hàng loạt** (`BR-09`), nút **Xuất CSV** gom hết các trang (tối đa 20 trang), và nút *"Xem toàn bộ nhật ký tài khoản này"*.
  - **Test (`frontend` `npm test`):** Test helper gom trang CSV nhiều trang (`collectAllPages`) và logic tính ngày còn lại / cờ cảnh báo ≤ 3 ngày (`getDeletionCountdown`).

## T006 · Màn Dữ liệu & Quyền riêng tư, Nhật ký & Walkthrough (S13, S12)

- [x] **T006.** E16 màn `/account/privacy` (S13), E15 lọc `target_type` + tóm tắt + Xuất CSV toàn bộ Nhật ký (giữ nguyên trang Đơn GV thuộc BF-05, chỉ giữ deep-link `?status=PENDING` từ Dashboard), viết `walkthrough.md`.
  - **Giao diện (`AccountPrivacyPage.jsx`, `LiveAccountPage.jsx`, `AuditLogPage.jsx`, `useAuditLogs.js`, `portalRoutes.js`, `routes.js`):**
    - Tách phần Xuất dữ liệu cá nhân & Yêu cầu xóa 30 ngày sang `/account/privacy` (chỉ `learner`/`teacher`): thống kê 4 nhóm (`mastery`, `practice_attempt`, `exam_attempt`, `submission`) từ `GET /account/me?view=FULL`, tải JSON hoặc xuất CSV từng bảng, kèm quy trình xóa 2 bước xác nhận email.
    - `AuditLogPage`: bố cục `.auditFilterRow` 1 hàng gọn trên desktop, lọc thêm `target_type`, hiển thị thanh đếm nhanh theo `action`, nút **Xuất CSV toàn bộ**.
  - **Nghiệm thu cuối:** Chạy `dotnet test`, `npm run lint`, `npm run check:architecture`, `npm test`, `npm run build`; đối chiếu `git diff origin/main -- db/` rỗng; hoàn thành `walkthrough.md`.

---

## Bằng chứng (điền khi làm)

| Task | Commit | Đã kiểm | Ghi chú |
|---|---|---|---|
| T001 | `be2b138` (`Cuongphhe`) | dotnet test 30/30→31/31 PASS (`OtpIssueEnforcesSixtySecondCooldownForResetAndVerification`), lint PASS, check:architecture PASS, npm test PASS, build PASS | Cooldown 60s BE trả 202 không gửi lại SMTP theo `BR-05`; `httpClient.js` chỉ bắn `komorebi:unauthorized` khi session đã từng đăng nhập. |
| T002 | `be2b138` (`Cuongphhe`) | lint PASS, check:architecture PASS, npm test PASS (`notificationGuards`), build PASS | Đã bổ sung lọc danh sách theo vai trò + `getAccount().is_teacher` trên `NotificationsPage`; poll 60s chỉ chạy khi tab active. |
| T003 | `be2b138` (`Cuongphhe`) | lint PASS, check:architecture PASS, npm test PASS (`buildAdminDeepLink`), build PASS | Đã đồng bộ `?tab=` qua `history.replaceState` khi đổi tab; `teacher-requests` thuộc `features/classes` (BF-05) giữ nguyên ngoài phạm vi sửa. |
| T004 | `be2b138` (`Cuongphhe`) | lint PASS, check:architecture PASS, npm test PASS (`csvImportHelpers`), vite build PASS | Staging Grid CRUD + nút Xuất dòng lỗi/trùng (.csv) + nút Xóa từng dòng `.rowDeleteButton` + lịch sử nhập CSV gom từ 50 `audit_log` gần nhất. |
| T005 | `be2b138` (`Cuongphhe`) | lint PASS, check:architecture PASS, npm test PASS (`collectAllPages`, `getDeletionCountdown`), vite build PASS | Đã gộp `AdminSecurityPage` vào 5 Tab trong `AdminAccountsPage` + Bulk Actions + Mở khóa tất cả + cảnh báo xóa ≤ 3 ngày. |
| T006 | `be2b138` (`Cuongphhe`) | dotnet test 31/31 PASS, lint PASS (193 tệp), check:architecture PASS (166 module), npm test 186/186 PASS, vite build PASS (934ms), `git diff origin/main -- db/` rỗng | Đã dựng `/account/privacy`, nâng cấp `AuditLogPage`, trả thêm `has_google`/`last_login_at`/`created_at` ở `PublicAccount` + lối tắt Đổi MK ở Hồ sơ, và hoàn thành `walkthrough.md`. |

## Escape Hatch

| Task | Lý do | File và dòng sửa tay | Bài học |
|---|---|---|---|
