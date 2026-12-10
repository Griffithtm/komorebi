# Hiến pháp dự án Komorebi — Ứng dụng học tiếng Nhật JLPT N5–N4 (SWP391-G6)

**Phiên bản:** 1.0.0 · **Ngày:** 10/12/2026 · **Trạng thái:** Có hiệu lực ngay khi PR nền móng (nhánh `000-foundation`) có ít nhất 1 Approve trên GitHub của thành viên khác (như GIT-01) và được merge vào `main`.
**Nguồn:** `docs/requirements/requirement-v1.3.md`, yêu cầu của giảng viên, playbook "Spec-Driven & Agent-Driven Development" (chương 13, 14, 16), hiến pháp 1.0.0 của repo cũ `SWP391_BL5_G5`.

Hiến pháp chỉ giữ luật áp cho **mọi** tính năng, mọi bảng, mọi API, mọi màn hình. Quy tắc riêng của một luồng (BR-13 Leitner, BR-14 chấm nét, BR-25 thang điểm, BR-30 lớp 50 người, BR-04 khóa 15 phút, BR-27 phiên bản ngữ pháp…) nằm trong spec của luồng đó.

Phép thử một câu: *quy tắc này có áp cho mọi tính năng không?* Có thì lên hiến pháp. Không thì để trong spec.

Mỗi luật có mã, viết dạng PHẢI / KHÔNG ĐƯỢC, kèm cách kiểm. Cột "Cách kiểm" ghi rõ khi việc kiểm tự động chưa có.

- **Lớp 1, luật cứng:** vi phạm thì CI fail hoặc PR không được merge. Không có ngoại lệ.
- **Lớp 2, kiến trúc:** muốn ngoại lệ phải được nhóm duyệt trong PR và ghi vào mục Quyết định của `CLAUDE.md`.
- **Lớp 3, chuẩn kỹ thuật:** được lệch nếu ghi lý do ngay tại chỗ lệch (comment hoặc mô tả PR).

---

## Lớp 1 — Luật cứng

| Mã | Luật | Cách kiểm |
|---|---|---|
| DATA-01 | **DB first.** File SQL trong `db/migration/` là nguồn sự thật của CSDL. Code PHẢI ánh xạ theo CSDL. KHÔNG ĐƯỢC sinh hay sửa CSDL từ code: KHÔNG dùng EF Core migrations, KHÔNG gọi `Database.EnsureCreated()` hay `Database.Migrate()`. | CI `db.yml` chạy migration; review PR; tìm `EnsureCreated`, `Migrate(` trong code |
| DATA-02 | File migration đã merge vào `main` KHÔNG ĐƯỢC sửa. Mỗi thay đổi là một file mới `V00N__<mô_tả>.sql`, đi kèm cập nhật `specs/001-database/data-model.md` trong cùng PR. | Review PR |
| DATA-03 | Mỗi quy tắc nghiệp vụ có ràng buộc ở cột "CSDL / View" trong `data-model.md` mục 6 PHẢI có ít nhất một ca trong `db/test_schema.sql`. | CI `db.yml` |
| API-01 | **API first.** Mọi endpoint PHẢI có trong OpenAPI (`docs/api/`) và được duyệt trước khi code backend hay nối giao diện. KHÔNG ĐƯỢC có endpoint nằm ngoài OpenAPI (NFR-07). | Review PR. CI kiểm tự động thêm khi có khung backend |
| SEC-01 | Bí mật (mật khẩu CSDL, khóa API, chuỗi kết nối, token) KHÔNG ĐƯỢC nằm trong repo. Chỉ nằm trong GitHub Secrets, biến môi trường hoặc `dotnet user-secrets` (NFR-04). | Review PR; quét bí mật trước khi commit |
| SEC-02 | Chỉ chạy HTTPS ở môi trường deploy. Mật khẩu băm bcrypt. Access token hết hạn ngắn (NFR-02). | Test backend; kiểm cấu hình cloud |
| SEC-03 | **Kiểm quyền theo bản ghi:** người học chỉ thấy dữ liệu của mình; Teacher chỉ thấy học viên lớp mình; chỉ Admin gỡ và khôi phục nội dung. Mỗi API có ca test không token và ca test truy cập dữ liệu người khác (NFR-02). Ẩn nút ở giao diện KHÔNG thay cho kiểm quyền ở backend. | Test backend |
| SEC-04 | KHÔNG ĐƯỢC trả đáp án đúng khi đang làm đề Thi thử (NFR-02). | Test backend |
| GIT-01 | KHÔNG ĐƯỢC push thẳng vào `main`. Mọi thay đổi đi qua PR, CI xanh, ít nhất 1 Approve **trên GitHub** của thành viên khác (đồng ý qua Zalo thì vẫn bấm Approve trên PR). | Người merge kiểm PR có Approve và CI xanh trước khi bấm Merge |
| GIT-02 | CI PHẢI xanh trước khi merge: CSDL (`db.yml`), backend (`dotnet build`, `dotnet test`, khi có), frontend (lint, test, kiểm ranh giới import, build, khi có). | GitHub Actions |

## Lớp 2 — Kiến trúc

| Mã | Luật | Cách kiểm |
|---|---|---|
| ARCH-01 | Lỗi API trả về đúng dạng `{error_code, message, request_id}`. KHÔNG ĐƯỢC lộ stack trace (NFR-07). | Test backend |
| ARCH-02 | Lưu giờ UTC (`TIMESTAMPTZ`). Hiển thị và tính ngày (streak, hạn ôn, hạn nộp) theo giờ Việt Nam (NFR-06). | Test quanh mốc 0 giờ |
| ARCH-03 | Gửi lặp một lượt luyện hoặc một lượt nộp KHÔNG ĐƯỢC tạo bản ghi trùng (NFR-03). | Test backend; ràng buộc unique |
| ARCH-04 | Chuyển trạng thái không có trong bảng vòng đời (requirement mục 6) PHẢI bị chặn. | Test backend; CHECK trong CSDL |
| ARCH-05 | Thao tác quản trị ghi nhật ký `audit_log`. Ứng dụng chỉ thêm và đọc nhật ký, KHÔNG ĐƯỢC sửa hay xóa (BR-34). Chỉ job quản trị xóa nhật ký quá 180 ngày (NFR-08). | `db/roles.sql` thu hồi quyền; `test_schema.sql` |
| ARCH-06 | **Thành phần dùng chung có một chủ sở hữu** (requirement mục 5, D-10). Luồng khác gọi API hoặc dùng module công khai của chủ sở hữu, KHÔNG ĐƯỢC tự làm lại. | Review PR |
| ARCH-07 | Upload: ảnh JPG/PNG tối đa 2 MB, kiểm loại theo nội dung; audio MP3 tối đa 5 MB (NFR-08). Chỉ dùng dữ liệu có giấy phép và có trang ghi nguồn (NFR-09, FR-905). | Test upload; review nguồn dữ liệu |
| ARCH-08 | **Frontend theo tính năng (feature-based)** như `docs/frontend/architecture.md`. Màn hình KHÔNG ĐƯỢC gọi `fetch` hay HTTP client trực tiếp; chỉ module `features/<x>/api/` gọi backend. Tính năng khác chỉ import qua `features/<x>/index`. | Công cụ kiểm ranh giới import trong CI frontend |
| ARCH-09 | **Spec CORE đi trước giao diện.** Giao diện của một luồng chỉ nối dữ liệu thật khi OpenAPI của luồng đó đã duyệt. Dữ liệu mẫu (mock) PHẢI theo đúng schema OpenAPI, không tự đặt hợp đồng riêng. | Review PR |
| ARCH-10 | Giao diện theo `docs/frontend/DESIGN.md`: tối giản, chỉ dùng design token, không animation trang trí. | Review PR; ảnh chụp màn hình trong PR |

Bảng chủ sở hữu (trích requirement mục 5):

| Thành phần | Chủ sở hữu |
|---|---|
| Đăng nhập, phân quyền, thông báo (FR-809), nhật ký (BR-34), góp ý chung (FR-112) | BF-01 |
| Bộ chấm nét (BR-14); mức thuộc, hạn ôn, quiz, XP, streak | BF-02 |
| Báo lỗi nội dung (FR-208, BR-21) | BF-03 |
| Gỡ, khôi phục, hậu kiểm nội dung (BR-24) | BF-04 |
| Khung giao diện chung: design token, `shared/ui`, layout, HTTP client | Người dựng khung frontend (xem `CLAUDE.md`) |

## Lớp 3 — Chuẩn kỹ thuật

| Mã | Luật |
|---|---|
| ENG-01 | Mã trạng thái, mã ID, tên bảng, tên trường, tên biến, tên file code viết tiếng Anh. Nội dung hiển thị viết tiếng Việt. Ví dụ tiếng Nhật giữ nguyên chữ Nhật. |
| ENG-02 | **CSDL:** `snake_case`; tên bảng số ít, không trùng từ khóa SQL (`user_account`, không phải `user`); khóa chính `<thực thể>_id` kiểu `BIGINT GENERATED ALWAYS AS IDENTITY`, hoặc khóa ghép; mọi tham chiếu là khóa ngoại khai báo; bộ mã ít đổi (role, status) dùng `CHECK`; dữ liệu tính được thì không lưu (dùng view); tiền tố ràng buộc `ck_`, `uq_`, `ux_`, `ix_`, `fk_`. Mỗi ràng buộc có comment BR nguồn, ví dụ `-- BR-21`. |
| ENG-03 | **Xóa:** không xóa cứng dữ liệu nghiệp vụ đã được dùng, trừ chỗ requirement ghi rõ: xóa bản nháp, xóa hẳn tài khoản sau 30 ngày, xóa nhật ký quá 180 ngày. |
| ENG-04 | **API:** đường dẫn bắt đầu `/api/v1`; tên trường JSON `snake_case`; ID trả về dạng chuỗi (CSDL giữ `BIGINT`, OpenAPI khai `type: string`, backend dùng `JsonNumberHandling.WriteAsString` hoặc converter cho `long`); mã enum viết HOA giống CSDL. |
| ENG-05 | **Test:** mỗi BR có ít nhất một ca test chạy ở mỗi PR (NFR-03). Test viết theo spec, không viết theo code vừa sinh. |
| ENG-06 | **Frontend:** React + Vite, cấu trúc feature-based. Viết **JavaScript** (`.js`, `.jsx`), KHÔNG dùng TypeScript (đã chốt 10/12/2026). Không thêm UI framework hay thư viện CSS khi chưa được nhóm duyệt. |
| ENG-07 | **Backend:** C# trên ASP.NET Core, EF Core chỉ để ánh xạ và truy vấn. Dùng **.NET 8** (đã chốt 10/12/2026; nhóm chấp nhận .NET 8 đã hết hỗ trợ từ 10/11/2026). Tên trong C# theo quy ước .NET (PascalCase cho kiểu và phương thức); ánh xạ sang `snake_case` của CSDL và JSON ở một chỗ cấu hình chung. |
| ENG-08 | **Git:** Conventional Commits (`feat(bf-03): …`, `fix: …`, `docs: …`). Commit và comment không ghi mã kế hoạch, nhãn audit hay dòng ghi công AI. Không có nhánh `develop`. Nhánh: `main` (chỉ nhận PR); nhánh spec `00N-<tên>` (theo Spec Kit); nhánh code `feat/<bf>-<tên>`; sửa lỗi `fix/<số-issue>`. Gắn tag trước mỗi buổi demo (ví dụ `demo-2026-12-20`). |

## Tech stack

| Phần | Chọn | Ghi chú |
|---|---|---|
| CSDL | PostgreSQL 16 | Deploy: Azure Database for PostgreSQL Flexible Server (chưa deploy) |
| Chạy migration | Flyway CLI | Docker image `flyway/flyway` hoặc gói zip Windows. File SQL giữ nguyên |
| Backend | C# ASP.NET Core trên .NET 8, EF Core (không migrations) | |
| Frontend | React + Vite, JavaScript, feature-based | |
| Hợp đồng API | OpenAPI 3 trong `docs/api/` | Vòng 2 |
| CI | GitHub Actions | `db.yml` (CSDL); thêm job backend và frontend khi có khung |

## Quy trình

Mỗi phần (CSDL, OpenAPI, rồi từng tính năng) đi trọn một vòng: **Spec → Plan → Tasks → Implement → Validate**. Chi tiết: `docs/process/workflow.md`.

- **CORE** (CSDL, hợp đồng API, xác thực, phân quyền, chấm điểm, máy trạng thái) PHẢI có spec đầy đủ được duyệt trước khi code.
- **SHELL** (giao diện, CRUD đơn giản, tiện ích) dùng spec nhẹ: EARS + phạm vi + điều kiện xong. Giao diện PHẢI khớp OpenAPI khi nối API thật.
- Cổng kiểm trước merge (Validation Gate) có 4 lớp: L1 tự động (CI); L2 đối chiếu spec (mỗi FR/BR có code và test); L3 hiến pháp (self-check bên dưới); L4 nghiệm thu (demo luồng end-to-end).
- Agent báo "xong" là lúc **bắt đầu** cổng kiểm, không phải lúc kết thúc task.

## AI self-check

Trước khi báo xong một task, agent PHẢI in báo cáo dạng:

```
Self-check theo hiến pháp 1.0.0
Lớp 1: DATA-01 PASS | DATA-02 PASS | API-01 N/A | SEC-01 PASS | ...
Lớp 2: ARCH-08 VIOLATION — <file:dòng> trang gọi fetch trực tiếp
Lớp 3: ENG-02 PASS (lệch có lý do: ...)
Đã chạy: <lệnh test/lint/build và kết quả>
Chưa kiểm: <phần chưa xác minh>
```

Có VIOLATION ở lớp 1 thì không được báo xong.

## Quản trị

- Sửa hiến pháp qua PR riêng, cần ít nhất 1 Approve trên GitHub của thành viên khác (như GIT-01), báo cả nhóm trước khi merge, tăng phiên bản (MAJOR khi bỏ hoặc đổi nghĩa luật, MINOR khi thêm luật, PATCH khi sửa chữ), và ghi vào Lịch sử bên dưới.
- Requirement v1.3 đã đóng băng. Đổi requirement theo quy tắc ở đầu file requirement.
- Quyết định có tác động quá một tuần PHẢI ghi vào `CLAUDE.md` mục Quyết định trong cùng PR với code.

## Lịch sử

| Phiên bản | Ngày | Thay đổi |
|---|---|---|
| 1.0.0 | 10/12/2026 | Bản đầu cho repo mới. Kế thừa hiến pháp 1.0.0 của repo cũ. Đổi backend sang C# ASP.NET Core (DATA-01, ENG-07, bỏ `ddl-auto`); migration chuyển về `db/migration/`; viết lại ARCH-08 cho frontend feature-based mới; thêm ARCH-09 (spec CORE đi trước giao diện), ARCH-10 (thiết kế tối giản); chốt frontend JavaScript (ENG-06), backend .NET 8 (ENG-07), migration bằng Flyway CLI; bỏ nhánh `develop`, thêm tag demo (ENG-08) |
