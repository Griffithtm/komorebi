# Hướng dẫn cho AI: spec 020 BF-01 mở rộng luồng khép kín

Bạn viết code cho từng task trong `tasks.md` của BF-01. Chủ luồng cần **giải thích được toàn bộ đường đi dữ liệu, validate và tự sửa được code trước hội đồng**, nên code phải ngắn, rõ, bám sát kiến trúc hiện có.

## 1. Đọc trước, theo thứ tự

1. `AGENTS.md` và `.specify/memory/constitution.md`.
2. `specs/020-bf01-flow-extension/spec.md`, `plan.md`, và `tasks.md` (task hiện tại).
3. `specs/004-api-bf01/spec.md` & `specs/004-api-bf01/openapi.yaml` (nền đã chạy, để không phá hợp đồng API).
4. CSDL (chỉ đọc): `db/migration/V001__init.sql` (4 bảng BF-01: `user_account`, `notification`, `teacher_application`, `audit_log` và view `v_teacher`).
5. Giao diện: `docs/frontend/DESIGN.md`, `docs/frontend/architecture.md`.

## 2. Code hiện có của BF-01 (tái sử dụng, không viết lại)

Backend (.NET 8, Npgsql thuần, không EF):

| Lớp | File | Vai trò |
|---|---|---|
| Api | `backend/src/Komorebi.Api/Accounts/AccountController.cs` | Auth, OTP đăng ký, hồ sơ `/account/me`, avatar, thông báo `/notifications` |
| Api | `backend/src/Komorebi.Api/Accounts/PasswordResetController.cs` | Quên mật khẩu `/api/v1/auth/password-reset` |
| Api | `backend/src/Komorebi.Api/Accounts/AdminController.cs` | `/api/v1/admin` (dashboard, accounts, import CSV + dry_run, audit-logs) |
| Api | `backend/src/Komorebi.Api/Accounts/AccountSession.cs` | Cookie session, claim `password_ready`, policy khóa lần đầu |
| Infrastructure | `backend/src/Komorebi.Infrastructure/Accounts/PostgresAccountStore.cs`, `PostgresPasswordResetStore.cs`, `PostgresAdminStore.cs` | Toàn bộ SQL & transaction BF-01 (tái sử dụng, dùng tham số `NpgsqlParameter`) |
| Test | `backend/tests/Komorebi.Tests/Accounts/*.cs` | Test tích hợp PostgreSQL thật (`AdminFlowTests`, v.v.) |

Frontend (React + Vite, `frontend/src/features/account/`):

| File | Vai trò |
|---|---|
| `api/accountApi.js`, `api/adminApi.js` | Toàn bộ lời gọi API qua `httpClient` (tự gắn CSRF `X-Komorebi-Request: 1`) |
| `model/routes.js`, `model/csvExport.js` | Route BF-01 & helper xuất CSV |
| `model/useLiveAccount.js`, `usePasswordReset.js`, `useNotifications.js`, `useAdminDashboard.js`, `useAdminAccounts.js`, `useAuditLogs.js` | Quản lý state & gọi API từng màn |
| `pages/AccountFlowPage.jsx`, `LiveAccountPage.jsx`, `AccountPrivacyPage.jsx`, `PasswordResetPage.jsx`, `NotificationsPage.jsx`, `AdminDashboardPage.jsx`, `AdminAccountsPage.jsx`, `AdminCsvImportPage.jsx`, `AuditLogPage.jsx`, `AccountHelpers.jsx` | Các màn BF-01 & `AccountFlow.module.css` dùng chung |

## 3. Luật khóa tay bắt buộc

- **0 đổi CSDL:** Không tạo/sửa file trong `db/`, không thêm bảng, cột, constraint hay view.
- **0 thêm API endpoint mới:** Mọi tính năng mới chỉ dùng lại 19 endpoint BF-01 sẵn có (và chỉ bổ sung kiểm tra cooldown trên cột sẵn có hoặc xử lý phía client).
- **Ít code nhất mà đủ (`ponytail` mức `full`):** Tái sử dụng `shared/ui/index.js`, helper sẵn có, không thêm thư viện NuGet/npm, không tạo lớp trừu tượng dư thừa.
- **Dễ giải thích trước hội đồng:** Mọi hàm xử lý nghiệp vụ hoặc SQL quan trọng đều giữ comment ngắn tiếng Việt nêu *vì sao* và mã BR (`BR-01`..`BR-10`, `BR-28`, `BR-34`).
- **Không ghi mã task** (`T001`..) trong code, comment, tên test hay commit message.
- **Phạm vi file:** Chỉ sửa file thuộc BF-01 (`Accounts/`, `features/account/`), tối thiểu ở `portalRoutes.js` / `PortalLayout.jsx` / `httpClient.js` khi task yêu cầu; cấm sửa luồng BF-02..BF-05.
- **Git & Bí mật:** Không commit chuỗi kết nối/mật khẩu; không sửa hoặc push `main`; chỉ commit trên `Cuongphhe` với Conventional Commits tiếng Anh (không nhắc tên AI).

## 4. Lệnh kiểm bắt buộc trước khi báo xong

```powershell
# Backend (.NET 8 SDK x86 trên máy này)
& "C:\Program Files (x86)\dotnet\dotnet.exe" test "backend\Komorebi.sln" --filter "FullyQualifiedName~Accounts"

# Frontend
Push-Location "frontend"
npm.cmd run lint
npm.cmd run check:architecture
npm.cmd test
npm.cmd run build
Pop-Location
```

## 5. Cách làm một task (4 cổng kiểm soát)

0. Bật `$ponytail:ponytail` mức `full` đầu phiên.
1. Đọc đúng task trong `tasks.md` và các file liên quan → **trình kế hoạch ngắn trước** (file đọc, file sửa, test sẽ viết, lệnh kiểm) → chờ người dùng duyệt.
2. Viết test trước / song song rồi sửa BE (nếu task có BE) → sửa FE.
3. Chạy `$ponytail:ponytail-review` trên phần chưa commit → sửa mọi phát hiện quan trọng.
4. Chạy đủ 5 lệnh kiểm ở mục 4 → cập nhật `[x]` và 1 dòng trong bảng **Bằng chứng** của `tasks.md` → commit trên `Cuongphhe` → in đúng mẫu báo cáo mục 6.

## 6. Mẫu báo cáo cuối task

```text
Task: T00N — <tên>
Commit: <hash> <message>
File đã sửa: <danh sách>
Endpoint hoặc tham số tái sử dụng: <danh sách, xác nhận 0 endpoint mới>
Test mới: <tên test -> luật nghiệp vụ tương ứng>
Ponytail: full | ponytail-review: <đã sửa gì, bỏ qua gì>
Đã chạy: dotnet test <kết quả> | lint <kết quả> | check:architecture <kết quả> | npm test <kết quả> | npm run build <kết quả>
Kiểm tay giao diện: <đã bấm thử gì> hoặc "chưa kiểm"
Chưa kiểm hoặc còn ngờ: <ghi trung thực mọi giới hạn>
```

## 7. Prompt mẫu mở phiên cho mỗi task

> `$ponytail:ponytail` Đọc `specs/020-bf01-flow-extension/ai-brief.md` rồi làm task T00N trong `specs/020-bf01-flow-extension/tasks.md`. Trình kế hoạch ngắn trước, chờ tôi đồng ý rồi mới sửa file. Không sửa DB, không thêm endpoint mới. Trước khi commit chạy `$ponytail:ponytail-review` và chạy đủ lệnh kiểm mục 4, xong in báo cáo đúng mẫu mục 6.
