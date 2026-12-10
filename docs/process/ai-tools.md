# Công cụ AI dùng trong dự án

**Ngày:** 10/12/2026 · Nguồn: README của từng repo (đọc ngày 10/12/2026). Lệnh có thể đổi theo phiên bản; lỗi thì xem lại README gốc.

Ba công cụ, mỗi cái một việc:

| Công cụ | Dùng để | Mức |
|---|---|---|
| [ponytail](https://github.com/DietrichGebert/ponytail) | Bắt AI viết ít code nhất mà vẫn đủ; review code thừa | **Nên dùng** mỗi khi code |
| [spec-kit](https://github.com/github/spec-kit) | Lệnh sẵn cho vòng Spec → Plan → Tasks → Implement | Tùy chọn (`workflow.md` mục 2) |
| [caveman](https://github.com/JuliusBrussee/caveman) | AI trả lời ngắn, tiết kiệm token | Tùy chọn, dùng cá nhân |

Không ai bắt buộc phải cài. Luật cốt lõi của ponytail đã chép vào `AGENTS.md` mục 9, nên agent nào cũng theo được, kể cả khi chưa cài plugin.

## 1. ponytail — tối ưu code (nên dùng)

Cài trong Claude Code (gõ trong phiên, từng dòng một):

```
/plugin marketplace add DietrichGebert/ponytail
/plugin install ponytail@ponytail
```

Codex: `codex plugin marketplace add DietrichGebert/ponytail` rồi `codex plugin add ponytail@ponytail`. Cursor, Copilot và agent khác: xem `INSTALL.md` trong repo ponytail.
Chỉ cài từ `DietrichGebert/ponytail` trên GitHub hoặc `@dietrichgebert/ponytail` trên npm.

Dùng khi nào:

| Lúc | Lệnh | Việc |
|---|---|---|
| Khi bắt đầu phiên code | `/ponytail` (mặc định mức `full`) | AI chọn cách ít code nhất: dùng cái có sẵn trong repo, thư viện chuẩn, không thêm lớp trừu tượng thừa |
| Trước khi mở PR | `/ponytail-review` | Review thay đổi chưa commit, nhánh hoặc link PR: logic, an toàn, code thừa. Sửa xong mới xin Approve |
| Trước buổi demo | `/ponytail-debt` | Liệt kê mọi comment `shortcut:` (chỗ làm tắt có giới hạn) để quyết định trả nợ |
| Cuối mỗi chặng (vài tuần một lần) | `/ponytail-audit` | Rà cả repo: lỗi, bảo mật, chỗ chậm, code nên xóa |

Lưu ý: ponytail tối giản **code**, không thay spec. Spec yêu cầu gì (kiểm quyền, kiểm nhập, test theo BR) thì vẫn phải làm đủ.

## 2. spec-kit — lệnh cho quy trình SDD (tùy chọn)

Cần Python 3.11+ và `uv`. Cài:

```powershell
uv tool install specify-cli
```

Trong thư mục repo: `specify init --here --integration claude` (xem tên integration của agent mình bằng `specify init --help`). Nếu lệnh hỏi ghi đè `CLAUDE.md` hay `.specify/memory/constitution.md` thì **giữ bản của nhóm**.

Lệnh và bước tương ứng trong `workflow.md`:

| Lệnh | Bước |
|---|---|
| `/speckit-specify` | 2. Viết spec |
| `/speckit-plan` | 3. Plan |
| `/speckit-tasks` | 4. Chia task |
| `/speckit-implement` | 5. AI code |
| `/speckit-converge` | 6. So code với spec (cổng L2) |

Không cần chạy `/speckit-constitution`: hiến pháp đã có. Không có spec-kit thì dùng prompt mẫu P1–P4 trong `workflow.md` mục 6, kết quả tương đương.

## 3. caveman — trả lời ngắn (tùy chọn, cá nhân)

Cài trong Claude Code:

```
/plugin marketplace add JuliusBrussee/caveman
/plugin install caveman@caveman
```

Dùng: `/caveman` bật, `/caveman off` tắt. `/caveman-commit` gợi ý commit message theo Conventional Commits (ENG-08) — đọc lại trước khi dùng, bỏ mọi dòng ghi công AI.

Không dùng cho:

- **`/caveman-compress` trên tài liệu của nhóm** (`CLAUDE.md`, `AGENTS.md`, hiến pháp, spec): lệnh này gửi nội dung file tới nhà cung cấp model và viết lại thành văn nén, khó đọc với người khác trong nhóm.
- Văn bản trong tài liệu, spec, PR: vẫn viết câu đầy đủ, tiếng Việt rõ ràng.

Nếu cài caveman CLI (`npx @caveman-ai/cli@latest`): CLI gửi thống kê sử dụng mặc định; tắt bằng `caveman telemetry off` hoặc biến môi trường `DO_NOT_TRACK=1`.
