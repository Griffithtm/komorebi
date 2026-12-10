# CSDL BF-03 — Kanji, từ vựng và báo lỗi

Trích từ thiết kế 25 bảng của nhóm (`specs/001-database/data-model.md`, migration `V001__init.sql`). BF-03 sở hữu 5 bảng, dùng chung `study_item` với BF-02/BF-04 và đọc `mastery` của BF-02. API dùng các bảng này: [API_SPEC_BF03.md](API_SPEC_BF03.md).

## ERD

```mermaid
erDiagram
    topic ||--o{ study_item : "gom"
    study_item ||--|{ item_meaning : "có nghĩa"
    study_item ||--o{ example_sentence : "có ví dụ"
    study_item ||--o{ item_change : "lịch sử sửa"
    study_item ||--o{ content_report : "bị báo lỗi"
    study_item ||--o{ mastery : "mức thuộc"
    user_account ||--o{ item_change : "sửa"
    user_account ||--o{ content_report : "gửi / xử lý"
    user_account ||--o{ mastery : "học"
    question ||--o{ content_report : "bị báo lỗi"
    exam ||--o{ content_report : "bị báo lỗi"

    topic {
        bigint topic_id PK
        varchar level_code "N5 | N4"
        varchar topic_name
        smallint sort_order "duy nhất trong cấp"
    }
    study_item {
        bigint item_id PK
        varchar item_type "KANA | KANJI | WORD | GRAMMAR"
        varchar item_text
        varchar level_code "INTRO | N5 | N4"
        bigint topic_id FK "cùng cấp (FK ghép)"
        varchar onyomi "kanji"
        varchar kunyomi "kanji"
        varchar han_viet "kanji"
        smallint stroke_count "kanji"
        varchar reading "từ"
        varchar furigana "từ"
        boolean meaning_vi_verified "false = chưa kiểm"
    }
    item_meaning {
        bigint item_id PK,FK
        smallint sort_order PK "1 = nghĩa chính"
        varchar meaning_vi
    }
    example_sentence {
        bigint example_id PK
        bigint item_id FK
        varchar sentence_ja
        varchar meaning_vi
        varchar source "TATOEBA | SELF | AI_ASSISTED"
    }
    item_change {
        bigint item_change_id PK
        bigint item_id FK
        varchar field_name
        text old_value
        text new_value
        varchar change_source "MANUAL | IMPORT"
        bigint changed_by FK
        timestamptz changed_at
    }
    content_report {
        bigint report_id PK
        bigint reporter_id FK
        bigint item_id FK "kanji, từ, ngữ pháp"
        bigint question_id FK
        bigint exam_id FK
        varchar description
        varchar status "OPEN | RESOLVED | DISMISSED"
        bigint handled_by FK
        varchar handler_note
    }
    mastery {
        bigint learner_id PK,FK
        bigint item_id PK,FK
        smallint mastery_level "1–5, ≥4 = đã thuộc"
        date due_on
    }
```

## Bảng và vai trò

| Bảng | Chủ sở hữu | Dùng cho |
|---|---|---|
| `topic` | BF-03 | Chủ đề trong một cấp, có thứ tự (FR-210) |
| `study_item` | Dùng chung | BF-03 đọc/sửa dòng `KANJI`, `WORD`; kana thuộc BF-02, điểm ngữ pháp thuộc BF-04 |
| `item_meaning` | BF-03 | Nhiều nghĩa tiếng Việt, nghĩa 1 dùng trong quiz |
| `example_sentence` | Dùng chung | Câu ví dụ của từ (BF-03) và của ngữ pháp (BF-04) |
| `item_change` | BF-03 | Lịch sử sửa và nhập (BR-20) |
| `content_report` | BF-03 | Báo lỗi nội dung (BR-21) |
| `mastery` | BF-02 | BF-03 chỉ đọc để hiện mức thuộc và % chủ đề (BR-18) |

## Quy tắc nghiệp vụ được DB giữ

| Quy tắc | Ràng buộc trong DB |
|---|---|
| BR-19: kanji/từ thuộc đúng một cấp và chủ đề cùng cấp | `fk_study_item_topic (topic_id, level_code) → topic (topic_id, level_code)`; `ck_study_item_topic` chỉ cho kanji/từ có chủ đề |
| BR-19: không trùng mục khi nhập lại | `ux_study_item_char (item_text)` cho kana/kanji; `ux_study_item_word (item_text, reading)` cho từ |
| FR-210: thứ tự chủ đề không trùng trong cấp | `uq_topic_sort (level_code, sort_order)` |
| BR-20: lịch sử ai sửa, lúc nào, trước/sau | `item_change` với `changed_by`, `changed_at`, `old_value`, `new_value`, `change_source` |
| BR-20: nhãn "chưa kiểm" | `study_item.meaning_vi_verified DEFAULT FALSE` |
| BR-21: tối đa một báo lỗi OPEN mỗi người mỗi nội dung | `ux_content_report_open (reporter_id, item_id, question_id, exam_id) NULLS NOT DISTINCT WHERE status = 'OPEN'` |
| BR-21: báo lỗi trỏ đúng một nội dung | `ck_content_report_target: num_nonnulls(item_id, question_id, exam_id) = 1` |
| BR-21: xử lý phải có người xử lý và ghi chú | `ck_content_report_handled` |
| NFR-09: câu ví dụ ghi nguồn | `ck_example_sentence_source`: nguồn `TATOEBA` bắt buộc `source_ref` |

## Index cho tra cứu dưới 1 giây (NFR-01)

Dùng extension `pg_trgm` và hàm `f_unaccent` (bỏ dấu tiếng Việt) để tìm chuỗi con:

| Index | Phục vụ tìm theo |
|---|---|
| `ix_study_item_text_search` (GIN trigram trên `item_text`) | Chữ Nhật: 学, 学校 |
| `ix_study_item_reading_search` (GIN trigram trên `reading + onyomi + kunyomi`) | Kana, cách đọc |
| `ix_study_item_han_viet_search` (GIN trigram trên `f_unaccent(lower(han_viet))`) | Âm Hán-Việt: "hoc" ra 学 |
| `ix_item_meaning_search` (GIN trigram trên `f_unaccent(lower(meaning_vi))`) | Nghĩa tiếng Việt |
| `ix_study_item_type_level`, `ix_study_item_topic` | Lọc theo loại, cấp, chủ đề |
| `ix_content_report_queue` (partial, `status = 'OPEN'`) | Hàng chờ báo lỗi |

Romaji được chuyển sang kana ở tầng service trước khi truy vấn, nên dùng chung index cách đọc.

## Truy vấn mẫu

% thuộc theo chủ đề của một người học (BR-18, `mastery_level ≥ 4` là đã thuộc):

```sql
SELECT t.topic_id, t.topic_name, t.sort_order,
       count(*) FILTER (WHERE m.mastery_level >= 4) AS mastered,
       count(si.item_id)                             AS total,
       floor(100.0 * count(*) FILTER (WHERE m.mastery_level >= 4)
             / nullif(count(si.item_id), 0))         AS percent
FROM topic t
JOIN study_item si ON si.topic_id = t.topic_id
LEFT JOIN mastery m ON m.item_id = si.item_id AND m.learner_id = :learnerId
WHERE t.level_code = :level
GROUP BY t.topic_id
ORDER BY t.sort_order;
```

Hàng chờ báo lỗi cho Content Manager (chỉ kanji và từ, BR-21):

```sql
SELECT r.*
FROM content_report r
JOIN study_item si ON si.item_id = r.item_id
WHERE r.status = 'OPEN' AND si.item_type IN ('KANJI', 'WORD')
ORDER BY r.created_at;
```

## Câu hỏi còn mở

- Mẹo nhớ kanji (FR-209, Could) chưa có cột. Nếu làm, thêm `study_item.mnemonic` và giá trị `MNEMONIC` vào `ck_item_change_field`.
- `item_change` chưa đánh dấu "trường đã sửa tay" riêng. Service suy ra từ việc tồn tại dòng `MANUAL` cho trường đó. Cần index `ix_item_change_item (item_id, field_name)`, đã có.
