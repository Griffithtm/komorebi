# API BF-03 — Kanji, từ vựng và báo lỗi

Người phụ trách: Công Thành. Nguồn nghiệp vụ: requirement v1.3, FR-202–210, FR-807, BR-18–21, NFR-01. Bảng dữ liệu: [DB_BF03.md](DB_BF03.md).

## Quy ước chung

- Base URL: `/api/v1`. JSON dùng `snake_case`. ID trả về dạng chuỗi.
- Xác thực: `Authorization: Bearer <token>`. Cột **Vai trò** ghi ai được gọi. `Guest` nghĩa là không cần token.
- Ngày giờ: ISO-8601 UTC. Ngày học tính theo giờ Việt Nam (NFR-06).
- Danh sách có phân trang: `page` (từ 1), `size` (mặc định 20, tối đa 100). Response: `{ items, page, size, total }`.
- Lỗi dùng chung khuôn:

```json
{ "error_code": "REPORT_ALREADY_OPEN", "message": "Bạn đã có một báo lỗi OPEN cho nội dung này." }
```

| HTTP | Khi nào |
|---|---|
| 400 | Dữ liệu sai định dạng, thiếu trường bắt buộc |
| 401 | Chưa đăng nhập ở API cần token |
| 403 | Sai vai trò, hoặc báo lỗi không thuộc quyền xử lý |
| 404 | Không có mục, chủ đề, báo lỗi |
| 409 | Vi phạm trạng thái: đã có báo lỗi OPEN, báo lỗi đã xử lý, đổi cấp chủ đề còn mục |
| 422 | Vi phạm quy tắc nghiệp vụ: chủ đề khác cấp với mục, nội dung chưa được sửa/gỡ khi đóng báo lỗi |

## Danh sách endpoint

| # | Method | Path | Vai trò | FR / BR |
|---|---|---|---|---|
| 1 | GET | `/dictionary/items` | Guest, mọi vai trò | FR-202, FR-205, NFR-01 |
| 2 | GET | `/dictionary/items/{itemId}` | Guest (kanji), Learner/Teacher (từ) | FR-203, FR-204 |
| 3 | GET | `/topics` | Guest, mọi vai trò | FR-205 |
| 4 | GET | `/me/topic-progress` | Learner, Teacher | FR-205, BR-18 |
| 5 | POST | `/content/topics` | Content Manager | FR-210, BR-19 |
| 6 | PUT | `/content/topics/{topicId}` | Content Manager | FR-210, BR-19 |
| 7 | PATCH | `/content/dictionary-items/{itemId}` | Content Manager | FR-207, BR-20 |
| 8 | GET | `/content/dictionary-items/{itemId}/changes` | Content Manager | FR-207, BR-20 |
| 9 | POST | `/content/dictionary-imports` | Content Manager | FR-206, BR-19 |
| 10 | POST | `/content-reports` | Learner, Teacher | FR-208, BR-21 |
| 11 | GET | `/content-reports` | Content Manager, Admin | FR-208, FR-807, BR-21 |
| 12 | POST | `/content-reports/{reportId}/resolve` | Content Manager, Admin | FR-208, BR-21 |

## 1. Tra cứu kanji và từ

`GET /dictionary/items?q=hoc&type=KANJI&level=N5&topic_id=3&page=1&size=20`

| Query | Bắt buộc | Ý nghĩa |
|---|---|---|
| `q` | Không | So khớp chữ Nhật, kana, romaji, nghĩa tiếng Việt, âm Hán-Việt. Bỏ dấu, không phân biệt hoa thường |
| `type` | Không | `KANJI` hoặc `WORD`. Bỏ trống: cả hai |
| `level` | Không | `N5` hoặc `N4` |
| `topic_id` | Không | Lọc theo chủ đề |

Response 200:

```json
{
  "items": [
    { "item_id": "229", "item_type": "KANJI", "item_text": "学", "reading": null,
      "han_viet": "Học", "meaning_vi": "học", "level_code": "N5", "topic_id": "3",
      "meaning_vi_verified": true, "mastery_level": 3 }
  ],
  "page": 1, "size": 20, "total": 1
}
```

- `meaning_vi` là nghĩa chính (`item_meaning.sort_order = 1`).
- `mastery_level` chỉ có khi Learner/Teacher đăng nhập; Guest nhận `null`.
- Hiệu năng: dưới 1 giây (NFR-01). Dùng các index trigram `ix_study_item_text_search`, `ix_study_item_reading_search`, `ix_study_item_han_viet_search`, `ix_item_meaning_search`.

## 2. Chi tiết kanji hoặc từ

`GET /dictionary/items/{itemId}`

Response 200 cho kanji:

```json
{
  "item_id": "229", "item_type": "KANJI", "item_text": "学", "level_code": "N5",
  "topic": { "topic_id": "3", "topic_name": "Trường học" },
  "meanings": ["học", "học tập"], "meaning_vi_verified": true,
  "onyomi": "ガク, ガッ", "kunyomi": "まな.ぶ", "han_viet": "Học",
  "radical": "子", "stroke_count": 8, "stroke_svg_url": "/media/strokes/05b66.svg",
  "examples": [], "related": [{ "item_id": "301", "item_text": "学校" }],
  "mastery_level": 3
}
```

Response 200 cho từ: thay nhóm trường kanji bằng `reading`, `furigana`, `part_of_speech`, `audio_url`, và `examples` (`sentence_ja`, `meaning_vi`, `source`).

- Guest xem được kanji. Chi tiết từ cần Learner/Teacher, nếu không trả 401 (BR-11).
- Mục kana và điểm ngữ pháp không đi qua endpoint này: trả 404.

## 3. Danh sách chủ đề

`GET /topics?level=N5`

```json
[{ "topic_id": "3", "level_code": "N5", "topic_name": "Trường học", "sort_order": 2, "item_count": 12 }]
```

Sắp xếp theo `sort_order` trong một cấp.

## 4. % thuộc theo chủ đề và gợi ý học tiếp

`GET /me/topic-progress?level=N5`

```json
{
  "level_code": "N5", "level_percent": 41,
  "topics": [{ "topic_id": "3", "topic_name": "Trường học", "mastered": 5, "total": 12, "percent": 41 }],
  "suggested_topic_id": "4"
}
```

- `percent = floor(mastered / total × 100)` (BR-18). "Đã thuộc" là `mastery_level ≥ 4` (BR-13). Mục chưa có dòng `mastery` tính là mức 0 (BR-12).
- `suggested_topic_id`: chủ đề đầu tiên theo `sort_order` chưa đạt 100%. Chỉ là gợi ý, không khóa chủ đề khác. `null` khi đã học hết.

## 5–6. Tạo và sửa chủ đề

`POST /content/topics` và `PUT /content/topics/{topicId}`

```json
{ "level_code": "N5", "topic_name": "Trường học", "sort_order": 2, "item_ids": ["229", "301"] }
```

- Response: 201 khi tạo, 200 khi sửa. Body là chủ đề như mục 3.
- `item_ids` gán kanji/từ vào chủ đề. Mục phải cùng cấp với chủ đề, nếu không trả 422 (BR-19). Mỗi lần gán ghi một dòng `item_change` với `field_name = TOPIC`.
- Trùng `sort_order` trong cùng cấp: 409.
- Đổi `level_code` khi chủ đề còn mục: 409.

## 7. Sửa kanji hoặc từ, xác nhận nghĩa

`PATCH /content/dictionary-items/{itemId}`

```json
{ "meanings": ["học", "học tập"], "han_viet": "Học", "topic_id": "3",
  "examples": [{ "sentence_ja": "学校で学ぶ。", "meaning_vi": "Học ở trường." }],
  "confirm_meaning": true }
```

- Chỉ gửi các trường muốn sửa. Có hiệu lực ngay, không qua hậu kiểm (BR-20).
- Mỗi trường đổi giá trị ghi một dòng `item_change` với `change_source = MANUAL`.
- Trường đã sửa tay sẽ được nhập file bỏ qua về sau (BR-19).
- `confirm_meaning: true` đặt `meaning_vi_verified = true`, tức gỡ nhãn "chưa kiểm".
- Response 200: chi tiết mục như mục 2.

## 8. Lịch sử sửa

`GET /content/dictionary-items/{itemId}/changes`

```json
[{ "item_change_id": "88", "field_name": "MEANING_VI", "old_value": "hoc",
   "new_value": "học", "change_source": "MANUAL",
   "changed_by": { "user_id": "12", "full_name": "Content Manager" },
   "changed_at": "2026-12-10T06:00:00Z" }]
```

Mới nhất lên đầu.

## 9. Nhập kanji hoặc từ từ file

`POST /content/dictionary-imports`

```json
{ "item_type": "KANJI", "format": "CSV", "content": "item_text,meaning_vi,level_code,topic_id,han_viet\n学,học,N5,3,Học" }
```

- `format`: `CSV` (dòng đầu là tiêu đề) hoặc `JSON` (mảng bản ghi). File tối đa 5 MB.
- Cột bắt buộc: `item_text`, `meaning_vi`, `level_code`, `topic_id`. Thêm `reading` với từ, `stroke_count` với kanji mới.
- Response 200:

```json
{ "created": 10, "updated": 4, "skipped": 2,
  "errors": [{ "row": 7, "message": "topic_id không cùng cấp với level_code." }] }
```

Quy tắc BR-19:
- Dòng lỗi bị bỏ qua và liệt kê trong `errors`; các dòng hợp lệ vẫn được lưu.
- File hỏng (CSV sai nháy, JSON không phải mảng) trả 400 và không lưu gì.
- Mục đã có thì cập nhật, trừ trường Content Manager đã sửa tay hoặc đã xác nhận.
- Mục có trong cả hai cấp lấy cấp thấp hơn (N5).
- Mọi thay đổi ghi `item_change` với `change_source = IMPORT`.
- Không xóa `mastery` của người học.
- Nghĩa nhập vào có `meaning_vi_verified = false` cho tới khi được xác nhận (BR-20).

## 10. Gửi báo lỗi

`POST /content-reports`

```json
{ "target_type": "WORD", "target_id": "301", "description": "Nghĩa thứ hai sai." }
```

- `target_type`: `KANJI`, `WORD`, `GRAMMAR`, `QUESTION`, `EXAM`.
- Response 201: báo lỗi như mục 11, `status = OPEN`.
- Đã có báo lỗi OPEN của cùng người cho cùng nội dung: 409 `REPORT_ALREADY_OPEN`. DB chặn bằng `ux_content_report_open`.
- Learner phải truy cập được nội dung: câu hỏi và đề phải nằm trong lượt làm của mình hoặc đang PUBLISHED; nếu không trả 403.
- Báo lỗi không tự ẩn nội dung (BR-21).
- Góp ý chung (FR-112) thuộc BF-01, không đi qua endpoint này.

## 11. Hàng chờ báo lỗi

`GET /content-reports?status=OPEN&page=1&size=20`

```json
{
  "items": [
    { "report_id": "51", "target_type": "WORD", "target_id": "301", "target_text": "学校",
      "description": "Nghĩa thứ hai sai.", "status": "OPEN",
      "reporter": { "user_id": "40", "full_name": "Learner" },
      "created_at": "2026-12-10T05:00:00Z",
      "handled_by": null, "handled_at": null, "handler_note": null }
  ],
  "page": 1, "size": 20, "total": 1
}
```

Chia hướng theo BR-21, máy chủ tự lọc theo vai trò:
- Content Manager chỉ thấy báo lỗi `KANJI`, `WORD`.
- Admin chỉ thấy `GRAMMAR`, `QUESTION`, `EXAM`.

## 12. Xử lý báo lỗi

`POST /content-reports/{reportId}/resolve`

```json
{ "status": "RESOLVED", "handler_note": "Đã sửa nghĩa thứ hai." }
```

- `status`: `RESOLVED` (đã sửa/gỡ) hoặc `DISMISSED` (không phải lỗi). `handler_note` bắt buộc.
- Báo lỗi không còn OPEN: 409. Báo lỗi ngoài quyền của vai trò: 403.
- `RESOLVED` chỉ hợp lệ khi nội dung đã được xử lý sau thời điểm gửi, nếu không trả 422:
  - kanji/từ có dòng `item_change` mới;
  - ngữ pháp, câu hỏi, đề đã bị gỡ qua API hậu kiểm của BF-04.
- Thành công: ghi `handled_by`, `handled_at` và gửi thông báo cho người gửi (bảng `notification`, BF-01).
- Response 200: báo lỗi sau khi xử lý.

## Phụ thuộc với luồng khác

| Luồng | BF-03 cần gì |
|---|---|
| BF-01 | Token và vai trò, bảng `notification` để báo kết quả, góp ý chung FR-112 |
| BF-02 | Bảng `mastery` để tính mức thuộc và % chủ đề |
| BF-04 | API gỡ nội dung (`take-down`) khi Admin xử lý báo lỗi câu hỏi, đề, ngữ pháp |

## Câu hỏi còn mở

- Mẹo nhớ kanji (FR-209, Could) chưa có cột trong DB; chưa đưa vào API.
- Tài nguyên tham khảo (FR-903, Could) chưa thuộc phase này.
