@AGENTS.md
@.specify/memory/constitution.md

# CLAUDE.md — bộ nhớ dự án Komorebi

## Dự án

Komorebi: ứng dụng web học tiếng Nhật JLPT N5 (Must) và N4 (Should) cho người Việt. Môn SWP391, nhóm G6, 5 người, mỗi người một luồng nghiệp vụ.
Vai trò: Learner, Teacher, Content Manager, Admin; Guest chỉ xem. Không thanh toán. Xác minh email bằng OTP 6 số khi đăng ký (Google tự động xác minh). Nội dung duyệt theo hậu kiểm.
Requirement: `docs/requirements/requirement-v1.3.md` (đã đóng băng; đổi phải tăng phiên bản).

| Luồng | Nội dung | Người |
|---|---|---|
| BF-01 | Tài khoản, xác thực, thông báo, nhật ký, góp ý (FR-112) | Cường |
| BF-02 | Kana, luyện viết, chấm nét, mức thuộc, ôn tập | Hoàng Thành |
| BF-03 | Kanji, từ vựng, báo lỗi | Công Thành |
| BF-04 | Ngữ pháp, đề JLPT, gỡ nội dung (BR-24) | Minh |
| BF-05 | Giáo viên và lớp học | Hoang |
| Khung dự án | Hiến pháp, AGENTS.md, CLAUDE.md, cấu trúc repo, tài liệu FE | Công Thành |
| Repo GitHub + khung frontend | Tạo repo, mời thành viên, đẩy bộ khung lên; dựng khung frontend (`009-fe-skeleton`) | Hoang |

## Cấu trúc repo

```
.specify/memory/constitution.md   hiến pháp
AGENTS.md, CLAUDE.md              luật và bộ nhớ cho agent
docs/requirements/                requirement v1.3
docs/process/                     quy trình làm việc, mẫu spec
docs/frontend/                    DESIGN.md (thiết kế tối giản), architecture.md (feature-based)
docs/api/                         OpenAPI của bảng Kana công khai
docs/reference/old-frontend/      tài liệu FE cũ, chỉ tham khảo
specs/001-database/               spec CSDL: data-model.md, deploy.md, erd/
db/migration/                     V001__init.sql (25 bảng, 7 view, 2 hàm), V002__seed_kana.sql
db/roles.sql, db/test_schema.sql  tài khoản ứng dụng; 107 ca test ràng buộc
backend/                          Solution ASP.NET Core gồm Api, Application, Domain, Infrastructure, Tests
frontend/                         Khung React + Vite và trang mẫu UI
.github/workflows/db.yml          CI CSDL
.github/workflows/frontend.yml    CI frontend
```

## Tiến độ

| Bước | Trạng thái |
|---|---|
| 0. Requirement v1.3 | Xong, đóng băng |
| 1. Hiến pháp, AGENTS.md, CLAUDE.md | Hiến pháp 1.0.0, có hiệu lực khi PR `000-foundation` có 1 Approve và merge |
| 2. CSDL (`specs/001-database`) | Xong thiết kế; migration và 107 ca test PASS trên máy (repo cũ). Chưa deploy |
| 3. Khung backend ASP.NET Core + CI .NET | Có solution, kiểm thử ranh giới và kết nối PostgreSQL cho Kana. Còn CI backend |
| 4. OpenAPI từng luồng | Có hợp đồng Kana và phiên bản tích hợp theo BF-01 đến BF-05. Xem [phạm vi thực tế](docs/api/README.md). |
| 5. Khung frontend (token, `shared/ui`, layout, HTTP client) | Có bản cục bộ để review theo `specs/009-fe-skeleton/` |
| 6. Từng luồng: spec màn hình → backend + frontend | Đã nối một phần của năm luồng và chạy kiểm thử trên PostgreSQL cục bộ. Các phần còn lại theo [bảng phạm vi](docs/api/README.md). |

## Quyết định

- 18/12/2026 · BF-02: kana giữ MP3 frontend; Phát âm từ vựng và Quiz LISTEN_WORD chỉ dùng audio_key từ API kết hợp VITE_PUBLIC_MEDIA_BASE_URL, không fallback sang MP3 từ vựng local/giọng thiết bị. API quiz BF-02 thêm audio_key nullable từ study_item. Không đổi schema, Content Manager hoặc cơ chế chấm/XP. Danh sách upload đối chiếu Neon: docs/reviews/bf02-r2-upload-manifest-2026-12-18.csv.

- BF-04 nhập Excel tại trình duyệt bằng mẫu `.xlsx`; chỉ điền form, người dùng tự lưu qua API hiện có. Nhóm cần lưu trước khi dùng mã nhóm cho câu hỏi.

- 16/12/2026 · BF-02 và BF-05 dùng kết quả chấm Nhớ viết trên máy chủ để tự nộp bộ chữ theo BR-31. Bộ chữ và bộ ngữ pháp dùng chung bước xét trạng thái bài giao đang mở. Các script dựng database thủ công nằm ở tools/local-db, tách khỏi bộ migration PostgreSQL gốc.

- 15/12/2026: BF-04 đăng đề FULL theo số câu cố định N5 21/22/24, N4 28/29/28 và thời gian Phụ lục A. Cấu trúc chi tiết ở `specs/010-bf04-curriculum/spec.md`.

- 09/12/2026: PostgreSQL 16; cloud đề xuất Azure for Students.
- 10/12/2026: Tên sản phẩm là **Komorebi**.
- 10/12/2026: Bỏ Spring Boot, backend chuyển sang **C# ASP.NET Core**. Giữ nguyên CSDL. Migration giữ file SQL, đặt ở `db/migration/`; không dùng EF Core migrations.
- 10/12/2026: **Làm lại frontend**, không dùng FE React cũ làm nền. Tạo repo mới; repo cũ `cogmin-ng/SWP391_BL5_G5` chỉ để tham chiếu.
- 10/12/2026: Frontend theo **feature-based**, thiết kế **tối giản**, bỏ animation trang trí.
- 10/12/2026: Repo mới để **public** (hội đồng xem được). Vì vậy tuyệt đối không commit bí mật (SEC-01).
- 10/12/2026: Không dùng nhánh `develop`; PR thẳng vào `main`, gắn tag trước mỗi buổi demo. ID trong API dạng chuỗi.

- 10/12/2026: Frontend viết **JavaScript** (React + Vite), không TypeScript. Bù lại việc thiếu kiểu: tên trường, kiểu dữ liệu lấy đúng theo OpenAPI, ánh xạ tập trung trong `features/<x>/api/`.
- 10/12/2026: Backend **.NET 8**. Nhóm biết .NET 8 hết hỗ trợ ngày 10/11/2026 (không còn bản vá bảo mật); chấp nhận vì là đồ án. Nâng lên .NET 10 nếu Azure không còn chạy runtime .NET 8 khi deploy.
- 10/12/2026: Chạy migration bằng **Flyway CLI** (Docker image `flyway/flyway` hoặc gói zip cho Windows). Flyway giữ checksum, `flyway validate` báo lỗi khi ai sửa migration đã chạy (DATA-02).
- 11/12/2026: Backend tách thành project Api, Application, Domain, Infrastructure và Tests trong `backend/Komorebi.sln`. React ở `frontend/` đảm nhiệm giao diện Web. Xem [trách nhiệm từng lớp](backend/README.md).
- 11/12/2026: Các màn v1.3 đã nối dùng cookie phiên HttpOnly 15 phút. Backend đọc vai trò từ CSDL và yêu cầu header xác nhận nguồn cho thao tác ghi. Password dùng BCrypt.Net-Next. EF Core và Npgsql dùng schema hiện có.
- 14/12/2026: Đề tự sinh của BF-05 chỉ thuộc bài giao đã tạo, dùng thời lượng đề rút gọn đã công bố cùng cấp. Khi gỡ một điểm ngữ pháp, BF-05 chốt bài đang mở nếu học viên đã đạt mọi điểm còn công bố và còn ít nhất một điểm như vậy.
- 15/12/2026: BF-03 mở rộng lên 50 transaction, 9 màn, **không đổi CSDL** (spec `015-bf03-flow-extension`). Mỗi chức năng thêm nằm trên một bước của luồng; màn mới duy nhất là Tổng quan biên tập (FR-807). Codex viết code theo `codex-brief.md`, Claude Code kiểm lại sau mỗi task.

- 15/12/2026 · BF-05 có [danh mục giao dịch](specs/010-bf05-classes/transactions.md) và [OpenAPI mở rộng](docs/api/bf05-class-activity.openapi.yaml) để nhóm review. Giáo viên nhắc trong ứng dụng bằng INotificationWriter, nhận xét và gia hạn theo nhóm trong giao dịch nguyên tử. Chỉ đọc schema hiện có để lập báo cáo. Requirement v1.3 và migration giữ nguyên.

- 18/12/2026: BF-04 dùng `question_topic` riêng theo cấp. Mỗi câu hỏi có một chủ đề; câu cũ có thể chưa gán. Đề chọn được câu từ nhiều chủ đề.

## Việc còn treo

- ERD PNG trong `specs/001-database/erd/` còn chữ "Kakeru" (tên cũ): xuất lại.
- Comment trong file SQL còn nhắc Spring Boot: không sửa file đã có (DATA-02 áp khi đã merge); ghi chú này đủ.

## Bài học

- FE cũ do AI sinh từ tài liệu nằm ngoài repo, trước khi chốt CSDL và API, nên mỗi luồng tự đặt hợp đồng riêng. Từ giờ CORE (CSDL, API) chốt trước, giao diện bám theo; tài liệu thiết kế nằm trong repo.
- Bảng truy vết FR sang màn hình của FE cũ gắn nhầm S67 vào hầu hết FR. Khi viết spec màn hình, mỗi FR chỉ gắn màn hình thật sự thực hiện nó.
- Một file gateway dùng chung cho 5 luồng gây xung đột khi merge. Mỗi tính năng tự khai báo API của mình trong `features/<x>/api/`.
- <ghi thêm sau mỗi lần agent làm sai vì thiếu ngữ cảnh>
