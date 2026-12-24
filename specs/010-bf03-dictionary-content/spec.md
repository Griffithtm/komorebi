# Spec: BF-03 Kanji, từ vựng và báo lỗi — CORE

**Phiên bản:** 0.2.9 · **Trạng thái:** Approved · **Ngày:** 25/12/2026
**Người viết:** Công Thành · **Người duyệt:** Công Thành (tự duyệt 14/12 do gấp tiến độ; spec được commit trước code để giữ thứ tự) · **Luồng:** BF-03
**Nguồn:** requirement v1.3 mục 5 (BF-03), FR-202 đến FR-210, FR-905; BR-11, BR-12, BR-18, BR-19, BR-20, BR-21
**Hợp đồng:** `docs/api/bf03-catalog.openapi.yaml`, `docs/api/bf03-content-reports.openapi.yaml` (đã có), `docs/api/bf03-content-admin.openapi.yaml` (spec này thêm)
**CSDL:** `study_item`, `item_meaning`, `item_change`, `topic`, `example_sentence`, `content_report` (`db/migration/V001__init.sql`; không cần migration mới)

## 1. Bối cảnh và mục tiêu

BF-03 đi trọn từ người tạo dữ liệu tới người dùng: Content Manager nạp kanji và từ, chia chủ đề, sửa nội dung → Guest và Learner tra cứu, học theo chủ đề → Learner báo lỗi → Content Manager xử lý.

Phía người dùng (tra cứu, chi tiết, chủ đề, báo lỗi) đã nối API thật. Phía Content Manager (nhập file, biên tập, quản lý chủ đề) ban đầu chỉ có giao diện xem trước lưu trong trình duyệt; T006 đến T008 đã nối API thật. Spec này ghi lại phần đã làm và chốt hợp đồng cho phần còn lại, để code theo spec.

## 2. Actor

| Actor | Làm gì |
|---|---|
| Guest | Tra cứu, xem chi tiết kanji (BR-11) |
| Learner, Teacher | Tra cứu, xem chi tiết kanji và từ, học theo chủ đề, báo lỗi |
| Content Manager | Nhập file, sửa mục từ, xác nhận nghĩa, quản lý chủ đề, xử lý báo lỗi kanji và từ |
| Admin | Xử lý báo lỗi đề, câu hỏi, ngữ pháp (qua cơ chế gỡ của BF-04) |

## 3. Yêu cầu chức năng (EARS)

Cột "Hiện trạng": **Xong** = đã nối API và CSDL; **Một phần** = đã có nhưng thiếu ý ghi trong cột; **Còn** = làm trong spec này.

"Thuộc" = mức thuộc ≥ 4 trên thang 0–5 (requirement mục P-01). Mức thuộc đọc từ bảng `mastery` (do BF-02 ghi; BF-03 chỉ đọc).

| Mã | Yêu cầu | Nguồn | Hiện trạng |
|---|---|---|---|
| R-01 | WHEN người dùng nhập từ khóa THE system SHALL tìm kanji và từ theo chữ Nhật, kana, romaji, nghĩa tiếng Việt, âm Hán-Việt (không dấu cũng được), kể cả Guest. | FR-202, BR-11 | Xong |
| R-02 | WHEN người dùng mở một kanji THE system SHALL hiện nghĩa, âm on, kun, Hán-Việt, bộ thủ, số nét, nét chữ, từ liên quan (tối đa 8), cấp, chủ đề, và với Learner đã đăng nhập: mức thuộc của mình (0 nếu chưa có dòng `mastery`). | FR-203, BR-12 | Xong (T011 API, T013 giao diện) |
| R-03 | WHEN Learner mở một từ THE system SHALL hiện cách viết, cách đọc, nghĩa, từ loại, câu ví dụ có furigana, phát âm, mức thuộc của mình. IF người xem là Guest THEN THE system SHALL không cho xem chi tiết từ (chỉ kana và kanji). | FR-204, BR-11, BR-12 | Xong (T011 API, T013 giao diện) |
| R-04 | THE system SHALL liệt kê chủ đề theo cấp N5 rồi N4, theo thứ tự trong cấp, kèm số mục. WHEN Learner đã đăng nhập THE system SHALL kèm mức thuộc từng mục, % thuộc mỗi chủ đề (số mục có mức ≥ 4 ÷ số mục của chủ đề × 100, làm tròn xuống) và một chủ đề gợi ý học tiếp (chủ đề đầu tiên theo thứ tự, N5 trước N4, chưa đạt 100%); không khóa chủ đề nào. | FR-205, BR-18, P-01 | Xong (T011 API, T013 giao diện) |
| R-05 | WHEN Learner gửi báo lỗi một kanji, từ, điểm ngữ pháp, câu hỏi hoặc đề THE system SHALL tạo báo lỗi OPEN và KHÔNG tự ẩn nội dung. IF người đó đã có báo lỗi OPEN cho cùng nội dung THEN THE system SHALL từ chối. | FR-208, BR-21 | Xong (T012 API, T013 nút báo lỗi) |
| R-06 | WHEN báo lỗi được xử lý THE system SHALL bắt buộc ghi chú, chuyển RESOLVED (nghĩa đã sửa là tùy chọn) hoặc DISMISSED, và gửi thông báo kết quả cho người gửi. Content Manager xử lý kanji và từ; Admin xử lý điểm ngữ pháp, câu hỏi, đề (gỡ nội dung qua API của BF-04 nếu cần). | FR-208, BR-21 | Xong (T012 API, T013 hàng chờ Admin) |
| R-07 | WHEN Content Manager tải lên file CSV hoặc JSON THE system SHALL nhập từng dòng hợp lệ, bỏ qua dòng lỗi, và trả báo cáo: số dòng, số tạo mới, số cập nhật, danh sách dòng lỗi (số dòng, mã lỗi, lý do). | FR-206, BR-19 | Xong (T002) |
| R-08 | WHEN một dòng nhập trùng mục đã có (kanji: cùng chữ; từ: cùng chữ và cách đọc) THE system SHALL cập nhật mục đó, TRỪ trường Content Manager đã sửa tay (có dòng `item_change` nguồn MANUAL) và nghĩa đã xác nhận. | BR-19 | Xong (T002) |
| R-09 | IF một mục có trong cả N5 và N4 THEN THE system SHALL giữ cấp thấp hơn (N5). | BR-19 | Xong (T002) |
| R-10 | THE system SHALL ghi mỗi trường thay đổi do nhập vào `item_change` với nguồn IMPORT, và KHÔNG xóa tiến độ người học. | BR-19, BR-20 | Xong (T002) |
| R-11 | WHEN Content Manager sửa nghĩa, âm Hán-Việt, cách đọc, chủ đề hoặc câu ví dụ THE system SHALL lưu ngay (không qua duyệt) và ghi `item_change` nguồn MANUAL với giá trị trước và sau, người sửa, thời điểm. | FR-207, BR-20 | Xong (T003) |
| R-12 | WHEN Content Manager xác nhận nghĩa THE system SHALL đặt `meaning_vi_verified = true` và bỏ nhãn "chưa kiểm". | FR-207, BR-20 | Xong (T003) |
| R-13 | WHEN Content Manager mở lịch sử một mục THE system SHALL liệt kê thay đổi mới nhất trước. | FR-207, BR-20 | Xong (T003) |
| R-14 | WHEN Content Manager tạo chủ đề trong một cấp THE system SHALL thêm vào cuối thứ tự của cấp đó. Tên phải có chữ và không trùng tên chủ đề khác cùng cấp (không phân biệt hoa thường), kể cả khi đổi tên. | FR-210 | Xong (T004) |
| R-15 | WHEN Content Manager đổi thứ tự chủ đề THE system SHALL lưu thứ tự mới cho cả cấp trong một giao dịch. | FR-210 | Xong (T004) |
| R-16 | WHEN Content Manager gán kanji hoặc từ vào chủ đề THE system SHALL chỉ chấp nhận mục cùng cấp với chủ đề, và ghi `item_change` trường TOPIC. | FR-210, BR-19 | Xong (T004) |
| R-17 | IF người gọi không phải Content Manager THEN các endpoint quản lý SHALL trả 401 (chưa đăng nhập) hoặc 403 (sai vai trò). | SEC-03 | Xong (T005) |

## 4. Yêu cầu phi chức năng

- Tra cứu và chi tiết phản hồi dưới 1 giây (NFR-01): đã có chỉ mục trigram trong CSDL.
- File nhập: CSV (UTF-8, dòng đầu là tên cột) hoặc JSON (mảng object), tối đa 2 MB và 2.000 dòng. Các dòng hợp lệ ghi trong một giao dịch: lỗi máy chủ giữa chừng thì không ghi gì.
- Mỗi endpoint quản lý có ca test không đăng nhập và ca test đăng nhập sai vai trò (SEC-03).

## 5. Dữ liệu

### Cột file nhập

| Cột | Bắt buộc | Ghi vào |
|---|---|---|
| `kind` | Có: `KANJI` hoặc `WORD` | `study_item.item_type` |
| `text` | Có | `item_text` |
| `level` | Có: `N5` hoặc `N4` | `level_code` (R-09) |
| `meaning_vi` | Có với mục mới; nhiều nghĩa cách nhau bởi `;` | `item_meaning`, nghĩa đầu là nghĩa chính |
| `reading` | Có với `WORD` | `reading` |
| `stroke_count` | Có với `KANJI` mới | `stroke_count` |
| `topic_id` | Không; phải cùng cấp | `topic_id` |
| `onyomi`, `kunyomi`, `han_viet`, `radical` | Không (chỉ `KANJI`) | cột cùng tên |
| `furigana`, `part_of_speech` | Không (chỉ `WORD`) | cột cùng tên |
| `meaning_en` | Không | `meaning_en` |

BR-19 yêu cầu mỗi kanji và từ thuộc đúng một chủ đề. CSDL cho `topic_id` rỗng trong lúc vừa nhập; báo cáo nhập đếm số mục chưa có chủ đề để Content Manager gán tiếp (R-16).

`stroke_svg_key` của kanji mới do backend tự đặt theo mã Unicode, giống dữ liệu kana: `kanjivg/<5 chữ số hex>.svg` (ví dụ 学 → `kanjivg/05b66.svg`). Nghĩa nhập từ file có `meaning_vi_verified = false` (nhãn "chưa kiểm"). BR-20 chỉ bắt buộc nhãn này cho nghĩa do AI dịch; spec chọn coi mọi nghĩa nhập là chưa kiểm vì hệ thống không biết nghĩa trong file có do AI dịch hay không (câu hỏi mở 2, đã chốt).

### Mã lỗi từng dòng

`MISSING_FIELD`, `INVALID_KIND`, `INVALID_LEVEL`, `INVALID_NUMBER`, `TEXT_TOO_LONG` (dài hơn cột trong CSDL), `TOPIC_NOT_FOUND`, `TOPIC_LEVEL_MISMATCH`, `DUPLICATE_IN_FILE`, `FIELD_NOT_ALLOWED` (ví dụ `onyomi` ở dòng `WORD`), `INVALID_TEXT` (nội dung sai kiểu chữ, bảng dưới; hoặc quá 10 nghĩa).

Số dòng trong báo cáo CSV là số dòng như Excel hiện: dòng tiêu đề là 1, dòng trống vẫn tính.

### Luật nội dung từng trường

Dùng chung cho nhập tệp, tạo tay, sửa mục, hoàn tác và nghĩa sửa khi xử lý báo lỗi (`DictionaryFieldRules`).

| Trường | Luật |
|---|---|
| `text` | KANJI: đúng một chữ Hán. WORD: có ít nhất một chữ Nhật |
| `reading` | Chỉ kana |
| `onyomi`, `kunyomi` | Chỉ kana và dấu `、` `.` `-` |
| `radical` | Có chữ Hán hoặc bộ thủ |
| `furigana` | Dạng `{学\|がっ}{校\|こう}`, bỏ cách đọc thì ra đúng `text` |
| `meaning_vi` | Mỗi nghĩa có chữ, không chứa dấu `;` |
| `han_viet`, `part_of_speech`, `meaning_en` | Có chữ, không chỉ gồm số hoặc dấu |
| Câu ví dụ | Câu có chữ Nhật; nghĩa câu (nếu có) có chữ |

## 6. Lỗi

| Tình huống | HTTP | `error_code` |
|---|---|---|
| Chưa đăng nhập | 401 | `AUTHENTICATION_REQUIRED` (giống endpoint đã có) |
| Không phải Content Manager | 403 | `FORBIDDEN` |
| File sai loại, rỗng, quá 2 MB hoặc quá 2.000 dòng | 400 | `INVALID_IMPORT_FILE` |
| Dữ liệu sửa không hợp lệ | 400 | `INVALID_DICTIONARY_EDIT` |
| Không tìm thấy mục hoặc chủ đề | 404 | `DICTIONARY_ITEM_NOT_FOUND`, `TOPIC_NOT_FOUND` |
| Chủ đề khác cấp với mục | 409 | `TOPIC_LEVEL_MISMATCH` |
| Cấp đã có chủ đề cùng tên | 409 | `TOPIC_EXISTS` |
| Danh sách thứ tự không khớp đủ chủ đề của cấp | 409 | `TOPIC_ORDER_MISMATCH` |

## 7. Màn hình

| Mã | Tên | Route FE | Vai trò | FR | Endpoint | Hiện trạng |
|---|---|---|---|---|---|---|
| S08 | Tra cứu | `/<role>/dictionary/search` | Guest, Learner, Teacher | FR-202 | `GET /dictionary/items` | Xong |
| S09, S10 | Chi tiết kanji, từ | (trong tra cứu) | Guest (kanji), Learner | FR-203, FR-204 | `GET /dictionary/items/{id}` | Xong (R-02, R-03) |
| S11 | Chủ đề | `/<role>/dictionary/topics` | Learner, Teacher | FR-205 | `GET /dictionary/topics` | Xong (R-04) |
| S57 | Báo lỗi | `/learner/dictionary/reports?kind=…&target=…`, mở từ nút "Báo lỗi" ở chi tiết mục từ, điểm ngữ pháp, bài tập ngữ pháp, phần xem lại lượt làm đề | Learner | FR-208 | `POST /dictionary/reports` | Xong (R-05) |
| S46 | Xử lý báo lỗi | `/content-manager/dictionary/reports` | Content Manager, Admin | FR-208 | `/dictionary/reports/review…` | Xong (R-06); Admin vào cùng đường dẫn với vai trò admin |
| S62 | Nhập dữ liệu | `/content-manager/dictionary/import` | Content Manager | FR-206 | `POST /dictionary/manage/imports` | Xong (T006): gửi tệp lên API, hiện báo cáo và dòng lỗi |
| S37, S38 | Biên tập mục từ + lịch sử | `/content-manager/dictionary/editor` | Content Manager | FR-207 | `PATCH /dictionary/manage/items/{id}`, `GET …/changes` | Xong (T007) |
| S39 | Quản lý chủ đề | `/content-manager/dictionary/topics` | Content Manager | FR-210 | `/dictionary/manage/topics…` | Xong (T008) |
| S53 | Nguồn dữ liệu | `/<role>/dictionary/credits` | Mọi người | FR-905 | (trang tĩnh) | Xong |

Màn S62, S37–S39 gọi endpoint quản lý qua `api/catalogApi.js` (T006 đến T008); trạng thái tải, rỗng, lỗi dùng `AsyncState` của `shared/ui`.

## 8. Tiêu chí nghiệm thu

Test backend đặt ở `backend/tests/Komorebi.Tests/Dictionary/`.

- [x] R-07, R-09: nhập `specs/010-bf03-dictionary-content/import-sample.csv` → dòng 猫 cấp N3 báo `INVALID_LEVEL`, dòng `WORD` thiếu `reading` báo `MISSING_FIELD`, 4 dòng còn lại được tạo; nhập lại lần hai → 0 tạo mới. (File mẫu cũ `docs/reference/bf03/demo-bf03-import.csv` dùng tên cột khác, không dùng.)
- [x] R-08: sửa tay nghĩa một mục, nhập lại file có nghĩa khác → nghĩa sửa tay giữ nguyên.
- [x] R-10: sau khi nhập, `item_change` có dòng IMPORT cho mỗi trường đổi; bảng tiến độ người học không đổi số dòng.
- [x] R-11, R-13: sửa âm Hán-Việt → `GET …/changes` trả dòng MANUAL có giá trị cũ và mới.
- [x] R-12: xác nhận nghĩa → tra cứu trả `meaning_vi_verified: true`.
- [x] R-02, R-04: Learner có `mastery` mức 4 với 1 trong 2 mục của một chủ đề → chi tiết mục đó trả mức 4, chủ đề trả 50%; Guest không thấy mức thuộc.
- [x] R-03: Guest gọi chi tiết một từ → bị từ chối; chi tiết kanji vẫn xem được.
- [x] R-05, R-06: Learner báo lỗi một câu hỏi → báo lỗi OPEN, câu hỏi vẫn hiện; Admin xử lý có ghi chú → người gửi nhận thông báo; Content Manager không xử lý được báo lỗi câu hỏi (403).
- [x] R-14, R-15: tạo chủ đề mới của N5 → `sort_order` = số lớn nhất hiện có của N5 + 1; đảo thứ tự → `GET /dictionary/topics` trả thứ tự mới.
- [x] R-16: gán một kanji N4 vào chủ đề N5 → 409 `TOPIC_LEVEL_MISMATCH`.
- [x] R-17: gọi từng endpoint quản lý không cookie → 401; bằng tài khoản Learner → 403.
- [x] FE: ba màn S62, S38, S39 hiện dữ liệu từ API; tắt backend → hiện trạng thái lỗi, không mất dữ liệu đang nhập.

## 9. Ngoài phạm vi

- FR-209 mẹo nhớ kanji (Could): CSDL chưa có cột; cần migration mới, làm sau.
- FR-807 bảng điều khiển Content Manager (Should), FR-903 tài nguyên tham khảo (Could).
- FR-304 viết cả từ (Should, thuộc BF-03): làm sau nếu còn giờ, dùng bộ chấm nét của BF-02.
- Xóa chủ đề: requirement không yêu cầu.
- Gỡ và khôi phục đề, câu hỏi, ngữ pháp: thuộc BF-04 (BR-24). BF-03 chỉ gọi API đó khi Admin xử lý báo lỗi (R-06).

## Câu hỏi mở

| # | Câu hỏi | Trả lời |
|---|---|---|
| 1 | Kanji mới nhập mà chưa có file nét trong `kanjivg/` thì màn luyện viết báo thiếu dữ liệu. Có cần kiểm file tồn tại lúc nhập không? | Tạm không: ghi chú trong báo cáo nhập |
| 2 | Nghĩa nhập từ file luôn "chưa kiểm", hay thêm cột cho phép đánh dấu đã kiểm? | Chốt 14/12: luôn chưa kiểm |
| 3 | Gợi ý chủ đề học tiếp (FR-205) theo quy tắc nào? Requirement không nói. | Chốt 14/12: chủ đề đầu tiên theo thứ tự (N5 trước N4) chưa đạt 100% |
| 4 | Code hiện tại bắt buộc nhập "nghĩa đã sửa" khi chọn RESOLVED. Báo lỗi về cách đọc hoặc câu ví dụ thì không có nghĩa để sửa. | Chốt 14/12: nghĩa đã sửa là tùy chọn; sửa trường khác qua màn biên tập (R-11) |

## Lịch sử

| Phiên bản | Ngày | Thay đổi |
|---|---|---|
| 0.1.0 | 14/12/2026 | Bản đầu: ghi lại phần đã làm, chốt hợp đồng phần Content Manager |
| 0.2.0 | 14/12/2026 | Đối chiếu lại requirement v1.3: R-02 đến R-06 chuyển "Một phần" (thiếu mức thuộc, % chủ đề, gợi ý, Guest xem từ, báo lỗi câu hỏi/đề/ngữ pháp, phía Admin); thêm câu hỏi mở 2–4 và chốt cả ba theo đề xuất (Công Thành, 14/12) |
| 0.2.1 | 14/12/2026 | Khi làm T002: thêm mã lỗi dòng `TEXT_TOO_LONG` (giá trị dài hơn cột CSDL) |
| 0.2.2 | 14/12/2026 | Đánh dấu R-07 đến R-13 Xong và tiêu chí nghiệm thu đã đạt; bằng chứng ở bảng Bằng chứng của tasks.md (T002, T003) |
| 0.2.3 | 14/12/2026 | Khi làm T004: R-14 đến R-16 Xong; gán chủ đề có hai đường: từng mục qua PATCH mục (T003) và nhiều mục một lần qua POST …/topics/{id}/items |
| 0.2.4 | 14/12/2026 | Khi làm T005: R-17 Xong (7 endpoint quản lý: 401 khi chưa đăng nhập, 403 với Learner) |
| 0.2.5 | 14/12/2026 | Khi làm T011: R-02 đến R-04 xong phía API. Người có mức thuộc = Learner và Teacher (cùng vai trò được học); Content Manager và Admin thấy null. Gợi ý bỏ qua chủ đề rỗng vì chủ đề không có mục thì không bao giờ đạt 100%. Guest xem chi tiết từ vựng nhận 401 |
| 0.2.6 | 14/12/2026 | Khi làm T012: R-05, R-06 xong phía API. Một báo lỗi trỏ tới đúng một trong item_id (kanji, từ, điểm ngữ pháp), question_id, exam_id; kana không nhận báo lỗi. Hàng chờ chia theo vai trò: Content Manager thấy KANJI, WORD; Admin thấy GRAMMAR, QUESTION, EXAM; mở hoặc xử lý báo lỗi của vai trò kia nhận 403. Nghĩa sửa là tùy chọn và chỉ Content Manager gửi được. Admin gỡ nội dung ở màn hậu kiểm BF-04, BF-03 không gọi API gỡ |
| 0.2.7 | 14/12/2026 | Khi làm T013: giao diện R-02 đến R-06. Nút báo lỗi đề và câu hỏi chỉ hiện ở phần xem lại sau khi làm xong đề, để người học không rời trang khi đồng hồ đang chạy. Chủ đề mở sẵn chủ đề gợi ý. Xóa màn báo lỗi xem trước lưu trong trình duyệt vì mọi vai trò đã dùng API thật |
| 0.2.8 | 15/12/2026 | Khi chạy cổng L2 (T009): báo cáo nhập có thêm `without_topic` (mục 5) và `new_kanji` để ghi chú file nét (câu hỏi mở 1). Sửa các dòng còn ghi màn Content Manager là bản xem trước. |
| 0.2.9 | 25/12/2026 | Thêm luật nội dung từng trường (`INVALID_TEXT`), tên chủ đề không trùng trong một cấp (`TOPIC_EXISTS`); số dòng lỗi CSV tính như Excel |
