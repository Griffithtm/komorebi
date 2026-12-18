-- BF-04: Chủ đề câu hỏi theo cấp.
-- BR-22 mở rộng: Một câu hỏi thuộc một chủ đề, một chủ đề có nhiều câu hỏi.
CREATE TABLE question_topic (
    question_topic_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    level_code VARCHAR(5) NOT NULL,
    topic_name VARCHAR(100) NOT NULL,

    CONSTRAINT ck_question_topic_level
        CHECK (level_code IN ('N5', 'N4')), -- BR-22 mở rộng
    CONSTRAINT ck_question_topic_name
        CHECK (btrim(topic_name) <> ''), -- BR-22 mở rộng
    CONSTRAINT uq_question_topic_level_key
        UNIQUE (question_topic_id, level_code) -- BR-22 mở rộng
);

-- BR-22 mở rộng: Không trùng tên chủ đề trong cùng cấp.
CREATE UNIQUE INDEX ux_question_topic_name
    ON question_topic (level_code, lower(btrim(topic_name)));

-- BR-22 mở rộng: Câu hỏi và chủ đề phải cùng cấp.
ALTER TABLE question
    ADD COLUMN question_topic_id BIGINT,
    ADD CONSTRAINT fk_question_topic
        FOREIGN KEY (question_topic_id, level_code)
        REFERENCES question_topic (question_topic_id, level_code)
        ON DELETE RESTRICT,
    -- BR-27: Không gán chủ đề đề thi vào bài tập ngữ pháp.
    ADD CONSTRAINT ck_question_topic_bank_only
        CHECK (
            question_topic_id IS NULL
            OR (grammar_version_id IS NULL AND level_code IS NOT NULL)
        );

-- BR-22 mở rộng: Hỗ trợ lọc câu hỏi theo chủ đề.
CREATE INDEX ix_question_topic
    ON question (question_topic_id, level_code)
    WHERE question_topic_id IS NOT NULL;