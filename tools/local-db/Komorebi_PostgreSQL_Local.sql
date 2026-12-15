-- Komorebi local · PostgreSQL 16 · Chạy trong Query Tool trên database trống.
-- Schema và seed lấy từ migration PostgreSQL chuẩn của repo, tương ứng bản SQL Server local.
-- Cần quyền CREATE EXTENSION cho pg_trgm và unaccent.
BEGIN;
SET LOCAL search_path TO public, pg_catalog;
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p', 'v', 'm', 'S', 'f')
    ) THEN
        RAISE EXCEPTION 'Database đích không trống. Hãy tạo database local mới.';
    END IF;
END $$;

-- =====================================================================
-- Komorebi — Ứng dụng học tiếng Nhật JLPT N5–N4 (SWP391-G6)
-- V001__init.sql — CSDL phase 1, bản gọn: 25 bảng, không trigger.
-- DB first: file này là nguồn sự thật. PostgreSQL 16 (Azure Flexible Server).
-- Nguồn: "Đặc tả requirement … JLPT N5–N4" v1.3 (08/12/2026), Must + Should.
--
-- Phân công thực thi:
--   * CSDL giữ TOÀN VẸN DỮ LIỆU bằng ràng buộc khai báo: khóa chính,
--     khóa ngoại, UNIQUE (kể cả unique có điều kiện), CHECK.
--   * Service Spring Boot giữ LUỒNG NGHIỆP VỤ nhiều bước: chuyển trạng
--     thái (mục 6), điều kiện đăng đề/ngữ pháp (BR-23, BR-27), khóa sửa
--     nội dung đã đăng, giới hạn 50 học viên… (danh sách: data-model.md mục 6).
--
-- Nguyên tắc: [W] Watt & Eng, Database Design 2nd ed. · [K] Karwin, SQL Antipatterns Vol.1
--   - Mọi bảng có khóa chính; mọi tham chiếu là khóa ngoại khai báo ([W] ch.9, [K] Keyless Entry).
--   - Thuộc tính đa trị cần truy vấn từng phần tử thì tách bảng ([W] 1NF, [K] Jaywalking).
--   - Thuộc tính suy ra không lưu, tính bằng view ([W] ch.8).
--   - Không cột "loại + id" trỏ nhiều bảng ([K] Polymorphic Associations).
--   - Không FLOAT ([K] Rounding Errors). Không lưu mật khẩu thô ([K] Readable Passwords).
--
-- Quy ước: snake_case; bảng số ít; khóa chính <thực thể>_id; thời gian TIMESTAMPTZ (UTC);
-- ngày học tính theo giờ Việt Nam bằng vn_date(); tiền tố ck_ uq_ ux_ ix_ fk_;
-- comment "-- BR-xx" chỉ quy tắc nguồn; furigana viết dạng {漢字|かんじ}.
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS pg_trgm;    -- tìm chuỗi con có chỉ mục (FR-202, NFR-01)
CREATE EXTENSION IF NOT EXISTS unaccent;   -- tìm tiếng Việt không dấu

-- Ngày theo giờ Việt Nam của một mốc UTC (NFR-06, BR-16).
CREATE FUNCTION vn_date(p_ts TIMESTAMPTZ) RETURNS DATE
LANGUAGE sql IMMUTABLE PARALLEL SAFE STRICT
AS $$ SELECT (p_ts AT TIME ZONE 'Asia/Ho_Chi_Minh')::date $$;

-- unaccent bọc IMMUTABLE để dùng trong chỉ mục.
CREATE FUNCTION f_unaccent(p_text TEXT) RETURNS TEXT
LANGUAGE sql IMMUTABLE PARALLEL SAFE STRICT
AS $$ SELECT public.unaccent('public.unaccent'::regdictionary, p_text) $$;

-- =====================================================================
-- BF-01 Tài khoản và quản trị
-- =====================================================================

-- 1. Tài khoản. Cài đặt học (FR-107) là quan hệ 1:1 nên nằm luôn ở đây ([W] ch.10:
--    quan hệ 1:1 gộp vào một bảng). Teacher không phải loại tài khoản: là Learner
--    có đơn APPROVED (BR-02) — xem v_teacher.
CREATE TABLE user_account (
    user_id                 BIGINT        GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    account_type            VARCHAR(20)   NOT NULL DEFAULT 'LEARNER',
    status                  VARCHAR(20)   NOT NULL DEFAULT 'ACTIVE',
    email                   VARCHAR(254),             -- NULL chỉ khi DELETED
    full_name               VARCHAR(100),             -- NULL chỉ khi DELETED
    password_hash           CHAR(60),                 -- bcrypt (NFR-02); NULL: chỉ đăng nhập Google
    google_sub              VARCHAR(255),             -- mã tài khoản Google (OAuth "sub")
    email_verified          BOOLEAN       NOT NULL DEFAULT FALSE,   -- D-06, BR-07, BR-08
    must_change_password    BOOLEAN       NOT NULL DEFAULT FALSE,   -- BR-02
    avatar_key              VARCHAR(300),             -- khóa file ở object storage (NFR-04)
    failed_login_count      SMALLINT      NOT NULL DEFAULT 0,       -- BR-04
    locked_until            TIMESTAMPTZ,              -- BR-04; NULL = không bị khóa tạm
    reset_otp_hash          CHAR(64),                 -- BR-07: băm của OTP đang hiệu lực (mã mới thay mã cũ)
    reset_otp_expires_at    TIMESTAMPTZ,
    reset_otp_failed_count  SMALLINT      NOT NULL DEFAULT 0,
    deletion_requested_at   TIMESTAMPTZ,              -- BF-01 bước 8: mốc 30 ngày
    deleted_at              TIMESTAMPTZ,
    -- cài đặt học (FR-107); current_level NULL = chưa qua bước chọn cấp lần đầu
    current_level           VARCHAR(5),
    daily_goal              SMALLINT      NOT NULL DEFAULT 5,       -- BR-16
    show_furigana           BOOLEAN       NOT NULL DEFAULT TRUE,
    show_han_viet           BOOLEAN       NOT NULL DEFAULT TRUE,
    writing_grid            VARCHAR(10)   NOT NULL DEFAULT 'CROSS',
    show_stroke_hint        BOOLEAN       NOT NULL DEFAULT TRUE,
    sound_enabled           BOOLEAN       NOT NULL DEFAULT TRUE,
    last_login_at           TIMESTAMPTZ,
    created_at              TIMESTAMPTZ   NOT NULL DEFAULT now(),
    CONSTRAINT ck_user_account_type CHECK (account_type IN ('LEARNER', 'CONTENT_MANAGER', 'ADMIN')),
    CONSTRAINT ck_user_account_status CHECK (status IN ('ACTIVE', 'INACTIVE', 'PENDING_DELETION', 'DELETED')),
    -- Xóa hẳn = xóa dữ liệu cá nhân, giữ dòng để kết quả trong lớp vẫn còn (BR-10, NFR-08).
    CONSTRAINT ck_user_account_personal CHECK (
        (status = 'DELETED') = (email IS NULL) AND (status = 'DELETED') = (full_name IS NULL)
        AND (status = 'DELETED') = (deleted_at IS NOT NULL)
        AND (status <> 'DELETED' OR num_nonnulls(password_hash, google_sub, avatar_key, reset_otp_hash) = 0)),
    CONSTRAINT ck_user_account_pending_deletion CHECK ((status = 'PENDING_DELETION') = (deletion_requested_at IS NOT NULL)),
    CONSTRAINT ck_user_account_credential CHECK (status = 'DELETED' OR password_hash IS NOT NULL OR google_sub IS NOT NULL),
    -- BR-08 (d): Content Manager và Admin chỉ đăng nhập bằng mật khẩu.
    CONSTRAINT ck_user_account_staff_login CHECK (account_type = 'LEARNER' OR google_sub IS NULL),
    -- [K] Readable Passwords: chỉ nhận chuỗi băm bcrypt.
    CONSTRAINT ck_user_account_password_hash CHECK (password_hash ~ '^\$2[aby]\$[0-9]{2}\$[./A-Za-z0-9]{53}$'),
    CONSTRAINT ck_user_account_email CHECK (email = btrim(email) AND email LIKE '_%@_%._%'),
    CONSTRAINT ck_user_account_name CHECK (btrim(full_name) <> ''),
    CONSTRAINT ck_user_account_counters CHECK (failed_login_count >= 0 AND reset_otp_failed_count >= 0),
    CONSTRAINT ck_user_account_otp CHECK ((reset_otp_hash IS NULL) = (reset_otp_expires_at IS NULL)),
    CONSTRAINT ck_user_account_level CHECK (current_level IN ('INTRO', 'N5', 'N4')),
    CONSTRAINT ck_user_account_goal CHECK (daily_goal BETWEEN 1 AND 20),      -- BR-16
    CONSTRAINT ck_user_account_grid CHECK (writing_grid IN ('CROSS', 'PLAIN'))
);
CREATE UNIQUE INDEX ux_user_account_email ON user_account (lower(email));   -- BR-01
CREATE UNIQUE INDEX ux_user_account_google ON user_account (google_sub);
CREATE INDEX ix_user_account_type_status ON user_account (account_type, status);   -- FR-110 lọc tài khoản

-- 2. Thông báo trong ứng dụng (FR-809): bản ghi sự kiện đã xảy ra. link_path là đường dẫn
--    màn hình FE để bấm vào, không phải khóa ngoại.
CREATE TABLE notification (
    notification_id  BIGINT        GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    recipient_id     BIGINT        NOT NULL CONSTRAINT fk_notification_recipient REFERENCES user_account,
    event_type       VARCHAR(40)   NOT NULL,
    message          VARCHAR(500)  NOT NULL,
    link_path        VARCHAR(300),
    created_at       TIMESTAMPTZ   NOT NULL DEFAULT now(),
    read_at          TIMESTAMPTZ,                 -- NULL = chưa đọc
    CONSTRAINT ck_notification_event CHECK (event_type IN (
        'APPLICATION_APPROVED', 'APPLICATION_REJECTED', 'TEACHER_SUSPENDED', 'TEACHER_RESTORED',
        'CONTENT_TAKEN_DOWN', 'CONTENT_RESTORED', 'ASSIGNED_EXAM_TAKEN_DOWN', 'REPORT_HANDLED',
        'ASSIGNMENT_CREATED', 'ASSIGNMENT_DUE_SOON', 'REMOVED_FROM_CLASS'))
);
CREATE INDEX ix_notification_recipient ON notification (recipient_id, created_at DESC);

-- =====================================================================
-- BF-02, BF-03 Mục học: kana, kanji, từ, điểm ngữ pháp
-- =====================================================================

-- 3. Chủ đề trong một cấp (FR-210). Chỉ kanji và từ có chủ đề (BR-19, BR-27).
CREATE TABLE topic (
    topic_id     BIGINT        GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    level_code   VARCHAR(5)    NOT NULL,
    topic_name   VARCHAR(100)  NOT NULL,
    sort_order   SMALLINT      NOT NULL,
    CONSTRAINT ck_topic_level CHECK (level_code IN ('N5', 'N4')),
    CONSTRAINT ck_topic_name CHECK (btrim(topic_name) <> ''),
    CONSTRAINT ck_topic_sort CHECK (sort_order > 0),
    CONSTRAINT uq_topic_sort UNIQUE (level_code, sort_order),
    CONSTRAINT uq_topic_level_key UNIQUE (topic_id, level_code)      -- đích của khóa ngoại ghép (BR-19)
);

-- 4. Mục học (BR-12). Bốn loại có chung vai trò (có mức thuộc, được luyện, được giao, được
--    báo lỗi) nên dùng MỘT bảng với cột phân loại item_type — [K] chương EAV, lời giải
--    "Model the Subtypes" → Single Table Inheritance. Cột riêng của từng loại để NULL ở loại
--    khác; CHECK bảo đảm loại nào có đúng cột của loại đó. Nhờ vậy mức thuộc, lượt luyện,
--    bài giao, báo lỗi trỏ vào đây bằng MỘT khóa ngoại thật (không Polymorphic Associations).
--    Âm ghép (きゃ…) là dòng KANA nhóm COMBO: có trong bảng chữ và quiz, không có mức thuộc (mục 3).
CREATE TABLE study_item (
    item_id              BIGINT        GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    item_type            VARCHAR(10)   NOT NULL,     -- KANA, KANJI, WORD, GRAMMAR
    item_text            VARCHAR(100)  NOT NULL,     -- あ · 学 · 学校 · tên điểm ngữ pháp (～は～です)
    level_code           VARCHAR(5)    NOT NULL,     -- INTRO (kana), N5, N4
    topic_id             BIGINT,                     -- kanji, từ (NULL: vừa nhập, chưa gán chủ đề)
    -- kana
    script               VARCHAR(10),                -- HIRAGANA, KATAKANA
    kana_group           VARCHAR(10),                -- BASIC (46/bảng), VOICED (25/bảng), COMBO (âm ghép)
    romaji               VARCHAR(5),
    row_no               SMALLINT,                   -- vị trí trên bảng chữ
    col_no               SMALLINT,
    confusable_group     VARCHAR(20),                -- BR-15: nhóm chữ dễ nhầm (シ/ツ…), làm phương án nhiễu ưu tiên
    -- kana (trừ âm ghép) và kanji: dữ liệu nét cho tô, viết, hoạt ảnh thứ tự nét (FR-201, FR-203).
    -- File SVG (KanjiVG) ở object storage, CSDL giữ khóa file ([K] Phantom Files, "Legitimate Uses").
    stroke_svg_key       VARCHAR(300),
    -- kanji (cách đọc chỉ để hiển thị và tìm chuỗi con, không truy vấn từng cách đọc:
    -- [K] Jaywalking "Legitimate Uses" — lưu và lấy ra nguyên danh sách)
    stroke_count         SMALLINT,
    radical              VARCHAR(10),                -- bộ thủ
    onyomi               VARCHAR(100),               -- ví dụ "ガク, ガッ"
    kunyomi              VARCHAR(100),               -- ví dụ "まな.ぶ"
    han_viet             VARCHAR(100),               -- âm Hán-Việt, ví dụ "Học"
    -- từ
    reading              VARCHAR(40),                -- cách đọc bằng kana
    furigana             VARCHAR(200),               -- {学|がっ}{校|こう}
    part_of_speech       VARCHAR(50),                -- từ loại (hiển thị)
    -- điểm ngữ pháp (nội dung nằm ở grammar_version)
    point_code           VARCHAR(20),                -- mã cố định (BR-27)
    lesson_no            SMALLINT,                   -- số thứ tự bài trong cấp
    -- chung
    meaning_en           VARCHAR(300),               -- nghĩa tiếng Anh từ KANJIDIC2/JMdict (hiển thị)
    meaning_vi_verified  BOOLEAN       NOT NULL DEFAULT FALSE,   -- BR-20: FALSE = nhãn "chưa kiểm"
    audio_key            VARCHAR(300),
    created_at           TIMESTAMPTZ   NOT NULL DEFAULT now(),
    CONSTRAINT ck_study_item_type CHECK (item_type IN ('KANA', 'KANJI', 'WORD', 'GRAMMAR')),
    CONSTRAINT ck_study_item_level CHECK (level_code IN ('INTRO', 'N5', 'N4') AND (item_type = 'KANA') = (level_code = 'INTRO')),
    CONSTRAINT ck_study_item_text CHECK (btrim(item_text) <> ''),
    -- mỗi loại có đúng các cột của loại đó
    CONSTRAINT ck_study_item_kana CHECK (
        num_nonnulls(script, kana_group, romaji, row_no, col_no) = CASE WHEN item_type = 'KANA' THEN 5 ELSE 0 END),
    CONSTRAINT ck_study_item_kanji CHECK (
        (item_type = 'KANJI') = (stroke_count IS NOT NULL)
        AND (item_type = 'KANJI' OR num_nonnulls(radical, onyomi, kunyomi, han_viet) = 0)),
    CONSTRAINT ck_study_item_word CHECK (
        (item_type = 'WORD') = (reading IS NOT NULL)
        AND (item_type = 'WORD' OR num_nonnulls(furigana, part_of_speech) = 0)),
    CONSTRAINT ck_study_item_grammar CHECK (
        num_nonnulls(point_code, lesson_no) = CASE WHEN item_type = 'GRAMMAR' THEN 2 ELSE 0 END),
    CONSTRAINT ck_study_item_topic CHECK (topic_id IS NULL OR item_type IN ('KANJI', 'WORD')),
    -- Mỗi chữ thuộc tối đa một nhóm dễ nhầm; chỉ kana đơn mới có nhóm.
    CONSTRAINT ck_study_item_confusable CHECK (
        confusable_group IS NULL OR (item_type = 'KANA' AND kana_group <> 'COMBO')),
    -- Chữ để tô và viết (kana đơn, kanji) bắt buộc có dữ liệu nét; mục khác thì không.
    CONSTRAINT ck_study_item_stroke CHECK (
        (stroke_svg_key IS NOT NULL) = (item_type = 'KANJI' OR (item_type = 'KANA' AND kana_group <> 'COMBO'))),
    CONSTRAINT ck_study_item_values CHECK (
        script IN ('HIRAGANA', 'KATAKANA') AND kana_group IN ('BASIC', 'VOICED', 'COMBO')
        AND row_no > 0 AND col_no BETWEEN 1 AND 5
        AND stroke_count BETWEEN 1 AND 30 AND lesson_no > 0),
    -- BR-19: chủ đề phải cùng cấp với kanji/từ
    CONSTRAINT fk_study_item_topic FOREIGN KEY (topic_id, level_code) REFERENCES topic (topic_id, level_code)
);
CREATE UNIQUE INDEX ux_study_item_char ON study_item (item_text) WHERE item_type IN ('KANA', 'KANJI');
CREATE UNIQUE INDEX ux_study_item_word ON study_item (item_text, reading) WHERE item_type = 'WORD';
CREATE UNIQUE INDEX ux_study_item_point_code ON study_item (point_code);                 -- BR-27
CREATE UNIQUE INDEX ux_study_item_lesson ON study_item (level_code, lesson_no);          -- bài ngữ pháp trong cấp
CREATE UNIQUE INDEX ux_study_item_kana_position ON study_item (script, kana_group, row_no, col_no);
CREATE INDEX ix_study_item_type_level ON study_item (item_type, level_code);   -- danh sách theo loại, cấp
CREATE INDEX ix_study_item_topic ON study_item (topic_id);                     -- học theo chủ đề (FR-205)
-- Tra cứu (FR-202): chữ Nhật, kana, âm Hán-Việt không dấu. Romaji được FE/BE đổi sang kana rồi tìm.
CREATE INDEX ix_study_item_text_search ON study_item USING gin (item_text gin_trgm_ops);
CREATE INDEX ix_study_item_reading_search ON study_item
    USING gin ((coalesce(reading, '') || ' ' || coalesce(onyomi, '') || ' ' || coalesce(kunyomi, '')) gin_trgm_ops);
CREATE INDEX ix_study_item_han_viet_search ON study_item USING gin (f_unaccent(lower(han_viet)) gin_trgm_ops);

-- 5. Nghĩa tiếng Việt của kanji và từ: đa trị và cần xét TỪNG nghĩa → bảng riêng
--    ([W] 1NF; [K] Jaywalking). BR-15 loại phương án nhiễu là một nghĩa hợp lệ khác của
--    chính mục đó; FR-202 tìm theo nghĩa tiếng Việt.
CREATE TABLE item_meaning (
    item_id     BIGINT        NOT NULL CONSTRAINT fk_item_meaning_item REFERENCES study_item ON DELETE CASCADE,
    sort_order  SMALLINT      NOT NULL,       -- 1 = nghĩa chính, dùng trong quiz
    meaning_vi  VARCHAR(200)  NOT NULL,
    PRIMARY KEY (item_id, sort_order),
    CONSTRAINT ck_item_meaning_sort CHECK (sort_order > 0),
    CONSTRAINT ck_item_meaning_text CHECK (btrim(meaning_vi) <> ''),
    CONSTRAINT uq_item_meaning UNIQUE (item_id, meaning_vi)
);
CREATE INDEX ix_item_meaning_search ON item_meaning USING gin (f_unaccent(lower(meaning_vi)) gin_trgm_ops);

-- 6. Lịch sử sửa kanji và từ (BR-20). Nhập file không ghi đè trường Content Manager đã sửa
--    tay (BR-19): service tra bảng này. Danh sách trường cố định bằng CHECK: đây là nhật ký
--    thay đổi, không phải nơi lưu thuộc tính ([K] EAV). Ứng dụng chỉ được thêm (roles.sql).
CREATE TABLE item_change (
    item_change_id  BIGINT        GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    item_id         BIGINT        NOT NULL CONSTRAINT fk_item_change_item REFERENCES study_item,
    field_name      VARCHAR(30)   NOT NULL,
    old_value       TEXT,
    new_value       TEXT,
    change_source   VARCHAR(10)   NOT NULL,      -- MANUAL: Content Manager sửa; IMPORT: nhập file
    changed_by      BIGINT        NOT NULL CONSTRAINT fk_item_change_user REFERENCES user_account,
    changed_at      TIMESTAMPTZ   NOT NULL DEFAULT now(),
    CONSTRAINT ck_item_change_source CHECK (change_source IN ('MANUAL', 'IMPORT')),
    CONSTRAINT ck_item_change_field CHECK (field_name IN (
        'MEANING_VI', 'MEANING_EN', 'MEANING_VI_VERIFIED', 'ONYOMI', 'KUNYOMI', 'HAN_VIET', 'READING',
        'FURIGANA', 'LEVEL', 'TOPIC', 'STROKE_COUNT', 'RADICAL', 'PART_OF_SPEECH', 'EXAMPLE'))
);
CREATE INDEX ix_item_change_item ON item_change (item_id, field_name);

-- =====================================================================
-- BF-04 Ngữ pháp, ngân hàng câu hỏi, đề
-- =====================================================================

-- 7. Phiên bản điểm ngữ pháp (BR-27). Mức thuộc gắn với điểm (study_item), không gắn phiên bản.
CREATE TABLE grammar_version (
    grammar_version_id  BIGINT         GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    item_id             BIGINT         NOT NULL CONSTRAINT fk_grammar_version_item REFERENCES study_item,
    version_no          SMALLINT       NOT NULL,
    status              VARCHAR(10)    NOT NULL DEFAULT 'DRAFT',
    structure           VARCHAR(300)   NOT NULL,      -- cấu trúc
    explanation         TEXT           NOT NULL,
    source              VARCHAR(20)    NOT NULL,      -- D-08, BR-22
    source_note         VARCHAR(300),
    created_by          BIGINT         NOT NULL CONSTRAINT fk_grammar_version_creator REFERENCES user_account,
    created_at          TIMESTAMPTZ    NOT NULL DEFAULT now(),
    published_at        TIMESTAMPTZ,
    reviewed_by         BIGINT         CONSTRAINT fk_grammar_version_reviewer REFERENCES user_account,
    reviewed_at         TIMESTAMPTZ,                  -- NULL = nhãn "chưa hậu kiểm" (BR-24)
    hidden_by           BIGINT         CONSTRAINT fk_grammar_version_hider REFERENCES user_account,
    hidden_at           TIMESTAMPTZ,
    hidden_reason       VARCHAR(1000),
    CONSTRAINT ck_grammar_version_status CHECK (status IN ('DRAFT', 'PUBLISHED', 'HIDDEN', 'ARCHIVED')),
    CONSTRAINT ck_grammar_version_no CHECK (version_no > 0),
    CONSTRAINT ck_grammar_version_source CHECK (
        source IN ('SELF', 'AI_ASSISTED', 'REFERENCE') AND (source <> 'REFERENCE' OR source_note IS NOT NULL)),
    CONSTRAINT ck_grammar_version_published CHECK ((status = 'DRAFT') = (published_at IS NULL)),
    CONSTRAINT ck_grammar_version_reviewed CHECK ((reviewed_by IS NULL) = (reviewed_at IS NULL)),
    CONSTRAINT ck_grammar_version_hidden CHECK (
        (status = 'HIDDEN') = (num_nonnulls(hidden_by, hidden_at, hidden_reason) = 3)
        AND num_nonnulls(hidden_by, hidden_at, hidden_reason) IN (0, 3)),
    CONSTRAINT uq_grammar_version_no UNIQUE (item_id, version_no)
);
-- BR-27: mỗi điểm tối đa một bản DRAFT và tối đa một phiên bản đang dùng (PUBLISHED hoặc HIDDEN).
CREATE UNIQUE INDEX ux_grammar_version_draft ON grammar_version (item_id) WHERE status = 'DRAFT';
CREATE UNIQUE INDEX ux_grammar_version_current ON grammar_version (item_id) WHERE status IN ('PUBLISHED', 'HIDDEN');
CREATE INDEX ix_grammar_version_review_queue ON grammar_version (published_at)
    WHERE status = 'PUBLISHED' AND reviewed_at IS NULL;                          -- FR-610

-- 8. Câu ví dụ có furigana: của một từ (FR-204) HOẶC của một phiên bản ngữ pháp (BR-27).
--    Hai khóa ngoại thật + CHECK đúng một ([K] Polymorphic Associations).
CREATE TABLE example_sentence (
    example_id          BIGINT         GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    item_id             BIGINT         CONSTRAINT fk_example_sentence_item REFERENCES study_item ON DELETE CASCADE,
    grammar_version_id  BIGINT         CONSTRAINT fk_example_sentence_grammar REFERENCES grammar_version ON DELETE CASCADE,
    sort_order          SMALLINT       NOT NULL,
    sentence_ja         VARCHAR(500)   NOT NULL,
    meaning_vi          VARCHAR(500),
    source              VARCHAR(20)    NOT NULL,
    source_ref          VARCHAR(50),                  -- mã câu Tatoeba để ghi nguồn
    CONSTRAINT ck_example_sentence_owner CHECK (num_nonnulls(item_id, grammar_version_id) = 1),
    CONSTRAINT ck_example_sentence_sort CHECK (sort_order > 0),
    CONSTRAINT ck_example_sentence_source CHECK (
        source IN ('TATOEBA', 'SELF', 'AI_ASSISTED') AND (source <> 'TATOEBA' OR source_ref IS NOT NULL)),  -- NFR-09
    CONSTRAINT uq_example_sentence_sort UNIQUE NULLS NOT DISTINCT (item_id, grammar_version_id, sort_order)
);

-- 9. Nhóm câu hỏi dùng chung đoạn văn, audio hoặc hình (BR-22).
CREATE TABLE question_group (
    question_group_id  BIGINT         GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    level_code         VARCHAR(5)     NOT NULL,
    section_code       VARCHAR(20)    NOT NULL,
    passage            TEXT,                          -- có furigana
    audio_key          VARCHAR(300),
    image_key          VARCHAR(300),
    source             VARCHAR(20)    NOT NULL,
    source_note        VARCHAR(300),
    cloned_from_id     BIGINT         CONSTRAINT fk_question_group_clone REFERENCES question_group ON DELETE SET NULL,  -- FR-605
    created_by         BIGINT         NOT NULL CONSTRAINT fk_question_group_creator REFERENCES user_account,
    created_at         TIMESTAMPTZ    NOT NULL DEFAULT now(),
    taken_down_by      BIGINT         CONSTRAINT fk_question_group_taker REFERENCES user_account,
    taken_down_at      TIMESTAMPTZ,                   -- BR-24 ý 7: cờ "bị gỡ"
    take_down_reason   VARCHAR(1000),
    CONSTRAINT ck_question_group_level CHECK (level_code IN ('N5', 'N4')),
    CONSTRAINT ck_question_group_section CHECK (section_code IN ('VOCABULARY', 'GRAMMAR_READING', 'LISTENING')),
    CONSTRAINT ck_question_group_material CHECK (num_nonnulls(passage, audio_key, image_key) >= 1),
    CONSTRAINT ck_question_group_source CHECK (
        source IN ('SELF', 'AI_ASSISTED', 'REFERENCE') AND (source <> 'REFERENCE' OR source_note IS NOT NULL)),
    CONSTRAINT ck_question_group_take_down CHECK (num_nonnulls(taken_down_by, taken_down_at, take_down_reason) IN (0, 3)),
    CONSTRAINT uq_question_group_key UNIQUE (question_group_id, level_code, section_code)
);

-- 10. Câu hỏi: câu trong ngân hàng đề (có cấp, phần) HOẶC bài tập của một phiên bản ngữ pháp
--     (có grammar_version_id, không có cấp và phần). Hai dạng dùng chung cấu trúc và lựa chọn
--     (BR-22, BR-27). Bài tập không vào được đề: exam_question cần đủ cấp và phần (D-11).
CREATE TABLE question (
    question_id         BIGINT         GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    grammar_version_id  BIGINT         CONSTRAINT fk_question_grammar REFERENCES grammar_version ON DELETE CASCADE,
    question_group_id   BIGINT,
    level_code          VARCHAR(5),
    section_code        VARCHAR(20),
    sort_order          SMALLINT,                    -- thứ tự trong nhóm hoặc trong phiên bản ngữ pháp
    question_type       VARCHAR(20)    NOT NULL,     -- SINGLE_CHOICE; STAR_ORDER: chọn mảnh ở vị trí ★
    prompt              TEXT           NOT NULL,
    audio_key           VARCHAR(300),
    image_key           VARCHAR(300),
    explanation         TEXT,
    source              VARCHAR(20),                 -- câu ngân hàng bắt buộc có nguồn (BR-22)
    source_note         VARCHAR(300),
    cloned_from_id      BIGINT         CONSTRAINT fk_question_clone REFERENCES question ON DELETE SET NULL,  -- FR-605
    created_by          BIGINT         NOT NULL CONSTRAINT fk_question_creator REFERENCES user_account,
    created_at          TIMESTAMPTZ    NOT NULL DEFAULT now(),
    taken_down_by       BIGINT         CONSTRAINT fk_question_taker REFERENCES user_account,
    taken_down_at       TIMESTAMPTZ,
    take_down_reason    VARCHAR(1000),
    -- câu trong nhóm cùng cấp, cùng phần với nhóm
    CONSTRAINT fk_question_group FOREIGN KEY (question_group_id, level_code, section_code)
        REFERENCES question_group (question_group_id, level_code, section_code),
    CONSTRAINT ck_question_kind CHECK (
        (grammar_version_id IS NULL) = (num_nonnulls(level_code, section_code, source) = 3)
        AND (grammar_version_id IS NULL OR num_nonnulls(question_group_id, level_code, section_code, source,
                                                        taken_down_at, cloned_from_id) = 0)),
    CONSTRAINT ck_question_level CHECK (level_code IN ('N5', 'N4')),
    CONSTRAINT ck_question_section CHECK (section_code IN ('VOCABULARY', 'GRAMMAR_READING', 'LISTENING')),
    CONSTRAINT ck_question_type CHECK (question_type IN ('SINGLE_CHOICE', 'STAR_ORDER')),
    CONSTRAINT ck_question_prompt CHECK (btrim(prompt) <> ''),
    CONSTRAINT ck_question_sort CHECK (
        sort_order > 0 AND ((question_group_id IS NOT NULL OR grammar_version_id IS NOT NULL) = (sort_order IS NOT NULL))),
    -- BR-22: câu Nghe đứng riêng phải có audio (câu trong nhóm: service kiểm audio của nhóm khi đăng đề)
    CONSTRAINT ck_question_listening_audio CHECK (
        section_code IS DISTINCT FROM 'LISTENING' OR audio_key IS NOT NULL OR question_group_id IS NOT NULL),
    CONSTRAINT ck_question_source CHECK (
        source IN ('SELF', 'AI_ASSISTED', 'REFERENCE') AND (source <> 'REFERENCE' OR source_note IS NOT NULL)),
    CONSTRAINT ck_question_take_down CHECK (num_nonnulls(taken_down_by, taken_down_at, take_down_reason) IN (0, 3)),
    CONSTRAINT uq_question_group_sort UNIQUE (question_group_id, sort_order),
    CONSTRAINT uq_question_grammar_sort UNIQUE (grammar_version_id, sort_order),
    CONSTRAINT uq_question_key UNIQUE (question_id, level_code, section_code)   -- đích khóa ngoại ghép
);
CREATE INDEX ix_question_bank ON question (level_code, section_code) WHERE grammar_version_id IS NULL;  -- soạn đề, BR-32

-- 11. Lựa chọn: 4 dòng, đúng 1 (BR-22). [K] Multicolumn Attributes: không làm cột option1…option4.
CREATE TABLE question_option (
    question_id  BIGINT        NOT NULL CONSTRAINT fk_question_option_question REFERENCES question ON DELETE CASCADE,
    option_no    SMALLINT      NOT NULL,
    content      VARCHAR(500)  NOT NULL,
    is_correct   BOOLEAN       NOT NULL DEFAULT FALSE,
    PRIMARY KEY (question_id, option_no),
    CONSTRAINT ck_question_option_no CHECK (option_no BETWEEN 1 AND 4)
);
CREATE UNIQUE INDEX ux_question_option_correct ON question_option (question_id) WHERE is_correct;

-- 12. Đề thi. Ba phần của đề N5/N4 là cố định và mỗi phần mang nghĩa riêng, nên thời gian
--     từng phần là ba cột ([K] Multicolumn Attributes, "Legitimate Uses": số lượng cố định,
--     mỗi cột là một thuộc tính khác nhau). BR-23 ý 3: mỗi phần > 0 phút.
--     Đề GENERATED (BR-32) chỉ thuộc một bài giao và không có vòng đời 6.3 (status NULL).
CREATE TABLE exam (
    exam_id                  BIGINT          GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    level_code               VARCHAR(5)      NOT NULL,
    exam_type                VARCHAR(10)     NOT NULL,     -- FULL, SHORT, GENERATED
    title                    VARCHAR(200)    NOT NULL,
    vocabulary_minutes       SMALLINT        NOT NULL,     -- 文字・語彙
    grammar_reading_minutes  SMALLINT        NOT NULL,     -- 文法・読解
    listening_minutes        SMALLINT        NOT NULL,     -- 聴解
    status                   VARCHAR(10)     DEFAULT 'DRAFT',
    cloned_from_id           BIGINT          CONSTRAINT fk_exam_clone REFERENCES exam ON DELETE SET NULL,  -- FR-605
    created_by               BIGINT          NOT NULL CONSTRAINT fk_exam_creator REFERENCES user_account,
    created_at               TIMESTAMPTZ     NOT NULL DEFAULT now(),
    published_at             TIMESTAMPTZ,
    reviewed_by              BIGINT          CONSTRAINT fk_exam_reviewer REFERENCES user_account,
    reviewed_at              TIMESTAMPTZ,                  -- NULL = "chưa hậu kiểm" (BR-24)
    hidden_by                BIGINT          CONSTRAINT fk_exam_hider REFERENCES user_account,
    hidden_at                TIMESTAMPTZ,
    hidden_reason            VARCHAR(1000),
    CONSTRAINT ck_exam_level CHECK (level_code IN ('N5', 'N4')),
    CONSTRAINT ck_exam_type CHECK (exam_type IN ('FULL', 'SHORT', 'GENERATED')),
    CONSTRAINT ck_exam_status CHECK (status IN ('DRAFT', 'PUBLISHED', 'HIDDEN', 'ARCHIVED')),
    CONSTRAINT ck_exam_generated CHECK ((exam_type = 'GENERATED') = (status IS NULL)),
    -- FR-605: nhân bản để sửa đề trong kho; đề tự sinh không nhân bản (BR-32).
    CONSTRAINT ck_exam_clone CHECK (exam_type <> 'GENERATED' OR cloned_from_id IS NULL),
    CONSTRAINT ck_exam_minutes CHECK (vocabulary_minutes > 0 AND grammar_reading_minutes > 0 AND listening_minutes > 0),
    CONSTRAINT ck_exam_title CHECK (btrim(title) <> ''),
    CONSTRAINT ck_exam_published CHECK (exam_type = 'GENERATED' OR (status = 'DRAFT') = (published_at IS NULL)),
    CONSTRAINT ck_exam_reviewed CHECK ((reviewed_by IS NULL) = (reviewed_at IS NULL)),
    CONSTRAINT ck_exam_hidden CHECK (
        (status IS NOT DISTINCT FROM 'HIDDEN') = (num_nonnulls(hidden_by, hidden_at, hidden_reason) = 3)
        AND num_nonnulls(hidden_by, hidden_at, hidden_reason) IN (0, 3)),
    CONSTRAINT uq_exam_level_key UNIQUE (exam_id, level_code)
);
CREATE INDEX ix_exam_bank ON exam (level_code, exam_type) WHERE status = 'PUBLISHED';     -- kho đề (FR-607)
CREATE INDEX ix_exam_review_queue ON exam (published_at) WHERE status = 'PUBLISHED' AND reviewed_at IS NULL;  -- FR-610

-- 13. Câu trong đề. Hai khóa ngoại ghép bảo đảm câu cùng cấp với đề (BR-23 ý 4) và câu
--     đứng đúng phần của nó; bài tập ngữ pháp (không có cấp/phần) không vào được đề.
CREATE TABLE exam_question (
    exam_id       BIGINT       NOT NULL,
    question_id   BIGINT       NOT NULL,
    level_code    VARCHAR(5)   NOT NULL,
    section_code  VARCHAR(20)  NOT NULL,
    sort_order    SMALLINT     NOT NULL,
    PRIMARY KEY (exam_id, question_id),
    CONSTRAINT fk_exam_question_exam FOREIGN KEY (exam_id, level_code)
        REFERENCES exam (exam_id, level_code) ON DELETE CASCADE,
    CONSTRAINT fk_exam_question_question FOREIGN KEY (question_id, level_code, section_code)
        REFERENCES question (question_id, level_code, section_code),
    CONSTRAINT ck_exam_question_sort CHECK (sort_order > 0),
    CONSTRAINT uq_exam_question_sort UNIQUE (exam_id, section_code, sort_order)
);
CREATE INDEX ix_exam_question_question ON exam_question (question_id);   -- BR-24 ý 7: đề nào chứa câu bị gỡ

-- 14. Lượt làm đề (6.4, BR-26). Ở chế độ Thi thử, phần sau bắt đầu ngay khi phần trước nộp:
--     lưu lúc nộp phần 1 và phần 2; phần 3 nộp = finished_at. Điểm không lưu (v_exam_attempt_score).
CREATE TABLE exam_attempt (
    exam_attempt_id      BIGINT        GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    learner_id           BIGINT        NOT NULL CONSTRAINT fk_exam_attempt_learner REFERENCES user_account,
    exam_id              BIGINT        NOT NULL CONSTRAINT fk_exam_attempt_exam REFERENCES exam,
    mode                 VARCHAR(10)   NOT NULL,           -- PRACTICE: Luyện; MOCK: Thi thử
    status               VARCHAR(12)   NOT NULL DEFAULT 'IN_PROGRESS',
    started_at           TIMESTAMPTZ   NOT NULL DEFAULT now(),
    part1_submitted_at   TIMESTAMPTZ,
    part2_submitted_at   TIMESTAMPTZ,
    finished_at          TIMESTAMPTZ,                       -- nộp phần cuối hoặc bỏ lượt
    xp_awarded           SMALLINT      NOT NULL DEFAULT 0,  -- BR-17: ghi lúc nộp
    CONSTRAINT ck_exam_attempt_mode CHECK (mode IN ('PRACTICE', 'MOCK')),
    CONSTRAINT ck_exam_attempt_status CHECK (status IN ('IN_PROGRESS', 'SUBMITTED', 'ABANDONED')),
    CONSTRAINT ck_exam_attempt_finished CHECK ((status = 'IN_PROGRESS') = (finished_at IS NULL)),
    CONSTRAINT ck_exam_attempt_parts CHECK (
        (mode = 'MOCK' OR num_nonnulls(part1_submitted_at, part2_submitted_at) = 0)
        AND started_at <= part1_submitted_at AND part1_submitted_at <= part2_submitted_at
        AND (part2_submitted_at IS NULL OR part1_submitted_at IS NOT NULL)
        AND finished_at >= started_at),
    CONSTRAINT ck_exam_attempt_xp CHECK (xp_awarded >= 0 AND (status = 'SUBMITTED' OR xp_awarded = 0)),  -- BR-26
    CONSTRAINT uq_exam_attempt_exam_key UNIQUE (exam_attempt_id, exam_id),        -- đích khóa ngoại ghép của exam_answer
    CONSTRAINT uq_exam_attempt_learner_key UNIQUE (exam_attempt_id, learner_id)   -- đích khóa ngoại ghép của submission
);
-- BR-26: mỗi người tối đa một lượt IN_PROGRESS cho một đề ở mỗi chế độ.
CREATE UNIQUE INDEX ux_exam_attempt_open ON exam_attempt (learner_id, exam_id, mode) WHERE status = 'IN_PROGRESS';
CREATE INDEX ix_exam_attempt_learner ON exam_attempt (learner_id, started_at);   -- lịch sử lượt, streak, bài giao
CREATE INDEX ix_exam_attempt_exam ON exam_attempt (exam_id);

-- 15. Đáp án đã chọn, lưu ngay khi chọn (FR-607). Ba khóa ngoại ghép: exam_id phải đúng đề của lượt,
--     câu phải nằm trong đề đó, lựa chọn phải thuộc câu đó.
CREATE TABLE exam_answer (
    exam_attempt_id  BIGINT       NOT NULL,
    exam_id          BIGINT       NOT NULL,
    question_id      BIGINT       NOT NULL,
    option_no        SMALLINT     NOT NULL,
    answered_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
    PRIMARY KEY (exam_attempt_id, question_id),
    CONSTRAINT fk_exam_answer_attempt FOREIGN KEY (exam_attempt_id, exam_id)
        REFERENCES exam_attempt (exam_attempt_id, exam_id) ON DELETE CASCADE,
    CONSTRAINT fk_exam_answer_question FOREIGN KEY (exam_id, question_id) REFERENCES exam_question (exam_id, question_id),
    CONSTRAINT fk_exam_answer_option FOREIGN KEY (question_id, option_no) REFERENCES question_option (question_id, option_no)
);

-- =====================================================================
-- BF-02 Tiến độ học
-- =====================================================================

-- 16. Mức thuộc 1–5 và hạn ôn (BR-12, BR-13). Không có dòng = mức 0 (chưa học).
CREATE TABLE mastery (
    learner_id     BIGINT       NOT NULL CONSTRAINT fk_mastery_learner REFERENCES user_account,
    item_id        BIGINT       NOT NULL CONSTRAINT fk_mastery_item REFERENCES study_item,
    mastery_level  SMALLINT     NOT NULL,
    due_on         DATE         NOT NULL,     -- hạn ôn: ngày theo giờ Việt Nam (NFR-06)
    updated_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    PRIMARY KEY (learner_id, item_id),
    CONSTRAINT ck_mastery_level CHECK (mastery_level BETWEEN 1 AND 5)
);
CREATE INDEX ix_mastery_due ON mastery (learner_id, due_on);    -- hàng đợi ôn hôm nay (FR-403)

-- 17. Lượt luyện (mục 3): một lượt viết, một câu quiz, một lượt ôn ngữ pháp.
--     Lượt nộp đề nằm ở exam_attempt.
CREATE TABLE practice_attempt (
    practice_attempt_id  BIGINT        GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    learner_id           BIGINT        NOT NULL CONSTRAINT fk_practice_attempt_learner REFERENCES user_account,
    client_attempt_id    UUID          NOT NULL,      -- NFR-03: gửi lặp không tạo bản ghi trùng
    activity             VARCHAR(15)   NOT NULL,
    item_id              BIGINT        NOT NULL CONSTRAINT fk_practice_attempt_item REFERENCES study_item,
    grammar_version_id   BIGINT        CONSTRAINT fk_practice_attempt_grammar REFERENCES grammar_version,
    is_passed            BOOLEAN,                     -- BR-35; NULL với lượt Tô (không xét đạt)
    stroke_error_count   SMALLINT,                    -- BR-14, chỉ lượt viết
    used_hint            BOOLEAN,                     -- BR-14, chỉ lượt viết
    xp_awarded           SMALLINT      NOT NULL DEFAULT 0,   -- BR-17: ghi lúc chấm
    practiced_at         TIMESTAMPTZ   NOT NULL DEFAULT now(),
    CONSTRAINT ck_practice_attempt_activity CHECK (activity IN (
        'TRACE', 'RECALL', 'CHALLENGE', 'LISTEN_WRITE', 'WORD_WRITE', 'QUIZ', 'GRAMMAR')),
    CONSTRAINT ck_practice_attempt_grammar CHECK ((activity = 'GRAMMAR') = (grammar_version_id IS NOT NULL)),
    CONSTRAINT ck_practice_attempt_passed CHECK ((activity = 'TRACE') = (is_passed IS NULL)),
    CONSTRAINT ck_practice_attempt_writing CHECK (
        num_nonnulls(stroke_error_count, used_hint) =
        CASE WHEN activity IN ('TRACE', 'RECALL', 'CHALLENGE', 'LISTEN_WRITE', 'WORD_WRITE') THEN 2 ELSE 0 END),
    -- BR-14: lượt viết đạt khi tổng nét sai ≤ 2 và không xem gợi ý
    CONSTRAINT ck_practice_attempt_write_pass CHECK (
        is_passed IS NOT TRUE OR stroke_error_count IS NULL OR (stroke_error_count <= 2 AND NOT used_hint)),
    CONSTRAINT ck_practice_attempt_numbers CHECK (stroke_error_count >= 0 AND xp_awarded >= 0),
    CONSTRAINT uq_practice_attempt_client UNIQUE (learner_id, client_attempt_id)
);
CREATE INDEX ix_practice_attempt_learner_time ON practice_attempt (learner_id, practiced_at);       -- streak, thống kê
CREATE INDEX ix_practice_attempt_item ON practice_attempt (learner_id, item_id, practiced_at);       -- BR-17, BR-31

-- =====================================================================
-- BF-05 Giáo viên và lớp học
-- =====================================================================

-- 18. Đơn giáo viên; đơn APPROVED đồng thời là hồ sơ trên bảng giáo viên (BR-29).
CREATE TABLE teacher_application (
    application_id         BIGINT         GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    applicant_id           BIGINT         NOT NULL CONSTRAINT fk_teacher_application_applicant REFERENCES user_account,
    status                 VARCHAR(10)    NOT NULL DEFAULT 'PENDING',
    experience             VARCHAR(2000)  NOT NULL,
    certificate            VARCHAR(200),             -- ví dụ JLPT N2
    specialty              VARCHAR(200)   NOT NULL,  -- chuyên môn (Q-06)
    region                 VARCHAR(100)   NOT NULL,  -- khu vực (Q-06)
    contact_channel        VARCHAR(300)   NOT NULL,
    is_experience_public   BOOLEAN        NOT NULL DEFAULT TRUE,   -- BR-29
    is_certificate_public  BOOLEAN        NOT NULL DEFAULT TRUE,
    is_contact_public      BOOLEAN        NOT NULL DEFAULT TRUE,
    submitted_at           TIMESTAMPTZ    NOT NULL DEFAULT now(),
    decided_by             BIGINT         CONSTRAINT fk_teacher_application_decider REFERENCES user_account,
    decided_at             TIMESTAMPTZ,
    decision_reason        VARCHAR(1000),            -- lý do từ chối hoặc tạm ngưng gần nhất
    CONSTRAINT ck_teacher_application_status CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'WITHDRAWN', 'SUSPENDED')),
    CONSTRAINT ck_teacher_application_decided CHECK (
        (status IN ('PENDING', 'WITHDRAWN')) = (decided_by IS NULL) AND (decided_by IS NULL) = (decided_at IS NULL)),
    CONSTRAINT ck_teacher_application_reason CHECK (
        (status IN ('REJECTED', 'SUSPENDED')) = (decision_reason IS NOT NULL AND btrim(decision_reason) <> ''))
);
-- BR-28: không nộp đơn mới khi đang có đơn PENDING, APPROVED hoặc SUSPENDED.
CREATE UNIQUE INDEX ux_teacher_application_live ON teacher_application (applicant_id)
    WHERE status IN ('PENDING', 'APPROVED', 'SUSPENDED');
CREATE INDEX ix_teacher_application_applicant ON teacher_application (applicant_id);

-- 19. Lớp học (BR-30).
CREATE TABLE classroom (
    classroom_id  BIGINT        GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    teacher_id    BIGINT        NOT NULL CONSTRAINT fk_classroom_teacher REFERENCES user_account,
    class_name    VARCHAR(100)  NOT NULL,
    description   VARCHAR(500),
    join_code     CHAR(6)       NOT NULL,             -- đổi mã thì mã cũ hết hiệu lực
    status        VARCHAR(10)   NOT NULL DEFAULT 'ACTIVE',
    created_at    TIMESTAMPTZ   NOT NULL DEFAULT now(),
    archived_at   TIMESTAMPTZ,
    CONSTRAINT ck_classroom_status CHECK (status IN ('ACTIVE', 'ARCHIVED')),
    CONSTRAINT ck_classroom_name CHECK (btrim(class_name) <> ''),
    CONSTRAINT ck_classroom_join_code CHECK (join_code ~ '^[A-Z0-9]{6}$'),
    CONSTRAINT ck_classroom_archived CHECK ((status = 'ARCHIVED') = (archived_at IS NOT NULL))
);
CREATE UNIQUE INDEX ux_classroom_join_code ON classroom (join_code);
CREATE INDEX ix_classroom_teacher ON classroom (teacher_id);

-- 20. Thành viên lớp (BR-33). LEFT: đã rời; REMOVED: bị Teacher xóa. Bị xóa thì bị chặn vào lại
--     (is_blocked) cho tới khi Teacher bỏ chặn; bỏ chặn không đưa học viên trở lại lớp.
CREATE TABLE class_member (
    classroom_id  BIGINT       NOT NULL CONSTRAINT fk_class_member_classroom REFERENCES classroom,
    learner_id    BIGINT       NOT NULL CONSTRAINT fk_class_member_learner REFERENCES user_account,
    status        VARCHAR(10)  NOT NULL DEFAULT 'ACTIVE',
    is_blocked    BOOLEAN      NOT NULL DEFAULT FALSE,
    joined_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    left_at       TIMESTAMPTZ,
    PRIMARY KEY (classroom_id, learner_id),
    CONSTRAINT ck_class_member_status CHECK (status IN ('ACTIVE', 'LEFT', 'REMOVED')),
    CONSTRAINT ck_class_member_left CHECK ((status = 'ACTIVE') = (left_at IS NULL)),
    CONSTRAINT ck_class_member_blocked CHECK (NOT is_blocked OR status = 'REMOVED')
);
CREATE INDEX ix_class_member_learner ON class_member (learner_id);

-- 21. Bài giao (BR-31, BR-32).
CREATE TABLE assignment (
    assignment_id    BIGINT        GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    classroom_id     BIGINT        NOT NULL CONSTRAINT fk_assignment_classroom REFERENCES classroom,
    assignment_type  VARCHAR(20)   NOT NULL,      -- KANA_SET, KANJI_SET, GRAMMAR_SET, EXAM, GENERATED_EXAM
    title            VARCHAR(200)  NOT NULL,
    exam_id          BIGINT        CONSTRAINT fk_assignment_exam REFERENCES exam,
    due_at           TIMESTAMPTZ   NOT NULL,
    status           VARCHAR(10)   NOT NULL DEFAULT 'OPEN',
    assigned_at      TIMESTAMPTZ   NOT NULL DEFAULT now(),
    closed_at        TIMESTAMPTZ,
    CONSTRAINT ck_assignment_type CHECK (assignment_type IN ('KANA_SET', 'KANJI_SET', 'GRAMMAR_SET', 'EXAM', 'GENERATED_EXAM')),
    CONSTRAINT ck_assignment_exam CHECK ((assignment_type IN ('EXAM', 'GENERATED_EXAM')) = (exam_id IS NOT NULL)),
    CONSTRAINT ck_assignment_status CHECK (status IN ('OPEN', 'CLOSED')),
    CONSTRAINT ck_assignment_title CHECK (btrim(title) <> ''),
    CONSTRAINT ck_assignment_due CHECK (due_at > assigned_at),               -- BR-31 ý 1
    CONSTRAINT ck_assignment_closed CHECK ((status = 'CLOSED') = (closed_at IS NOT NULL)),
    CONSTRAINT uq_assignment_classroom_key UNIQUE (assignment_id, classroom_id)
);
-- BR-32 ý 5: đề tự sinh chỉ thuộc một bài giao.
CREATE UNIQUE INDEX ux_assignment_generated_exam ON assignment (exam_id) WHERE assignment_type = 'GENERATED_EXAM';
CREATE INDEX ix_assignment_classroom ON assignment (classroom_id, status);

-- 22. Chữ hoặc điểm ngữ pháp trong bộ bài giao (bảng giao M:N — [W] ch.10, [K] Jaywalking).
CREATE TABLE assignment_item (
    assignment_id  BIGINT  NOT NULL CONSTRAINT fk_assignment_item_assignment REFERENCES assignment ON DELETE CASCADE,
    item_id        BIGINT  NOT NULL CONSTRAINT fk_assignment_item_item REFERENCES study_item,
    PRIMARY KEY (assignment_id, item_id)
);

-- 23. Bài làm của học viên (6.6). Khóa ngoại ghép bảo đảm học viên là thành viên lớp
--     của bài giao (BR-33). Cờ "Trễ" không lưu: = submitted_at > due_at (v_submission).
--     Bài giao đề trỏ tới lượt làm đề của chính học viên đó (exam_attempt_id).
CREATE TABLE submission (
    assignment_id    BIGINT         NOT NULL,
    classroom_id     BIGINT         NOT NULL,
    learner_id       BIGINT         NOT NULL,
    exam_attempt_id  BIGINT,
    status           VARCHAR(12)    NOT NULL DEFAULT 'NOT_STARTED',
    started_at       TIMESTAMPTZ,
    submitted_at     TIMESTAMPTZ,
    teacher_comment  VARCHAR(1000),
    commented_at     TIMESTAMPTZ,
    PRIMARY KEY (assignment_id, learner_id),
    CONSTRAINT fk_submission_assignment FOREIGN KEY (assignment_id, classroom_id)
        REFERENCES assignment (assignment_id, classroom_id) ON DELETE CASCADE,
    CONSTRAINT fk_submission_member FOREIGN KEY (classroom_id, learner_id)
        REFERENCES class_member (classroom_id, learner_id),
    CONSTRAINT fk_submission_attempt FOREIGN KEY (exam_attempt_id, learner_id)
        REFERENCES exam_attempt (exam_attempt_id, learner_id),
    CONSTRAINT ck_submission_attempt CHECK (exam_attempt_id IS NULL OR status <> 'NOT_STARTED'),
    CONSTRAINT ck_submission_status CHECK (status IN ('NOT_STARTED', 'IN_PROGRESS', 'SUBMITTED', 'MISSED')),
    CONSTRAINT ck_submission_submitted CHECK ((status = 'SUBMITTED') = (submitted_at IS NOT NULL)),
    CONSTRAINT ck_submission_started CHECK (status <> 'IN_PROGRESS' OR started_at IS NOT NULL),
    CONSTRAINT ck_submission_comment CHECK ((teacher_comment IS NULL) = (commented_at IS NULL))
);
CREATE INDEX ix_submission_learner ON submission (learner_id, status);      -- bài giao của tôi (FR-708)
CREATE INDEX ix_submission_member ON submission (classroom_id, learner_id);

-- =====================================================================
-- Báo lỗi nội dung (BF-03) và nhật ký thao tác (BF-01)
-- =====================================================================

-- 24. Báo lỗi (BR-21): trỏ tới đúng một trong: mục học (kanji, từ, điểm ngữ pháp), câu hỏi, đề.
--     Ba khóa ngoại thật + CHECK đúng một ([K] Polymorphic Associations).
CREATE TABLE content_report (
    report_id     BIGINT         GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    reporter_id   BIGINT         NOT NULL CONSTRAINT fk_content_report_reporter REFERENCES user_account,
    item_id       BIGINT         CONSTRAINT fk_content_report_item REFERENCES study_item,
    question_id   BIGINT         CONSTRAINT fk_content_report_question REFERENCES question,
    exam_id       BIGINT         CONSTRAINT fk_content_report_exam REFERENCES exam,
    description   VARCHAR(1000)  NOT NULL,
    status        VARCHAR(10)    NOT NULL DEFAULT 'OPEN',
    created_at    TIMESTAMPTZ    NOT NULL DEFAULT now(),
    handled_by    BIGINT         CONSTRAINT fk_content_report_handler REFERENCES user_account,
    handled_at    TIMESTAMPTZ,
    handler_note  VARCHAR(1000),
    CONSTRAINT ck_content_report_target CHECK (num_nonnulls(item_id, question_id, exam_id) = 1),
    CONSTRAINT ck_content_report_status CHECK (status IN ('OPEN', 'RESOLVED', 'DISMISSED')),
    CONSTRAINT ck_content_report_description CHECK (btrim(description) <> ''),
    -- BR-21: xử lý phải có người xử lý và ghi chú
    CONSTRAINT ck_content_report_handled CHECK (
        (status = 'OPEN') = (handled_by IS NULL) AND (handled_by IS NULL) = (handled_at IS NULL)
        AND (status = 'OPEN' OR (handler_note IS NOT NULL AND btrim(handler_note) <> '')))
);
-- BR-21: mỗi người tối đa một báo lỗi OPEN cho một nội dung.
CREATE UNIQUE INDEX ux_content_report_open
    ON content_report (reporter_id, item_id, question_id, exam_id) NULLS NOT DISTINCT WHERE status = 'OPEN';
CREATE INDEX ix_content_report_queue ON content_report (created_at) WHERE status = 'OPEN';   -- FR-807, FR-808

-- 25. Nhật ký thao tác quản trị (BR-34). Đối tượng là đúng một trong 6 loại (khóa ngoại thật).
--     Ứng dụng chỉ được thêm và đọc (roles.sql); job xóa dòng quá 180 ngày chạy bằng tài khoản quản trị.
CREATE TABLE audit_log (
    audit_log_id               BIGINT         GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    actor_id                   BIGINT         NOT NULL CONSTRAINT fk_audit_log_actor REFERENCES user_account,
    action                     VARCHAR(20)    NOT NULL,
    target_user_id             BIGINT         CONSTRAINT fk_audit_log_user REFERENCES user_account,
    target_application_id      BIGINT         CONSTRAINT fk_audit_log_application REFERENCES teacher_application,
    target_exam_id             BIGINT         CONSTRAINT fk_audit_log_exam REFERENCES exam,
    target_grammar_version_id  BIGINT         CONSTRAINT fk_audit_log_grammar_version REFERENCES grammar_version,
    target_question_id         BIGINT         CONSTRAINT fk_audit_log_question REFERENCES question,
    target_question_group_id   BIGINT         CONSTRAINT fk_audit_log_question_group REFERENCES question_group,
    reason                     VARCHAR(1000),
    created_at                 TIMESTAMPTZ    NOT NULL DEFAULT now(),
    CONSTRAINT ck_audit_log_action CHECK (action IN (
        'CREATE_ACCOUNT', 'DEACTIVATE', 'REACTIVATE', 'UNLOCK', 'APPROVE', 'REJECT', 'SUSPEND', 'RESTORE',
        'PUBLISH', 'MARK_REVIEWED', 'TAKE_DOWN', 'ARCHIVE')),
    CONSTRAINT ck_audit_log_target CHECK (num_nonnulls(target_user_id, target_application_id, target_exam_id,
        target_grammar_version_id, target_question_id, target_question_group_id) = 1)
);
CREATE INDEX ix_audit_log_time ON audit_log (created_at);               -- FR-111 lọc theo thời gian; xóa sau 180 ngày
CREATE INDEX ix_audit_log_actor ON audit_log (actor_id, created_at);    -- FR-111 lọc theo người làm

-- =====================================================================
-- View: thuộc tính suy ra ([W] ch.8 derived attributes — tính, không lưu)
-- =====================================================================

-- Giáo viên = Learner ACTIVE có đơn APPROVED (BR-02, BR-28). Trường không công khai bị ẩn (BR-29).
CREATE VIEW v_teacher AS
SELECT a.applicant_id AS teacher_id, a.application_id, u.full_name, a.specialty, a.region,
       CASE WHEN a.is_experience_public THEN a.experience END AS experience,
       CASE WHEN a.is_certificate_public THEN a.certificate END AS certificate,
       CASE WHEN a.is_contact_public THEN a.contact_channel END AS contact_channel
FROM teacher_application a
JOIN user_account u ON u.user_id = a.applicant_id
WHERE a.status = 'APPROVED' AND u.status = 'ACTIVE';

-- Tổng XP và cấp người học (BR-17): cấp = phần nguyên (XP ÷ 500) + 1.
CREATE VIEW v_learner_xp AS
SELECT learner_id, sum(xp)::int AS total_xp, (sum(xp) / 500 + 1)::int AS learner_level
FROM (SELECT learner_id, xp_awarded AS xp FROM practice_attempt
      UNION ALL
      SELECT learner_id, xp_awarded FROM exam_attempt) t
GROUP BY learner_id;

-- Streak hiện tại và kỷ lục (BR-16): ngày theo giờ Việt Nam có ít nhất một lượt luyện.
-- Chuỗi còn là "hiện tại" nếu ngày cuối là hôm nay hoặc hôm qua.
CREATE VIEW v_learner_streak AS
WITH days AS (
    SELECT learner_id, vn_date(practiced_at) AS d FROM practice_attempt
    UNION
    SELECT learner_id, vn_date(finished_at) FROM exam_attempt WHERE status = 'SUBMITTED'
), runs AS (
    SELECT learner_id, max(d) AS last_day, count(*)::int AS run_length
    FROM (SELECT learner_id, d, d - (row_number() OVER (PARTITION BY learner_id ORDER BY d))::int AS grp FROM days) x
    GROUP BY learner_id, grp
)
SELECT learner_id,
       coalesce(max(run_length) FILTER (WHERE last_day >= vn_date(now()) - 1), 0) AS current_streak,
       max(run_length) AS best_streak
FROM runs GROUP BY learner_id;

-- Hàng đợi ôn hôm nay (FR-403, BR-13): điểm ngữ pháp không còn phiên bản PUBLISHED thì ra khỏi hàng đợi.
CREATE VIEW v_due_item AS
SELECT m.learner_id, m.item_id, s.item_type, m.mastery_level, m.due_on
FROM mastery m
JOIN study_item s ON s.item_id = m.item_id
WHERE m.due_on <= vn_date(now())
  AND (s.item_type <> 'GRAMMAR'
       OR EXISTS (SELECT 1 FROM grammar_version v WHERE v.item_id = m.item_id AND v.status = 'PUBLISHED'));

-- % thuộc (BR-18): mỗi chủ đề, mỗi cấp N5/N4 (kanji + từ), mỗi bảng kana. Thuộc = mức ≥ 4.
CREATE VIEW v_learner_progress AS
WITH scope AS (
    SELECT 'TOPIC' AS scope_type, topic_id::text AS scope_key, item_id FROM study_item WHERE topic_id IS NOT NULL
    UNION ALL
    SELECT 'LEVEL', level_code, item_id FROM study_item WHERE item_type IN ('KANJI', 'WORD')
    UNION ALL
    SELECT 'KANA_TABLE', script, item_id FROM study_item WHERE item_type = 'KANA' AND kana_group <> 'COMBO'
), total AS (
    SELECT scope_type, scope_key, count(*) AS item_count FROM scope GROUP BY scope_type, scope_key
)
SELECT m.learner_id, s.scope_type, s.scope_key, t.item_count::int AS item_count,
       (count(*) FILTER (WHERE m.mastery_level >= 4))::int AS mastered_count,
       floor(100.0 * count(*) FILTER (WHERE m.mastery_level >= 4) / t.item_count)::int AS percent
FROM mastery m
JOIN scope s ON s.item_id = m.item_id
JOIN total t ON t.scope_type = s.scope_type AND t.scope_key = s.scope_key
GROUP BY m.learner_id, s.scope_type, s.scope_key, t.item_count;

-- Điểm lượt làm đề (BR-25): hai phần đầu quy về 0–120, Nghe 0–60, làm tròn tới số nguyên.
-- Đỗ khi tổng ≥ 80 (N5) hoặc ≥ 90 (N4), hai phần đầu ≥ 38, Nghe ≥ 19; chỉ báo ở chế độ Thi thử.
-- Dùng NUMERIC, không FLOAT ([K] Rounding Errors).
CREATE VIEW v_exam_attempt_score AS
WITH counted AS (
    SELECT a.exam_attempt_id,
           count(*) FILTER (WHERE eq.section_code <> 'LISTENING') AS language_total,
           count(*) FILTER (WHERE eq.section_code <> 'LISTENING' AND o.is_correct) AS language_correct,
           count(*) FILTER (WHERE eq.section_code = 'LISTENING') AS listening_total,
           count(*) FILTER (WHERE eq.section_code = 'LISTENING' AND o.is_correct) AS listening_correct
    FROM exam_attempt a
    JOIN exam_question eq ON eq.exam_id = a.exam_id
    LEFT JOIN exam_answer ans ON ans.exam_attempt_id = a.exam_attempt_id AND ans.question_id = eq.question_id
    LEFT JOIN question_option o ON o.question_id = ans.question_id AND o.option_no = ans.option_no
    WHERE a.status = 'SUBMITTED'
    GROUP BY a.exam_attempt_id
), scored AS (
    SELECT a.exam_attempt_id, a.learner_id, a.exam_id, a.mode, e.exam_type, e.level_code, a.finished_at,
           c.language_correct, c.language_total, c.listening_correct, c.listening_total,
           round(c.language_correct::numeric * 120 / NULLIF(c.language_total, 0))::int AS language_score,
           round(c.listening_correct::numeric * 60 / NULLIF(c.listening_total, 0))::int AS listening_score
    FROM counted c
    JOIN exam_attempt a ON a.exam_attempt_id = c.exam_attempt_id
    JOIN exam e ON e.exam_id = a.exam_id
)
SELECT *, language_score + listening_score AS total_score,
       CASE WHEN mode = 'MOCK' THEN
            language_score + listening_score >= CASE level_code WHEN 'N5' THEN 80 ELSE 90 END
            AND language_score >= 38 AND listening_score >= 19
       END AS is_passed,                        -- NULL ở chế độ Luyện (BR-26)
       (exam_type <> 'FULL') AS is_provisional  -- đề rút gọn: "đỗ/trượt dự kiến" (P-10)
FROM scored;

-- Bài làm kèm cờ "Trễ" (BR-31 ý 3).
CREATE VIEW v_submission AS
SELECT s.*, a.due_at, (s.submitted_at > a.due_at) AS is_late
FROM submission s
JOIN assignment a ON a.assignment_id = s.assignment_id;


-- V002__seed_kana.sql — dữ liệu bảng kana (mục 3 của requirement v1.3).
-- Mỗi bảng: 46 chữ cơ bản (BASIC) + 25 chữ có dấu ゛゜ (VOICED) là mục học.
-- Romaji theo Hepburn. Dữ liệu nét: file KanjiVG đặt tên theo mã Unicode 5 chữ số hex (あ = 03042.svg).
INSERT INTO study_item (item_type, item_text, level_code, script, kana_group, romaji, row_no, col_no, stroke_svg_key) VALUES
    ('KANA', 'あ', 'INTRO', 'HIRAGANA', 'BASIC', 'a', 1, 1, 'kanjivg/03042.svg'),
    ('KANA', 'い', 'INTRO', 'HIRAGANA', 'BASIC', 'i', 1, 2, 'kanjivg/03044.svg'),
    ('KANA', 'う', 'INTRO', 'HIRAGANA', 'BASIC', 'u', 1, 3, 'kanjivg/03046.svg'),
    ('KANA', 'え', 'INTRO', 'HIRAGANA', 'BASIC', 'e', 1, 4, 'kanjivg/03048.svg'),
    ('KANA', 'お', 'INTRO', 'HIRAGANA', 'BASIC', 'o', 1, 5, 'kanjivg/0304a.svg'),
    ('KANA', 'か', 'INTRO', 'HIRAGANA', 'BASIC', 'ka', 2, 1, 'kanjivg/0304b.svg'),
    ('KANA', 'き', 'INTRO', 'HIRAGANA', 'BASIC', 'ki', 2, 2, 'kanjivg/0304d.svg'),
    ('KANA', 'く', 'INTRO', 'HIRAGANA', 'BASIC', 'ku', 2, 3, 'kanjivg/0304f.svg'),
    ('KANA', 'け', 'INTRO', 'HIRAGANA', 'BASIC', 'ke', 2, 4, 'kanjivg/03051.svg'),
    ('KANA', 'こ', 'INTRO', 'HIRAGANA', 'BASIC', 'ko', 2, 5, 'kanjivg/03053.svg'),
    ('KANA', 'さ', 'INTRO', 'HIRAGANA', 'BASIC', 'sa', 3, 1, 'kanjivg/03055.svg'),
    ('KANA', 'し', 'INTRO', 'HIRAGANA', 'BASIC', 'shi', 3, 2, 'kanjivg/03057.svg'),
    ('KANA', 'す', 'INTRO', 'HIRAGANA', 'BASIC', 'su', 3, 3, 'kanjivg/03059.svg'),
    ('KANA', 'せ', 'INTRO', 'HIRAGANA', 'BASIC', 'se', 3, 4, 'kanjivg/0305b.svg'),
    ('KANA', 'そ', 'INTRO', 'HIRAGANA', 'BASIC', 'so', 3, 5, 'kanjivg/0305d.svg'),
    ('KANA', 'た', 'INTRO', 'HIRAGANA', 'BASIC', 'ta', 4, 1, 'kanjivg/0305f.svg'),
    ('KANA', 'ち', 'INTRO', 'HIRAGANA', 'BASIC', 'chi', 4, 2, 'kanjivg/03061.svg'),
    ('KANA', 'つ', 'INTRO', 'HIRAGANA', 'BASIC', 'tsu', 4, 3, 'kanjivg/03064.svg'),
    ('KANA', 'て', 'INTRO', 'HIRAGANA', 'BASIC', 'te', 4, 4, 'kanjivg/03066.svg'),
    ('KANA', 'と', 'INTRO', 'HIRAGANA', 'BASIC', 'to', 4, 5, 'kanjivg/03068.svg'),
    ('KANA', 'な', 'INTRO', 'HIRAGANA', 'BASIC', 'na', 5, 1, 'kanjivg/0306a.svg'),
    ('KANA', 'に', 'INTRO', 'HIRAGANA', 'BASIC', 'ni', 5, 2, 'kanjivg/0306b.svg'),
    ('KANA', 'ぬ', 'INTRO', 'HIRAGANA', 'BASIC', 'nu', 5, 3, 'kanjivg/0306c.svg'),
    ('KANA', 'ね', 'INTRO', 'HIRAGANA', 'BASIC', 'ne', 5, 4, 'kanjivg/0306d.svg'),
    ('KANA', 'の', 'INTRO', 'HIRAGANA', 'BASIC', 'no', 5, 5, 'kanjivg/0306e.svg'),
    ('KANA', 'は', 'INTRO', 'HIRAGANA', 'BASIC', 'ha', 6, 1, 'kanjivg/0306f.svg'),
    ('KANA', 'ひ', 'INTRO', 'HIRAGANA', 'BASIC', 'hi', 6, 2, 'kanjivg/03072.svg'),
    ('KANA', 'ふ', 'INTRO', 'HIRAGANA', 'BASIC', 'fu', 6, 3, 'kanjivg/03075.svg'),
    ('KANA', 'へ', 'INTRO', 'HIRAGANA', 'BASIC', 'he', 6, 4, 'kanjivg/03078.svg'),
    ('KANA', 'ほ', 'INTRO', 'HIRAGANA', 'BASIC', 'ho', 6, 5, 'kanjivg/0307b.svg'),
    ('KANA', 'ま', 'INTRO', 'HIRAGANA', 'BASIC', 'ma', 7, 1, 'kanjivg/0307e.svg'),
    ('KANA', 'み', 'INTRO', 'HIRAGANA', 'BASIC', 'mi', 7, 2, 'kanjivg/0307f.svg'),
    ('KANA', 'む', 'INTRO', 'HIRAGANA', 'BASIC', 'mu', 7, 3, 'kanjivg/03080.svg'),
    ('KANA', 'め', 'INTRO', 'HIRAGANA', 'BASIC', 'me', 7, 4, 'kanjivg/03081.svg'),
    ('KANA', 'も', 'INTRO', 'HIRAGANA', 'BASIC', 'mo', 7, 5, 'kanjivg/03082.svg'),
    ('KANA', 'や', 'INTRO', 'HIRAGANA', 'BASIC', 'ya', 8, 1, 'kanjivg/03084.svg'),
    ('KANA', 'ゆ', 'INTRO', 'HIRAGANA', 'BASIC', 'yu', 8, 3, 'kanjivg/03086.svg'),
    ('KANA', 'よ', 'INTRO', 'HIRAGANA', 'BASIC', 'yo', 8, 5, 'kanjivg/03088.svg'),
    ('KANA', 'ら', 'INTRO', 'HIRAGANA', 'BASIC', 'ra', 9, 1, 'kanjivg/03089.svg'),
    ('KANA', 'り', 'INTRO', 'HIRAGANA', 'BASIC', 'ri', 9, 2, 'kanjivg/0308a.svg'),
    ('KANA', 'る', 'INTRO', 'HIRAGANA', 'BASIC', 'ru', 9, 3, 'kanjivg/0308b.svg'),
    ('KANA', 'れ', 'INTRO', 'HIRAGANA', 'BASIC', 're', 9, 4, 'kanjivg/0308c.svg'),
    ('KANA', 'ろ', 'INTRO', 'HIRAGANA', 'BASIC', 'ro', 9, 5, 'kanjivg/0308d.svg'),
    ('KANA', 'わ', 'INTRO', 'HIRAGANA', 'BASIC', 'wa', 10, 1, 'kanjivg/0308f.svg'),
    ('KANA', 'を', 'INTRO', 'HIRAGANA', 'BASIC', 'wo', 10, 5, 'kanjivg/03092.svg'),
    ('KANA', 'ん', 'INTRO', 'HIRAGANA', 'BASIC', 'n', 11, 1, 'kanjivg/03093.svg'),
    ('KANA', 'が', 'INTRO', 'HIRAGANA', 'VOICED', 'ga', 12, 1, 'kanjivg/0304c.svg'),
    ('KANA', 'ぎ', 'INTRO', 'HIRAGANA', 'VOICED', 'gi', 12, 2, 'kanjivg/0304e.svg'),
    ('KANA', 'ぐ', 'INTRO', 'HIRAGANA', 'VOICED', 'gu', 12, 3, 'kanjivg/03050.svg'),
    ('KANA', 'げ', 'INTRO', 'HIRAGANA', 'VOICED', 'ge', 12, 4, 'kanjivg/03052.svg'),
    ('KANA', 'ご', 'INTRO', 'HIRAGANA', 'VOICED', 'go', 12, 5, 'kanjivg/03054.svg'),
    ('KANA', 'ざ', 'INTRO', 'HIRAGANA', 'VOICED', 'za', 13, 1, 'kanjivg/03056.svg'),
    ('KANA', 'じ', 'INTRO', 'HIRAGANA', 'VOICED', 'ji', 13, 2, 'kanjivg/03058.svg'),
    ('KANA', 'ず', 'INTRO', 'HIRAGANA', 'VOICED', 'zu', 13, 3, 'kanjivg/0305a.svg'),
    ('KANA', 'ぜ', 'INTRO', 'HIRAGANA', 'VOICED', 'ze', 13, 4, 'kanjivg/0305c.svg'),
    ('KANA', 'ぞ', 'INTRO', 'HIRAGANA', 'VOICED', 'zo', 13, 5, 'kanjivg/0305e.svg'),
    ('KANA', 'だ', 'INTRO', 'HIRAGANA', 'VOICED', 'da', 14, 1, 'kanjivg/03060.svg'),
    ('KANA', 'ぢ', 'INTRO', 'HIRAGANA', 'VOICED', 'ji', 14, 2, 'kanjivg/03062.svg'),
    ('KANA', 'づ', 'INTRO', 'HIRAGANA', 'VOICED', 'zu', 14, 3, 'kanjivg/03065.svg'),
    ('KANA', 'で', 'INTRO', 'HIRAGANA', 'VOICED', 'de', 14, 4, 'kanjivg/03067.svg'),
    ('KANA', 'ど', 'INTRO', 'HIRAGANA', 'VOICED', 'do', 14, 5, 'kanjivg/03069.svg'),
    ('KANA', 'ば', 'INTRO', 'HIRAGANA', 'VOICED', 'ba', 15, 1, 'kanjivg/03070.svg'),
    ('KANA', 'び', 'INTRO', 'HIRAGANA', 'VOICED', 'bi', 15, 2, 'kanjivg/03073.svg'),
    ('KANA', 'ぶ', 'INTRO', 'HIRAGANA', 'VOICED', 'bu', 15, 3, 'kanjivg/03076.svg'),
    ('KANA', 'べ', 'INTRO', 'HIRAGANA', 'VOICED', 'be', 15, 4, 'kanjivg/03079.svg'),
    ('KANA', 'ぼ', 'INTRO', 'HIRAGANA', 'VOICED', 'bo', 15, 5, 'kanjivg/0307c.svg'),
    ('KANA', 'ぱ', 'INTRO', 'HIRAGANA', 'VOICED', 'pa', 16, 1, 'kanjivg/03071.svg'),
    ('KANA', 'ぴ', 'INTRO', 'HIRAGANA', 'VOICED', 'pi', 16, 2, 'kanjivg/03074.svg'),
    ('KANA', 'ぷ', 'INTRO', 'HIRAGANA', 'VOICED', 'pu', 16, 3, 'kanjivg/03077.svg'),
    ('KANA', 'ぺ', 'INTRO', 'HIRAGANA', 'VOICED', 'pe', 16, 4, 'kanjivg/0307a.svg'),
    ('KANA', 'ぽ', 'INTRO', 'HIRAGANA', 'VOICED', 'po', 16, 5, 'kanjivg/0307d.svg'),
    ('KANA', 'ア', 'INTRO', 'KATAKANA', 'BASIC', 'a', 1, 1, 'kanjivg/030a2.svg'),
    ('KANA', 'イ', 'INTRO', 'KATAKANA', 'BASIC', 'i', 1, 2, 'kanjivg/030a4.svg'),
    ('KANA', 'ウ', 'INTRO', 'KATAKANA', 'BASIC', 'u', 1, 3, 'kanjivg/030a6.svg'),
    ('KANA', 'エ', 'INTRO', 'KATAKANA', 'BASIC', 'e', 1, 4, 'kanjivg/030a8.svg'),
    ('KANA', 'オ', 'INTRO', 'KATAKANA', 'BASIC', 'o', 1, 5, 'kanjivg/030aa.svg'),
    ('KANA', 'カ', 'INTRO', 'KATAKANA', 'BASIC', 'ka', 2, 1, 'kanjivg/030ab.svg'),
    ('KANA', 'キ', 'INTRO', 'KATAKANA', 'BASIC', 'ki', 2, 2, 'kanjivg/030ad.svg'),
    ('KANA', 'ク', 'INTRO', 'KATAKANA', 'BASIC', 'ku', 2, 3, 'kanjivg/030af.svg'),
    ('KANA', 'ケ', 'INTRO', 'KATAKANA', 'BASIC', 'ke', 2, 4, 'kanjivg/030b1.svg'),
    ('KANA', 'コ', 'INTRO', 'KATAKANA', 'BASIC', 'ko', 2, 5, 'kanjivg/030b3.svg'),
    ('KANA', 'サ', 'INTRO', 'KATAKANA', 'BASIC', 'sa', 3, 1, 'kanjivg/030b5.svg'),
    ('KANA', 'シ', 'INTRO', 'KATAKANA', 'BASIC', 'shi', 3, 2, 'kanjivg/030b7.svg'),
    ('KANA', 'ス', 'INTRO', 'KATAKANA', 'BASIC', 'su', 3, 3, 'kanjivg/030b9.svg'),
    ('KANA', 'セ', 'INTRO', 'KATAKANA', 'BASIC', 'se', 3, 4, 'kanjivg/030bb.svg'),
    ('KANA', 'ソ', 'INTRO', 'KATAKANA', 'BASIC', 'so', 3, 5, 'kanjivg/030bd.svg'),
    ('KANA', 'タ', 'INTRO', 'KATAKANA', 'BASIC', 'ta', 4, 1, 'kanjivg/030bf.svg'),
    ('KANA', 'チ', 'INTRO', 'KATAKANA', 'BASIC', 'chi', 4, 2, 'kanjivg/030c1.svg'),
    ('KANA', 'ツ', 'INTRO', 'KATAKANA', 'BASIC', 'tsu', 4, 3, 'kanjivg/030c4.svg'),
    ('KANA', 'テ', 'INTRO', 'KATAKANA', 'BASIC', 'te', 4, 4, 'kanjivg/030c6.svg'),
    ('KANA', 'ト', 'INTRO', 'KATAKANA', 'BASIC', 'to', 4, 5, 'kanjivg/030c8.svg'),
    ('KANA', 'ナ', 'INTRO', 'KATAKANA', 'BASIC', 'na', 5, 1, 'kanjivg/030ca.svg'),
    ('KANA', 'ニ', 'INTRO', 'KATAKANA', 'BASIC', 'ni', 5, 2, 'kanjivg/030cb.svg'),
    ('KANA', 'ヌ', 'INTRO', 'KATAKANA', 'BASIC', 'nu', 5, 3, 'kanjivg/030cc.svg'),
    ('KANA', 'ネ', 'INTRO', 'KATAKANA', 'BASIC', 'ne', 5, 4, 'kanjivg/030cd.svg'),
    ('KANA', 'ノ', 'INTRO', 'KATAKANA', 'BASIC', 'no', 5, 5, 'kanjivg/030ce.svg'),
    ('KANA', 'ハ', 'INTRO', 'KATAKANA', 'BASIC', 'ha', 6, 1, 'kanjivg/030cf.svg'),
    ('KANA', 'ヒ', 'INTRO', 'KATAKANA', 'BASIC', 'hi', 6, 2, 'kanjivg/030d2.svg'),
    ('KANA', 'フ', 'INTRO', 'KATAKANA', 'BASIC', 'fu', 6, 3, 'kanjivg/030d5.svg'),
    ('KANA', 'ヘ', 'INTRO', 'KATAKANA', 'BASIC', 'he', 6, 4, 'kanjivg/030d8.svg'),
    ('KANA', 'ホ', 'INTRO', 'KATAKANA', 'BASIC', 'ho', 6, 5, 'kanjivg/030db.svg'),
    ('KANA', 'マ', 'INTRO', 'KATAKANA', 'BASIC', 'ma', 7, 1, 'kanjivg/030de.svg'),
    ('KANA', 'ミ', 'INTRO', 'KATAKANA', 'BASIC', 'mi', 7, 2, 'kanjivg/030df.svg'),
    ('KANA', 'ム', 'INTRO', 'KATAKANA', 'BASIC', 'mu', 7, 3, 'kanjivg/030e0.svg'),
    ('KANA', 'メ', 'INTRO', 'KATAKANA', 'BASIC', 'me', 7, 4, 'kanjivg/030e1.svg'),
    ('KANA', 'モ', 'INTRO', 'KATAKANA', 'BASIC', 'mo', 7, 5, 'kanjivg/030e2.svg'),
    ('KANA', 'ヤ', 'INTRO', 'KATAKANA', 'BASIC', 'ya', 8, 1, 'kanjivg/030e4.svg'),
    ('KANA', 'ユ', 'INTRO', 'KATAKANA', 'BASIC', 'yu', 8, 3, 'kanjivg/030e6.svg'),
    ('KANA', 'ヨ', 'INTRO', 'KATAKANA', 'BASIC', 'yo', 8, 5, 'kanjivg/030e8.svg'),
    ('KANA', 'ラ', 'INTRO', 'KATAKANA', 'BASIC', 'ra', 9, 1, 'kanjivg/030e9.svg'),
    ('KANA', 'リ', 'INTRO', 'KATAKANA', 'BASIC', 'ri', 9, 2, 'kanjivg/030ea.svg'),
    ('KANA', 'ル', 'INTRO', 'KATAKANA', 'BASIC', 'ru', 9, 3, 'kanjivg/030eb.svg'),
    ('KANA', 'レ', 'INTRO', 'KATAKANA', 'BASIC', 're', 9, 4, 'kanjivg/030ec.svg'),
    ('KANA', 'ロ', 'INTRO', 'KATAKANA', 'BASIC', 'ro', 9, 5, 'kanjivg/030ed.svg'),
    ('KANA', 'ワ', 'INTRO', 'KATAKANA', 'BASIC', 'wa', 10, 1, 'kanjivg/030ef.svg'),
    ('KANA', 'ヲ', 'INTRO', 'KATAKANA', 'BASIC', 'wo', 10, 5, 'kanjivg/030f2.svg'),
    ('KANA', 'ン', 'INTRO', 'KATAKANA', 'BASIC', 'n', 11, 1, 'kanjivg/030f3.svg'),
    ('KANA', 'ガ', 'INTRO', 'KATAKANA', 'VOICED', 'ga', 12, 1, 'kanjivg/030ac.svg'),
    ('KANA', 'ギ', 'INTRO', 'KATAKANA', 'VOICED', 'gi', 12, 2, 'kanjivg/030ae.svg'),
    ('KANA', 'グ', 'INTRO', 'KATAKANA', 'VOICED', 'gu', 12, 3, 'kanjivg/030b0.svg'),
    ('KANA', 'ゲ', 'INTRO', 'KATAKANA', 'VOICED', 'ge', 12, 4, 'kanjivg/030b2.svg'),
    ('KANA', 'ゴ', 'INTRO', 'KATAKANA', 'VOICED', 'go', 12, 5, 'kanjivg/030b4.svg'),
    ('KANA', 'ザ', 'INTRO', 'KATAKANA', 'VOICED', 'za', 13, 1, 'kanjivg/030b6.svg'),
    ('KANA', 'ジ', 'INTRO', 'KATAKANA', 'VOICED', 'ji', 13, 2, 'kanjivg/030b8.svg'),
    ('KANA', 'ズ', 'INTRO', 'KATAKANA', 'VOICED', 'zu', 13, 3, 'kanjivg/030ba.svg'),
    ('KANA', 'ゼ', 'INTRO', 'KATAKANA', 'VOICED', 'ze', 13, 4, 'kanjivg/030bc.svg'),
    ('KANA', 'ゾ', 'INTRO', 'KATAKANA', 'VOICED', 'zo', 13, 5, 'kanjivg/030be.svg'),
    ('KANA', 'ダ', 'INTRO', 'KATAKANA', 'VOICED', 'da', 14, 1, 'kanjivg/030c0.svg'),
    ('KANA', 'ヂ', 'INTRO', 'KATAKANA', 'VOICED', 'ji', 14, 2, 'kanjivg/030c2.svg'),
    ('KANA', 'ヅ', 'INTRO', 'KATAKANA', 'VOICED', 'zu', 14, 3, 'kanjivg/030c5.svg'),
    ('KANA', 'デ', 'INTRO', 'KATAKANA', 'VOICED', 'de', 14, 4, 'kanjivg/030c7.svg'),
    ('KANA', 'ド', 'INTRO', 'KATAKANA', 'VOICED', 'do', 14, 5, 'kanjivg/030c9.svg'),
    ('KANA', 'バ', 'INTRO', 'KATAKANA', 'VOICED', 'ba', 15, 1, 'kanjivg/030d0.svg'),
    ('KANA', 'ビ', 'INTRO', 'KATAKANA', 'VOICED', 'bi', 15, 2, 'kanjivg/030d3.svg'),
    ('KANA', 'ブ', 'INTRO', 'KATAKANA', 'VOICED', 'bu', 15, 3, 'kanjivg/030d6.svg'),
    ('KANA', 'ベ', 'INTRO', 'KATAKANA', 'VOICED', 'be', 15, 4, 'kanjivg/030d9.svg'),
    ('KANA', 'ボ', 'INTRO', 'KATAKANA', 'VOICED', 'bo', 15, 5, 'kanjivg/030dc.svg'),
    ('KANA', 'パ', 'INTRO', 'KATAKANA', 'VOICED', 'pa', 16, 1, 'kanjivg/030d1.svg'),
    ('KANA', 'ピ', 'INTRO', 'KATAKANA', 'VOICED', 'pi', 16, 2, 'kanjivg/030d4.svg'),
    ('KANA', 'プ', 'INTRO', 'KATAKANA', 'VOICED', 'pu', 16, 3, 'kanjivg/030d7.svg'),
    ('KANA', 'ペ', 'INTRO', 'KATAKANA', 'VOICED', 'pe', 16, 4, 'kanjivg/030da.svg'),
    ('KANA', 'ポ', 'INTRO', 'KATAKANA', 'VOICED', 'po', 16, 5, 'kanjivg/030dd.svg');

-- Âm ghép (きゃ…): có trong bảng chữ và quiz, không có mức thuộc.
INSERT INTO study_item (item_type, item_text, level_code, script, kana_group, romaji, row_no, col_no) VALUES
    ('KANA', 'きゃ', 'INTRO', 'HIRAGANA', 'COMBO', 'kya', 1, 1),
    ('KANA', 'きゅ', 'INTRO', 'HIRAGANA', 'COMBO', 'kyu', 1, 2),
    ('KANA', 'きょ', 'INTRO', 'HIRAGANA', 'COMBO', 'kyo', 1, 3),
    ('KANA', 'しゃ', 'INTRO', 'HIRAGANA', 'COMBO', 'sha', 2, 1),
    ('KANA', 'しゅ', 'INTRO', 'HIRAGANA', 'COMBO', 'shu', 2, 2),
    ('KANA', 'しょ', 'INTRO', 'HIRAGANA', 'COMBO', 'sho', 2, 3),
    ('KANA', 'ちゃ', 'INTRO', 'HIRAGANA', 'COMBO', 'cha', 3, 1),
    ('KANA', 'ちゅ', 'INTRO', 'HIRAGANA', 'COMBO', 'chu', 3, 2),
    ('KANA', 'ちょ', 'INTRO', 'HIRAGANA', 'COMBO', 'cho', 3, 3),
    ('KANA', 'にゃ', 'INTRO', 'HIRAGANA', 'COMBO', 'nya', 4, 1),
    ('KANA', 'にゅ', 'INTRO', 'HIRAGANA', 'COMBO', 'nyu', 4, 2),
    ('KANA', 'にょ', 'INTRO', 'HIRAGANA', 'COMBO', 'nyo', 4, 3),
    ('KANA', 'ひゃ', 'INTRO', 'HIRAGANA', 'COMBO', 'hya', 5, 1),
    ('KANA', 'ひゅ', 'INTRO', 'HIRAGANA', 'COMBO', 'hyu', 5, 2),
    ('KANA', 'ひょ', 'INTRO', 'HIRAGANA', 'COMBO', 'hyo', 5, 3),
    ('KANA', 'みゃ', 'INTRO', 'HIRAGANA', 'COMBO', 'mya', 6, 1),
    ('KANA', 'みゅ', 'INTRO', 'HIRAGANA', 'COMBO', 'myu', 6, 2),
    ('KANA', 'みょ', 'INTRO', 'HIRAGANA', 'COMBO', 'myo', 6, 3),
    ('KANA', 'りゃ', 'INTRO', 'HIRAGANA', 'COMBO', 'rya', 7, 1),
    ('KANA', 'りゅ', 'INTRO', 'HIRAGANA', 'COMBO', 'ryu', 7, 2),
    ('KANA', 'りょ', 'INTRO', 'HIRAGANA', 'COMBO', 'ryo', 7, 3),
    ('KANA', 'ぎゃ', 'INTRO', 'HIRAGANA', 'COMBO', 'gya', 8, 1),
    ('KANA', 'ぎゅ', 'INTRO', 'HIRAGANA', 'COMBO', 'gyu', 8, 2),
    ('KANA', 'ぎょ', 'INTRO', 'HIRAGANA', 'COMBO', 'gyo', 8, 3),
    ('KANA', 'じゃ', 'INTRO', 'HIRAGANA', 'COMBO', 'ja', 9, 1),
    ('KANA', 'じゅ', 'INTRO', 'HIRAGANA', 'COMBO', 'ju', 9, 2),
    ('KANA', 'じょ', 'INTRO', 'HIRAGANA', 'COMBO', 'jo', 9, 3),
    ('KANA', 'びゃ', 'INTRO', 'HIRAGANA', 'COMBO', 'bya', 10, 1),
    ('KANA', 'びゅ', 'INTRO', 'HIRAGANA', 'COMBO', 'byu', 10, 2),
    ('KANA', 'びょ', 'INTRO', 'HIRAGANA', 'COMBO', 'byo', 10, 3),
    ('KANA', 'ぴゃ', 'INTRO', 'HIRAGANA', 'COMBO', 'pya', 11, 1),
    ('KANA', 'ぴゅ', 'INTRO', 'HIRAGANA', 'COMBO', 'pyu', 11, 2),
    ('KANA', 'ぴょ', 'INTRO', 'HIRAGANA', 'COMBO', 'pyo', 11, 3),
    ('KANA', 'キャ', 'INTRO', 'KATAKANA', 'COMBO', 'kya', 1, 1),
    ('KANA', 'キュ', 'INTRO', 'KATAKANA', 'COMBO', 'kyu', 1, 2),
    ('KANA', 'キョ', 'INTRO', 'KATAKANA', 'COMBO', 'kyo', 1, 3),
    ('KANA', 'シャ', 'INTRO', 'KATAKANA', 'COMBO', 'sha', 2, 1),
    ('KANA', 'シュ', 'INTRO', 'KATAKANA', 'COMBO', 'shu', 2, 2),
    ('KANA', 'ショ', 'INTRO', 'KATAKANA', 'COMBO', 'sho', 2, 3),
    ('KANA', 'チャ', 'INTRO', 'KATAKANA', 'COMBO', 'cha', 3, 1),
    ('KANA', 'チュ', 'INTRO', 'KATAKANA', 'COMBO', 'chu', 3, 2),
    ('KANA', 'チョ', 'INTRO', 'KATAKANA', 'COMBO', 'cho', 3, 3),
    ('KANA', 'ニャ', 'INTRO', 'KATAKANA', 'COMBO', 'nya', 4, 1),
    ('KANA', 'ニュ', 'INTRO', 'KATAKANA', 'COMBO', 'nyu', 4, 2),
    ('KANA', 'ニョ', 'INTRO', 'KATAKANA', 'COMBO', 'nyo', 4, 3),
    ('KANA', 'ヒャ', 'INTRO', 'KATAKANA', 'COMBO', 'hya', 5, 1),
    ('KANA', 'ヒュ', 'INTRO', 'KATAKANA', 'COMBO', 'hyu', 5, 2),
    ('KANA', 'ヒョ', 'INTRO', 'KATAKANA', 'COMBO', 'hyo', 5, 3),
    ('KANA', 'ミャ', 'INTRO', 'KATAKANA', 'COMBO', 'mya', 6, 1),
    ('KANA', 'ミュ', 'INTRO', 'KATAKANA', 'COMBO', 'myu', 6, 2),
    ('KANA', 'ミョ', 'INTRO', 'KATAKANA', 'COMBO', 'myo', 6, 3),
    ('KANA', 'リャ', 'INTRO', 'KATAKANA', 'COMBO', 'rya', 7, 1),
    ('KANA', 'リュ', 'INTRO', 'KATAKANA', 'COMBO', 'ryu', 7, 2),
    ('KANA', 'リョ', 'INTRO', 'KATAKANA', 'COMBO', 'ryo', 7, 3),
    ('KANA', 'ギャ', 'INTRO', 'KATAKANA', 'COMBO', 'gya', 8, 1),
    ('KANA', 'ギュ', 'INTRO', 'KATAKANA', 'COMBO', 'gyu', 8, 2),
    ('KANA', 'ギョ', 'INTRO', 'KATAKANA', 'COMBO', 'gyo', 8, 3),
    ('KANA', 'ジャ', 'INTRO', 'KATAKANA', 'COMBO', 'ja', 9, 1),
    ('KANA', 'ジュ', 'INTRO', 'KATAKANA', 'COMBO', 'ju', 9, 2),
    ('KANA', 'ジョ', 'INTRO', 'KATAKANA', 'COMBO', 'jo', 9, 3),
    ('KANA', 'ビャ', 'INTRO', 'KATAKANA', 'COMBO', 'bya', 10, 1),
    ('KANA', 'ビュ', 'INTRO', 'KATAKANA', 'COMBO', 'byu', 10, 2),
    ('KANA', 'ビョ', 'INTRO', 'KATAKANA', 'COMBO', 'byo', 10, 3),
    ('KANA', 'ピャ', 'INTRO', 'KATAKANA', 'COMBO', 'pya', 11, 1),
    ('KANA', 'ピュ', 'INTRO', 'KATAKANA', 'COMBO', 'pyu', 11, 2),
    ('KANA', 'ピョ', 'INTRO', 'KATAKANA', 'COMBO', 'pyo', 11, 3);

-- BR-15: nhóm chữ dễ nhầm, quiz kana ưu tiên lấy phương án nhiễu trong cùng nhóm.
-- Mỗi chữ thuộc tối đa một nhóm. Đổi danh sách bằng migration sau.
UPDATE study_item s SET confusable_group = g.grp
FROM (VALUES
    ('あ', 'H_A_O'),
    ('お', 'H_A_O'),
    ('い', 'H_I_RI'),
    ('り', 'H_I_RI'),
    ('き', 'H_KI_SA_CHI'),
    ('さ', 'H_KI_SA_CHI'),
    ('ち', 'H_KI_SA_CHI'),
    ('ぬ', 'H_NU_ME'),
    ('め', 'H_NU_ME'),
    ('ね', 'H_NE_RE_WA'),
    ('れ', 'H_NE_RE_WA'),
    ('わ', 'H_NE_RE_WA'),
    ('は', 'H_HA_HO'),
    ('ほ', 'H_HA_HO'),
    ('る', 'H_RU_RO'),
    ('ろ', 'H_RU_RO'),
    ('シ', 'K_SHI_TSU'),
    ('ツ', 'K_SHI_TSU'),
    ('ソ', 'K_SO_N'),
    ('ン', 'K_SO_N'),
    ('ク', 'K_KU_KE_TA'),
    ('ケ', 'K_KU_KE_TA'),
    ('タ', 'K_KU_KE_TA'),
    ('ス', 'K_SU_NU'),
    ('ヌ', 'K_SU_NU'),
    ('ウ', 'K_U_WA'),
    ('ワ', 'K_U_WA'),
    ('コ', 'K_KO_YU'),
    ('ユ', 'K_KO_YU'),
    ('チ', 'K_CHI_TE'),
    ('テ', 'K_CHI_TE'),
    ('ナ', 'K_NA_ME'),
    ('メ', 'K_NA_ME')
) AS g (glyph, grp)
WHERE s.item_type = 'KANA' AND s.item_text = g.glyph;


DO $$
BEGIN
    IF (SELECT count(*) FROM public.study_item WHERE item_type = 'KANA') <> 208 THEN
        RAISE EXCEPTION 'Số dòng Kana không đúng 208.';
    END IF;
END $$;
COMMIT;
SELECT current_database() AS database_name,
       (SELECT count(*) FROM public.study_item WHERE item_type = 'KANA') AS kana_count;
