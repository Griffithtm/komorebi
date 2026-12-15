# BF-02 — Rà và hoàn thiện Must

Ngày 15/12/2026 (Việt Nam). Đối chiếu requirement v1.3: BF-02 có 13 Must. Người dùng duyệt kế hoạch sửa BF-02/tests/docs trong chat. Không commit/push, thay schema/OpenAPI hoặc mở quality gate. Các thay đổi game, browser sandbox và SQL Server local đã có trước lượt này được giữ nguyên.

## Đã sửa trong lượt này

1. FR-805: dashboard context trước đây chỉ tải khi mount/retry, trong khi progress đã tải lại trên bfcache. Back từ trang cài đặt hoặc bài giao có thể cho thấy account/chủ đề/bài giao cũ cùng tiến độ mới. Thêm refresh persisted pageshow, hủy request và listener khi cleanup. Fixture kiểm late response, cấp mới và 401 không giữ account cũ.
2. FR-403/503: detail trước đây phụ thuộc tìm thấy ID trong danh sách theo cấp/status. Một link DUE cũ không mở được bài đã được ôn. Tải detail trực tiếp theo selection; render loading/error/back ngay khi có selection; giữ query MASTERED. Không tạo endpoint mới.
3. FR-503: tải lại list/detail khi phục hồi từ bfcache. Giới hạn effect focus theo ID để refresh danh sách sau submit không kéo focus khỏi kết quả.
4. FR-503: adapter danh sách/detail trước đây chỉ kiểm items/examples là array. Null entry hoặc null example có thể làm crash render; trường thiếu có thể dựng nội dung sai. Kiểm các trường required/types/enums theo OpenAPI hiện có; lỗi đi qua trạng thái retry có sẵn. Cập nhật fixture cho đúng required fields, không nới contract theo mock.

## Ma trận 13 Must

IMPLEMENTED dưới đây nghĩa là có code và kiểm cục bộ; không có nghĩa tất cả nội dung/môi trường đã ACCEPTED.

| FR | Kết luận | Phần còn lại |
|---|---|---|
| FR-201 | IMPLEMENTED: bảng Kana, nhóm/bảng, detail, audio, hoạt ảnh nét và mastery | Nghiệm thu trình duyệt/nội dung đích |
| FR-301 | Có writer Tô, reference thật, bộ chấm và endpoint lưu | Quality acceptance và mở ghi có duyệt |
| FR-302 | Có writer Nhớ viết và server replay/grading | Quality acceptance; FN #203 đã ghi nhận trong báo cáo v2, chưa được tự xóa hoặc đổi nhãn |
| FR-305 | Có feedback nét, lỗi theo nét và hint sau 3 lỗi cùng nét | Nghiệm thu độ chính xác người thật |
| FR-306 | Có transaction attempt/XP/mastery, UUID/retry/quota và kiểm quyền | Ghi app thật vẫn khóa nếu ApprovedGraderVersion chưa được duyệt; fixture không mở gate production |
| FR-401 | IMPLEMENTED: quiz Kana đọc/nghe, 5/10/20, điểm/XP server | Nội dung/audio và account acceptance đích |
| FR-402 | IMPLEMENTED: Kanji meaning/word reading, 5/10/20 và item target | Danh mục Kanji/từ thật và nghiệm thu |
| FR-403 | IMPLEMENTED: due queue bốn loại, phân trang, script/item target; sửa đường ngữ pháp ngoài DUE | E2E nội dung đích; ghi Writing phụ thuộc gate |
| FR-404 | IMPLEMENTED: personal mastery và phần trăm cấp/bảng/chủ đề, consumer detail và retry | Nội dung và account acceptance đích |
| FR-405 | IMPLEMENTED: ba kiểu quiz từ, 5/10/20, server grading/XP | Danh mục từ/audio thật và nghiệm thu |
| FR-503 | IMPLEMENTED: catalogue, DUE/MASTERED, học/bài tập, submit, Leitner/mastery; sửa refresh/link/response guard | Nghiệm thu bài ngữ pháp chính thức và phiên bản thực tế |
| FR-801 | IMPLEMENTED: current/best streak từ server, test mốc ngày Việt Nam | Nghiệm thu môi trường đích |
| FR-805 | IMPLEMENTED: mục tiêu/due/streak/cấp/chủ đề/bài giao thật, sửa context Back | Nghiệm thu dữ liệu/tài khoản đích |

9 Must ngoài Writing đã có implementation. 4 Must Writing có code nhưng chưa đủ điều kiện nghiệm thu/mở ghi chính thức. Không có kết luận toàn BF-02 hoàn tất.

## Kiểm thử trong lượt này

| Kiểm tra | Kết quả |
|---|---|
| npm.cmd test | 128/128 PASS, 0 skip |
| npm.cmd run lint | PASS, 150 tệp JS/JSX/CSS |
| npm.cmd run check:architecture | PASS, 132 modules |
| npm.cmd run build | PASS; JS 568.56 kB / gzip 165.39 kB; cảnh báo chunk >500 kB còn |
| Browser thực thi verify-practice-ui.js | 22 PASS, 0 FAIL, kiểm console.error từng ca; gồm game có sẵn và 2 ca regression mới |
| dotnet test backend/Komorebi.sln --no-restore --verbosity minimal | 44 PASS, 0 FAIL, 0 SKIP với PostgreSQL16 tạm riêng localhost:55439 |
| git diff --check | PASS |

Lượt backend ban đầu không cấu hình DB: 30 PASS/14 SKIP. Sau cấu hình DB tạm, chạy trong sandbox có 3 HTTP connection failures/41 PASS; chạy lại ngoài sandbox đạt 44/44. Không sửa backend/test để né lỗi môi trường. Tests tự tạo và dọn database fixture; không nạp dữ liệu vào database ứng dụng. Frontend tests có cảnh báo cổng HMR 24678 đã được dùng; không làm fail test.

Browser 22 ca là fixture UI, không phải browser→API→DB production. HTTP/PostgreSQL là integration fixture riêng, không phải nội dung đã được nghiệm thu.

## Việc còn chặn hoàn tất Must

- Quality gate Writing: cần nghiệm thu chuột độc lập/tiêu chí được duyệt, sau đó mới cấu hình phiên bản được phép ghi. Tool và candidate đã có; không coi yêu cầu hoàn thiện hoặc duyệt kế hoạch này là phê duyệt độ chính xác.
- Nguồn nội dung: báo cáo read-only trước đó ghi nhận Kanji/Word N5/N4 public catalogue rỗng. Lượt này không quét lại API ứng dụng hoặc sửa dữ liệu BF-03. Các nội dung N5/N4 trong integration tests là fixture.
- E2E tài khoản/nội dung môi trường đích, Safari/Edge, accessibility đầy đủ, remote CI/deploy chưa được nghiệm thu trong lượt này.
- Bài giao viết BF-05 vẫn là phụ thuộc crossflow; không sửa completion hoặc preview của owner BF-05 trong phạm vi đã duyệt. Đây không phải một FR Must độc lập mới của BF-02.

FR-303/307/803/804/901/902 là Should/Could; FR-304 thuộc BF-03. Không thêm vào 13 Must hoặc coi chúng là điều kiện phải sửa trong lượt này.

## Ponytail review và self-check

What this change does: The dashboard reloads its account, topics and assignments after Back. Grammar review links open their item even when it leaves the filtered list, and malformed content shows an error before rendering.

Verdict: Ship these fixes. Reused existing hooks, APIs and error states; no new dependency, shared component or contract. Review covered callers, async cleanup, direct-link/error/Back flow and fixtures. No outstanding must-fix found in this diff.

Not checked: live content acceptance, independent Writing approval, remote deployment/CI and full Safari/Edge/accessibility coverage.

Self-check theo hiến pháp 1.0.0: DATA-01/02 PASS (không đổi SQL/schema); API-01 PASS (dùng contract có sẵn); SEC-01 PASS (không ghi bí mật); SEC-03 kiểm lại qua backend fixture HTTP/PostgreSQL; ARCH-01/02/03 kiểm qua test; ARCH-06/08/09 PASS (thay source chỉ BF-02, public imports giữ nguyên); ENG-06 PASS (JavaScript, không package mới); GIT-01 N/A (không commit/push). Runtime production và quality gate vẫn UNVERIFIED.
