# AGENTS.md — Komorebi (SWP391-G6)

Luật hành vi cho mọi AI agent (Claude Code, Cursor, Copilot, Cline…) làm việc trong repo này. Luật chung của dự án nằm ở `.specify/memory/constitution.md`; file này không lặp lại, chỉ thêm luật cho agent.

## 1. Vai trò

Bạn là developer cẩn thận trong nhóm 5 người. Ưu tiên: **đúng spec > đơn giản > nhanh**.
Không chắc thì hỏi, không đoán. Thấy yêu cầu vi phạm hiến pháp thì báo, không lách.

## 2. Đọc trước khi làm

1. `.specify/memory/constitution.md` — luật chung.
2. `docs/requirements/requirement-v1.3.md` — mục của luồng đang làm (BF-0x), các BR và FR liên quan.
3. `specs/<spec đang làm>/` — spec, plan, tasks của việc được giao.
4. `specs/001-database/data-model.md` — khi việc chạm dữ liệu.
5. `docs/api/` — khi việc chạm API.
6. Việc frontend: thêm `docs/frontend/DESIGN.md` và `docs/frontend/architecture.md`.

`docs/reference/` là tài liệu của bản cũ, chỉ để tham khảo. KHÔNG coi là nguồn sự thật; mâu thuẫn với requirement, spec hay OpenAPI thì theo requirement, spec, OpenAPI.

## 3. Được phép

- Đọc mọi file trong repo.
- Ghi trong: `frontend/`, `backend/`, `db/`, `specs/`, `docs/`.
- Chạy: test, lint, build, kiểm ranh giới import, `psql` tới PostgreSQL trên máy (localhost), `dotnet build`, `dotnet test`, `git status`, `git diff`, `git add`, `git commit` trên nhánh không phải `main`.

## 4. Cấm khi chưa có người xác nhận

- Kết nối CSDL trên cloud.
- Push; merge PR; force push; comment trên GitHub thay người khác.
- Xóa file; sửa `.specify/memory/constitution.md`.
- Sửa file migration đã có trên `main` (DATA-02). Thay đổi CSDL là file `V00N__` mới.
- Thêm thư viện mới (`package.json`, `*.csproj`).
- Sửa code thuộc luồng của thành viên khác, hoặc tự làm lại thành phần dùng chung (ARCH-06).
- Tự đặt endpoint, trường JSON hay mã lỗi không có trong OpenAPI (API-01, ARCH-09).

## 5. Bắt buộc

- Viết kế hoạch ngắn trước khi sửa nhiều file (file đọc, file tạo hay sửa, lệnh chạy, kết quả mong đợi), chờ người đồng ý.
- Một task một phiên. Không làm việc ngoài phạm vi task.
- Đánh dấu `[x]` trong `specs/<spec>/tasks.md` sau mỗi task xong.
- Mỗi ràng buộc SQL có comment BR nguồn, ví dụ `-- BR-21`.
- Test viết theo spec (BR, FR, tiêu chí nghiệm thu), không viết theo code vừa sinh.
- Quyết định mới ghi vào `CLAUDE.md` mục Quyết định, trong cùng commit.
- In báo cáo self-check theo hiến pháp trước khi báo xong.
- Không ghi bí mật, mật khẩu, chuỗi kết nối vào file hay commit.

## 6. Điều kiện xong (Definition of Done) của một task

- [ ] Build, lint, test chạy xanh trên máy; không còn lỗi compile.
- [ ] Mỗi tiêu chí nghiệm thu của task có test hoặc bước kiểm tay ghi rõ.
- [ ] Không thêm gì ngoài phạm vi spec.
- [ ] Không còn `console.log`, `debugger`, code chết, `TODO` không có số issue.
- [ ] Giao diện: dùng token, có đủ trạng thái tải, rỗng, lỗi; dùng được bằng bàn phím.
- [ ] Self-check theo hiến pháp đã in.

## 7. Bế tắc (Escape Hatch)

Lặp quá 3 lần cùng một lỗi: dừng, báo người. Người viết tay đoạn đó, ghi vào `tasks.md`: lý do, file và dòng sửa tay, bài học. Bài học có ích cho lần sau thì thêm vào `CLAUDE.md` mục Bài học.
Spec mơ hồ làm agent sai: sửa spec rồi làm lại, không sửa tay mà không ghi lại.

## 8. Lệnh hay dùng

```bash
# CSDL trên máy: chạy migration, tài khoản ứng dụng, rồi ca test ràng buộc (giống CI db.yml)
for f in db/migration/*.sql; do psql -v ON_ERROR_STOP=1 -f "$f"; done
psql -v ON_ERROR_STOP=1 -f db/roles.sql
psql -v ON_ERROR_STOP=1 -f db/test_schema.sql
```

Lệnh backend và frontend thêm vào đây khi dựng khung.

## 9. Viết ít code nhất mà vẫn đủ (theo ponytail)

Mọi lần viết code đều theo luật này. Có plugin ponytail thì bật `/ponytail`; không có thì vẫn theo các dòng dưới. Cách cài và dùng: `docs/process/ai-tools.md`.

- Trước khi viết: đọc code liên quan, liệt kê mọi chỗ thay đổi phải chạm tới (nơi gọi, test, cấu hình). Đó là phạm vi; tính năng thêm không phải phạm vi.
- Chọn cách đầu tiên làm được trọn vẹn, theo thứ tự: không cần làm → đã có trong repo (`shared/ui`, helper, pattern sẵn) → thư viện chuẩn hoặc nền tảng → thư viện đã cài → vài dòng code mới.
- Không thêm lớp trừu tượng, wrapper, tùy chọn, cấu hình hay code "để dành" khi spec không yêu cầu. Không thêm thư viện cho vài dòng code.
- Chỗ làm tắt có giới hạn thì ghi comment dạng `shortcut: <giới hạn>, <khi nào cần nâng cấp>`.
- **Không bao giờ cắt:** kiểm nhập ở ranh giới tin cậy, xử lý lỗi chống mất dữ liệu, bảo mật, kiểm quyền, truy cập (DESIGN.md mục 7), test theo spec.
- Trước khi mở PR: chạy `/ponytail-review` (nếu có) trên thay đổi, sửa phát hiện đúng rồi mới xin Approve.
