# Hướng dẫn cho Codex: spec 015 BF-03 mở rộng luồng

Bạn (Codex) viết code cho từng task trong `tasks.md`. Claude Code điều phối và kiểm lại sau mỗi task. Chủ luồng là Công Thành: anh ấy phải **giải thích được luồng và sửa được code trước hội đồng**, nên code phải ngắn, rõ, đi theo đúng bước của luồng.

## 1. Đọc trước, theo thứ tự

1. `AGENTS.md` (luật cho agent, bắt buộc) và `.specify/memory/constitution.md`.
2. `specs/015-bf03-flow-extension/spec.md` (việc cần làm) và `tasks.md` (task hiện tại).
3. `specs/010-bf03-dictionary-content/spec.md` (phần đã có, để không làm lại).
4. OpenAPI: `docs/api/bf03-catalog.openapi.yaml`, `bf03-content-admin.openapi.yaml`, `bf03-content-reports.openapi.yaml`.
5. Khi chạm CSDL: `db/migration/V001__init.sql` (chỉ đọc), `specs/001-database/data-model.md`.
6. Khi làm giao diện: `docs/frontend/DESIGN.md`, `docs/frontend/architecture.md`.

## 2. Code hiện có của luồng (dùng lại, không viết lại)

Backend (.NET 8, Npgsql thuần, không EF):

| Lớp | File | Ghi chú |
|---|---|---|
| Api | `backend/src/Komorebi.Api/Dictionary/DictionaryController.cs` | Tra cứu công khai `/api/v1/dictionary` |
| Api | `.../DictionaryManageController.cs` | `/api/v1/dictionary/manage`, chỉ `CONTENT_MANAGER` |
| Api | `.../DictionaryReportsController.cs` | Báo lỗi và xử lý báo lỗi |
| Application | `backend/src/Komorebi.Application/Dictionary/*.cs` | Interface, record, luật kiểm (`DictionaryImportFile`, `DictionaryItemEdit`) |
| Infrastructure | `backend/src/Komorebi.Infrastructure/Dictionary/PostgresDictionaryStore*.cs` | Một partial class, mỗi file một mảng: `.cs` (tìm, chi tiết, helper), `.Import`, `.Edit`, `.Topics`, `.Reports`, `.ReportReview` |
| Test | `backend/tests/Komorebi.Tests/Dictionary/*.cs` | `[DatabaseFact]` chạy trên CSDL thật khi có biến `KOMOREBI_TEST_DB` |

Quy ước backend:
- Lỗi trả về: `throw new ApiFailureException(status, "MA_LOI", "Câu tiếng Việt.")` (`Komorebi.Api/Common`). Mã lỗi phải có trong OpenAPI.
- SQL: helper `ReadAsync`, `Command`, `Parameter` trong `PostgresDictionaryStore.cs`; luôn dùng tham số, không ghép giá trị người dùng vào chuỗi SQL. Ghi nhiều bảng thì một giao dịch.
- JSON tự đổi sang `snake_case`. Id trong JSON là chuỗi.
- Ghi `study_item`, `item_meaning`, `topic_id` thì ghi `item_change` nguồn `MANUAL` qua hàm ghi lịch sử sẵn có, chỉ khi giá trị đổi. Role `jlpt_app` không có quyền sửa hay xóa `item_change`.
- Endpoint quản lý mới phải thêm vào ca test 401/403 trong `DictionaryManageAccessTests.cs`.

Frontend (React + Vite, `frontend/src/features/dictionary/`):

| File | Vai trò |
|---|---|
| `api/catalogApi.js` | Mọi lời gọi API của luồng. `dictionaryItemsPath(filters)` dựng URL tìm kiếm; `sendManage(path, method, body)` gửi lệnh ghi |
| `model/useCatalogRequest.js` | `useCatalogRequest(path)` → `{ state: idle\|loading\|ready\|error, data, error, retry }` |
| `pages/*.jsx` | Mỗi màn một file; `DictionaryFlowPage.jsx` chọn màn theo route (bảng `pages`) |
| `pages/Dictionary.module.css` | Lớp CSS dùng chung của luồng; không thêm CSS mới nếu lớp sẵn có đủ |

Quy ước frontend: component lấy từ `shared/ui/index.js`; `ErrorState` lấy từ `PublicDictionaryPage.jsx`; import chéo tính năng chỉ qua `features/<x>/index.js`; `httpClient` tự gắn header CSRF và ném lỗi có `status`, `message`; chữ giao diện tiếng Việt.

## 3. Luật viết code cho task này

- **Không đổi CSDL**: không tạo file trong `db/`, không thêm bảng, cột, ràng buộc. Cần dữ liệu không có trong CSDL thì dừng và báo.
- **OpenAPI trước, code sau** trong mỗi task. Tên tham số, trường, mã lỗi đúng như bảng trong `spec.md` mục 4.2.
- **Ít code nhất mà đủ** (`AGENTS.md` mục 9): mở rộng hàm có sẵn trước khi viết hàm mới; không thêm lớp trừu tượng, tùy chọn hay thư viện.
- **Dễ giải thích**: mỗi hàm mới có một dòng comment tiếng Việt nói *vì sao* và BR liên quan, ví dụ `// BR-19: đổi cấp thì bỏ chủ đề khác cấp`. Không comment lặp lại điều code đã nói.
- **Không ghi mã task, mã X** (T001, X07…) trong code, comment, tên test hay commit message. Tên test mô tả hành vi, ví dụ `DeletingTopicWithItemsIsRejected`.
- Chỉ sửa file của luồng BF-03. Ngoại lệ duy nhất: một dòng menu trong `frontend/src/app/portalRoutes.js` ở T009.
- Không push, không merge, không sửa nhánh `main`. Commit trên nhánh `015-bf03-flow-extension`, kiểu conventional, tiếng Anh, ví dụ `feat(bf03): preview an import without saving`. Không ghi tên AI trong commit.
- Không ghi mật khẩu, chuỗi kết nối vào file hay commit.

## 4. Lệnh kiểm (chạy hết trước khi báo xong)

```powershell
# Backend: đặt chuỗi kết nối CSDL thử trên máy vào biến môi trường (không ghi vào file)
cd backend
$env:KOMOREBI_TEST_DB = '<chuỗi kết nối CSDL thử trên máy>'
dotnet test Komorebi.sln --artifacts-path .artifacts

# Frontend
cd ../frontend
npm run lint
npm run check:architecture
npm test
npx vite build
```

Không có `KOMOREBI_TEST_DB` thì test `[DatabaseFact]` tự bỏ qua: ghi rõ điều này trong báo cáo, không coi là đã kiểm.

## 5. Cách làm một task

0. Bật ponytail đầu phiên: gọi skill `$ponytail:ponytail` (mức `full`) và giữ suốt phiên. Không gọi được thì vẫn theo `AGENTS.md` mục 9 và ghi rõ trong báo cáo.
1. Đọc task trong `tasks.md` và các file nó nêu. Viết kế hoạch ngắn (file đọc, file sửa, test sẽ viết, lệnh chạy) rồi chờ người đồng ý (`AGENTS.md` mục 5).
2. Sửa OpenAPI.
3. Viết test theo luật ở `spec.md` mục 5, rồi code backend cho test xanh.
4. Làm giao diện của bước đó.
5. Chạy `$ponytail:ponytail-review` trên thay đổi chưa commit. Sửa mọi phát hiện ở nhóm "Must fix"; với nhóm "Should fix" thì sửa hoặc ghi lý do không sửa vào báo cáo. Sau khi sửa, chạy lại bước 6.
6. Chạy đủ lệnh ở mục 4. Đánh dấu `[x]` task trong `tasks.md`, thêm một dòng vào bảng Bằng chứng.
7. Commit, in báo cáo theo mục 6.

## 6. Báo cáo cuối task (in đúng mẫu để Claude Code kiểm)

```
Task: T00N — <tên>
Commit: <hash> <message>
File đã sửa: <danh sách>
Endpoint hoặc tham số mới: <danh sách, đã có trong OpenAPI: có/không>
Test mới: <tên test → luật nào trong spec mục 5>
Ponytail: đã bật $ponytail:ponytail: có/không | ponytail-review: <các phát hiện, đã sửa gì, bỏ qua gì và vì sao>
Đã chạy: dotnet test <kết quả> | lint <kết quả> | check:architecture <kết quả> | npm test <kết quả> | vite build <kết quả>
Kiểm tay giao diện: <đã làm gì, thấy gì> hoặc "chưa kiểm"
Self-check theo hiến pháp: <PASS/VIOLATION từng luật liên quan>
Chưa kiểm hoặc còn ngờ: <…>
```

## 7. Prompt mẫu cho mỗi phiên

> $ponytail:ponytail Đọc `specs/015-bf03-flow-extension/codex-brief.md` rồi làm task T00N trong `specs/015-bf03-flow-extension/tasks.md`. Trình kế hoạch ngắn trước, chờ tôi đồng ý rồi mới sửa file. Trước khi commit chạy `$ponytail:ponytail-review` và sửa phát hiện. Xong thì in báo cáo theo mục 6.
