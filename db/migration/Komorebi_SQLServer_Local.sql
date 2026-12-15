-- Komorebi v1.3 · Cơ sở dữ liệu local dùng chung · SQL Server 2019 trở lên
-- Mở toàn bộ file trong SSMS, kết nối SQL Server local rồi Execute.
-- Script tạo database [KomorebiLocal] nếu cần, và chỉ cài schema vào database rỗng.
-- Nguồn: V001__init.sql và V002__seed_kana.sql tại repo Griffithtm/komorebi.
-- Có 25 bảng, 7 view và 208 dòng Kana chính thức. Tài khoản và bài làm bắt đầu rỗng.
-- Dữ liệu Unicode dùng NVARCHAR. Tìm tiếng Việt có thể dùng dbo.f_unaccent.
-- Thay GIN/trigram bằng B-tree. Ràng buộc clone tự tham chiếu dùng NO ACTION.
-- Khi cần xóa bản gốc, đặt cloned_from_id của các dòng liên quan thành NULL trong cùng giao dịch trước khi xóa.
-- Backend Komorebi hiện dùng PostgreSQL/Npgsql. File này phục vụ SQL Server local.

USE [master];
GO
IF DB_ID(N'KomorebiLocal') IS NULL
    EXEC sys.sp_executesql N'CREATE DATABASE [KomorebiLocal] COLLATE Latin1_General_100_BIN2;';
GO
USE [KomorebiLocal];
GO
SET ANSI_NULLS ON;
SET ANSI_PADDING ON;
SET ANSI_WARNINGS ON;
SET ARITHABORT ON;
SET CONCAT_NULL_YIELDS_NULL ON;
SET QUOTED_IDENTIFIER ON;
SET NUMERIC_ROUNDABORT OFF;
SET XACT_ABORT ON;
SET NOCOUNT ON;

IF DB_NAME() <> N'KomorebiLocal'
    THROW 50000, N'Không mở được đúng database đích.', 1;

BEGIN TRY
    BEGIN TRANSACTION;

    IF EXISTS (
        SELECT 1 FROM sys.objects
        WHERE is_ms_shipped = 0 AND type IN ('U', 'V', 'FN', 'IF', 'TF', 'P', 'SN')
    )
        THROW 50001, N'Database đích đã có đối tượng. Dùng database rỗng để import.', 1;

-- Tài khoản, thông báo và danh mục nội dung
CREATE TABLE dbo.user_account (
    user_id                 BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT pk_user_account PRIMARY KEY,
    account_type            VARCHAR(20) COLLATE Latin1_General_100_BIN2 NOT NULL DEFAULT ('LEARNER'),
    status                  VARCHAR(20) COLLATE Latin1_General_100_BIN2 NOT NULL DEFAULT ('ACTIVE'),
    email                   NVARCHAR(254) COLLATE Latin1_General_100_CI_AS_SC NULL,
    full_name               NVARCHAR(100) NULL,
    password_hash           CHAR(60) COLLATE Latin1_General_100_BIN2 NULL,
    google_sub              VARCHAR(255) COLLATE Latin1_General_100_BIN2 NULL,
    email_verified          BIT NOT NULL DEFAULT (0),
    must_change_password    BIT NOT NULL DEFAULT (0),
    avatar_key              NVARCHAR(300) NULL,
    failed_login_count      SMALLINT NOT NULL DEFAULT (0),
    locked_until            DATETIMEOFFSET(6) NULL,
    reset_otp_hash          CHAR(64) COLLATE Latin1_General_100_BIN2 NULL,
    reset_otp_expires_at    DATETIMEOFFSET(6) NULL,
    reset_otp_failed_count  SMALLINT NOT NULL DEFAULT (0),
    deletion_requested_at   DATETIMEOFFSET(6) NULL,
    deleted_at              DATETIMEOFFSET(6) NULL,
    current_level           VARCHAR(5) COLLATE Latin1_General_100_BIN2 NULL,
    daily_goal              SMALLINT NOT NULL DEFAULT (5),
    show_furigana           BIT NOT NULL DEFAULT (1),
    show_han_viet           BIT NOT NULL DEFAULT (1),
    writing_grid            VARCHAR(10) COLLATE Latin1_General_100_BIN2 NOT NULL DEFAULT ('CROSS'),
    show_stroke_hint        BIT NOT NULL DEFAULT (1),
    sound_enabled           BIT NOT NULL DEFAULT (1),
    last_login_at           DATETIMEOFFSET(6) NULL,
    created_at              DATETIMEOFFSET(6) NOT NULL DEFAULT (TODATETIMEOFFSET(SYSUTCDATETIME(), '+00:00')),
    CONSTRAINT ck_user_account_type CHECK (account_type IN ('LEARNER', 'CONTENT_MANAGER', 'ADMIN')),
    CONSTRAINT ck_user_account_status CHECK (status IN ('ACTIVE', 'INACTIVE', 'PENDING_DELETION', 'DELETED')),
    CONSTRAINT ck_user_account_personal CHECK (
        (status = 'DELETED' AND email IS NULL AND full_name IS NULL AND deleted_at IS NOT NULL
         AND password_hash IS NULL AND google_sub IS NULL AND avatar_key IS NULL AND reset_otp_hash IS NULL)
        OR (status <> 'DELETED' AND email IS NOT NULL AND full_name IS NOT NULL AND deleted_at IS NULL)),
    CONSTRAINT ck_user_account_pending_deletion CHECK (
        (status = 'PENDING_DELETION' AND deletion_requested_at IS NOT NULL)
        OR (status <> 'PENDING_DELETION' AND deletion_requested_at IS NULL)),
    CONSTRAINT ck_user_account_credential CHECK (status = 'DELETED' OR password_hash IS NOT NULL OR google_sub IS NOT NULL),
    CONSTRAINT ck_user_account_staff_login CHECK (account_type = 'LEARNER' OR google_sub IS NULL),
    CONSTRAINT ck_user_account_password_hash CHECK (
        password_hash IS NULL OR (
            LEN(password_hash) = 60
            AND LEFT(password_hash, 7) LIKE '$2[aby]$[0-9][0-9]$'
            AND SUBSTRING(password_hash, 8, 53) NOT LIKE '%[^./A-Za-z0-9]%')),
    CONSTRAINT ck_user_account_email CHECK (
        DATALENGTH(email) = DATALENGTH(TRIM(email)) AND email LIKE N'_%@_%._%'),
    CONSTRAINT ck_user_account_name CHECK (TRIM(full_name) <> N''),
    CONSTRAINT ck_user_account_counters CHECK (failed_login_count >= 0 AND reset_otp_failed_count >= 0),
    CONSTRAINT ck_user_account_otp CHECK (
        (reset_otp_hash IS NULL AND reset_otp_expires_at IS NULL)
        OR (reset_otp_hash IS NOT NULL AND reset_otp_expires_at IS NOT NULL)),
    CONSTRAINT ck_user_account_level CHECK (current_level IN ('INTRO', 'N5', 'N4')),
    CONSTRAINT ck_user_account_goal CHECK (daily_goal BETWEEN 1 AND 20),
    CONSTRAINT ck_user_account_grid CHECK (writing_grid IN ('CROSS', 'PLAIN'))
);
CREATE UNIQUE INDEX ux_user_account_email ON dbo.user_account (email) WHERE email IS NOT NULL;
CREATE UNIQUE INDEX ux_user_account_google ON dbo.user_account (google_sub) WHERE google_sub IS NOT NULL;
CREATE INDEX ix_user_account_type_status ON dbo.user_account (account_type, status);

CREATE TABLE dbo.notification (
    notification_id  BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT pk_notification PRIMARY KEY,
    recipient_id     BIGINT NOT NULL,
    event_type       VARCHAR(40) COLLATE Latin1_General_100_BIN2 NOT NULL,
    message          NVARCHAR(500) NOT NULL,
    link_path        NVARCHAR(300) NULL,
    created_at       DATETIMEOFFSET(6) NOT NULL DEFAULT (TODATETIMEOFFSET(SYSUTCDATETIME(), '+00:00')),
    read_at          DATETIMEOFFSET(6) NULL,
    CONSTRAINT fk_notification_recipient FOREIGN KEY (recipient_id) REFERENCES dbo.user_account (user_id),
    CONSTRAINT ck_notification_event CHECK (event_type IN (
        'APPLICATION_APPROVED', 'APPLICATION_REJECTED', 'TEACHER_SUSPENDED', 'TEACHER_RESTORED',
        'CONTENT_TAKEN_DOWN', 'CONTENT_RESTORED', 'ASSIGNED_EXAM_TAKEN_DOWN', 'REPORT_HANDLED',
        'ASSIGNMENT_CREATED', 'ASSIGNMENT_DUE_SOON', 'REMOVED_FROM_CLASS'))
);
CREATE INDEX ix_notification_recipient ON dbo.notification (recipient_id, created_at DESC);

CREATE TABLE dbo.topic (
    topic_id     BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT pk_topic PRIMARY KEY,
    level_code   VARCHAR(5) COLLATE Latin1_General_100_BIN2 NOT NULL,
    topic_name   NVARCHAR(100) NOT NULL,
    sort_order   SMALLINT NOT NULL,
    CONSTRAINT ck_topic_level CHECK (level_code IN ('N5', 'N4')),
    CONSTRAINT ck_topic_name CHECK (TRIM(topic_name) <> N''),
    CONSTRAINT ck_topic_sort CHECK (sort_order > 0),
    CONSTRAINT uq_topic_sort UNIQUE (level_code, sort_order),
    CONSTRAINT uq_topic_level_key UNIQUE (topic_id, level_code)
);

CREATE TABLE dbo.study_item (
    item_id              BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT pk_study_item PRIMARY KEY,
    item_type            VARCHAR(10) COLLATE Latin1_General_100_BIN2 NOT NULL,
    item_text            NVARCHAR(100) COLLATE Latin1_General_100_BIN2 NOT NULL,
    level_code           VARCHAR(5) COLLATE Latin1_General_100_BIN2 NOT NULL,
    topic_id             BIGINT NULL,
    script               VARCHAR(10) COLLATE Latin1_General_100_BIN2 NULL,
    kana_group           VARCHAR(10) COLLATE Latin1_General_100_BIN2 NULL,
    romaji               VARCHAR(5) COLLATE Latin1_General_100_BIN2 NULL,
    row_no               SMALLINT NULL,
    col_no               SMALLINT NULL,
    confusable_group     VARCHAR(20) COLLATE Latin1_General_100_BIN2 NULL,
    stroke_svg_key       NVARCHAR(300) NULL,
    stroke_count         SMALLINT NULL,
    radical              NVARCHAR(10) NULL,
    onyomi               NVARCHAR(100) NULL,
    kunyomi              NVARCHAR(100) NULL,
    han_viet             NVARCHAR(100) NULL,
    reading              NVARCHAR(40) COLLATE Latin1_General_100_BIN2 NULL,
    furigana             NVARCHAR(200) NULL,
    part_of_speech       NVARCHAR(50) NULL,
    point_code           VARCHAR(20) COLLATE Latin1_General_100_BIN2 NULL,
    lesson_no            SMALLINT NULL,
    meaning_en           NVARCHAR(300) NULL,
    meaning_vi_verified  BIT NOT NULL DEFAULT (0),
    audio_key            NVARCHAR(300) NULL,
    created_at           DATETIMEOFFSET(6) NOT NULL DEFAULT (TODATETIMEOFFSET(SYSUTCDATETIME(), '+00:00')),
    CONSTRAINT ck_study_item_type CHECK (item_type IN ('KANA', 'KANJI', 'WORD', 'GRAMMAR')),
    CONSTRAINT ck_study_item_level CHECK (
        (item_type = 'KANA' AND level_code = 'INTRO') OR (item_type <> 'KANA' AND level_code IN ('N5', 'N4'))),
    CONSTRAINT ck_study_item_text CHECK (TRIM(item_text) <> N''),
    CONSTRAINT ck_study_item_kana CHECK (
        (item_type = 'KANA' AND script IS NOT NULL AND kana_group IS NOT NULL AND romaji IS NOT NULL
            AND row_no IS NOT NULL AND col_no IS NOT NULL)
        OR (item_type <> 'KANA' AND script IS NULL AND kana_group IS NULL AND romaji IS NULL
            AND row_no IS NULL AND col_no IS NULL)),
    CONSTRAINT ck_study_item_kanji CHECK (
        (item_type = 'KANJI' AND stroke_count IS NOT NULL)
        OR (item_type <> 'KANJI' AND stroke_count IS NULL AND radical IS NULL AND onyomi IS NULL
            AND kunyomi IS NULL AND han_viet IS NULL)),
    CONSTRAINT ck_study_item_word CHECK (
        (item_type = 'WORD' AND reading IS NOT NULL)
        OR (item_type <> 'WORD' AND reading IS NULL AND furigana IS NULL AND part_of_speech IS NULL)),
    CONSTRAINT ck_study_item_grammar CHECK (
        (item_type = 'GRAMMAR' AND point_code IS NOT NULL AND lesson_no IS NOT NULL)
        OR (item_type <> 'GRAMMAR' AND point_code IS NULL AND lesson_no IS NULL)),
    CONSTRAINT ck_study_item_topic CHECK (topic_id IS NULL OR item_type IN ('KANJI', 'WORD')),
    CONSTRAINT ck_study_item_confusable CHECK (
        confusable_group IS NULL OR (item_type = 'KANA' AND kana_group <> 'COMBO')),
    CONSTRAINT ck_study_item_stroke CHECK (
        (CASE WHEN stroke_svg_key IS NOT NULL THEN 1 ELSE 0 END)
        = (CASE WHEN item_type = 'KANJI' OR (item_type = 'KANA' AND kana_group <> 'COMBO') THEN 1 ELSE 0 END)),
    CONSTRAINT ck_study_item_values CHECK (
        script IN ('HIRAGANA', 'KATAKANA') AND kana_group IN ('BASIC', 'VOICED', 'COMBO')
        AND row_no > 0 AND col_no BETWEEN 1 AND 5 AND stroke_count BETWEEN 1 AND 30 AND lesson_no > 0),
    CONSTRAINT fk_study_item_topic FOREIGN KEY (topic_id, level_code) REFERENCES dbo.topic (topic_id, level_code)
);
CREATE UNIQUE INDEX ux_study_item_char ON dbo.study_item (item_text) WHERE item_type IN ('KANA', 'KANJI');
CREATE UNIQUE INDEX ux_study_item_word ON dbo.study_item (item_text, reading) WHERE item_type = 'WORD';
CREATE UNIQUE INDEX ux_study_item_point_code ON dbo.study_item (point_code) WHERE point_code IS NOT NULL;
CREATE UNIQUE INDEX ux_study_item_lesson ON dbo.study_item (level_code, lesson_no) WHERE lesson_no IS NOT NULL;
CREATE UNIQUE INDEX ux_study_item_kana_position ON dbo.study_item (script, kana_group, row_no, col_no) WHERE script IS NOT NULL;
CREATE INDEX ix_study_item_type_level ON dbo.study_item (item_type, level_code);
CREATE INDEX ix_study_item_topic ON dbo.study_item (topic_id);
-- Chỉ mục B-tree hỗ trợ so khớp theo tiền tố. Truy vấn chuỗi con cần LIKE hoặc chiến lược tìm kiếm riêng cho SQL Server.
CREATE INDEX ix_study_item_text_search ON dbo.study_item (item_text);
CREATE INDEX ix_study_item_reading_search ON dbo.study_item (reading, onyomi, kunyomi);
CREATE INDEX ix_study_item_han_viet_search ON dbo.study_item (han_viet);

CREATE TABLE dbo.item_meaning (
    item_id     BIGINT NOT NULL,
    sort_order  SMALLINT NOT NULL,
    meaning_vi  NVARCHAR(200) COLLATE Latin1_General_100_BIN2 NOT NULL,
    CONSTRAINT pk_item_meaning PRIMARY KEY (item_id, sort_order),
    CONSTRAINT fk_item_meaning_item FOREIGN KEY (item_id) REFERENCES dbo.study_item (item_id) ON DELETE CASCADE,
    CONSTRAINT ck_item_meaning_sort CHECK (sort_order > 0),
    CONSTRAINT ck_item_meaning_text CHECK (TRIM(meaning_vi) <> N''),
    CONSTRAINT uq_item_meaning UNIQUE (item_id, meaning_vi)
);
CREATE INDEX ix_item_meaning_search ON dbo.item_meaning (meaning_vi);

CREATE TABLE dbo.item_change (
    item_change_id  BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT pk_item_change PRIMARY KEY,
    item_id         BIGINT NOT NULL,
    field_name      VARCHAR(30) COLLATE Latin1_General_100_BIN2 NOT NULL,
    old_value       NVARCHAR(MAX) NULL,
    new_value       NVARCHAR(MAX) NULL,
    change_source   VARCHAR(10) COLLATE Latin1_General_100_BIN2 NOT NULL,
    changed_by      BIGINT NOT NULL,
    changed_at      DATETIMEOFFSET(6) NOT NULL DEFAULT (TODATETIMEOFFSET(SYSUTCDATETIME(), '+00:00')),
    CONSTRAINT fk_item_change_item FOREIGN KEY (item_id) REFERENCES dbo.study_item (item_id),
    CONSTRAINT fk_item_change_user FOREIGN KEY (changed_by) REFERENCES dbo.user_account (user_id),
    CONSTRAINT ck_item_change_source CHECK (change_source IN ('MANUAL', 'IMPORT')),
    CONSTRAINT ck_item_change_field CHECK (field_name IN (
        'MEANING_VI', 'MEANING_EN', 'MEANING_VI_VERIFIED', 'ONYOMI', 'KUNYOMI', 'HAN_VIET', 'READING',
        'FURIGANA', 'LEVEL', 'TOPIC', 'STROKE_COUNT', 'RADICAL', 'PART_OF_SPEECH', 'EXAMPLE'))
);
CREATE INDEX ix_item_change_item ON dbo.item_change (item_id, field_name);

CREATE TABLE dbo.grammar_version (
    grammar_version_id  BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT pk_grammar_version PRIMARY KEY,
    item_id             BIGINT NOT NULL,
    version_no          SMALLINT NOT NULL,
    status              VARCHAR(10) COLLATE Latin1_General_100_BIN2 NOT NULL DEFAULT ('DRAFT'),
    structure           NVARCHAR(300) NOT NULL,
    explanation         NVARCHAR(MAX) NOT NULL,
    source              VARCHAR(20) COLLATE Latin1_General_100_BIN2 NOT NULL,
    source_note         NVARCHAR(300) NULL,
    created_by          BIGINT NOT NULL,
    created_at          DATETIMEOFFSET(6) NOT NULL DEFAULT (TODATETIMEOFFSET(SYSUTCDATETIME(), '+00:00')),
    published_at        DATETIMEOFFSET(6) NULL,
    reviewed_by         BIGINT NULL,
    reviewed_at         DATETIMEOFFSET(6) NULL,
    hidden_by           BIGINT NULL,
    hidden_at           DATETIMEOFFSET(6) NULL,
    hidden_reason       NVARCHAR(1000) NULL,
    CONSTRAINT fk_grammar_version_item FOREIGN KEY (item_id) REFERENCES dbo.study_item (item_id),
    CONSTRAINT fk_grammar_version_creator FOREIGN KEY (created_by) REFERENCES dbo.user_account (user_id),
    CONSTRAINT fk_grammar_version_reviewer FOREIGN KEY (reviewed_by) REFERENCES dbo.user_account (user_id),
    CONSTRAINT fk_grammar_version_hider FOREIGN KEY (hidden_by) REFERENCES dbo.user_account (user_id),
    CONSTRAINT ck_grammar_version_status CHECK (status IN ('DRAFT', 'PUBLISHED', 'HIDDEN', 'ARCHIVED')),
    CONSTRAINT ck_grammar_version_no CHECK (version_no > 0),
    CONSTRAINT ck_grammar_version_source CHECK (
        source IN ('SELF', 'AI_ASSISTED', 'REFERENCE') AND (source <> 'REFERENCE' OR source_note IS NOT NULL)),
    CONSTRAINT ck_grammar_version_published CHECK (
        (status = 'DRAFT' AND published_at IS NULL) OR (status <> 'DRAFT' AND published_at IS NOT NULL)),
    CONSTRAINT ck_grammar_version_reviewed CHECK (
        (reviewed_by IS NULL AND reviewed_at IS NULL) OR (reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL)),
    CONSTRAINT ck_grammar_version_hidden CHECK (
        (status = 'HIDDEN' AND hidden_by IS NOT NULL AND hidden_at IS NOT NULL AND hidden_reason IS NOT NULL)
        OR (status <> 'HIDDEN' AND hidden_by IS NULL AND hidden_at IS NULL AND hidden_reason IS NULL)),
    CONSTRAINT uq_grammar_version_no UNIQUE (item_id, version_no)
);
CREATE UNIQUE INDEX ux_grammar_version_draft ON dbo.grammar_version (item_id) WHERE status = 'DRAFT';
CREATE UNIQUE INDEX ux_grammar_version_current ON dbo.grammar_version (item_id) WHERE status IN ('PUBLISHED', 'HIDDEN');
CREATE INDEX ix_grammar_version_review_queue ON dbo.grammar_version (published_at)
    WHERE status = 'PUBLISHED' AND reviewed_at IS NULL;

CREATE TABLE dbo.example_sentence (
    example_id          BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT pk_example_sentence PRIMARY KEY,
    item_id             BIGINT NULL,
    grammar_version_id  BIGINT NULL,
    sort_order          SMALLINT NOT NULL,
    sentence_ja         NVARCHAR(500) NOT NULL,
    meaning_vi          NVARCHAR(500) NULL,
    source              VARCHAR(20) COLLATE Latin1_General_100_BIN2 NOT NULL,
    source_ref          NVARCHAR(50) NULL,
    CONSTRAINT fk_example_sentence_item FOREIGN KEY (item_id) REFERENCES dbo.study_item (item_id) ON DELETE CASCADE,
    CONSTRAINT fk_example_sentence_grammar FOREIGN KEY (grammar_version_id)
        REFERENCES dbo.grammar_version (grammar_version_id) ON DELETE CASCADE,
    CONSTRAINT ck_example_sentence_owner CHECK (
        (item_id IS NOT NULL AND grammar_version_id IS NULL) OR (item_id IS NULL AND grammar_version_id IS NOT NULL)),
    CONSTRAINT ck_example_sentence_sort CHECK (sort_order > 0),
    CONSTRAINT ck_example_sentence_source CHECK (
        source IN ('TATOEBA', 'SELF', 'AI_ASSISTED') AND (source <> 'TATOEBA' OR source_ref IS NOT NULL)),
    CONSTRAINT uq_example_sentence_sort UNIQUE (item_id, grammar_version_id, sort_order)
);

-- Ngân hàng câu hỏi, đề thi, lượt làm đề và tiến độ.
CREATE TABLE dbo.question_group (
    question_group_id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    level_code VARCHAR(5) COLLATE Latin1_General_100_BIN2 NOT NULL,
    section_code VARCHAR(20) COLLATE Latin1_General_100_BIN2 NOT NULL,
    passage NVARCHAR(MAX) NULL,
    audio_key NVARCHAR(300) NULL,
    image_key NVARCHAR(300) NULL,
    source VARCHAR(20) COLLATE Latin1_General_100_BIN2 NOT NULL,
    source_note NVARCHAR(300) NULL,
    cloned_from_id BIGINT NULL CONSTRAINT fk_question_group_clone REFERENCES dbo.question_group (question_group_id),
    created_by BIGINT NOT NULL CONSTRAINT fk_question_group_creator REFERENCES dbo.user_account (user_id),
    created_at DATETIMEOFFSET(6) NOT NULL DEFAULT (TODATETIMEOFFSET(SYSUTCDATETIME(), '+00:00')),
    taken_down_by BIGINT NULL CONSTRAINT fk_question_group_taker REFERENCES dbo.user_account (user_id),
    taken_down_at DATETIMEOFFSET(6) NULL,
    take_down_reason NVARCHAR(1000) NULL,
    CONSTRAINT ck_question_group_level CHECK (level_code IN ('N5', 'N4')),
    CONSTRAINT ck_question_group_section CHECK (section_code IN ('VOCABULARY', 'GRAMMAR_READING', 'LISTENING')),
    CONSTRAINT ck_question_group_material CHECK (passage IS NOT NULL OR audio_key IS NOT NULL OR image_key IS NOT NULL),
    CONSTRAINT ck_question_group_source CHECK (
        source IN ('SELF', 'AI_ASSISTED', 'REFERENCE') AND (source <> 'REFERENCE' OR source_note IS NOT NULL)),
    CONSTRAINT ck_question_group_take_down CHECK (
        (taken_down_by IS NULL AND taken_down_at IS NULL AND take_down_reason IS NULL)
        OR (taken_down_by IS NOT NULL AND taken_down_at IS NOT NULL AND take_down_reason IS NOT NULL)),
    CONSTRAINT uq_question_group_key UNIQUE (question_group_id, level_code, section_code)
);

CREATE TABLE dbo.question (
    question_id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    grammar_version_id BIGINT NULL CONSTRAINT fk_question_grammar REFERENCES dbo.grammar_version (grammar_version_id) ON DELETE CASCADE,
    question_group_id BIGINT NULL,
    level_code VARCHAR(5) COLLATE Latin1_General_100_BIN2 NULL,
    section_code VARCHAR(20) COLLATE Latin1_General_100_BIN2 NULL,
    sort_order SMALLINT NULL,
    question_type VARCHAR(20) COLLATE Latin1_General_100_BIN2 NOT NULL,
    prompt NVARCHAR(MAX) NOT NULL,
    audio_key NVARCHAR(300) NULL,
    image_key NVARCHAR(300) NULL,
    explanation NVARCHAR(MAX) NULL,
    source VARCHAR(20) COLLATE Latin1_General_100_BIN2 NULL,
    source_note NVARCHAR(300) NULL,
    cloned_from_id BIGINT NULL CONSTRAINT fk_question_clone REFERENCES dbo.question (question_id),
    created_by BIGINT NOT NULL CONSTRAINT fk_question_creator REFERENCES dbo.user_account (user_id),
    created_at DATETIMEOFFSET(6) NOT NULL DEFAULT (TODATETIMEOFFSET(SYSUTCDATETIME(), '+00:00')),
    taken_down_by BIGINT NULL CONSTRAINT fk_question_taker REFERENCES dbo.user_account (user_id),
    taken_down_at DATETIMEOFFSET(6) NULL,
    take_down_reason NVARCHAR(1000) NULL,
    CONSTRAINT fk_question_group FOREIGN KEY (question_group_id, level_code, section_code)
        REFERENCES dbo.question_group (question_group_id, level_code, section_code),
    CONSTRAINT ck_question_kind CHECK (
        (grammar_version_id IS NULL AND level_code IS NOT NULL AND section_code IS NOT NULL AND source IS NOT NULL)
        OR (grammar_version_id IS NOT NULL AND question_group_id IS NULL AND level_code IS NULL
            AND section_code IS NULL AND source IS NULL AND taken_down_at IS NULL AND cloned_from_id IS NULL)),
    CONSTRAINT ck_question_level CHECK (level_code IN ('N5', 'N4')),
    CONSTRAINT ck_question_section CHECK (section_code IN ('VOCABULARY', 'GRAMMAR_READING', 'LISTENING')),
    CONSTRAINT ck_question_type CHECK (question_type IN ('SINGLE_CHOICE', 'STAR_ORDER')),
    CONSTRAINT ck_question_prompt CHECK (LEN(LTRIM(RTRIM(prompt))) > 0),
    CONSTRAINT ck_question_sort CHECK (
        ((question_group_id IS NOT NULL OR grammar_version_id IS NOT NULL) AND sort_order IS NOT NULL AND sort_order > 0)
        OR (question_group_id IS NULL AND grammar_version_id IS NULL AND sort_order IS NULL)),
    CONSTRAINT ck_question_listening_audio CHECK (
        section_code IS NULL OR section_code <> 'LISTENING' OR audio_key IS NOT NULL OR question_group_id IS NOT NULL),
    CONSTRAINT ck_question_source CHECK (
        source IN ('SELF', 'AI_ASSISTED', 'REFERENCE') AND (source <> 'REFERENCE' OR source_note IS NOT NULL)),
    CONSTRAINT ck_question_take_down CHECK (
        (taken_down_by IS NULL AND taken_down_at IS NULL AND take_down_reason IS NULL)
        OR (taken_down_by IS NOT NULL AND taken_down_at IS NOT NULL AND take_down_reason IS NOT NULL)),
    CONSTRAINT uq_question_key UNIQUE (question_id, level_code, section_code)
);
CREATE UNIQUE INDEX uq_question_group_sort ON dbo.question (question_group_id, sort_order)
    WHERE question_group_id IS NOT NULL AND sort_order IS NOT NULL;
CREATE UNIQUE INDEX uq_question_grammar_sort ON dbo.question (grammar_version_id, sort_order)
    WHERE grammar_version_id IS NOT NULL AND sort_order IS NOT NULL;
CREATE INDEX ix_question_bank ON dbo.question (level_code, section_code) WHERE grammar_version_id IS NULL;

CREATE TABLE dbo.question_option (
    question_id BIGINT NOT NULL CONSTRAINT fk_question_option_question REFERENCES dbo.question (question_id) ON DELETE CASCADE,
    option_no SMALLINT NOT NULL,
    content NVARCHAR(500) NOT NULL,
    is_correct BIT NOT NULL DEFAULT (0),
    PRIMARY KEY (question_id, option_no),
    CONSTRAINT ck_question_option_no CHECK (option_no BETWEEN 1 AND 4)
);
CREATE UNIQUE INDEX ux_question_option_correct ON dbo.question_option (question_id) WHERE is_correct = 1;

CREATE TABLE dbo.exam (
    exam_id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    level_code VARCHAR(5) COLLATE Latin1_General_100_BIN2 NOT NULL,
    exam_type VARCHAR(10) COLLATE Latin1_General_100_BIN2 NOT NULL,
    title NVARCHAR(200) NOT NULL,
    vocabulary_minutes SMALLINT NOT NULL,
    grammar_reading_minutes SMALLINT NOT NULL,
    listening_minutes SMALLINT NOT NULL,
    status VARCHAR(10) COLLATE Latin1_General_100_BIN2 NULL DEFAULT ('DRAFT'),
    cloned_from_id BIGINT NULL CONSTRAINT fk_exam_clone REFERENCES dbo.exam (exam_id),
    created_by BIGINT NOT NULL CONSTRAINT fk_exam_creator REFERENCES dbo.user_account (user_id),
    created_at DATETIMEOFFSET(6) NOT NULL DEFAULT (TODATETIMEOFFSET(SYSUTCDATETIME(), '+00:00')),
    published_at DATETIMEOFFSET(6) NULL,
    reviewed_by BIGINT NULL CONSTRAINT fk_exam_reviewer REFERENCES dbo.user_account (user_id),
    reviewed_at DATETIMEOFFSET(6) NULL,
    hidden_by BIGINT NULL CONSTRAINT fk_exam_hider REFERENCES dbo.user_account (user_id),
    hidden_at DATETIMEOFFSET(6) NULL,
    hidden_reason NVARCHAR(1000) NULL,
    CONSTRAINT ck_exam_level CHECK (level_code IN ('N5', 'N4')),
    CONSTRAINT ck_exam_type CHECK (exam_type IN ('FULL', 'SHORT', 'GENERATED')),
    CONSTRAINT ck_exam_status CHECK (status IN ('DRAFT', 'PUBLISHED', 'HIDDEN', 'ARCHIVED')),
    CONSTRAINT ck_exam_generated CHECK (
        (exam_type = 'GENERATED' AND status IS NULL) OR (exam_type <> 'GENERATED' AND status IS NOT NULL)),
    CONSTRAINT ck_exam_clone CHECK (exam_type <> 'GENERATED' OR cloned_from_id IS NULL),
    CONSTRAINT ck_exam_minutes CHECK (vocabulary_minutes > 0 AND grammar_reading_minutes > 0 AND listening_minutes > 0),
    CONSTRAINT ck_exam_title CHECK (LEN(LTRIM(RTRIM(title))) > 0),
    CONSTRAINT ck_exam_published CHECK (
        exam_type = 'GENERATED'
        OR (CASE WHEN status = 'DRAFT' THEN 1 ELSE 0 END = CASE WHEN published_at IS NULL THEN 1 ELSE 0 END)),
    CONSTRAINT ck_exam_reviewed CHECK (
        (reviewed_by IS NULL AND reviewed_at IS NULL) OR (reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL)),
    CONSTRAINT ck_exam_hidden CHECK (
        CASE WHEN status = 'HIDDEN' THEN 1 ELSE 0 END = CASE
            WHEN hidden_by IS NOT NULL AND hidden_at IS NOT NULL AND hidden_reason IS NOT NULL THEN 1
            WHEN hidden_by IS NULL AND hidden_at IS NULL AND hidden_reason IS NULL THEN 0
            ELSE -1 END),
    CONSTRAINT uq_exam_level_key UNIQUE (exam_id, level_code)
);
CREATE INDEX ix_exam_bank ON dbo.exam (level_code, exam_type) WHERE status = 'PUBLISHED';
CREATE INDEX ix_exam_review_queue ON dbo.exam (published_at) WHERE status = 'PUBLISHED' AND reviewed_at IS NULL;

-- SQL Server không hỗ trợ cấu hình SET NULL tự tham chiếu của ba khóa cloned_from_id ở trên.
-- Khi thật sự cần xóa mục gốc, cập nhật cloned_from_id thành NULL cho các bản sao trong cùng giao dịch.
CREATE TABLE dbo.exam_question (
    exam_id BIGINT NOT NULL,
    question_id BIGINT NOT NULL,
    level_code VARCHAR(5) COLLATE Latin1_General_100_BIN2 NOT NULL,
    section_code VARCHAR(20) COLLATE Latin1_General_100_BIN2 NOT NULL,
    sort_order SMALLINT NOT NULL,
    PRIMARY KEY (exam_id, question_id),
    CONSTRAINT fk_exam_question_exam FOREIGN KEY (exam_id, level_code)
        REFERENCES dbo.exam (exam_id, level_code) ON DELETE CASCADE,
    CONSTRAINT fk_exam_question_question FOREIGN KEY (question_id, level_code, section_code)
        REFERENCES dbo.question (question_id, level_code, section_code),
    CONSTRAINT ck_exam_question_sort CHECK (sort_order > 0),
    CONSTRAINT uq_exam_question_sort UNIQUE (exam_id, section_code, sort_order)
);
CREATE INDEX ix_exam_question_question ON dbo.exam_question (question_id);

CREATE TABLE dbo.exam_attempt (
    exam_attempt_id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    learner_id BIGINT NOT NULL CONSTRAINT fk_exam_attempt_learner REFERENCES dbo.user_account (user_id),
    exam_id BIGINT NOT NULL CONSTRAINT fk_exam_attempt_exam REFERENCES dbo.exam (exam_id),
    mode VARCHAR(10) COLLATE Latin1_General_100_BIN2 NOT NULL,
    status VARCHAR(12) COLLATE Latin1_General_100_BIN2 NOT NULL DEFAULT ('IN_PROGRESS'),
    started_at DATETIMEOFFSET(6) NOT NULL DEFAULT (TODATETIMEOFFSET(SYSUTCDATETIME(), '+00:00')),
    part1_submitted_at DATETIMEOFFSET(6) NULL,
    part2_submitted_at DATETIMEOFFSET(6) NULL,
    finished_at DATETIMEOFFSET(6) NULL,
    xp_awarded SMALLINT NOT NULL DEFAULT (0),
    CONSTRAINT ck_exam_attempt_mode CHECK (mode IN ('PRACTICE', 'MOCK')),
    CONSTRAINT ck_exam_attempt_status CHECK (status IN ('IN_PROGRESS', 'SUBMITTED', 'ABANDONED')),
    CONSTRAINT ck_exam_attempt_finished CHECK (
        (status = 'IN_PROGRESS' AND finished_at IS NULL) OR (status <> 'IN_PROGRESS' AND finished_at IS NOT NULL)),
    CONSTRAINT ck_exam_attempt_parts CHECK (
        (mode = 'MOCK' OR (part1_submitted_at IS NULL AND part2_submitted_at IS NULL))
        AND (part1_submitted_at IS NULL OR started_at <= part1_submitted_at)
        AND (part2_submitted_at IS NULL OR (part1_submitted_at IS NOT NULL AND part1_submitted_at <= part2_submitted_at))
        AND (finished_at IS NULL OR finished_at >= started_at)),
    CONSTRAINT ck_exam_attempt_xp CHECK (xp_awarded >= 0 AND (status = 'SUBMITTED' OR xp_awarded = 0)),
    CONSTRAINT uq_exam_attempt_exam_key UNIQUE (exam_attempt_id, exam_id),
    CONSTRAINT uq_exam_attempt_learner_key UNIQUE (exam_attempt_id, learner_id)
);
CREATE UNIQUE INDEX ux_exam_attempt_open ON dbo.exam_attempt (learner_id, exam_id, mode) WHERE status = 'IN_PROGRESS';
CREATE INDEX ix_exam_attempt_learner ON dbo.exam_attempt (learner_id, started_at);
CREATE INDEX ix_exam_attempt_exam ON dbo.exam_attempt (exam_id);

CREATE TABLE dbo.exam_answer (
    exam_attempt_id BIGINT NOT NULL,
    exam_id BIGINT NOT NULL,
    question_id BIGINT NOT NULL,
    option_no SMALLINT NOT NULL,
    answered_at DATETIMEOFFSET(6) NOT NULL DEFAULT (TODATETIMEOFFSET(SYSUTCDATETIME(), '+00:00')),
    PRIMARY KEY (exam_attempt_id, question_id),
    CONSTRAINT fk_exam_answer_attempt FOREIGN KEY (exam_attempt_id, exam_id)
        REFERENCES dbo.exam_attempt (exam_attempt_id, exam_id) ON DELETE CASCADE,
    CONSTRAINT fk_exam_answer_question FOREIGN KEY (exam_id, question_id)
        REFERENCES dbo.exam_question (exam_id, question_id),
    CONSTRAINT fk_exam_answer_option FOREIGN KEY (question_id, option_no)
        REFERENCES dbo.question_option (question_id, option_no)
);

CREATE TABLE dbo.mastery (
    learner_id BIGINT NOT NULL CONSTRAINT fk_mastery_learner REFERENCES dbo.user_account (user_id),
    item_id BIGINT NOT NULL CONSTRAINT fk_mastery_item REFERENCES dbo.study_item (item_id),
    mastery_level SMALLINT NOT NULL,
    due_on DATE NOT NULL,
    updated_at DATETIMEOFFSET(6) NOT NULL DEFAULT (TODATETIMEOFFSET(SYSUTCDATETIME(), '+00:00')),
    PRIMARY KEY (learner_id, item_id),
    CONSTRAINT ck_mastery_level CHECK (mastery_level BETWEEN 1 AND 5)
);
CREATE INDEX ix_mastery_due ON dbo.mastery (learner_id, due_on);

CREATE TABLE dbo.practice_attempt (
    practice_attempt_id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    learner_id BIGINT NOT NULL CONSTRAINT fk_practice_attempt_learner REFERENCES dbo.user_account (user_id),
    client_attempt_id UNIQUEIDENTIFIER NOT NULL,
    activity VARCHAR(15) COLLATE Latin1_General_100_BIN2 NOT NULL,
    item_id BIGINT NOT NULL CONSTRAINT fk_practice_attempt_item REFERENCES dbo.study_item (item_id),
    grammar_version_id BIGINT NULL CONSTRAINT fk_practice_attempt_grammar REFERENCES dbo.grammar_version (grammar_version_id),
    is_passed BIT NULL,
    stroke_error_count SMALLINT NULL,
    used_hint BIT NULL,
    xp_awarded SMALLINT NOT NULL DEFAULT (0),
    practiced_at DATETIMEOFFSET(6) NOT NULL DEFAULT (TODATETIMEOFFSET(SYSUTCDATETIME(), '+00:00')),
    CONSTRAINT ck_practice_attempt_activity CHECK (activity IN (
        'TRACE', 'RECALL', 'CHALLENGE', 'LISTEN_WRITE', 'WORD_WRITE', 'QUIZ', 'GRAMMAR')),
    CONSTRAINT ck_practice_attempt_grammar CHECK (
        (activity = 'GRAMMAR' AND grammar_version_id IS NOT NULL) OR (activity <> 'GRAMMAR' AND grammar_version_id IS NULL)),
    CONSTRAINT ck_practice_attempt_passed CHECK (
        (activity = 'TRACE' AND is_passed IS NULL) OR (activity <> 'TRACE' AND is_passed IS NOT NULL)),
    CONSTRAINT ck_practice_attempt_writing CHECK (
        (activity IN ('TRACE', 'RECALL', 'CHALLENGE', 'LISTEN_WRITE', 'WORD_WRITE')
            AND stroke_error_count IS NOT NULL AND used_hint IS NOT NULL)
        OR (activity NOT IN ('TRACE', 'RECALL', 'CHALLENGE', 'LISTEN_WRITE', 'WORD_WRITE')
            AND stroke_error_count IS NULL AND used_hint IS NULL)),
    CONSTRAINT ck_practice_attempt_write_pass CHECK (
        is_passed IS NULL OR is_passed = 0 OR stroke_error_count IS NULL OR (stroke_error_count <= 2 AND used_hint = 0)),
    CONSTRAINT ck_practice_attempt_numbers CHECK (stroke_error_count >= 0 AND xp_awarded >= 0),
    CONSTRAINT uq_practice_attempt_client UNIQUE (learner_id, client_attempt_id)
);
CREATE INDEX ix_practice_attempt_learner_time ON dbo.practice_attempt (learner_id, practiced_at);
CREATE INDEX ix_practice_attempt_item ON dbo.practice_attempt (learner_id, item_id, practiced_at);

-- 18. Đơn giáo viên; đơn APPROVED đồng thời là hồ sơ trên bảng giáo viên (BR-29).
CREATE TABLE dbo.teacher_application (
    application_id         BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT pk_teacher_application PRIMARY KEY,
    applicant_id           BIGINT NOT NULL CONSTRAINT fk_teacher_application_applicant REFERENCES dbo.user_account (user_id),
    status                 VARCHAR(10) COLLATE Latin1_General_100_BIN2 NOT NULL DEFAULT ('PENDING'),
    experience             NVARCHAR(2000) NOT NULL,
    certificate            NVARCHAR(200) NULL,
    specialty              NVARCHAR(200) NOT NULL,
    region                 NVARCHAR(100) NOT NULL,
    contact_channel        NVARCHAR(300) NOT NULL,
    is_experience_public   BIT NOT NULL DEFAULT (1),
    is_certificate_public  BIT NOT NULL DEFAULT (1),
    is_contact_public      BIT NOT NULL DEFAULT (1),
    submitted_at           DATETIMEOFFSET(6) NOT NULL DEFAULT (TODATETIMEOFFSET(SYSUTCDATETIME(), '+00:00')),
    decided_by             BIGINT NULL CONSTRAINT fk_teacher_application_decider REFERENCES dbo.user_account (user_id),
    decided_at             DATETIMEOFFSET(6) NULL,
    decision_reason        NVARCHAR(1000) NULL,
    CONSTRAINT ck_teacher_application_status CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'WITHDRAWN', 'SUSPENDED')),
    CONSTRAINT ck_teacher_application_decided CHECK (
        (status IN ('PENDING', 'WITHDRAWN') AND decided_by IS NULL AND decided_at IS NULL)
        OR (status NOT IN ('PENDING', 'WITHDRAWN') AND decided_by IS NOT NULL AND decided_at IS NOT NULL)),
    CONSTRAINT ck_teacher_application_reason CHECK (
        CASE WHEN status IN ('REJECTED', 'SUSPENDED') THEN 1 ELSE 0 END =
        CASE WHEN decision_reason IS NOT NULL AND LEN(TRIM(decision_reason)) > 0 THEN 1 ELSE 0 END)
);
-- BR-28: không nộp đơn mới khi đang có đơn PENDING, APPROVED hoặc SUSPENDED.
CREATE UNIQUE INDEX ux_teacher_application_live ON dbo.teacher_application (applicant_id)
    WHERE status IN ('PENDING', 'APPROVED', 'SUSPENDED');
CREATE INDEX ix_teacher_application_applicant ON dbo.teacher_application (applicant_id);

-- 19. Lớp học (BR-30).
CREATE TABLE dbo.classroom (
    classroom_id  BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT pk_classroom PRIMARY KEY,
    teacher_id    BIGINT NOT NULL CONSTRAINT fk_classroom_teacher REFERENCES dbo.user_account (user_id),
    class_name    NVARCHAR(100) NOT NULL,
    description   NVARCHAR(500) NULL,
    join_code     CHAR(6) COLLATE Latin1_General_100_BIN2 NOT NULL,
    status        VARCHAR(10) COLLATE Latin1_General_100_BIN2 NOT NULL DEFAULT ('ACTIVE'),
    created_at    DATETIMEOFFSET(6) NOT NULL DEFAULT (TODATETIMEOFFSET(SYSUTCDATETIME(), '+00:00')),
    archived_at   DATETIMEOFFSET(6) NULL,
    CONSTRAINT ck_classroom_status CHECK (status IN ('ACTIVE', 'ARCHIVED')),
    CONSTRAINT ck_classroom_name CHECK (LEN(TRIM(class_name)) > 0),
    CONSTRAINT ck_classroom_join_code CHECK (LEN(join_code) = 6 AND join_code NOT LIKE '%[^A-Z0-9]%'),
    CONSTRAINT ck_classroom_archived CHECK (
        (status = 'ARCHIVED' AND archived_at IS NOT NULL) OR (status <> 'ARCHIVED' AND archived_at IS NULL))
);
CREATE UNIQUE INDEX ux_classroom_join_code ON dbo.classroom (join_code);
CREATE INDEX ix_classroom_teacher ON dbo.classroom (teacher_id);

-- 20. Thành viên lớp (BR-33).
CREATE TABLE dbo.class_member (
    classroom_id  BIGINT NOT NULL CONSTRAINT fk_class_member_classroom REFERENCES dbo.classroom (classroom_id),
    learner_id    BIGINT NOT NULL CONSTRAINT fk_class_member_learner REFERENCES dbo.user_account (user_id),
    status        VARCHAR(10) COLLATE Latin1_General_100_BIN2 NOT NULL DEFAULT ('ACTIVE'),
    is_blocked    BIT NOT NULL DEFAULT (0),
    joined_at     DATETIMEOFFSET(6) NOT NULL DEFAULT (TODATETIMEOFFSET(SYSUTCDATETIME(), '+00:00')),
    left_at       DATETIMEOFFSET(6) NULL,
    CONSTRAINT pk_class_member PRIMARY KEY (classroom_id, learner_id),
    CONSTRAINT ck_class_member_status CHECK (status IN ('ACTIVE', 'LEFT', 'REMOVED')),
    CONSTRAINT ck_class_member_left CHECK (
        (status = 'ACTIVE' AND left_at IS NULL) OR (status <> 'ACTIVE' AND left_at IS NOT NULL)),
    CONSTRAINT ck_class_member_blocked CHECK (is_blocked = 0 OR status = 'REMOVED')
);
CREATE INDEX ix_class_member_learner ON dbo.class_member (learner_id);

-- 21. Bài giao (BR-31, BR-32).
CREATE TABLE dbo.assignment (
    assignment_id    BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT pk_assignment PRIMARY KEY,
    classroom_id     BIGINT NOT NULL CONSTRAINT fk_assignment_classroom REFERENCES dbo.classroom (classroom_id),
    assignment_type  VARCHAR(20) COLLATE Latin1_General_100_BIN2 NOT NULL,
    title            NVARCHAR(200) NOT NULL,
    exam_id          BIGINT NULL CONSTRAINT fk_assignment_exam REFERENCES dbo.exam (exam_id),
    due_at           DATETIMEOFFSET(6) NOT NULL,
    status           VARCHAR(10) COLLATE Latin1_General_100_BIN2 NOT NULL DEFAULT ('OPEN'),
    assigned_at      DATETIMEOFFSET(6) NOT NULL DEFAULT (TODATETIMEOFFSET(SYSUTCDATETIME(), '+00:00')),
    closed_at        DATETIMEOFFSET(6) NULL,
    CONSTRAINT ck_assignment_type CHECK (assignment_type IN ('KANA_SET', 'KANJI_SET', 'GRAMMAR_SET', 'EXAM', 'GENERATED_EXAM')),
    CONSTRAINT ck_assignment_exam CHECK (
        (assignment_type IN ('EXAM', 'GENERATED_EXAM') AND exam_id IS NOT NULL)
        OR (assignment_type NOT IN ('EXAM', 'GENERATED_EXAM') AND exam_id IS NULL)),
    CONSTRAINT ck_assignment_status CHECK (status IN ('OPEN', 'CLOSED')),
    CONSTRAINT ck_assignment_title CHECK (LEN(TRIM(title)) > 0),
    CONSTRAINT ck_assignment_due CHECK (due_at > assigned_at),
    CONSTRAINT ck_assignment_closed CHECK (
        (status = 'CLOSED' AND closed_at IS NOT NULL) OR (status <> 'CLOSED' AND closed_at IS NULL)),
    CONSTRAINT uq_assignment_classroom_key UNIQUE (assignment_id, classroom_id)
);
-- BR-32 ý 5: đề tự sinh chỉ thuộc một bài giao.
CREATE UNIQUE INDEX ux_assignment_generated_exam ON dbo.assignment (exam_id) WHERE assignment_type = 'GENERATED_EXAM';
CREATE INDEX ix_assignment_classroom ON dbo.assignment (classroom_id, status);

-- 22. Chữ hoặc điểm ngữ pháp trong bộ bài giao.
CREATE TABLE dbo.assignment_item (
    assignment_id  BIGINT NOT NULL CONSTRAINT fk_assignment_item_assignment REFERENCES dbo.assignment (assignment_id) ON DELETE CASCADE,
    item_id        BIGINT NOT NULL CONSTRAINT fk_assignment_item_item REFERENCES dbo.study_item (item_id),
    CONSTRAINT pk_assignment_item PRIMARY KEY (assignment_id, item_id)
);

-- 23. Bài làm của học viên (6.6, BR-33).
CREATE TABLE dbo.submission (
    assignment_id    BIGINT NOT NULL,
    classroom_id     BIGINT NOT NULL,
    learner_id       BIGINT NOT NULL,
    exam_attempt_id  BIGINT NULL,
    status           VARCHAR(12) COLLATE Latin1_General_100_BIN2 NOT NULL DEFAULT ('NOT_STARTED'),
    started_at       DATETIMEOFFSET(6) NULL,
    submitted_at     DATETIMEOFFSET(6) NULL,
    teacher_comment  NVARCHAR(1000) NULL,
    commented_at     DATETIMEOFFSET(6) NULL,
    CONSTRAINT pk_submission PRIMARY KEY (assignment_id, learner_id),
    CONSTRAINT fk_submission_assignment FOREIGN KEY (assignment_id, classroom_id)
        REFERENCES dbo.assignment (assignment_id, classroom_id) ON DELETE CASCADE,
    CONSTRAINT fk_submission_member FOREIGN KEY (classroom_id, learner_id)
        REFERENCES dbo.class_member (classroom_id, learner_id),
    CONSTRAINT fk_submission_attempt FOREIGN KEY (exam_attempt_id, learner_id)
        REFERENCES dbo.exam_attempt (exam_attempt_id, learner_id),
    CONSTRAINT ck_submission_attempt CHECK (exam_attempt_id IS NULL OR status <> 'NOT_STARTED'),
    CONSTRAINT ck_submission_status CHECK (status IN ('NOT_STARTED', 'IN_PROGRESS', 'SUBMITTED', 'MISSED')),
    CONSTRAINT ck_submission_submitted CHECK (
        (status = 'SUBMITTED' AND submitted_at IS NOT NULL) OR (status <> 'SUBMITTED' AND submitted_at IS NULL)),
    CONSTRAINT ck_submission_started CHECK (status <> 'IN_PROGRESS' OR started_at IS NOT NULL),
    CONSTRAINT ck_submission_comment CHECK (
        (teacher_comment IS NULL AND commented_at IS NULL) OR (teacher_comment IS NOT NULL AND commented_at IS NOT NULL))
);
CREATE INDEX ix_submission_learner ON dbo.submission (learner_id, status);
CREATE INDEX ix_submission_member ON dbo.submission (classroom_id, learner_id);

-- 24. Báo lỗi (BR-21): trỏ tới đúng một mục học, câu hỏi hoặc đề.
CREATE TABLE dbo.content_report (
    report_id     BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT pk_content_report PRIMARY KEY,
    reporter_id   BIGINT NOT NULL CONSTRAINT fk_content_report_reporter REFERENCES dbo.user_account (user_id),
    item_id       BIGINT NULL CONSTRAINT fk_content_report_item REFERENCES dbo.study_item (item_id),
    question_id   BIGINT NULL CONSTRAINT fk_content_report_question REFERENCES dbo.question (question_id),
    exam_id       BIGINT NULL CONSTRAINT fk_content_report_exam REFERENCES dbo.exam (exam_id),
    description   NVARCHAR(1000) NOT NULL,
    status        VARCHAR(10) COLLATE Latin1_General_100_BIN2 NOT NULL DEFAULT ('OPEN'),
    created_at    DATETIMEOFFSET(6) NOT NULL DEFAULT (TODATETIMEOFFSET(SYSUTCDATETIME(), '+00:00')),
    handled_by    BIGINT NULL CONSTRAINT fk_content_report_handler REFERENCES dbo.user_account (user_id),
    handled_at    DATETIMEOFFSET(6) NULL,
    handler_note  NVARCHAR(1000) NULL,
    CONSTRAINT ck_content_report_target CHECK (
        (CASE WHEN item_id IS NULL THEN 0 ELSE 1 END +
         CASE WHEN question_id IS NULL THEN 0 ELSE 1 END +
         CASE WHEN exam_id IS NULL THEN 0 ELSE 1 END) = 1),
    CONSTRAINT ck_content_report_status CHECK (status IN ('OPEN', 'RESOLVED', 'DISMISSED')),
    CONSTRAINT ck_content_report_description CHECK (LEN(TRIM(description)) > 0),
    CONSTRAINT ck_content_report_handled CHECK (
        (status = 'OPEN' AND handled_by IS NULL AND handled_at IS NULL)
        OR (status <> 'OPEN' AND handled_by IS NOT NULL AND handled_at IS NOT NULL
            AND handler_note IS NOT NULL AND LEN(TRIM(handler_note)) > 0))
);
-- SQL Server treats NULL as a value in a unique index, matching NULLS NOT DISTINCT.
CREATE UNIQUE INDEX ux_content_report_open
    ON dbo.content_report (reporter_id, item_id, question_id, exam_id) WHERE status = 'OPEN';
CREATE INDEX ix_content_report_queue ON dbo.content_report (created_at) WHERE status = 'OPEN';

-- 25. Nhật ký thao tác quản trị (BR-34): đúng một trong sáu đối tượng.
CREATE TABLE dbo.audit_log (
    audit_log_id               BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT pk_audit_log PRIMARY KEY,
    actor_id                   BIGINT NOT NULL CONSTRAINT fk_audit_log_actor REFERENCES dbo.user_account (user_id),
    [action]                   VARCHAR(20) COLLATE Latin1_General_100_BIN2 NOT NULL,
    target_user_id             BIGINT NULL CONSTRAINT fk_audit_log_user REFERENCES dbo.user_account (user_id),
    target_application_id      BIGINT NULL CONSTRAINT fk_audit_log_application REFERENCES dbo.teacher_application (application_id),
    target_exam_id             BIGINT NULL CONSTRAINT fk_audit_log_exam REFERENCES dbo.exam (exam_id),
    target_grammar_version_id  BIGINT NULL CONSTRAINT fk_audit_log_grammar_version REFERENCES dbo.grammar_version (grammar_version_id),
    target_question_id         BIGINT NULL CONSTRAINT fk_audit_log_question REFERENCES dbo.question (question_id),
    target_question_group_id   BIGINT NULL CONSTRAINT fk_audit_log_question_group REFERENCES dbo.question_group (question_group_id),
    reason                     NVARCHAR(1000) NULL,
    created_at                 DATETIMEOFFSET(6) NOT NULL DEFAULT (TODATETIMEOFFSET(SYSUTCDATETIME(), '+00:00')),
    CONSTRAINT ck_audit_log_action CHECK ([action] IN (
        'CREATE_ACCOUNT', 'DEACTIVATE', 'REACTIVATE', 'UNLOCK', 'APPROVE', 'REJECT', 'SUSPEND', 'RESTORE',
        'PUBLISH', 'MARK_REVIEWED', 'TAKE_DOWN', 'ARCHIVE')),
    CONSTRAINT ck_audit_log_target CHECK (
        (CASE WHEN target_user_id IS NULL THEN 0 ELSE 1 END +
         CASE WHEN target_application_id IS NULL THEN 0 ELSE 1 END +
         CASE WHEN target_exam_id IS NULL THEN 0 ELSE 1 END +
         CASE WHEN target_grammar_version_id IS NULL THEN 0 ELSE 1 END +
         CASE WHEN target_question_id IS NULL THEN 0 ELSE 1 END +
         CASE WHEN target_question_group_id IS NULL THEN 0 ELSE 1 END) = 1)
);
CREATE INDEX ix_audit_log_time ON dbo.audit_log (created_at);
CREATE INDEX ix_audit_log_actor ON dbo.audit_log (actor_id, created_at);

EXEC sys.sp_executesql N'CREATE FUNCTION dbo.vn_date(@p_ts DATETIMEOFFSET(6))
RETURNS DATE
AS
BEGIN
    RETURN CONVERT(DATE, SWITCHOFFSET(@p_ts, ''+07:00''));
END;';

EXEC sys.sp_executesql N'CREATE FUNCTION dbo.f_unaccent(@p_text NVARCHAR(MAX))
RETURNS NVARCHAR(MAX)
AS
BEGIN
    DECLARE @result NVARCHAR(MAX);
    SET @result = TRANSLATE(@p_text COLLATE Latin1_General_100_BIN2,
        N''áàảãạăắằẳẵặâấầẩẫậéèẻẽẹêếềểễệíìỉĩịóòỏõọôốồổỗộơớờởỡợúùủũụưứừửữựýỳỷỹỵđÁÀẢÃẠĂẮẰẲẴẶÂẤẦẨẪẬÉÈẺẼẸÊẾỀỂỄỆÍÌỈĨỊÓÒỎÕỌÔỐỒỔỖỘƠỚỜỞỠỢÚÙỦŨỤƯỨỪỬỮỰÝỲỶỸỴĐ'',
        N''aaaaaaaaaaaaaaaaaeeeeeeeeeeeiiiiiooooooooooooooooouuuuuuuuuuuyyyyydAAAAAAAAAAAAAAAAAEEEEEEEEEEEIIIIIOOOOOOOOOOOOOOOOOUUUUUUUUUUUYYYYYD'');
    -- Dấu tách rời trong chuỗi Unicode dạng phân rã.
    SET @result = REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(
        @result COLLATE Latin1_General_100_BIN2, NCHAR(768), N''''), NCHAR(769), N''''),
        NCHAR(777), N''''), NCHAR(771), N''''), NCHAR(803), N'''');
    RETURN REPLACE(REPLACE(REPLACE(@result COLLATE Latin1_General_100_BIN2, NCHAR(774), N''''),
        NCHAR(770), N''''), NCHAR(795), N'''');
END;';

EXEC sys.sp_executesql N'CREATE VIEW dbo.v_teacher
AS
SELECT a.applicant_id AS teacher_id, a.application_id, u.full_name, a.specialty, a.region,
       CASE WHEN a.is_experience_public = 1 THEN a.experience END AS experience,
       CASE WHEN a.is_certificate_public = 1 THEN a.certificate END AS certificate,
       CASE WHEN a.is_contact_public = 1 THEN a.contact_channel END AS contact_channel
FROM dbo.teacher_application AS a
JOIN dbo.user_account AS u ON u.user_id = a.applicant_id
WHERE a.status = ''APPROVED'' AND u.status = ''ACTIVE'';';

EXEC sys.sp_executesql N'CREATE VIEW dbo.v_learner_xp
AS
SELECT learner_id, CONVERT(INT, SUM(CONVERT(BIGINT, xp))) AS total_xp,
       CONVERT(INT, SUM(CONVERT(BIGINT, xp)) / 500 + 1) AS learner_level
FROM (
    SELECT learner_id, xp_awarded AS xp FROM dbo.practice_attempt
    UNION ALL
    SELECT learner_id, xp_awarded FROM dbo.exam_attempt
) AS t
GROUP BY learner_id;';

EXEC sys.sp_executesql N'CREATE VIEW dbo.v_learner_streak
AS
WITH days AS (
    SELECT learner_id, dbo.vn_date(practiced_at) AS d FROM dbo.practice_attempt
    UNION
    SELECT learner_id, dbo.vn_date(finished_at) FROM dbo.exam_attempt WHERE status = ''SUBMITTED''
), numbered_days AS (
    SELECT learner_id, d,
           DATEADD(DAY, -CONVERT(INT, ROW_NUMBER() OVER (PARTITION BY learner_id ORDER BY d)), d) AS grp
    FROM days
), runs AS (
    SELECT learner_id, MAX(d) AS last_day, COUNT(*) AS run_length
    FROM numbered_days
    GROUP BY learner_id, grp
)
SELECT learner_id,
       COALESCE(MAX(CASE WHEN last_day >= DATEADD(DAY, -1, dbo.vn_date(TODATETIMEOFFSET(SYSUTCDATETIME(), ''+00:00'')))
                         THEN run_length END), 0) AS current_streak,
       MAX(run_length) AS best_streak
FROM runs
GROUP BY learner_id;';

EXEC sys.sp_executesql N'CREATE VIEW dbo.v_due_item
AS
SELECT m.learner_id, m.item_id, s.item_type, m.mastery_level, m.due_on
FROM dbo.mastery AS m
JOIN dbo.study_item AS s ON s.item_id = m.item_id
WHERE m.due_on <= dbo.vn_date(TODATETIMEOFFSET(SYSUTCDATETIME(), ''+00:00''))
  AND (s.item_type <> ''GRAMMAR''
       OR EXISTS (SELECT 1 FROM dbo.grammar_version AS v WHERE v.item_id = m.item_id AND v.status = ''PUBLISHED''));';

EXEC sys.sp_executesql N'CREATE VIEW dbo.v_learner_progress
AS
WITH scope_items AS (
    SELECT ''TOPIC'' AS scope_type, CONVERT(VARCHAR(20), topic_id) COLLATE DATABASE_DEFAULT AS scope_key, item_id
    FROM dbo.study_item WHERE topic_id IS NOT NULL
    UNION ALL
    SELECT ''LEVEL'', level_code COLLATE DATABASE_DEFAULT, item_id
    FROM dbo.study_item WHERE item_type IN (''KANJI'', ''WORD'')
    UNION ALL
    SELECT ''KANA_TABLE'', script COLLATE DATABASE_DEFAULT, item_id
    FROM dbo.study_item WHERE item_type = ''KANA'' AND kana_group <> ''COMBO''
), totals AS (
    SELECT scope_type, scope_key, COUNT(*) AS item_count
    FROM scope_items
    GROUP BY scope_type, scope_key
)
SELECT m.learner_id, s.scope_type, s.scope_key, t.item_count,
       SUM(CASE WHEN m.mastery_level >= 4 THEN 1 ELSE 0 END) AS mastered_count,
       CONVERT(INT, FLOOR(100.0 * SUM(CASE WHEN m.mastery_level >= 4 THEN 1 ELSE 0 END) / t.item_count)) AS [percent]
FROM dbo.mastery AS m
JOIN scope_items AS s ON s.item_id = m.item_id
JOIN totals AS t ON t.scope_type = s.scope_type AND t.scope_key = s.scope_key
GROUP BY m.learner_id, s.scope_type, s.scope_key, t.item_count;';

EXEC sys.sp_executesql N'CREATE VIEW dbo.v_exam_attempt_score
AS
WITH counted AS (
    SELECT a.exam_attempt_id,
           SUM(CASE WHEN eq.section_code <> ''LISTENING'' THEN 1 ELSE 0 END) AS language_total,
           SUM(CASE WHEN eq.section_code <> ''LISTENING'' AND o.is_correct = 1 THEN 1 ELSE 0 END) AS language_correct,
           SUM(CASE WHEN eq.section_code = ''LISTENING'' THEN 1 ELSE 0 END) AS listening_total,
           SUM(CASE WHEN eq.section_code = ''LISTENING'' AND o.is_correct = 1 THEN 1 ELSE 0 END) AS listening_correct
    FROM dbo.exam_attempt AS a
    JOIN dbo.exam_question AS eq ON eq.exam_id = a.exam_id
    LEFT JOIN dbo.exam_answer AS ans ON ans.exam_attempt_id = a.exam_attempt_id AND ans.question_id = eq.question_id
    LEFT JOIN dbo.question_option AS o ON o.question_id = ans.question_id AND o.option_no = ans.option_no
    WHERE a.status = ''SUBMITTED''
    GROUP BY a.exam_attempt_id
), scored AS (
    SELECT a.exam_attempt_id, a.learner_id, a.exam_id, a.mode, e.exam_type, e.level_code, a.finished_at,
           c.language_correct, c.language_total, c.listening_correct, c.listening_total,
           CONVERT(INT, ROUND(c.language_correct * 120.0 / NULLIF(c.language_total, 0), 0)) AS language_score,
           CONVERT(INT, ROUND(c.listening_correct * 60.0 / NULLIF(c.listening_total, 0), 0)) AS listening_score
    FROM counted AS c
    JOIN dbo.exam_attempt AS a ON a.exam_attempt_id = c.exam_attempt_id
    JOIN dbo.exam AS e ON e.exam_id = a.exam_id
)
SELECT scored.*, language_score + listening_score AS total_score,
       CONVERT(BIT, CASE
           WHEN mode <> ''MOCK'' THEN NULL
           WHEN language_score < 38 OR listening_score < 19 THEN 0
           WHEN language_score IS NULL OR listening_score IS NULL THEN NULL
           WHEN language_score + listening_score >= CASE WHEN level_code = ''N5'' THEN 80 ELSE 90 END THEN 1
           ELSE 0
       END) AS is_passed,
       CONVERT(BIT, CASE WHEN exam_type <> ''FULL'' THEN 1 ELSE 0 END) AS is_provisional
FROM scored;';

EXEC sys.sp_executesql N'CREATE VIEW dbo.v_submission
AS
SELECT s.*, a.due_at,
       CONVERT(BIT, CASE WHEN s.submitted_at IS NULL THEN NULL WHEN s.submitted_at > a.due_at THEN 1 ELSE 0 END) AS is_late
FROM dbo.submission AS s
JOIN dbo.assignment AS a ON a.assignment_id = s.assignment_id;';

-- V002__seed_kana.sql — dữ liệu bảng kana (mục 3 của requirement v1.3).
-- Mỗi bảng: 46 chữ cơ bản (BASIC) + 25 chữ có dấu ゛゜ (VOICED) là mục học.
-- Romaji theo Hepburn. Dữ liệu nét: file KanjiVG đặt tên theo mã Unicode 5 chữ số hex (あ = 03042.svg).
INSERT INTO dbo.study_item (item_type, item_text, level_code, script, kana_group, romaji, row_no, col_no, stroke_svg_key) VALUES
    (N'KANA', N'あ', N'INTRO', N'HIRAGANA', N'BASIC', N'a', 1, 1, N'kanjivg/03042.svg'),
    (N'KANA', N'い', N'INTRO', N'HIRAGANA', N'BASIC', N'i', 1, 2, N'kanjivg/03044.svg'),
    (N'KANA', N'う', N'INTRO', N'HIRAGANA', N'BASIC', N'u', 1, 3, N'kanjivg/03046.svg'),
    (N'KANA', N'え', N'INTRO', N'HIRAGANA', N'BASIC', N'e', 1, 4, N'kanjivg/03048.svg'),
    (N'KANA', N'お', N'INTRO', N'HIRAGANA', N'BASIC', N'o', 1, 5, N'kanjivg/0304a.svg'),
    (N'KANA', N'か', N'INTRO', N'HIRAGANA', N'BASIC', N'ka', 2, 1, N'kanjivg/0304b.svg'),
    (N'KANA', N'き', N'INTRO', N'HIRAGANA', N'BASIC', N'ki', 2, 2, N'kanjivg/0304d.svg'),
    (N'KANA', N'く', N'INTRO', N'HIRAGANA', N'BASIC', N'ku', 2, 3, N'kanjivg/0304f.svg'),
    (N'KANA', N'け', N'INTRO', N'HIRAGANA', N'BASIC', N'ke', 2, 4, N'kanjivg/03051.svg'),
    (N'KANA', N'こ', N'INTRO', N'HIRAGANA', N'BASIC', N'ko', 2, 5, N'kanjivg/03053.svg'),
    (N'KANA', N'さ', N'INTRO', N'HIRAGANA', N'BASIC', N'sa', 3, 1, N'kanjivg/03055.svg'),
    (N'KANA', N'し', N'INTRO', N'HIRAGANA', N'BASIC', N'shi', 3, 2, N'kanjivg/03057.svg'),
    (N'KANA', N'す', N'INTRO', N'HIRAGANA', N'BASIC', N'su', 3, 3, N'kanjivg/03059.svg'),
    (N'KANA', N'せ', N'INTRO', N'HIRAGANA', N'BASIC', N'se', 3, 4, N'kanjivg/0305b.svg'),
    (N'KANA', N'そ', N'INTRO', N'HIRAGANA', N'BASIC', N'so', 3, 5, N'kanjivg/0305d.svg'),
    (N'KANA', N'た', N'INTRO', N'HIRAGANA', N'BASIC', N'ta', 4, 1, N'kanjivg/0305f.svg'),
    (N'KANA', N'ち', N'INTRO', N'HIRAGANA', N'BASIC', N'chi', 4, 2, N'kanjivg/03061.svg'),
    (N'KANA', N'つ', N'INTRO', N'HIRAGANA', N'BASIC', N'tsu', 4, 3, N'kanjivg/03064.svg'),
    (N'KANA', N'て', N'INTRO', N'HIRAGANA', N'BASIC', N'te', 4, 4, N'kanjivg/03066.svg'),
    (N'KANA', N'と', N'INTRO', N'HIRAGANA', N'BASIC', N'to', 4, 5, N'kanjivg/03068.svg'),
    (N'KANA', N'な', N'INTRO', N'HIRAGANA', N'BASIC', N'na', 5, 1, N'kanjivg/0306a.svg'),
    (N'KANA', N'に', N'INTRO', N'HIRAGANA', N'BASIC', N'ni', 5, 2, N'kanjivg/0306b.svg'),
    (N'KANA', N'ぬ', N'INTRO', N'HIRAGANA', N'BASIC', N'nu', 5, 3, N'kanjivg/0306c.svg'),
    (N'KANA', N'ね', N'INTRO', N'HIRAGANA', N'BASIC', N'ne', 5, 4, N'kanjivg/0306d.svg'),
    (N'KANA', N'の', N'INTRO', N'HIRAGANA', N'BASIC', N'no', 5, 5, N'kanjivg/0306e.svg'),
    (N'KANA', N'は', N'INTRO', N'HIRAGANA', N'BASIC', N'ha', 6, 1, N'kanjivg/0306f.svg'),
    (N'KANA', N'ひ', N'INTRO', N'HIRAGANA', N'BASIC', N'hi', 6, 2, N'kanjivg/03072.svg'),
    (N'KANA', N'ふ', N'INTRO', N'HIRAGANA', N'BASIC', N'fu', 6, 3, N'kanjivg/03075.svg'),
    (N'KANA', N'へ', N'INTRO', N'HIRAGANA', N'BASIC', N'he', 6, 4, N'kanjivg/03078.svg'),
    (N'KANA', N'ほ', N'INTRO', N'HIRAGANA', N'BASIC', N'ho', 6, 5, N'kanjivg/0307b.svg'),
    (N'KANA', N'ま', N'INTRO', N'HIRAGANA', N'BASIC', N'ma', 7, 1, N'kanjivg/0307e.svg'),
    (N'KANA', N'み', N'INTRO', N'HIRAGANA', N'BASIC', N'mi', 7, 2, N'kanjivg/0307f.svg'),
    (N'KANA', N'む', N'INTRO', N'HIRAGANA', N'BASIC', N'mu', 7, 3, N'kanjivg/03080.svg'),
    (N'KANA', N'め', N'INTRO', N'HIRAGANA', N'BASIC', N'me', 7, 4, N'kanjivg/03081.svg'),
    (N'KANA', N'も', N'INTRO', N'HIRAGANA', N'BASIC', N'mo', 7, 5, N'kanjivg/03082.svg'),
    (N'KANA', N'や', N'INTRO', N'HIRAGANA', N'BASIC', N'ya', 8, 1, N'kanjivg/03084.svg'),
    (N'KANA', N'ゆ', N'INTRO', N'HIRAGANA', N'BASIC', N'yu', 8, 3, N'kanjivg/03086.svg'),
    (N'KANA', N'よ', N'INTRO', N'HIRAGANA', N'BASIC', N'yo', 8, 5, N'kanjivg/03088.svg'),
    (N'KANA', N'ら', N'INTRO', N'HIRAGANA', N'BASIC', N'ra', 9, 1, N'kanjivg/03089.svg'),
    (N'KANA', N'り', N'INTRO', N'HIRAGANA', N'BASIC', N'ri', 9, 2, N'kanjivg/0308a.svg'),
    (N'KANA', N'る', N'INTRO', N'HIRAGANA', N'BASIC', N'ru', 9, 3, N'kanjivg/0308b.svg'),
    (N'KANA', N'れ', N'INTRO', N'HIRAGANA', N'BASIC', N're', 9, 4, N'kanjivg/0308c.svg'),
    (N'KANA', N'ろ', N'INTRO', N'HIRAGANA', N'BASIC', N'ro', 9, 5, N'kanjivg/0308d.svg'),
    (N'KANA', N'わ', N'INTRO', N'HIRAGANA', N'BASIC', N'wa', 10, 1, N'kanjivg/0308f.svg'),
    (N'KANA', N'を', N'INTRO', N'HIRAGANA', N'BASIC', N'wo', 10, 5, N'kanjivg/03092.svg'),
    (N'KANA', N'ん', N'INTRO', N'HIRAGANA', N'BASIC', N'n', 11, 1, N'kanjivg/03093.svg'),
    (N'KANA', N'が', N'INTRO', N'HIRAGANA', N'VOICED', N'ga', 12, 1, N'kanjivg/0304c.svg'),
    (N'KANA', N'ぎ', N'INTRO', N'HIRAGANA', N'VOICED', N'gi', 12, 2, N'kanjivg/0304e.svg'),
    (N'KANA', N'ぐ', N'INTRO', N'HIRAGANA', N'VOICED', N'gu', 12, 3, N'kanjivg/03050.svg'),
    (N'KANA', N'げ', N'INTRO', N'HIRAGANA', N'VOICED', N'ge', 12, 4, N'kanjivg/03052.svg'),
    (N'KANA', N'ご', N'INTRO', N'HIRAGANA', N'VOICED', N'go', 12, 5, N'kanjivg/03054.svg'),
    (N'KANA', N'ざ', N'INTRO', N'HIRAGANA', N'VOICED', N'za', 13, 1, N'kanjivg/03056.svg'),
    (N'KANA', N'じ', N'INTRO', N'HIRAGANA', N'VOICED', N'ji', 13, 2, N'kanjivg/03058.svg'),
    (N'KANA', N'ず', N'INTRO', N'HIRAGANA', N'VOICED', N'zu', 13, 3, N'kanjivg/0305a.svg'),
    (N'KANA', N'ぜ', N'INTRO', N'HIRAGANA', N'VOICED', N'ze', 13, 4, N'kanjivg/0305c.svg'),
    (N'KANA', N'ぞ', N'INTRO', N'HIRAGANA', N'VOICED', N'zo', 13, 5, N'kanjivg/0305e.svg'),
    (N'KANA', N'だ', N'INTRO', N'HIRAGANA', N'VOICED', N'da', 14, 1, N'kanjivg/03060.svg'),
    (N'KANA', N'ぢ', N'INTRO', N'HIRAGANA', N'VOICED', N'ji', 14, 2, N'kanjivg/03062.svg'),
    (N'KANA', N'づ', N'INTRO', N'HIRAGANA', N'VOICED', N'zu', 14, 3, N'kanjivg/03065.svg'),
    (N'KANA', N'で', N'INTRO', N'HIRAGANA', N'VOICED', N'de', 14, 4, N'kanjivg/03067.svg'),
    (N'KANA', N'ど', N'INTRO', N'HIRAGANA', N'VOICED', N'do', 14, 5, N'kanjivg/03069.svg'),
    (N'KANA', N'ば', N'INTRO', N'HIRAGANA', N'VOICED', N'ba', 15, 1, N'kanjivg/03070.svg'),
    (N'KANA', N'び', N'INTRO', N'HIRAGANA', N'VOICED', N'bi', 15, 2, N'kanjivg/03073.svg'),
    (N'KANA', N'ぶ', N'INTRO', N'HIRAGANA', N'VOICED', N'bu', 15, 3, N'kanjivg/03076.svg'),
    (N'KANA', N'べ', N'INTRO', N'HIRAGANA', N'VOICED', N'be', 15, 4, N'kanjivg/03079.svg'),
    (N'KANA', N'ぼ', N'INTRO', N'HIRAGANA', N'VOICED', N'bo', 15, 5, N'kanjivg/0307c.svg'),
    (N'KANA', N'ぱ', N'INTRO', N'HIRAGANA', N'VOICED', N'pa', 16, 1, N'kanjivg/03071.svg'),
    (N'KANA', N'ぴ', N'INTRO', N'HIRAGANA', N'VOICED', N'pi', 16, 2, N'kanjivg/03074.svg'),
    (N'KANA', N'ぷ', N'INTRO', N'HIRAGANA', N'VOICED', N'pu', 16, 3, N'kanjivg/03077.svg'),
    (N'KANA', N'ぺ', N'INTRO', N'HIRAGANA', N'VOICED', N'pe', 16, 4, N'kanjivg/0307a.svg'),
    (N'KANA', N'ぽ', N'INTRO', N'HIRAGANA', N'VOICED', N'po', 16, 5, N'kanjivg/0307d.svg'),
    (N'KANA', N'ア', N'INTRO', N'KATAKANA', N'BASIC', N'a', 1, 1, N'kanjivg/030a2.svg'),
    (N'KANA', N'イ', N'INTRO', N'KATAKANA', N'BASIC', N'i', 1, 2, N'kanjivg/030a4.svg'),
    (N'KANA', N'ウ', N'INTRO', N'KATAKANA', N'BASIC', N'u', 1, 3, N'kanjivg/030a6.svg'),
    (N'KANA', N'エ', N'INTRO', N'KATAKANA', N'BASIC', N'e', 1, 4, N'kanjivg/030a8.svg'),
    (N'KANA', N'オ', N'INTRO', N'KATAKANA', N'BASIC', N'o', 1, 5, N'kanjivg/030aa.svg'),
    (N'KANA', N'カ', N'INTRO', N'KATAKANA', N'BASIC', N'ka', 2, 1, N'kanjivg/030ab.svg'),
    (N'KANA', N'キ', N'INTRO', N'KATAKANA', N'BASIC', N'ki', 2, 2, N'kanjivg/030ad.svg'),
    (N'KANA', N'ク', N'INTRO', N'KATAKANA', N'BASIC', N'ku', 2, 3, N'kanjivg/030af.svg'),
    (N'KANA', N'ケ', N'INTRO', N'KATAKANA', N'BASIC', N'ke', 2, 4, N'kanjivg/030b1.svg'),
    (N'KANA', N'コ', N'INTRO', N'KATAKANA', N'BASIC', N'ko', 2, 5, N'kanjivg/030b3.svg'),
    (N'KANA', N'サ', N'INTRO', N'KATAKANA', N'BASIC', N'sa', 3, 1, N'kanjivg/030b5.svg'),
    (N'KANA', N'シ', N'INTRO', N'KATAKANA', N'BASIC', N'shi', 3, 2, N'kanjivg/030b7.svg'),
    (N'KANA', N'ス', N'INTRO', N'KATAKANA', N'BASIC', N'su', 3, 3, N'kanjivg/030b9.svg'),
    (N'KANA', N'セ', N'INTRO', N'KATAKANA', N'BASIC', N'se', 3, 4, N'kanjivg/030bb.svg'),
    (N'KANA', N'ソ', N'INTRO', N'KATAKANA', N'BASIC', N'so', 3, 5, N'kanjivg/030bd.svg'),
    (N'KANA', N'タ', N'INTRO', N'KATAKANA', N'BASIC', N'ta', 4, 1, N'kanjivg/030bf.svg'),
    (N'KANA', N'チ', N'INTRO', N'KATAKANA', N'BASIC', N'chi', 4, 2, N'kanjivg/030c1.svg'),
    (N'KANA', N'ツ', N'INTRO', N'KATAKANA', N'BASIC', N'tsu', 4, 3, N'kanjivg/030c4.svg'),
    (N'KANA', N'テ', N'INTRO', N'KATAKANA', N'BASIC', N'te', 4, 4, N'kanjivg/030c6.svg'),
    (N'KANA', N'ト', N'INTRO', N'KATAKANA', N'BASIC', N'to', 4, 5, N'kanjivg/030c8.svg'),
    (N'KANA', N'ナ', N'INTRO', N'KATAKANA', N'BASIC', N'na', 5, 1, N'kanjivg/030ca.svg'),
    (N'KANA', N'ニ', N'INTRO', N'KATAKANA', N'BASIC', N'ni', 5, 2, N'kanjivg/030cb.svg'),
    (N'KANA', N'ヌ', N'INTRO', N'KATAKANA', N'BASIC', N'nu', 5, 3, N'kanjivg/030cc.svg'),
    (N'KANA', N'ネ', N'INTRO', N'KATAKANA', N'BASIC', N'ne', 5, 4, N'kanjivg/030cd.svg'),
    (N'KANA', N'ノ', N'INTRO', N'KATAKANA', N'BASIC', N'no', 5, 5, N'kanjivg/030ce.svg'),
    (N'KANA', N'ハ', N'INTRO', N'KATAKANA', N'BASIC', N'ha', 6, 1, N'kanjivg/030cf.svg'),
    (N'KANA', N'ヒ', N'INTRO', N'KATAKANA', N'BASIC', N'hi', 6, 2, N'kanjivg/030d2.svg'),
    (N'KANA', N'フ', N'INTRO', N'KATAKANA', N'BASIC', N'fu', 6, 3, N'kanjivg/030d5.svg'),
    (N'KANA', N'ヘ', N'INTRO', N'KATAKANA', N'BASIC', N'he', 6, 4, N'kanjivg/030d8.svg'),
    (N'KANA', N'ホ', N'INTRO', N'KATAKANA', N'BASIC', N'ho', 6, 5, N'kanjivg/030db.svg'),
    (N'KANA', N'マ', N'INTRO', N'KATAKANA', N'BASIC', N'ma', 7, 1, N'kanjivg/030de.svg'),
    (N'KANA', N'ミ', N'INTRO', N'KATAKANA', N'BASIC', N'mi', 7, 2, N'kanjivg/030df.svg'),
    (N'KANA', N'ム', N'INTRO', N'KATAKANA', N'BASIC', N'mu', 7, 3, N'kanjivg/030e0.svg'),
    (N'KANA', N'メ', N'INTRO', N'KATAKANA', N'BASIC', N'me', 7, 4, N'kanjivg/030e1.svg'),
    (N'KANA', N'モ', N'INTRO', N'KATAKANA', N'BASIC', N'mo', 7, 5, N'kanjivg/030e2.svg'),
    (N'KANA', N'ヤ', N'INTRO', N'KATAKANA', N'BASIC', N'ya', 8, 1, N'kanjivg/030e4.svg'),
    (N'KANA', N'ユ', N'INTRO', N'KATAKANA', N'BASIC', N'yu', 8, 3, N'kanjivg/030e6.svg'),
    (N'KANA', N'ヨ', N'INTRO', N'KATAKANA', N'BASIC', N'yo', 8, 5, N'kanjivg/030e8.svg'),
    (N'KANA', N'ラ', N'INTRO', N'KATAKANA', N'BASIC', N'ra', 9, 1, N'kanjivg/030e9.svg'),
    (N'KANA', N'リ', N'INTRO', N'KATAKANA', N'BASIC', N'ri', 9, 2, N'kanjivg/030ea.svg'),
    (N'KANA', N'ル', N'INTRO', N'KATAKANA', N'BASIC', N'ru', 9, 3, N'kanjivg/030eb.svg'),
    (N'KANA', N'レ', N'INTRO', N'KATAKANA', N'BASIC', N're', 9, 4, N'kanjivg/030ec.svg'),
    (N'KANA', N'ロ', N'INTRO', N'KATAKANA', N'BASIC', N'ro', 9, 5, N'kanjivg/030ed.svg'),
    (N'KANA', N'ワ', N'INTRO', N'KATAKANA', N'BASIC', N'wa', 10, 1, N'kanjivg/030ef.svg'),
    (N'KANA', N'ヲ', N'INTRO', N'KATAKANA', N'BASIC', N'wo', 10, 5, N'kanjivg/030f2.svg'),
    (N'KANA', N'ン', N'INTRO', N'KATAKANA', N'BASIC', N'n', 11, 1, N'kanjivg/030f3.svg'),
    (N'KANA', N'ガ', N'INTRO', N'KATAKANA', N'VOICED', N'ga', 12, 1, N'kanjivg/030ac.svg'),
    (N'KANA', N'ギ', N'INTRO', N'KATAKANA', N'VOICED', N'gi', 12, 2, N'kanjivg/030ae.svg'),
    (N'KANA', N'グ', N'INTRO', N'KATAKANA', N'VOICED', N'gu', 12, 3, N'kanjivg/030b0.svg'),
    (N'KANA', N'ゲ', N'INTRO', N'KATAKANA', N'VOICED', N'ge', 12, 4, N'kanjivg/030b2.svg'),
    (N'KANA', N'ゴ', N'INTRO', N'KATAKANA', N'VOICED', N'go', 12, 5, N'kanjivg/030b4.svg'),
    (N'KANA', N'ザ', N'INTRO', N'KATAKANA', N'VOICED', N'za', 13, 1, N'kanjivg/030b6.svg'),
    (N'KANA', N'ジ', N'INTRO', N'KATAKANA', N'VOICED', N'ji', 13, 2, N'kanjivg/030b8.svg'),
    (N'KANA', N'ズ', N'INTRO', N'KATAKANA', N'VOICED', N'zu', 13, 3, N'kanjivg/030ba.svg'),
    (N'KANA', N'ゼ', N'INTRO', N'KATAKANA', N'VOICED', N'ze', 13, 4, N'kanjivg/030bc.svg'),
    (N'KANA', N'ゾ', N'INTRO', N'KATAKANA', N'VOICED', N'zo', 13, 5, N'kanjivg/030be.svg'),
    (N'KANA', N'ダ', N'INTRO', N'KATAKANA', N'VOICED', N'da', 14, 1, N'kanjivg/030c0.svg'),
    (N'KANA', N'ヂ', N'INTRO', N'KATAKANA', N'VOICED', N'ji', 14, 2, N'kanjivg/030c2.svg'),
    (N'KANA', N'ヅ', N'INTRO', N'KATAKANA', N'VOICED', N'zu', 14, 3, N'kanjivg/030c5.svg'),
    (N'KANA', N'デ', N'INTRO', N'KATAKANA', N'VOICED', N'de', 14, 4, N'kanjivg/030c7.svg'),
    (N'KANA', N'ド', N'INTRO', N'KATAKANA', N'VOICED', N'do', 14, 5, N'kanjivg/030c9.svg'),
    (N'KANA', N'バ', N'INTRO', N'KATAKANA', N'VOICED', N'ba', 15, 1, N'kanjivg/030d0.svg'),
    (N'KANA', N'ビ', N'INTRO', N'KATAKANA', N'VOICED', N'bi', 15, 2, N'kanjivg/030d3.svg'),
    (N'KANA', N'ブ', N'INTRO', N'KATAKANA', N'VOICED', N'bu', 15, 3, N'kanjivg/030d6.svg'),
    (N'KANA', N'ベ', N'INTRO', N'KATAKANA', N'VOICED', N'be', 15, 4, N'kanjivg/030d9.svg'),
    (N'KANA', N'ボ', N'INTRO', N'KATAKANA', N'VOICED', N'bo', 15, 5, N'kanjivg/030dc.svg'),
    (N'KANA', N'パ', N'INTRO', N'KATAKANA', N'VOICED', N'pa', 16, 1, N'kanjivg/030d1.svg'),
    (N'KANA', N'ピ', N'INTRO', N'KATAKANA', N'VOICED', N'pi', 16, 2, N'kanjivg/030d4.svg'),
    (N'KANA', N'プ', N'INTRO', N'KATAKANA', N'VOICED', N'pu', 16, 3, N'kanjivg/030d7.svg'),
    (N'KANA', N'ペ', N'INTRO', N'KATAKANA', N'VOICED', N'pe', 16, 4, N'kanjivg/030da.svg'),
    (N'KANA', N'ポ', N'INTRO', N'KATAKANA', N'VOICED', N'po', 16, 5, N'kanjivg/030dd.svg');

-- Âm ghép (きゃ…): có trong bảng chữ và quiz, không có mức thuộc.
INSERT INTO dbo.study_item (item_type, item_text, level_code, script, kana_group, romaji, row_no, col_no) VALUES
    (N'KANA', N'きゃ', N'INTRO', N'HIRAGANA', N'COMBO', N'kya', 1, 1),
    (N'KANA', N'きゅ', N'INTRO', N'HIRAGANA', N'COMBO', N'kyu', 1, 2),
    (N'KANA', N'きょ', N'INTRO', N'HIRAGANA', N'COMBO', N'kyo', 1, 3),
    (N'KANA', N'しゃ', N'INTRO', N'HIRAGANA', N'COMBO', N'sha', 2, 1),
    (N'KANA', N'しゅ', N'INTRO', N'HIRAGANA', N'COMBO', N'shu', 2, 2),
    (N'KANA', N'しょ', N'INTRO', N'HIRAGANA', N'COMBO', N'sho', 2, 3),
    (N'KANA', N'ちゃ', N'INTRO', N'HIRAGANA', N'COMBO', N'cha', 3, 1),
    (N'KANA', N'ちゅ', N'INTRO', N'HIRAGANA', N'COMBO', N'chu', 3, 2),
    (N'KANA', N'ちょ', N'INTRO', N'HIRAGANA', N'COMBO', N'cho', 3, 3),
    (N'KANA', N'にゃ', N'INTRO', N'HIRAGANA', N'COMBO', N'nya', 4, 1),
    (N'KANA', N'にゅ', N'INTRO', N'HIRAGANA', N'COMBO', N'nyu', 4, 2),
    (N'KANA', N'にょ', N'INTRO', N'HIRAGANA', N'COMBO', N'nyo', 4, 3),
    (N'KANA', N'ひゃ', N'INTRO', N'HIRAGANA', N'COMBO', N'hya', 5, 1),
    (N'KANA', N'ひゅ', N'INTRO', N'HIRAGANA', N'COMBO', N'hyu', 5, 2),
    (N'KANA', N'ひょ', N'INTRO', N'HIRAGANA', N'COMBO', N'hyo', 5, 3),
    (N'KANA', N'みゃ', N'INTRO', N'HIRAGANA', N'COMBO', N'mya', 6, 1),
    (N'KANA', N'みゅ', N'INTRO', N'HIRAGANA', N'COMBO', N'myu', 6, 2),
    (N'KANA', N'みょ', N'INTRO', N'HIRAGANA', N'COMBO', N'myo', 6, 3),
    (N'KANA', N'りゃ', N'INTRO', N'HIRAGANA', N'COMBO', N'rya', 7, 1),
    (N'KANA', N'りゅ', N'INTRO', N'HIRAGANA', N'COMBO', N'ryu', 7, 2),
    (N'KANA', N'りょ', N'INTRO', N'HIRAGANA', N'COMBO', N'ryo', 7, 3),
    (N'KANA', N'ぎゃ', N'INTRO', N'HIRAGANA', N'COMBO', N'gya', 8, 1),
    (N'KANA', N'ぎゅ', N'INTRO', N'HIRAGANA', N'COMBO', N'gyu', 8, 2),
    (N'KANA', N'ぎょ', N'INTRO', N'HIRAGANA', N'COMBO', N'gyo', 8, 3),
    (N'KANA', N'じゃ', N'INTRO', N'HIRAGANA', N'COMBO', N'ja', 9, 1),
    (N'KANA', N'じゅ', N'INTRO', N'HIRAGANA', N'COMBO', N'ju', 9, 2),
    (N'KANA', N'じょ', N'INTRO', N'HIRAGANA', N'COMBO', N'jo', 9, 3),
    (N'KANA', N'びゃ', N'INTRO', N'HIRAGANA', N'COMBO', N'bya', 10, 1),
    (N'KANA', N'びゅ', N'INTRO', N'HIRAGANA', N'COMBO', N'byu', 10, 2),
    (N'KANA', N'びょ', N'INTRO', N'HIRAGANA', N'COMBO', N'byo', 10, 3),
    (N'KANA', N'ぴゃ', N'INTRO', N'HIRAGANA', N'COMBO', N'pya', 11, 1),
    (N'KANA', N'ぴゅ', N'INTRO', N'HIRAGANA', N'COMBO', N'pyu', 11, 2),
    (N'KANA', N'ぴょ', N'INTRO', N'HIRAGANA', N'COMBO', N'pyo', 11, 3),
    (N'KANA', N'キャ', N'INTRO', N'KATAKANA', N'COMBO', N'kya', 1, 1),
    (N'KANA', N'キュ', N'INTRO', N'KATAKANA', N'COMBO', N'kyu', 1, 2),
    (N'KANA', N'キョ', N'INTRO', N'KATAKANA', N'COMBO', N'kyo', 1, 3),
    (N'KANA', N'シャ', N'INTRO', N'KATAKANA', N'COMBO', N'sha', 2, 1),
    (N'KANA', N'シュ', N'INTRO', N'KATAKANA', N'COMBO', N'shu', 2, 2),
    (N'KANA', N'ショ', N'INTRO', N'KATAKANA', N'COMBO', N'sho', 2, 3),
    (N'KANA', N'チャ', N'INTRO', N'KATAKANA', N'COMBO', N'cha', 3, 1),
    (N'KANA', N'チュ', N'INTRO', N'KATAKANA', N'COMBO', N'chu', 3, 2),
    (N'KANA', N'チョ', N'INTRO', N'KATAKANA', N'COMBO', N'cho', 3, 3),
    (N'KANA', N'ニャ', N'INTRO', N'KATAKANA', N'COMBO', N'nya', 4, 1),
    (N'KANA', N'ニュ', N'INTRO', N'KATAKANA', N'COMBO', N'nyu', 4, 2),
    (N'KANA', N'ニョ', N'INTRO', N'KATAKANA', N'COMBO', N'nyo', 4, 3),
    (N'KANA', N'ヒャ', N'INTRO', N'KATAKANA', N'COMBO', N'hya', 5, 1),
    (N'KANA', N'ヒュ', N'INTRO', N'KATAKANA', N'COMBO', N'hyu', 5, 2),
    (N'KANA', N'ヒョ', N'INTRO', N'KATAKANA', N'COMBO', N'hyo', 5, 3),
    (N'KANA', N'ミャ', N'INTRO', N'KATAKANA', N'COMBO', N'mya', 6, 1),
    (N'KANA', N'ミュ', N'INTRO', N'KATAKANA', N'COMBO', N'myu', 6, 2),
    (N'KANA', N'ミョ', N'INTRO', N'KATAKANA', N'COMBO', N'myo', 6, 3),
    (N'KANA', N'リャ', N'INTRO', N'KATAKANA', N'COMBO', N'rya', 7, 1),
    (N'KANA', N'リュ', N'INTRO', N'KATAKANA', N'COMBO', N'ryu', 7, 2),
    (N'KANA', N'リョ', N'INTRO', N'KATAKANA', N'COMBO', N'ryo', 7, 3),
    (N'KANA', N'ギャ', N'INTRO', N'KATAKANA', N'COMBO', N'gya', 8, 1),
    (N'KANA', N'ギュ', N'INTRO', N'KATAKANA', N'COMBO', N'gyu', 8, 2),
    (N'KANA', N'ギョ', N'INTRO', N'KATAKANA', N'COMBO', N'gyo', 8, 3),
    (N'KANA', N'ジャ', N'INTRO', N'KATAKANA', N'COMBO', N'ja', 9, 1),
    (N'KANA', N'ジュ', N'INTRO', N'KATAKANA', N'COMBO', N'ju', 9, 2),
    (N'KANA', N'ジョ', N'INTRO', N'KATAKANA', N'COMBO', N'jo', 9, 3),
    (N'KANA', N'ビャ', N'INTRO', N'KATAKANA', N'COMBO', N'bya', 10, 1),
    (N'KANA', N'ビュ', N'INTRO', N'KATAKANA', N'COMBO', N'byu', 10, 2),
    (N'KANA', N'ビョ', N'INTRO', N'KATAKANA', N'COMBO', N'byo', 10, 3),
    (N'KANA', N'ピャ', N'INTRO', N'KATAKANA', N'COMBO', N'pya', 11, 1),
    (N'KANA', N'ピュ', N'INTRO', N'KATAKANA', N'COMBO', N'pyu', 11, 2),
    (N'KANA', N'ピョ', N'INTRO', N'KATAKANA', N'COMBO', N'pyo', 11, 3);

-- BR-15: nhóm chữ dễ nhầm, quiz kana ưu tiên lấy phương án nhiễu trong cùng nhóm.
-- Mỗi chữ thuộc tối đa một nhóm. Đổi danh sách bằng migration sau.
UPDATE s SET confusable_group = g.grp
FROM dbo.study_item AS s
JOIN (VALUES
    (N'あ', N'H_A_O'),
    (N'お', N'H_A_O'),
    (N'い', N'H_I_RI'),
    (N'り', N'H_I_RI'),
    (N'き', N'H_KI_SA_CHI'),
    (N'さ', N'H_KI_SA_CHI'),
    (N'ち', N'H_KI_SA_CHI'),
    (N'ぬ', N'H_NU_ME'),
    (N'め', N'H_NU_ME'),
    (N'ね', N'H_NE_RE_WA'),
    (N'れ', N'H_NE_RE_WA'),
    (N'わ', N'H_NE_RE_WA'),
    (N'は', N'H_HA_HO'),
    (N'ほ', N'H_HA_HO'),
    (N'る', N'H_RU_RO'),
    (N'ろ', N'H_RU_RO'),
    (N'シ', N'K_SHI_TSU'),
    (N'ツ', N'K_SHI_TSU'),
    (N'ソ', N'K_SO_N'),
    (N'ン', N'K_SO_N'),
    (N'ク', N'K_KU_KE_TA'),
    (N'ケ', N'K_KU_KE_TA'),
    (N'タ', N'K_KU_KE_TA'),
    (N'ス', N'K_SU_NU'),
    (N'ヌ', N'K_SU_NU'),
    (N'ウ', N'K_U_WA'),
    (N'ワ', N'K_U_WA'),
    (N'コ', N'K_KO_YU'),
    (N'ユ', N'K_KO_YU'),
    (N'チ', N'K_CHI_TE'),
    (N'テ', N'K_CHI_TE'),
    (N'ナ', N'K_NA_ME'),
    (N'メ', N'K_NA_ME')
) AS g (glyph, grp)
    ON s.item_text = g.glyph COLLATE Latin1_General_100_BIN2
WHERE s.item_type = 'KANA';

    IF (SELECT COUNT(*) FROM sys.tables WHERE schema_id = SCHEMA_ID(N'dbo') AND is_ms_shipped = 0) <> 25
        THROW 50002, N'Schema Komorebi phải có đủ 25 bảng.', 1;
    IF (SELECT COUNT(*) FROM sys.views WHERE schema_id = SCHEMA_ID(N'dbo') AND is_ms_shipped = 0) <> 7
        THROW 50003, N'Schema Komorebi phải có đủ 7 view.', 1;
    IF (SELECT COUNT(*) FROM dbo.study_item WHERE item_type = 'KANA') <> 208
        THROW 50004, N'Dữ liệu khởi tạo phải có đủ 208 Kana.', 1;

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0
        ROLLBACK TRANSACTION;
    THROW;
END CATCH;

SELECT DB_NAME() AS database_name,
       (SELECT COUNT(*) FROM sys.tables WHERE schema_id = SCHEMA_ID(N'dbo') AND is_ms_shipped = 0) AS table_count,
       (SELECT COUNT(*) FROM sys.views WHERE schema_id = SCHEMA_ID(N'dbo') AND is_ms_shipped = 0) AS view_count,
       (SELECT COUNT(*) FROM dbo.study_item WHERE item_type = 'KANA') AS kana_count;
GO
