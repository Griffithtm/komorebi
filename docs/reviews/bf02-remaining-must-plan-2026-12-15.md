# Hoàn thiện phần Must BF-02 còn thiếu — kế hoạch đã duyệt

Ngày 15/12/2026. Căn cứ yêu cầu hiện tại của người dùng và HEAD 0af3973. Người dùng đã duyệt kế hoạch trong chat và yêu cầu triển khai, giữ nguyên rules/schema/API contracts. Kết quả ở bf02-remaining-must-result-2026-12-15.md.

## Ràng buộc

- Giữ nguyên database schema, toàn bộ SQL/migration và API contracts trong docs/api; không thêm endpoint, trường request/response hoặc mã lỗi.
- Không dùng mock API, dữ liệu mẫu hoặc localStorage để tuyên bố nghiệp vụ hoàn thành. Dữ liệu phục vụ unit test chỉ là bằng chứng kiểm thử, không phải nội dung production hay bằng chứng nét người thật.
- Áp dụng ponytail: tái sử dụng public exports, hook mastery, HTTP client, UI và các pattern transaction/idempotency đã có; không thêm dependency.
- Theo AGENTS.md mục 5, chờ duyệt kế hoạch trước khi sửa nhiều file. Theo contract Writing và specs/012, chưa triển khai lưu XP trước khi cổng spike được duyệt bằng bằng chứng thích hợp.

## 1. Phần có thể triển khai trước cổng Writing

Đọc thêm docs/requirements/requirement-v1.3.md (BF-02, FR-107/404, BR-12/13/16/18), specs/001-database/data-model.md, contracts account/study/dictionary và specs 010–013.

- FR-404: bổ sung mức thuộc/hạn ôn cá nhân ở chi tiết kanji/từ cho Learner/Teacher bằng useItemMastery từ practice/index.js. Giữ tải/lỗi/không quyền/thử lại, không đổi lỗi thành mức 0; Guest không đọc mastery riêng.
- Sửa đường mở quiz từ chi tiết kanji/từ để truyền item_id theo contract đã có và đúng mode/level. Rà caller để tránh mở quiz chung khi người dùng chọn một mục cụ thể.
- FR-107 trong phạm vi BF-02: đọc settings bằng getAccount công khai, áp dụng sound_enabled và show_furigana ở màn học thật; kiểm các thiết lập writing_grid/show_stroke_hint khi triển khai writer. Không tự sửa settings tài khoản hoặc cấu phần shared.

File dự kiến sửa/tạo: frontend/src/features/dictionary/pages/PublicDictionaryDetail.jsx; frontend/src/features/practice/index.js, components và api/model cần cho settings; PublishedGrammarPage.jsx/GrammarExercises.jsx nếu cần truyền thiết lập; frontend/tests liên quan; tài liệu tasks/evidence. Việc chạm dictionary chỉ là tích hợp các khoảng thiếu đã được user yêu cầu, không thay nghiệp vụ chủ sở hữu BF-03.

## 2. Hoàn thiện kiểm chứng bộ chấm trước khi nối writer

- Đọc frontend/tools/writing-spike/grader.js, capture.js/capture.html, bộ SVG có giấy phép, tests và báo cáo spike.
- Kiểm tra toàn bộ tài nguyên mà writer Must hỗ trợ; ghi rõ những mẫu/parser chưa hỗ trợ, không tự chấm đạt khi thiếu mẫu.
- Thu nét người thật cho 10 Kana + 10 Kanji theo spec bằng chuột/chạm/bút; có nhãn người đánh giá và tập nghiệm thu độc lập. Công cụ đã có nhưng repository chưa có corpus người thật được nghiệm thu.
- Chạy đánh giá và báo cáo false accept/false reject theo chữ/thiết bị; chờ duyệt kết quả cổng chất lượng theo specs/012. Không dùng nét được sinh từ SVG hoặc tự động hóa chuột thay bằng chứng người viết thật.

File dự kiến: frontend/tools/writing-spike và tests khi có lỗi thực tế; docs/reviews/bf02-writing-spike-report.md; specs/012-bf02-writing-must/tasks.md. Không sửa API contract để bỏ cổng.

## 3. Writing Must sau khi cổng chất lượng đạt và được duyệt

- Triển khai đúng hai operation đã tồn tại trong bf02-writing.openapi.yaml: GET writing-reference và POST writing-attempts; không thay contract.
- Backend kiểm/replay transcript, tự quyết định số lỗi/gợi ý/đạt, dùng transaction/khóa Learner và PostgresPracticeMastery hiện có để lưu practice_attempt, Leitner và XP trong schema hiện hữu. Retry cùng UUID không ghi/cộng XP lại; Guest không ghi.
- Nối writer thật cho TRACE/RECALL: đi từng nét, ba lỗi cùng nét bật gợi ý, đủ nét mới hoàn tất Tô, Nhớ viết theo BR-14; bỏ đường ghi tiến độ demo trên route Must. Tải mẫu theo item ID thật, không fallback sang chữ đầu tiên.
- Tái sử dụng tài nguyên KanjiVG đã có với cách đóng gói backend rõ ràng; không giả định server deploy đọc được source frontend. Chỉ triển khai thuật toán đã qua cổng chất lượng.

File dự kiến: backend/src/Komorebi.Api/Practice, Komorebi.Application/Practice, Komorebi.Infrastructure/Practice và đăng ký DI/cấu hình đóng gói tài nguyên cần thiết; frontend/src/features/practice/api/model/pages và liên kết Kana/dictionary vào writer; backend/tests/Komorebi.Tests, frontend/tests; specs/012 tasks và báo cáo evidence. Không thêm package hoặc sửa schema/contract. Không thay nghiệp vụ nộp bài BF-05 trong đợt này.

## 4. Kiểm tra và tiêu chí báo hoàn thành

- Frontend: npm.cmd test; npm.cmd run lint; npm.cmd run check:architecture; npm.cmd run build.
- Backend khi có thay đổi: dotnet build/test ở Release, không ghi đè backend đang chạy. Integration chỉ với PostgreSQL localhost thử nghiệm được cấu hình sẵn; không reset/seed database ứng dụng hoặc đổi schema. Nếu không có môi trường phù hợp, ghi pending thay vì PASS.
- Ca theo BR/contract: mọi nét/thiếu nét/đảo hướng/sai thứ tự/ba sai cùng nét/HINT; TRACE không tăng mastery; XP quota và ngày Việt Nam; idempotency/concurrency/rollback; Guest và hai Learner độc lập; phiên hết hạn và retry mạng; settings và mastery tải/lỗi/thử lại.
- Kiểm browser với API thật khi có phiên/môi trường; test fixture không thay thế full browser→API→DB nghiệm thu. Ghi riêng các bước chưa kiểm.
- git diff --check và đối chiếu diff để xác nhận không đổi db/docs/api/dependency; giữ nguyên file db/migration/Komorebi_SQLServer_Local.sql không tracked đã có trước phiên.
- Cập nhật task chỉ khi có bằng chứng, chạy ponytail-review trước khi bàn giao diff; in self-check theo hiến pháp. Không commit/push/merge trong yêu cầu này.

Đầu ra: diff implementation nhỏ nhất đáp ứng Must trong phạm vi được duyệt, kèm kết quả kiểm tra và danh sách blocker thật. Việc duyệt kế hoạch không được coi là đã duyệt độ chính xác bộ chấm hoặc bỏ cổng kiểm chứng người thật.
