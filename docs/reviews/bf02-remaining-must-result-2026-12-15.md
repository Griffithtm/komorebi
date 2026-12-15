# BF-02 — Kết quả hoàn thiện tích hợp Must

Ngày 15/12/2026, giờ Việt Nam. Base HEAD 0af3973. Người dùng đã duyệt kế hoạch, yêu cầu ponytail và giữ nguyên rules/schema/API contracts. Không commit/push. Báo cáo này chỉ ghi kết quả của đợt tích hợp hiện tại.

## Đã triển khai

| Phạm vi | Thay đổi |
|---|---|
| FR-404 | Chi tiết kanji/từ gọi useItemMastery của BF-02; dùng lại UI mastery qua practice/index.js. Hiện mức/hạn theo server, lỗi riêng và retry. Guest không đọc mastery. |
| FR-402/405 | Link quiz trong chi tiết truyền type=vocabulary, KANJI_MEANING/WORD_MEANING, level và item_id chuỗi. Đích không còn bị mất do truyền chữ qua item. |
| FR-201 | Kana dùng lại ItemStrokes qua dictionary/index.js: đọc SVG thật và hiện từng nét theo thứ tự, có retry và reduced motion. Không tạo API/renderer mới. |
| FR-107 trong BF-02 | Đọc flags và lưới từ account/me bằng public export, kiểm response; lỗi không bị thay bằng mặc định Learner. Áp dụng âm thanh ở Kana/quiz/phát âm và furigana ở ví dụ/prompt/options ngữ pháp. Quiz nghe bị chặn khi tắt âm thanh, quiz đọc vẫn dùng được. |
| Writer preview | Nhận grid/sound từ tài khoản; nhãn nói rõ chưa có kết quả chấm/lưu chính thức. Đây vẫn là preview, không là implementation FR-301/302/305/306. |

Thay đổi dictionary chỉ phục vụ tích hợp BF-02: consumer mastery, link quiz và public export renderer nét đã có. Không thay import, CRUD, báo lỗi hoặc API của BF-03. Không sửa account/shared/router hoặc code nghiệp vụ BF-05.

## Kiểm tra thực tế trong phiên

| Kiểm tra | Kết quả |
|---|---|
| npm.cmd test | 107/107 PASS, 0 skipped |
| npm.cmd run lint | PASS, 145 tệp JS/JSX/CSS |
| npm.cmd run check:architecture | PASS, 127 modules |
| npm.cmd run build | PASS; bundle 553.64 kB, gzip 160.83 kB; vẫn cảnh báo chunk >500 kB |
| Browser fixture tại 127.0.0.1:5175/__bf02_tests | 15 PASS, 0 FAIL; từng ca kiểm console.error |
| Rà mẫu SVG bằng parser spike hiện có | 212 tệp, 964 nét đọc được; không có lỗi parser/viewBox/tọa độ trong tập này |
| Public API local 5182 | Connection refused; không có bằng chứng E2E thật mới |

Các ca browser mới kiểm: Guest không gọi account/mastery; settings lỗi/retry/bfcache không dùng mặc định; tắt âm thanh chặn submit nghe nhưng không chặn READ; dictionary mastery 503/retry/4-5 và ID lớn không mất độ chính xác; preview nhận PLAIN/sound=false mà không POST; ví dụ và bài tập grammar bỏ furigana nhưng giữ chữ; thứ tự nét Kana dùng bytes SVG thực tế của repo và tôn trọng reduced motion. Những response nghiệp vụ trong fixture chỉ là dữ liệu kiểm thử tách biệt, không ghi database hay can thiệp trang ứng dụng thật.

Browser→API→DB với tài khoản thật, mọi trình duyệt/thiết bị, screen reader và nghe toàn bộ audio chưa được nghiệm thu trong phiên này. Không tái gắn bằng chứng backend từ phiên cũ thành PASS cho lần này. Máy chủ fixture và tab tạm được đóng sau kiểm tra.

## Writing còn bị chặn

bf02-writing.openapi.yaml info.description giữ nguyên: "no XP writes before gate approval". specs/012-bf02-writing-must/tasks.md T003/T004 vẫn chưa hoàn thành. Hiện chưa có corpus nét người thật và đánh giá độc lập trên chuột/chạm/bút. Việc parser đọc được SVG hoặc unit test synthetic qua không chứng minh độ chính xác nhận dạng người thật.

Do đó chưa triển khai controller/reference/persistence Writing, chưa thay thuật toán demo thành bộ chấm chính thức, chưa nối XP/Leitner/streak của lượt viết. FR-301/302/305/306, show_stroke_hint trong writer thật và tích hợp hoàn tất bài giao bộ chữ vẫn chưa hoàn thành. Không sửa spec/contract để bỏ điều kiện hoặc dựng kết quả thay thế. Bước cần thiết tiếp theo là thu/đánh giá corpus theo công cụ capture đã có và duyệt kết quả cổng chất lượng; sau đó mới triển khai hai operation đã có trong contract.

## Ponytail self-review

What this change does: It connects existing BF-02 mastery, quiz targets, stroke display and account preferences to their consumers. It reuses public modules and adds no API, schema or dependency.

Reviewed callers, request cancellation, Guest isolation, string IDs, error/retry states, sound-off form submission and the existing SVG renderer. The duplicate sibling key found during browser checks was fixed; the fixture now checks console errors. There are no remaining findings in this integration diff that require a source change.

Verdict: Ship.

Not checked: authenticated browser→API→DB, remote CI/deploy, real-device handwriting quality. This verdict covers the integration diff only; it does not approve the Writing quality gate or claim all BF-02 Must requirements complete.

## Self-check theo hiến pháp 1.0.0

Lớp 1: DATA-01/02 PASS (không sửa SQL/schema); API-01 PASS (chỉ contract hiện hữu, docs/api giữ nguyên); SEC-01 PASS (không ghi bí mật); SEC-03 chưa nghiệm thu runtime mới (FE không thay kiểm quyền backend). Không commit/push/merge.

Lớp 2: ARCH-06/08 PASS (public exports; architecture check); ARCH-09 PASS trong phạm vi tích hợp, Writing giữ cổng; ARCH-02 không đổi phép tính ngày phía server, due_on hiển thị như date hiện có; ARCH-03 không thêm mutation/persistence riêng.

Lớp 3: ENG-04 PASS (ID chuỗi); ENG-06 PASS (JavaScript, không dependency mới). Rules, requirements, API contracts, database và package manifests không thay đổi. File db/migration/Komorebi_SQLServer_Local.sql không tracked có sẵn trước phiên được giữ nguyên.
