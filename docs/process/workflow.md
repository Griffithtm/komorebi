# Quy trình làm việc SDD + ADD của nhóm

**Ngày:** 10/12/2026 · Nguồn: playbook "Spec-Driven & Agent-Driven Development" (chương 13 Hybrid, 14 Lộ trình, 16 Template), áp cho Komorebi với backend C# và frontend làm lại.

## 1. Bức tranh chung

Sách gọi là **Hybrid 7 bước**. Bước 1 làm một lần; bước 2–7 lặp cho từng phần.

| # | Bước | Ai làm | Đầu ra | Ở dự án này |
|---|---|---|---|---|
| 1 | Nền móng: hiến pháp, AGENTS.md, CLAUDE.md, cấu trúc repo | Người dựng khung; cả nhóm duyệt | `.specify/memory/constitution.md`, `AGENTS.md`, `CLAUDE.md` | Hiến pháp 1.0.0 sẵn sàng; có hiệu lực khi PR `000-foundation` có 1 Approve và merge |
| 2 | Spec từng phần (CORE đầy đủ, SHELL nhẹ) | Chủ luồng viết, AI soi lỗ hổng | `specs/00N-<tên>/spec.md` | CSDL xong; tiếp theo OpenAPI |
| 3 | Duyệt plan | AI đề xuất, người duyệt | `plan.md` | — |
| 4 | Chia task | AI chia, người duyệt | `tasks.md` (mỗi task ≤ 4 giờ, có điều kiện xong) | — |
| 5 | AI code từng task, có lối thoát (Escape Hatch) | Agent làm, người canh | Code + test | — |
| 6 | Cổng kiểm 4 lớp | Máy + người | CI xanh, báo cáo self-check | — |
| 7 | Người duyệt rồi merge | Thành viên khác Approve trên GitHub | PR merge vào `main` | — |

Thứ tự lớn của dự án: **CSDL → khung backend → OpenAPI → khung frontend → từng luồng**. Giao diện không đi trước OpenAPI của luồng đó (ARCH-09).

## 2. Bước 1 — Nền móng (làm ngay)

Checklist tuần 1 theo sách, chỉnh cho nhóm. Chưa xong thì chưa sang bước 2.

- [ ] Hoang tạo repo public, **tick "Add a README file"** để GitHub tự tạo commit đầu trên `main` (không ai phải push thẳng `main`, đúng GIT-01). Mời 4 người.
- [ ] Hoang tạo nhánh `000-foundation` từ `main`, chép toàn bộ thư mục khung vào (ghi đè README), commit `docs: add project foundation`, push nhánh, mở PR vào `main`.
- [ ] CI `db.yml` trên PR chạy xanh.
- [ ] Cả nhóm đọc hiến pháp, AGENTS.md, CLAUDE.md. Ít nhất 1 thành viên khác bấm Approve trên PR, CI xanh thì merge: hiến pháp 1.0.0 có hiệu lực từ lúc đó.
- [x] Chốt câu hỏi mở: JavaScript, .NET 8, Flyway CLI, repo public (10/12/2026).
- [ ] Mọi người cài và chạy thử Claude Code (hoặc công cụ AI mình dùng) trong repo.
- [ ] Cài ponytail (nên dùng) và, nếu muốn, spec-kit, caveman: xem `docs/process/ai-tools.md`.
- [ ] **Agent Pass Test:** mở phiên AI mới, hỏi hai câu: "Mô tả dự án trong 5 gạch đầu dòng" và "Dự án này cấm những gì?". Trả lời sai hoặc thiếu thì sửa `CLAUDE.md`, `AGENTS.md` hoặc hiến pháp rồi hỏi lại.

Mỗi file nền móng giữ một việc:

| File | Trả lời | Khi nào sửa |
|---|---|---|
| Hiến pháp | Luật nào mọi phần phải theo | Hiếm; PR riêng, 1 Approve, báo cả nhóm |
| `AGENTS.md` | Agent được làm gì, cấm gì, xong là thế nào | Khi có bài học về hành vi agent |
| `CLAUDE.md` | Dự án đang ở đâu, đã quyết gì, bài học gì | Sau mỗi quyết định, cùng commit với code |
| `docs/frontend/DESIGN.md` | Giao diện trông thế nào | Khi nhóm đổi thiết kế |
| `docs/frontend/architecture.md` | Code frontend để ở đâu, import thế nào | Khi đổi cấu trúc |
| `spec.md` của một phần | Phần đó làm gì, không làm gì | Khóa khi duyệt; đổi thì tăng phiên bản |

## 3. Bước 2 — Spec sâu tới đâu: CORE hay SHELL

Câu hỏi đầu tiên cho mọi việc (sách, mục 13.2):

1. Sai thì có sửa được mà không cần migration hay đổi hợp đồng API không? **Không** → CORE.
2. Có thứ gì ngoài module này dùng nó không (API, kiểu dữ liệu chung)? **Có** → CORE.
3. Sai có gây lỗ hổng bảo mật hay lộ dữ liệu không? **Có** → CORE.
4. Còn lại → SHELL.

| Loại | Ví dụ ở Komorebi | Spec | Cách cho AI làm |
|---|---|---|---|
| CORE | CSDL, OpenAPI, đăng nhập và phân quyền, chấm nét, chấm đề, lịch ôn Leitner, máy trạng thái (requirement mục 6) | Đầy đủ: mẫu `templates/spec-core.md` | Người duyệt từng bước; agent viết kế hoạch rồi chờ |
| SHELL có nghiệp vụ | Một luồng màn hình: tra từ điển, làm đề, quản lý lớp | Nhẹ: mẫu `templates/spec-screens.md` | Agent tự làm từng task, người duyệt ở cổng |
| SHELL đơn giản | Đổi màu nút, sửa chữ, thêm cột bảng | Không cần spec, chỉ prompt + điều kiện xong | Prompt thẳng, xem kết quả |

## 4. Có cần chia nhỏ để AI sinh theo spec không

**Có.** Không đưa cả requirement cho AI sinh cả frontend một lần. FE cũ hỏng vì làm vậy: sinh nhanh, nhưng mỗi luồng tự đặt hợp đồng, truy vết FR sai, khó sửa.

Chia theo ba mức, mỗi mức một cỡ khác nhau:

| Mức | Đơn vị | Ví dụ | Tài liệu |
|---|---|---|---|
| Spec | Một luồng màn hình của một BF (một hay vài tính năng liền nhau) | BF-03 "Tra cứu và học từ" gồm S08, S09, S10, S11 | `specs/0NN-<bf>-<tên>/spec.md` |
| Task | Một màn hoặc một thành phần, ≤ 4 giờ, có điều kiện xong | T003 "Trang chi tiết kanji S09" | `tasks.md` |
| Phiên AI | Một task | Mở phiên mới, đọc spec + task, làm, kiểm, đóng | — |

Không chia nhỏ hơn mức "một màn một task" (tốn công viết spec), không gộp lớn hơn "một luồng một spec" (AI quên bối cảnh, review không nổi).

Đặt tên spec đề xuất:

| Số | Spec | Loại |
|---|---|---|
| 001 | `001-database` | CORE, xong |
| 002 | `002-backend-skeleton` | Khung ASP.NET Core nối CSDL, job CI .NET |
| 003 | `003-api-common` | CORE: lỗi chung, phân trang, xác thực, ID chuỗi |
| 004–008 | `004-api-bf01` … `008-api-bf05` | CORE: OpenAPI từng luồng |
| 009 | `009-fe-skeleton` | Khung frontend (architecture.md mục 6 bước 1) |
| 010+ | `010-bf03-dictionary`, `011-bf03-content-reports`, … | Spec màn hình + backend của từng luồng |

## 5. Vòng làm một luồng màn hình (ví dụ BF-03)

1. **Spec** (người viết, ~1 giờ): chép `templates/spec-screens.md` vào `specs/010-bf03-dictionary/spec.md`. Điền màn hình, trạng thái, endpoint lấy từ OpenAPI, tiêu chí EARS, ngoài phạm vi. Tham khảo `docs/reference/old-frontend/` nhưng viết lại theo requirement và OpenAPI. Nhờ AI soi bằng prompt P1. Thành viên khác duyệt bằng checklist mục 7.
2. **Plan** (AI, prompt P2): file sẽ tạo trong `features/dictionary/`, component dùng lại từ `shared/ui`, rủi ro. Người duyệt.
3. **Tasks** (AI chia, người duyệt): mỗi màn một task, thêm task cho `api/` và test.
4. **Implement** (prompt P3): một task một phiên. Bật Plan mode (Shift+Tab trong Claude Code) để agent trình kế hoạch trước. Bật `/ponytail` để AI viết ít code nhất; trước khi mở PR chạy `/ponytail-review`.
5. **Kiểm**: chạy CI trên máy, chụp màn hình, chạy prompt P4 so code với spec. Mở PR theo mẫu.

## 6. Prompt mẫu

Thay phần `<…>` trước khi dùng.

**P1. Soi spec (trước khi duyệt)**

```
Đọc specs/<spec>/spec.md, hiến pháp, docs/frontend/DESIGN.md, docs/frontend/architecture.md và OpenAPI liên quan.
CHƯA viết code. Liệt kê: (a) chỗ mơ hồ, (b) trạng thái hay lỗi chưa mô tả, (c) chỗ lệch OpenAPI hoặc requirement,
(d) chỗ trùng tính năng của luồng khác. Mỗi điểm kèm một câu hỏi trả lời được bằng có/không hoặc một giá trị. Dừng chờ tôi trả lời.
```

**P2. Lập plan**

```
Đọc specs/<spec>/spec.md (đã duyệt) và các tài liệu ở AGENTS.md mục 2.
Viết plan.md: file sẽ tạo hoặc sửa (đúng cấu trúc architecture.md), thành phần dùng lại từ shared/ui,
thành phần mới cần thêm vào shared/ui (nếu có, ghi lý do), hàm trong features/<x>/api ánh xạ endpoint nào,
rủi ro, giả định. Dừng chờ tôi duyệt.
```

**P3. Làm một task**

```
Làm task <T00N> trong specs/<spec>/tasks.md. Chỉ task này.
Trước khi sửa file: nêu kế hoạch (file đọc, file tạo/sửa, lệnh chạy), chờ tôi đồng ý.
Giao diện theo docs/frontend/DESIGN.md: chỉ dùng token, không animation trang trí, đủ trạng thái tải/rỗng/lỗi.
Test viết theo tiêu chí nghiệm thu của spec. Spec không nói tới thì dừng và hỏi.
Xong: đánh dấu [x] trong tasks.md, in self-check theo hiến pháp.
```

**P4. Cổng kiểm theo spec (L2)**

```
So code trong frontend/src/features/<x>/ với specs/<spec>/spec.md. Không sửa gì.
Báo cáo bảng: tiêu chí nào đạt (file:dòng, test nào), tiêu chí nào chưa, thứ gì có trong code mà spec không có,
vi phạm DESIGN.md hoặc architecture.md.
```

## 7. Checklist duyệt spec (sách 16.7, rút gọn)

- [ ] Có lý do vì sao cần (bối cảnh, FR nguồn).
- [ ] Mỗi tiêu chí kiểm được, không dùng chữ mơ hồ ("nhanh", "thân thiện", "phù hợp").
- [ ] Có đường lỗi và trường hợp biên (rỗng, quá dài, không quyền, mất mạng).
- [ ] Tên trường, endpoint, mã lỗi khớp OpenAPI và CSDL.
- [ ] Không mâu thuẫn spec luồng khác; không làm lại thành phần dùng chung (ARCH-06).
- [ ] Có mục Ngoài phạm vi.
- [ ] Câu hỏi mở đã trả lời hết.

## 8. Ba cạm bẫy

- **Spec quá chi tiết cho việc nhỏ.** Màn hình không cần spec 8 phần. Spec dày dành cho CSDL, API, xác thực, chấm điểm.
- **Tin AI mù quáng.** Agent báo "xong" là lúc bắt đầu kiểm. Test xanh chỉ chứng minh điều test hỏi; vẫn phải qua cổng L2.
- **AI quên bối cảnh.** Quyết định không ghi vào `CLAUDE.md` thì phiên sau agent làm kiểu cũ. Phiên dài thì `/clear` hoặc mở phiên mới cho task sau.
