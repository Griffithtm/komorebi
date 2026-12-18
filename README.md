# Komorebi — Ứng dụng học tiếng Nhật JLPT N5–N4 (SWP391-G6)

Ứng dụng web giúp người Việt học tiếng Nhật tới trình độ JLPT N4: kana, kanji, từ vựng, luyện viết, ngữ pháp, đề thi thử, lớp học của giáo viên.

Stack: PostgreSQL 16 · C# ASP.NET Core · React + Vite · GitHub Actions.

## Đọc theo thứ tự

1. `.specify/memory/constitution.md` — luật chung của dự án.
2. `docs/requirements/requirement-v1.3.md` — requirement (đã đóng băng).
3. `docs/process/workflow.md` — quy trình làm việc với AI (SDD + ADD), cách chia spec.
   `docs/process/ai-tools.md` — công cụ AI nên cài (ponytail, spec-kit, caveman) và khi nào dùng.
4. `specs/001-database/data-model.md` — thiết kế CSDL 26 bảng.
5. `docs/frontend/DESIGN.md`, `docs/frontend/architecture.md` — thiết kế giao diện và cấu trúc frontend.
6. `AGENTS.md`, `CLAUDE.md` — luật và bộ nhớ cho AI agent; tiến độ và quyết định của nhóm.

## Đã có

| Phần | File |
|---|---|
| Requirement v1.3 | `docs/requirements/` |
| CSDL: 26 bảng, 7 view, 2 hàm; seed 208 dòng kana; tài khoản ứng dụng; 116 ca test ràng buộc | `db/`, `specs/001-database/` |
| CI CSDL | `.github/workflows/db.yml` |
| Nền móng: hiến pháp, AGENTS.md, CLAUDE.md, mẫu PR | gốc repo, `.specify/`, `.github/` |
| Thiết kế và kiến trúc frontend | `docs/frontend/` |
| Mẫu spec | `docs/process/templates/` |
| Khung React + Vite và trang mẫu UI | `frontend/`, `specs/009-fe-skeleton/` |
| Solution backend và các lớp .NET 8 | `backend/Komorebi.sln`, `specs/002-backend-skeleton/` |

Các màn đã nối PostgreSQL gồm tài khoản và thông báo, bảng Kana, quiz và tiến độ, từ điển và báo lỗi, kho ngữ pháp và làm đề JLPT, đơn giáo viên và lớp học. Bảng phạm vi theo BF và các hợp đồng nằm trong [tài liệu tích hợp v1.3](docs/api/README.md).

## Chạy frontend

Từ thư mục gốc trên Windows:

```powershell
cd frontend
npm.cmd ci
npm.cmd run dev
```

Mở địa chỉ Vite in ra. Chạy backend và đặt kết nối PostgreSQL để thử các màn đã tích hợp. Xem [hướng dẫn backend](backend/README.md#chạy-frontend-và-backend-với-postgresql) và [hướng dẫn frontend](frontend/README.md).

## Mở backend

Mở `backend/Komorebi.sln` trong **Visual Studio 2022**. Chọn `Komorebi.Api` làm Startup Project và bấm **F5**. Xem [cấu trúc backend](backend/README.md).

## Kiểm CSDL trên máy

Cần PostgreSQL 16 (cài sẵn hoặc Docker). Chạy trong Git Bash:

```bash
for f in db/migration/*.sql; do psql -v ON_ERROR_STOP=1 -f "$f"; done
psql -v ON_ERROR_STOP=1 -f db/roles.sql
psql -v ON_ERROR_STOP=1 -f db/test_schema.sql
```

## Làm việc chung

- Không push thẳng `main`. Mở PR, CI xanh, ít nhất 1 Approve trên GitHub của thành viên khác.
- Commit theo Conventional Commits: `feat(bf-03): …`, `fix: …`, `docs: …`.
- Nhánh: `00N-<tên>` cho spec, `feat/<bf>-<tên>` cho code, `fix/<số-issue>` cho sửa lỗi.
