-- =====================================================================
-- test_schema.sql — kiểm các quy tắc nghiệp vụ mà CSDL thực thi bằng ràng buộc.
-- Mỗi BR ghi "CSDL" trong data-model.md mục 6 có ít nhất một ca ở đây (NFR-03).
-- Quy tắc ghi "Service" được kiểm bằng test của Spring Boot, không ở file này.
-- Chạy SAU các file migration và roles.sql, trên CSDL thử (CI hoặc máy):
--   psql -v ON_ERROR_STOP=1 -f db/test_schema.sql
-- Toàn bộ chạy trong một giao dịch và ROLLBACK ở cuối. KHÔNG chạy trên CSDL thật.
-- =====================================================================
\set ON_ERROR_STOP on
\pset tuples_only on
\pset format unaligned
SET client_min_messages = notice;
BEGIN;

CREATE SCHEMA t;
GRANT USAGE ON SCHEMA t TO PUBLIC;

-- Lệnh phải bị chặn, đúng mã SQLSTATE, đúng ràng buộc (tên ràng buộc có trong thông báo lỗi).
CREATE FUNCTION t.expect_error(p_label TEXT, p_sql TEXT, p_sqlstate TEXT, p_reason TEXT) RETURNS void
LANGUAGE plpgsql AS $$
DECLARE
    v_state TEXT;
    v_msg   TEXT;
BEGIN
    BEGIN
        EXECUTE p_sql;
    EXCEPTION WHEN OTHERS THEN
        GET STACKED DIAGNOSTICS v_state = RETURNED_SQLSTATE, v_msg = MESSAGE_TEXT;
    END;
    IF v_state IS NULL THEN
        RAISE EXCEPTION 'FAIL % — lẽ ra phải bị chặn: %', p_label, p_sql;
    ELSIF v_state <> p_sqlstate OR position(p_reason IN v_msg) = 0 THEN
        RAISE EXCEPTION 'FAIL % — bị chặn sai lý do (cần % "%"): % %', p_label, p_sqlstate, p_reason, v_state, v_msg;
    END IF;
    RAISE NOTICE 'PASS %   ← %', p_label, p_reason;
END $$;

CREATE FUNCTION t.expect_ok(p_label TEXT, p_sql TEXT) RETURNS void
LANGUAGE plpgsql AS $$
BEGIN
    EXECUTE p_sql;
    RAISE NOTICE 'PASS %', p_label;
END $$;

CREATE FUNCTION t.expect_equal(p_label TEXT, p_actual TEXT, p_expected TEXT) RETURNS void
LANGUAGE plpgsql AS $$
BEGIN
    IF p_actual IS DISTINCT FROM p_expected THEN
        RAISE EXCEPTION 'FAIL % — nhận %, cần %', p_label, p_actual, p_expected;
    END IF;
    RAISE NOTICE 'PASS %', p_label;
END $$;

CREATE FUNCTION t.uid(p_email TEXT) RETURNS BIGINT LANGUAGE sql STABLE AS
$$ SELECT user_id FROM user_account WHERE email = p_email $$;
CREATE FUNCTION t.item(p_text TEXT) RETURNS BIGINT LANGUAGE sql STABLE AS
$$ SELECT item_id FROM study_item WHERE item_text = p_text $$;
CREATE FUNCTION t.pw() RETURNS TEXT LANGUAGE sql IMMUTABLE AS          -- chuỗi đúng dạng bcrypt
$$ SELECT '$2b$12$' || repeat('a', 22) || repeat('B', 31) $$;

-- Câu hỏi ngân hàng đủ 4 lựa chọn, lựa chọn 1 đúng.
CREATE FUNCTION t.make_question(p_level TEXT, p_section TEXT, p_prompt TEXT) RETURNS BIGINT
LANGUAGE plpgsql AS $$
DECLARE
    v_id BIGINT;
BEGIN
    INSERT INTO question (level_code, section_code, question_type, prompt, audio_key, source, created_by)
    VALUES (p_level, p_section, 'SINGLE_CHOICE', p_prompt,
            CASE WHEN p_section = 'LISTENING' THEN 'audio/' || p_prompt || '.mp3' END, 'SELF', t.uid('cm1@test.vn'))
    RETURNING question_id INTO v_id;
    INSERT INTO question_option (question_id, option_no, content, is_correct)
    SELECT v_id, n, 'Lựa chọn ' || n, n = 1 FROM generate_series(1, 4) n;
    RETURN v_id;
END $$;

INSERT INTO user_account (account_type, email, full_name, password_hash) VALUES
    ('ADMIN',           'admin1@test.vn',   'Admin Một',     t.pw()),
    ('CONTENT_MANAGER', 'cm1@test.vn',      'Biên tập Một',  t.pw()),
    ('LEARNER',         'learner1@test.vn', 'Học viên Một',  t.pw()),
    ('LEARNER',         'learner2@test.vn', 'Học viên Hai',  t.pw()),
    ('LEARNER',         'learner3@test.vn', 'Học viên Ba',   t.pw()),
    ('LEARNER',         'teacher1@test.vn', 'Giáo viên Một', t.pw());

-- =====================================================================
-- A. Tài khoản (BF-01)
-- =====================================================================
SELECT t.expect_error('BR-01 email trùng không phân biệt hoa thường',
    $q$INSERT INTO user_account (email, full_name, password_hash) VALUES ('LEARNER1@test.vn', 'X', t.pw())$q$,
    '23505', 'ux_user_account_email');
SELECT t.expect_error('NFR-02 không lưu mật khẩu thô',
    $q$INSERT INTO user_account (email, full_name, password_hash) VALUES ('raw@test.vn', 'X', 'matkhau123')$q$,
    '23514', 'ck_user_account_password_hash');
SELECT t.expect_error('BR-08(d) Content Manager không đăng nhập Google',
    $q$INSERT INTO user_account (account_type, email, full_name, password_hash, google_sub)
       VALUES ('CONTENT_MANAGER', 'cm2@test.vn', 'X', t.pw(), 'google-1')$q$, '23514', 'ck_user_account_staff_login');
SELECT t.expect_error('Tài khoản phải có mật khẩu hoặc Google',
    $q$INSERT INTO user_account (email, full_name) VALUES ('none@test.vn', 'X')$q$, '23514', 'ck_user_account_credential');
SELECT t.expect_ok('D-06 Learner chỉ đăng nhập Google',
    $q$INSERT INTO user_account (email, full_name, google_sub, email_verified) VALUES ('gg@test.vn', 'Google', 'g-1', TRUE)$q$);
SELECT t.expect_error('BR-16 mục tiêu ngày 1–20',
    $q$UPDATE user_account SET daily_goal = 25 WHERE email = 'learner1@test.vn'$q$, '23514', 'ck_user_account_goal');
SELECT t.expect_error('FR-107 cấp đang học thuộc INTRO, N5, N4',
    $q$UPDATE user_account SET current_level = 'N3' WHERE email = 'learner1@test.vn'$q$, '23514', 'ck_user_account_level');
SELECT t.expect_error('BF-01 PENDING_DELETION phải có mốc yêu cầu xóa',
    $q$UPDATE user_account SET status = 'PENDING_DELETION' WHERE email = 'learner2@test.vn'$q$,
    '23514', 'ck_user_account_pending_deletion');
SELECT t.expect_error('BF-01 tài khoản DELETED không còn dữ liệu cá nhân',
    $q$UPDATE user_account SET status = 'DELETED', deleted_at = now(), password_hash = NULL WHERE email = 'learner2@test.vn'$q$,
    '23514', 'ck_user_account_personal');
SELECT t.expect_ok('BF-01 xóa hẳn = xóa dữ liệu cá nhân, giữ dòng (BR-10)',
    $q$UPDATE user_account SET status = 'DELETED', deleted_at = now(), email = NULL, full_name = NULL, password_hash = NULL
       WHERE email = 'learner2@test.vn'$q$);

-- =====================================================================
-- B. Mục học (BF-02, BF-03)
-- =====================================================================
SELECT t.expect_equal('Mục 3: mỗi bảng 46 cơ bản + 25 có dấu là mục học, âm ghép riêng',
    (SELECT string_agg(script || ':' || kana_group || ':' || n, ',' ORDER BY script, kana_group)
     FROM (SELECT script, kana_group, count(*) n FROM study_item WHERE item_type = 'KANA' GROUP BY 1, 2) x),
    'HIRAGANA:BASIC:46,HIRAGANA:COMBO:33,HIRAGANA:VOICED:25,KATAKANA:BASIC:46,KATAKANA:COMBO:33,KATAKANA:VOICED:25');

INSERT INTO topic (level_code, topic_name, sort_order) VALUES ('N5', 'Số đếm', 1), ('N5', 'Trường học', 2), ('N4', 'Công việc', 1);
INSERT INTO study_item (item_type, item_text, level_code, topic_id, stroke_count, onyomi, kunyomi, han_viet, meaning_en,
                        stroke_svg_key)
VALUES ('KANJI', '学', 'N5', (SELECT topic_id FROM topic WHERE topic_name = 'Trường học'), 8, 'ガク, ガッ', 'まな.ぶ', 'Học', 'study',
        'kanjivg/05b66.svg');
INSERT INTO study_item (item_type, item_text, level_code, topic_id, reading, furigana)
VALUES ('WORD', '学校', 'N5', (SELECT topic_id FROM topic WHERE topic_name = 'Trường học'), 'がっこう', '{学|がっ}{校|こう}');
INSERT INTO study_item (item_type, item_text, level_code, point_code, lesson_no)
VALUES ('GRAMMAR', '～は～です', 'N5', 'N5-001', 1);
INSERT INTO item_meaning (item_id, sort_order, meaning_vi) VALUES (t.item('学'), 1, 'học'), (t.item('学校'), 1, 'trường học');

SELECT t.expect_error('BR-19 chủ đề phải cùng cấp với kanji',
    $q$INSERT INTO study_item (item_type, item_text, level_code, topic_id, stroke_count, stroke_svg_key)
       VALUES ('KANJI', '仕', 'N5', (SELECT topic_id FROM topic WHERE topic_name = 'Công việc'), 5, 'kanjivg/04ed5.svg')$q$, '23503', 'fk_study_item_topic');
SELECT t.expect_error('STI: kanji phải có số nét',
    $q$INSERT INTO study_item (item_type, item_text, level_code) VALUES ('KANJI', '日', 'N5')$q$, '23514', 'ck_study_item_kanji');
SELECT t.expect_error('STI: từ không mang cột của kana',
    $q$INSERT INTO study_item (item_type, item_text, level_code, reading, romaji)
       VALUES ('WORD', '先生', 'N5', 'せんせい', 'se')$q$, '23514', 'ck_study_item_kana');
SELECT t.expect_error('STI: điểm ngữ pháp phải có mã và số bài',
    $q$INSERT INTO study_item (item_type, item_text, level_code, point_code) VALUES ('GRAMMAR', '～も', 'N5', 'N5-002')$q$,
    '23514', 'ck_study_item_grammar');
SELECT t.expect_error('BR-19 kana thuộc cấp Nhập môn',
    $q$INSERT INTO study_item (item_type, item_text, level_code, script, kana_group, romaji, row_no, col_no, stroke_svg_key)
       VALUES ('KANA', 'ゔ', 'N5', 'HIRAGANA', 'VOICED', 'vu', 17, 3, 'kanjivg/03094.svg')$q$, '23514', 'ck_study_item_level');
SELECT t.expect_error('Kanji không trùng',
    $q$INSERT INTO study_item (item_type, item_text, level_code, stroke_count, stroke_svg_key)
       VALUES ('KANJI', '学', 'N4', 8, 'kanjivg/05b66.svg')$q$,
    '23505', 'ux_study_item_char');
SELECT t.expect_error('BR-27 mã điểm ngữ pháp cố định, không trùng',
    $q$INSERT INTO study_item (item_type, item_text, level_code, point_code, lesson_no) VALUES ('GRAMMAR', 'x', 'N4', 'N5-001', 9)$q$,
    '23505', 'ux_study_item_point_code');
SELECT t.expect_error('1NF: một nghĩa không lặp trong cùng mục',
    $q$INSERT INTO item_meaning (item_id, sort_order, meaning_vi) VALUES (t.item('学'), 2, 'học')$q$, '23505', 'uq_item_meaning');
SELECT t.expect_equal('BR-15 シ và ツ cùng nhóm dễ nhầm',
    (SELECT string_agg(item_text, '' ORDER BY item_id) FROM study_item
     WHERE confusable_group = (SELECT confusable_group FROM study_item WHERE item_text = 'シ')), 'シツ');
SELECT t.expect_error('BR-15 chỉ kana đơn mới có nhóm dễ nhầm',
    $q$UPDATE study_item SET confusable_group = 'X' WHERE item_text = '学'$q$, '23514', 'ck_study_item_confusable');
SELECT t.expect_error('FR-203 kanji phải có dữ liệu nét',
    $q$INSERT INTO study_item (item_type, item_text, level_code, stroke_count) VALUES ('KANJI', '日', 'N5', 4)$q$,
    '23514', 'ck_study_item_stroke');
SELECT t.expect_error('Mục 3: âm ghép không có dữ liệu nét (không luyện viết)',
    $q$UPDATE study_item SET stroke_svg_key = 'kanjivg/x.svg' WHERE item_text = 'きゃ'$q$, '23514', 'ck_study_item_stroke');
SELECT t.expect_ok('FR-202 tìm theo âm Hán-Việt không dấu',
    $q$DO $d$ BEGIN
         IF NOT EXISTS (SELECT 1 FROM study_item WHERE f_unaccent(lower(han_viet)) LIKE '%hoc%') THEN
             RAISE EXCEPTION 'không tìm thấy';
         END IF;
       END $d$$q$);
SELECT t.expect_error('NFR-09 câu Tatoeba phải ghi nguồn',
    $q$INSERT INTO example_sentence (item_id, sort_order, sentence_ja, source)
       VALUES (t.item('学校'), 1, '{学校|がっこう}に{行|い}きます。', 'TATOEBA')$q$, '23514', 'ck_example_sentence_source');
SELECT t.expect_error('Câu ví dụ thuộc đúng một: từ hoặc phiên bản ngữ pháp',
    $q$INSERT INTO example_sentence (sort_order, sentence_ja, source) VALUES (1, 'x', 'SELF')$q$, '23514', 'ck_example_sentence_owner');
SELECT t.expect_error('BR-20 lịch sử sửa chỉ ghi các trường đã định',
    $q$INSERT INTO item_change (item_id, field_name, change_source, changed_by)
       VALUES (t.item('学'), 'FAVORITE_COLOR', 'MANUAL', t.uid('cm1@test.vn'))$q$, '23514', 'ck_item_change_field');
INSERT INTO item_change (item_id, field_name, old_value, new_value, change_source, changed_by)
VALUES (t.item('学'), 'MEANING_VI', 'học tập', 'học', 'MANUAL', t.uid('cm1@test.vn'));

-- =====================================================================
-- C. Báo lỗi nội dung (BR-21)
-- =====================================================================
INSERT INTO content_report (reporter_id, item_id, description) VALUES (t.uid('learner1@test.vn'), t.item('学'), 'Nghĩa chưa đủ');
SELECT t.expect_error('BR-21 một người một báo lỗi OPEN cho một nội dung',
    $q$INSERT INTO content_report (reporter_id, item_id, description) VALUES (t.uid('learner1@test.vn'), t.item('学'), 'Lần hai')$q$,
    '23505', 'ux_content_report_open');
SELECT t.expect_error('BR-21 báo lỗi trỏ đúng một nội dung',
    $q$INSERT INTO content_report (reporter_id, description) VALUES (t.uid('learner3@test.vn'), 'Không rõ nội dung nào')$q$,
    '23514', 'ck_content_report_target');
SELECT t.expect_error('BR-21 xử lý phải có ghi chú',
    $q$UPDATE content_report SET status = 'RESOLVED', handled_by = t.uid('cm1@test.vn'), handled_at = now()$q$,
    '23514', 'ck_content_report_handled');
SELECT t.expect_ok('BR-21 xử lý kèm ghi chú',
    $q$UPDATE content_report SET status = 'RESOLVED', handled_by = t.uid('cm1@test.vn'), handled_at = now(), handler_note = 'Đã bổ sung'$q$);
SELECT t.expect_ok('BR-21 báo lỗi cũ đã xử lý thì được báo lại',
    $q$INSERT INTO content_report (reporter_id, item_id, description) VALUES (t.uid('learner1@test.vn'), t.item('学'), 'Lỗi khác')$q$);

-- =====================================================================
-- D. Ngữ pháp (BR-27, BR-22)
-- =====================================================================
INSERT INTO grammar_version (item_id, version_no, structure, explanation, source, created_by)
VALUES (t.item('～は～です'), 1, 'N は N です', 'Câu khẳng định', 'AI_ASSISTED', t.uid('cm1@test.vn'));
SELECT t.expect_error('BR-27 tối đa một bản DRAFT mỗi điểm',
    $q$INSERT INTO grammar_version (item_id, version_no, structure, explanation, source, created_by)
       VALUES (t.item('～は～です'), 2, 'x', 'x', 'SELF', t.uid('cm1@test.vn'))$q$, '23505', 'ux_grammar_version_draft');
SELECT t.expect_error('BR-22 nguồn Tham khảo phải ghi rõ',
    $q$UPDATE grammar_version SET source = 'REFERENCE'$q$, '23514', 'ck_grammar_version_source');
INSERT INTO example_sentence (grammar_version_id, sort_order, sentence_ja, meaning_vi, source)
SELECT grammar_version_id, 1, '{私|わたし}は{学生|がくせい}です。', 'Tôi là sinh viên.', 'SELF' FROM grammar_version;
INSERT INTO question (grammar_version_id, sort_order, question_type, prompt, created_by)
SELECT grammar_version_id, n, 'STAR_ORDER', 'Bài tập ' || n, t.uid('cm1@test.vn') FROM grammar_version, generate_series(1, 2) n;
INSERT INTO question_option (question_id, option_no, content, is_correct)
SELECT question_id, n, 'Mảnh ' || n, n = 3 FROM question, generate_series(1, 4) n WHERE grammar_version_id IS NOT NULL;
SELECT t.expect_error('BR-27 bài tập ngữ pháp không mang cấp, phần của ngân hàng đề',
    $q$UPDATE question SET level_code = 'N5', section_code = 'GRAMMAR_READING' WHERE prompt = 'Bài tập 1'$q$,
    '23514', 'ck_question_kind');
SELECT t.expect_ok('BR-27 đăng phiên bản',
    $q$UPDATE grammar_version SET status = 'PUBLISHED', published_at = now()$q$);
SELECT t.expect_error('BR-27 đăng phải có thời điểm đăng',
    $q$INSERT INTO grammar_version (item_id, version_no, status, structure, explanation, source, created_by)
       VALUES (t.item('～は～です'), 3, 'PUBLISHED', 'x', 'x', 'SELF', t.uid('cm1@test.vn'))$q$, '23514', 'ck_grammar_version_published');
INSERT INTO grammar_version (item_id, version_no, structure, explanation, source, created_by)
VALUES (t.item('～は～です'), 2, 'N は N です (sửa)', 'Bản sửa', 'SELF', t.uid('cm1@test.vn'));
SELECT t.expect_error('BR-27 một phiên bản đang dùng: lưu trữ bản cũ trước khi đăng bản mới',
    $q$UPDATE grammar_version SET status = 'PUBLISHED', published_at = now() WHERE version_no = 2$q$,
    '23505', 'ux_grammar_version_current');
SELECT t.expect_ok('BR-27 lưu trữ bản cũ rồi đăng bản mới',
    $q$UPDATE grammar_version SET status = 'ARCHIVED' WHERE version_no = 1;
       UPDATE grammar_version SET status = 'PUBLISHED', published_at = now() WHERE version_no = 2$q$);
SELECT t.expect_error('BR-24 gỡ phải có người gỡ, thời điểm và lý do',
    $q$UPDATE grammar_version SET status = 'HIDDEN', hidden_by = t.uid('admin1@test.vn'), hidden_at = now() WHERE version_no = 2$q$,
    '23514', 'ck_grammar_version_hidden');

-- =====================================================================
-- E. Ngân hàng câu hỏi và đề (BR-22 – BR-24, BR-32)
-- =====================================================================
DO $$
BEGIN
    PERFORM t.make_question('N5', s, 'q-' || s || '-' || n)
    FROM unnest(ARRAY['VOCABULARY', 'GRAMMAR_READING', 'LISTENING']) s, generate_series(1, 5) n;
    PERFORM t.make_question('N4', 'VOCABULARY', 'q-n4');
END $$;
-- BF-04, BR-22 mở rộng và BR-27 (V003)
INSERT INTO question_topic (level_code, topic_name) VALUES ('N4', 'JLPT Test');
SELECT t.expect_ok('BR-22 cùng tên khác cấp',
    $q$INSERT INTO question_topic (level_code, topic_name) VALUES ('N5', 'JLPT Test')$q$);
SELECT t.expect_error('BR-22 tên trùng sau chuẩn hóa',
    $q$INSERT INTO question_topic (level_code, topic_name) VALUES ('N4', ' jlpt TEST ')$q$, '23505', 'ux_question_topic_name');
SELECT t.expect_error('BR-22 cấm chủ đề trống',
    $q$INSERT INTO question_topic (level_code, topic_name) VALUES ('N5', '   ')$q$, '23514', 'ck_question_topic_name');
SELECT t.expect_error('BR-22 chủ đề chỉ hỗ trợ N4 và N5',
    $q$INSERT INTO question_topic (level_code, topic_name) VALUES ('N3', 'Test')$q$, '23514', 'ck_question_topic_level');
SELECT t.expect_error('BR-22 không gán khác cấp',
    $q$UPDATE question SET question_topic_id = (SELECT question_topic_id FROM question_topic WHERE level_code = 'N5' AND topic_name = 'JLPT Test')
       WHERE prompt = 'q-n4'$q$, '23503', 'fk_question_topic');
SELECT t.expect_error('BR-27 bài ngữ pháp không nhận chủ đề đề thi',
    $q$UPDATE question SET question_topic_id = (SELECT question_topic_id FROM question_topic WHERE level_code = 'N4' AND topic_name = 'JLPT Test')
       WHERE grammar_version_id IS NOT NULL$q$, '23514', 'ck_question_topic_bank_only');
SELECT t.expect_ok('BR-22 gán chủ đề cùng cấp',
    $q$UPDATE question SET question_topic_id = (SELECT question_topic_id FROM question_topic WHERE level_code = 'N4' AND topic_name = 'JLPT Test')
       WHERE prompt = 'q-n4'$q$);
SELECT t.expect_error('BR-22 không xóa chủ đề đang dùng',
    $q$DELETE FROM question_topic WHERE level_code = 'N4' AND topic_name = 'JLPT Test'$q$, '23503', 'fk_question_topic');
SELECT t.expect_ok('BR-22 gỡ chủ đề để giữ câu trong kho',
    $q$UPDATE question SET question_topic_id = NULL WHERE prompt = 'q-n4'$q$);

SELECT t.expect_error('BR-22 câu Nghe đứng riêng phải có audio',
    $q$INSERT INTO question (level_code, section_code, question_type, prompt, source, created_by)
       VALUES ('N5', 'LISTENING', 'SINGLE_CHOICE', 'Nghe không audio', 'SELF', t.uid('cm1@test.vn'))$q$,
    '23514', 'ck_question_listening_audio');
SELECT t.expect_error('BR-22 câu ngân hàng phải ghi nguồn',
    $q$INSERT INTO question (level_code, section_code, question_type, prompt, created_by)
       VALUES ('N5', 'VOCABULARY', 'SINGLE_CHOICE', 'Không nguồn', t.uid('cm1@test.vn'))$q$, '23514', 'ck_question_kind');
SELECT t.expect_error('BR-22 tối đa 4 lựa chọn',
    $q$INSERT INTO question_option (question_id, option_no, content)
       VALUES ((SELECT question_id FROM question WHERE prompt = 'q-n4'), 5, 'x')$q$, '23514', 'ck_question_option_no');
SELECT t.expect_error('BR-22 chỉ một đáp án đúng',
    $q$UPDATE question_option SET is_correct = TRUE
       WHERE question_id = (SELECT question_id FROM question WHERE prompt = 'q-n4') AND option_no = 2$q$,
    '23505', 'ux_question_option_correct');
INSERT INTO question_group (level_code, section_code, passage, source, created_by)
VALUES ('N5', 'GRAMMAR_READING', 'Đoạn văn đọc hiểu', 'SELF', t.uid('cm1@test.vn'));
SELECT t.expect_error('BR-22 câu trong nhóm phải cùng cấp, cùng phần với nhóm',
    $q$INSERT INTO question (question_group_id, level_code, section_code, sort_order, question_type, prompt, source, created_by)
       VALUES ((SELECT question_group_id FROM question_group), 'N5', 'VOCABULARY', 1, 'SINGLE_CHOICE', 'x', 'SELF',
               t.uid('cm1@test.vn'))$q$, '23503', 'fk_question_group');

SELECT t.expect_error('BR-23 (3) mỗi phần phải có thời gian lớn hơn 0',
    $q$INSERT INTO exam (level_code, exam_type, title, vocabulary_minutes, grammar_reading_minutes, listening_minutes, created_by)
       VALUES ('N5', 'SHORT', 'Đề lỗi', 10, 0, 10, t.uid('cm1@test.vn'))$q$, '23514', 'ck_exam_minutes');
INSERT INTO exam (level_code, exam_type, title, vocabulary_minutes, grammar_reading_minutes, listening_minutes, created_by)
VALUES ('N5', 'SHORT', 'Đề rút gọn N5 số 1', 10, 15, 10, t.uid('cm1@test.vn'));
SELECT t.expect_error('BR-23 (4) câu phải cùng cấp với đề',
    $q$INSERT INTO exam_question (exam_id, question_id, level_code, section_code, sort_order)
       SELECT e.exam_id, q.question_id, 'N5', 'VOCABULARY', 1 FROM exam e, question q
       WHERE e.title = 'Đề rút gọn N5 số 1' AND q.prompt = 'q-n4'$q$, '23503', 'fk_exam_question_question');
SELECT t.expect_error('BR-23 câu phải nằm đúng phần của nó',
    $q$INSERT INTO exam_question (exam_id, question_id, level_code, section_code, sort_order)
       SELECT e.exam_id, q.question_id, 'N5', 'LISTENING', 1 FROM exam e, question q
       WHERE e.title = 'Đề rút gọn N5 số 1' AND q.prompt = 'q-VOCABULARY-1'$q$, '23503', 'fk_exam_question_question');
SELECT t.expect_error('D-11 bài tập ngữ pháp không vào được đề',
    $q$INSERT INTO exam_question (exam_id, question_id, level_code, section_code, sort_order)
       SELECT e.exam_id, q.question_id, 'N5', 'GRAMMAR_READING', 1 FROM exam e, question q
       WHERE e.title = 'Đề rút gọn N5 số 1' AND q.prompt = 'Bài tập 1'$q$, '23503', 'fk_exam_question_question');
INSERT INTO exam_question (exam_id, question_id, level_code, section_code, sort_order)
SELECT e.exam_id, q.question_id, q.level_code, q.section_code,
       row_number() OVER (PARTITION BY q.section_code ORDER BY q.question_id)
FROM exam e, question q WHERE e.title = 'Đề rút gọn N5 số 1' AND q.prompt LIKE 'q-%' AND q.level_code = 'N5';
SELECT t.expect_ok('BR-23 đăng đề', $q$UPDATE exam SET status = 'PUBLISHED', published_at = now()$q$);
SELECT t.expect_ok('BR-24 (7) Admin gỡ riêng một câu (cờ bị gỡ kèm lý do)',
    $q$UPDATE question SET taken_down_by = t.uid('admin1@test.vn'), taken_down_at = now(), take_down_reason = 'Sai đáp án'
       WHERE prompt = 'q-VOCABULARY-5'$q$);
SELECT t.expect_error('BR-24 gỡ câu phải có lý do',
    $q$UPDATE question SET taken_down_by = t.uid('admin1@test.vn'), taken_down_at = now() WHERE prompt = 'q-VOCABULARY-4'$q$,
    '23514', 'ck_question_take_down');
SELECT t.expect_error('BR-24 gỡ đề phải có lý do',
    $q$UPDATE exam SET status = 'HIDDEN', hidden_by = t.uid('admin1@test.vn'), hidden_at = now()$q$, '23514', 'ck_exam_hidden');
SELECT t.expect_error('BR-32 đề tự sinh không có vòng đời trạng thái',
    $q$INSERT INTO exam (level_code, exam_type, title, vocabulary_minutes, grammar_reading_minutes, listening_minutes, status, created_by)
       VALUES ('N5', 'GENERATED', 'Đề sinh', 10, 10, 10, 'DRAFT', t.uid('teacher1@test.vn'))$q$, '23514', 'ck_exam_generated');
SELECT t.expect_ok('FR-605 nhân bản đề đã đăng thành bản DRAFT mới',
    $q$INSERT INTO exam (level_code, exam_type, title, vocabulary_minutes, grammar_reading_minutes, listening_minutes,
                         cloned_from_id, created_by)
       SELECT 'N5', 'SHORT', 'Đề rút gọn N5 số 1 - bản sửa', 10, 15, 10, exam_id, t.uid('cm1@test.vn')
       FROM exam WHERE title = 'Đề rút gọn N5 số 1'$q$);
SELECT t.expect_error('BR-32 đề tự sinh không nhân bản',
    $q$INSERT INTO exam (level_code, exam_type, title, vocabulary_minutes, grammar_reading_minutes, listening_minutes,
                         status, cloned_from_id, created_by)
       SELECT 'N5', 'GENERATED', 'Đề sinh', 10, 10, 10, NULL, exam_id, t.uid('teacher1@test.vn')
       FROM exam WHERE title = 'Đề rút gọn N5 số 1'$q$, '23514', 'ck_exam_clone');
SELECT t.expect_ok('FR-605 nhân bản câu bị gỡ để sửa',
    $q$INSERT INTO question (level_code, section_code, question_type, prompt, source, cloned_from_id, created_by)
       SELECT level_code, section_code, question_type, 'Bản sửa của câu từ vựng 5', source, question_id, t.uid('cm1@test.vn')
       FROM question WHERE prompt = 'q-VOCABULARY-5'$q$);
SELECT t.expect_error('BR-27 bài tập ngữ pháp sửa bằng phiên bản mới, không nhân bản',
    $q$UPDATE question SET cloned_from_id = (SELECT question_id FROM question WHERE prompt = 'q-VOCABULARY-1')
       WHERE prompt = 'Bài tập 1'$q$, '23514', 'ck_question_kind');

-- =====================================================================
-- F. Làm đề và chấm điểm (BR-25, BR-26)
-- =====================================================================
INSERT INTO exam_attempt (learner_id, exam_id, mode)
SELECT t.uid('learner1@test.vn'), exam_id, 'MOCK' FROM exam WHERE title = 'Đề rút gọn N5 số 1';
SELECT t.expect_error('BR-26 một lượt IN_PROGRESS mỗi đề mỗi chế độ',
    $q$INSERT INTO exam_attempt (learner_id, exam_id, mode)
       SELECT t.uid('learner1@test.vn'), exam_id, 'MOCK' FROM exam WHERE title = 'Đề rút gọn N5 số 1'$q$,
    '23505', 'ux_exam_attempt_open');
SELECT t.expect_ok('BR-26 chế độ khác thì mở thêm được',
    $q$INSERT INTO exam_attempt (learner_id, exam_id, mode)
       SELECT t.uid('learner1@test.vn'), exam_id, 'PRACTICE' FROM exam WHERE title = 'Đề rút gọn N5 số 1'$q$);
SELECT t.expect_error('FR-607 lựa chọn phải thuộc câu được trả lời',
    $q$INSERT INTO exam_answer (exam_attempt_id, exam_id, question_id, option_no)
       SELECT exam_attempt_id, exam_id, (SELECT question_id FROM question WHERE prompt = 'q-VOCABULARY-1'), 7
       FROM exam_attempt WHERE mode = 'MOCK'$q$, '23503', 'fk_exam_answer_option');
SELECT t.expect_error('FR-607 chỉ trả lời câu nằm trong đề của lượt',
    $q$INSERT INTO exam_answer (exam_attempt_id, exam_id, question_id, option_no)
       SELECT exam_attempt_id, exam_id, (SELECT question_id FROM question WHERE prompt = 'q-n4'), 1
       FROM exam_attempt WHERE mode = 'MOCK'$q$, '23503', 'fk_exam_answer_question');
SELECT t.expect_error('FR-607 đề ghi kèm đáp án phải là đề của lượt',
    $q$INSERT INTO exam_answer (exam_attempt_id, exam_id, question_id, option_no)
       SELECT a.exam_attempt_id, e.exam_id, (SELECT question_id FROM question WHERE prompt = 'q-VOCABULARY-1'), 1
       FROM exam_attempt a, exam e WHERE a.mode = 'MOCK' AND e.title = 'Đề rút gọn N5 số 1 - bản sửa'$q$,
    '23503', 'fk_exam_answer_attempt');
SELECT t.expect_error('BR-26 phần 2 không nộp trước phần 1',
    $q$UPDATE exam_attempt SET part1_submitted_at = now(), part2_submitted_at = now() - INTERVAL '5 minutes'
       WHERE mode = 'MOCK'$q$, '23514', 'ck_exam_attempt_parts');
-- Thi thử: đúng 10/10 câu Từ vựng + Ngữ pháp/Đọc, đúng 3/5 câu Nghe.
INSERT INTO exam_answer (exam_attempt_id, exam_id, question_id, option_no)
SELECT a.exam_attempt_id, a.exam_id, eq.question_id, CASE WHEN eq.section_code = 'LISTENING' AND eq.sort_order > 3 THEN 2 ELSE 1 END
FROM exam_attempt a JOIN exam_question eq ON eq.exam_id = a.exam_id WHERE a.mode = 'MOCK';
SELECT t.expect_error('BR-26 bỏ lượt không được cộng XP',
    $q$UPDATE exam_attempt SET status = 'ABANDONED', finished_at = now(), xp_awarded = 50 WHERE mode = 'MOCK'$q$,
    '23514', 'ck_exam_attempt_xp');
UPDATE exam_attempt SET status = 'SUBMITTED', part1_submitted_at = now(), part2_submitted_at = now(),
                        finished_at = now(), xp_awarded = 50 WHERE mode = 'MOCK';
SELECT t.expect_equal('BR-25 quy đổi và đỗ: 120 + 36 = 156, đỗ dự kiến (đề rút gọn)',
    (SELECT concat_ws(',', language_score, listening_score, total_score, is_passed, is_provisional)
     FROM v_exam_attempt_score WHERE mode = 'MOCK'), '120,36,156,t,t');
UPDATE exam_attempt SET status = 'SUBMITTED', finished_at = now() WHERE mode = 'PRACTICE';
SELECT t.expect_equal('BR-26 chế độ Luyện không báo đỗ/trượt',
    (SELECT coalesce(is_passed::text, 'NULL') FROM v_exam_attempt_score WHERE mode = 'PRACTICE'), 'NULL');

-- =====================================================================
-- G. Tiến độ học (BR-12 – BR-18, BR-35, NFR-03)
-- =====================================================================
SELECT t.expect_error('BR-12 mức thuộc lưu 1–5 (mức 0 = không có dòng)',
    $q$INSERT INTO mastery (learner_id, item_id, mastery_level, due_on)
       VALUES (t.uid('learner1@test.vn'), t.item('あ'), 0, current_date)$q$, '23514', 'ck_mastery_level');
SELECT t.expect_error('BR-13 mức thuộc tối đa 5',
    $q$INSERT INTO mastery (learner_id, item_id, mastery_level, due_on)
       VALUES (t.uid('learner1@test.vn'), t.item('あ'), 6, current_date)$q$, '23514', 'ck_mastery_level');
SELECT t.expect_error('BR-14 lượt viết 3 nét sai không đạt',
    $q$INSERT INTO practice_attempt (learner_id, client_attempt_id, activity, item_id, is_passed, stroke_error_count, used_hint)
       VALUES (t.uid('learner1@test.vn'), gen_random_uuid(), 'RECALL', t.item('あ'), TRUE, 3, FALSE)$q$,
    '23514', 'ck_practice_attempt_write_pass');
SELECT t.expect_error('BR-14 lượt viết đã xem gợi ý không đạt',
    $q$INSERT INTO practice_attempt (learner_id, client_attempt_id, activity, item_id, is_passed, stroke_error_count, used_hint)
       VALUES (t.uid('learner1@test.vn'), gen_random_uuid(), 'RECALL', t.item('あ'), TRUE, 0, TRUE)$q$,
    '23514', 'ck_practice_attempt_write_pass');
SELECT t.expect_error('BR-35 lượt Tô không xét đạt',
    $q$INSERT INTO practice_attempt (learner_id, client_attempt_id, activity, item_id, is_passed, stroke_error_count, used_hint)
       VALUES (t.uid('learner1@test.vn'), gen_random_uuid(), 'TRACE', t.item('あ'), TRUE, 0, FALSE)$q$,
    '23514', 'ck_practice_attempt_passed');
SELECT t.expect_error('BR-35 lượt ôn ngữ pháp phải ghi phiên bản đã học',
    $q$INSERT INTO practice_attempt (learner_id, client_attempt_id, activity, item_id, is_passed)
       VALUES (t.uid('learner1@test.vn'), gen_random_uuid(), 'GRAMMAR', t.item('～は～です'), TRUE)$q$,
    '23514', 'ck_practice_attempt_grammar');
INSERT INTO practice_attempt (learner_id, client_attempt_id, activity, item_id, is_passed, stroke_error_count, used_hint, xp_awarded)
VALUES (t.uid('learner1@test.vn'), '11111111-1111-1111-1111-111111111111', 'RECALL', t.item('あ'), TRUE, 2, FALSE, 10);
SELECT t.expect_error('NFR-03 gửi lặp một lượt luyện không tạo bản ghi trùng',
    $q$INSERT INTO practice_attempt (learner_id, client_attempt_id, activity, item_id, is_passed, stroke_error_count, used_hint)
       VALUES (t.uid('learner1@test.vn'), '11111111-1111-1111-1111-111111111111', 'RECALL', t.item('あ'), TRUE, 0, FALSE)$q$,
    '23505', 'uq_practice_attempt_client');

-- Streak: hôm nay + 2 ngày trước liên tiếp = 3; một chuỗi cũ 5 ngày = kỷ lục 5.
INSERT INTO practice_attempt (learner_id, client_attempt_id, activity, item_id, is_passed, practiced_at)
SELECT t.uid('learner1@test.vn'), gen_random_uuid(), 'QUIZ', t.item('い'), TRUE, now() - make_interval(days => d)
FROM unnest(ARRAY[1, 2, 10, 11, 12, 13, 14]) d;
SELECT t.expect_equal('BR-16 streak hiện tại và kỷ lục',
    (SELECT current_streak || '/' || best_streak FROM v_learner_streak WHERE learner_id = t.uid('learner1@test.vn')), '3/5');
SELECT t.expect_equal('BR-17 tổng XP (10 + 50) và cấp người học',
    (SELECT total_xp || '/' || learner_level FROM v_learner_xp WHERE learner_id = t.uid('learner1@test.vn')), '60/1');
INSERT INTO mastery (learner_id, item_id, mastery_level, due_on) VALUES
    (t.uid('learner1@test.vn'), t.item('あ'), 1, vn_date(now())),
    (t.uid('learner1@test.vn'), t.item('～は～です'), 2, vn_date(now()) - 1),
    (t.uid('learner1@test.vn'), t.item('学'), 4, vn_date(now()) + 8);
SELECT t.expect_equal('FR-403 hàng đợi ôn hôm nay', (SELECT count(*) FROM v_due_item)::text, '2');
UPDATE grammar_version SET status = 'HIDDEN', hidden_by = t.uid('admin1@test.vn'), hidden_at = now(), hidden_reason = 'Sai ví dụ'
WHERE version_no = 2;
SELECT t.expect_equal('BR-24 (6) điểm ngữ pháp bị gỡ ra khỏi hàng đợi ôn', (SELECT count(*) FROM v_due_item)::text, '1');
SELECT t.expect_equal('BR-18 % thuộc chủ đề Trường học (1/2 mục, làm tròn xuống)',
    (SELECT percent FROM v_learner_progress WHERE scope_type = 'TOPIC')::text, '50');

-- =====================================================================
-- H. Giáo viên và lớp học (BR-28 – BR-33)
-- =====================================================================
INSERT INTO teacher_application (applicant_id, experience, certificate, specialty, region, contact_channel, is_contact_public)
VALUES (t.uid('teacher1@test.vn'), '3 năm dạy N5', 'JLPT N2', 'Kanji, luyện thi N5', 'Hà Nội', 'zalo: 0900000000', FALSE);
SELECT t.expect_error('BR-28 không nộp đơn mới khi đang có đơn chờ duyệt',
    $q$INSERT INTO teacher_application (applicant_id, experience, specialty, region, contact_channel)
       VALUES (t.uid('teacher1@test.vn'), 'x', 'x', 'x', 'x')$q$, '23505', 'ux_teacher_application_live');
SELECT t.expect_error('BR-28 từ chối phải có lý do',
    $q$UPDATE teacher_application SET status = 'REJECTED', decided_by = t.uid('admin1@test.vn'), decided_at = now()$q$,
    '23514', 'ck_teacher_application_reason');
UPDATE teacher_application SET status = 'APPROVED', decided_by = t.uid('admin1@test.vn'), decided_at = now();
SELECT t.expect_equal('BR-29 bảng giáo viên ẩn trường không công khai',
    (SELECT coalesce(contact_channel, 'ẩn') || '/' || certificate FROM v_teacher), 'ẩn/JLPT N2');

SELECT t.expect_error('BR-30 mã tham gia 6 ký tự chữ hoa hoặc số',
    $q$INSERT INTO classroom (teacher_id, class_name, join_code) VALUES (t.uid('teacher1@test.vn'), 'Lớp lỗi', 'ab12')$q$,
    '23514', 'ck_classroom_join_code');
INSERT INTO classroom (teacher_id, class_name, join_code) VALUES
    (t.uid('teacher1@test.vn'), 'N5 tối thứ 3', 'ABC123'),
    (t.uid('teacher1@test.vn'), 'N5 cuối tuần', 'XYZ789');
SELECT t.expect_error('BR-30 mã tham gia không trùng',
    $q$INSERT INTO classroom (teacher_id, class_name, join_code) VALUES (t.uid('teacher1@test.vn'), 'Lớp khác', 'ABC123')$q$,
    '23505', 'ux_classroom_join_code');
INSERT INTO class_member (classroom_id, learner_id)
SELECT classroom_id, t.uid('learner1@test.vn') FROM classroom WHERE join_code = 'ABC123'
UNION ALL
SELECT classroom_id, t.uid('learner3@test.vn') FROM classroom WHERE join_code = 'XYZ789';
SELECT t.expect_error('BR-33 rời lớp phải có thời điểm rời',
    $q$UPDATE class_member SET status = 'LEFT' WHERE learner_id = t.uid('learner3@test.vn')$q$, '23514', 'ck_class_member_left');
SELECT t.expect_error('BR-33 chỉ học viên bị xóa khỏi lớp mới bị chặn',
    $q$UPDATE class_member SET is_blocked = TRUE WHERE learner_id = t.uid('learner3@test.vn')$q$,
    '23514', 'ck_class_member_blocked');
SELECT t.expect_ok('BR-33 Teacher xóa học viên khỏi lớp và chặn vào lại',
    $q$UPDATE class_member SET status = 'REMOVED', left_at = now(), is_blocked = TRUE
       WHERE learner_id = t.uid('learner3@test.vn')$q$);
SELECT t.expect_ok('BR-33 bỏ chặn: học viên vẫn ngoài lớp, được vào lại bằng mã',
    $q$UPDATE class_member SET is_blocked = FALSE WHERE learner_id = t.uid('learner3@test.vn')$q$);

SELECT t.expect_error('BR-31 hạn nộp phải sau lúc giao',
    $q$INSERT INTO assignment (classroom_id, assignment_type, title, due_at)
       SELECT classroom_id, 'KANJI_SET', 'Kanji tuần 1', now() - INTERVAL '1 day' FROM classroom WHERE join_code = 'ABC123'$q$,
    '23514', 'ck_assignment_due');
SELECT t.expect_error('BR-31 bài giao đề phải chọn đề',
    $q$INSERT INTO assignment (classroom_id, assignment_type, title, due_at)
       SELECT classroom_id, 'EXAM', 'Đề tuần 1', now() + INTERVAL '7 days' FROM classroom WHERE join_code = 'ABC123'$q$,
    '23514', 'ck_assignment_exam');
INSERT INTO assignment (classroom_id, assignment_type, title, due_at)
SELECT classroom_id, 'KANJI_SET', 'Kanji tuần 1', now() + INTERVAL '7 days' FROM classroom WHERE join_code = 'ABC123';
INSERT INTO assignment_item (assignment_id, item_id) SELECT assignment_id, t.item('学') FROM assignment;
INSERT INTO exam (level_code, exam_type, title, vocabulary_minutes, grammar_reading_minutes, listening_minutes, status, created_by)
VALUES ('N5', 'GENERATED', 'Đề sinh tuần 1', 10, 10, 10, NULL, t.uid('teacher1@test.vn'));
INSERT INTO assignment (classroom_id, assignment_type, title, exam_id, due_at)
SELECT classroom_id, 'GENERATED_EXAM', 'Đề sinh tuần 1', (SELECT exam_id FROM exam WHERE exam_type = 'GENERATED'),
       now() + INTERVAL '7 days' FROM classroom WHERE join_code = 'ABC123';
SELECT t.expect_error('BR-32 (5) đề tự sinh chỉ thuộc một bài giao',
    $q$INSERT INTO assignment (classroom_id, assignment_type, title, exam_id, due_at)
       SELECT classroom_id, 'GENERATED_EXAM', 'Dùng lại', (SELECT exam_id FROM exam WHERE exam_type = 'GENERATED'),
              now() + INTERVAL '7 days' FROM classroom WHERE join_code = 'XYZ789'$q$,
    '23505', 'ux_assignment_generated_exam');

INSERT INTO submission (assignment_id, classroom_id, learner_id)
SELECT assignment_id, classroom_id, t.uid('learner1@test.vn') FROM assignment WHERE title = 'Kanji tuần 1';
SELECT t.expect_error('BR-33 chỉ thành viên lớp mới có bài làm',
    $q$INSERT INTO submission (assignment_id, classroom_id, learner_id)
       SELECT assignment_id, classroom_id, t.uid('gg@test.vn') FROM assignment WHERE title = 'Kanji tuần 1'$q$,
    '23503', 'fk_submission_member');
SELECT t.expect_error('BR-33 bài làm phải cùng lớp với bài giao',
    $q$INSERT INTO submission (assignment_id, classroom_id, learner_id)
       SELECT a.assignment_id, c.classroom_id, t.uid('learner3@test.vn')
       FROM assignment a, classroom c WHERE a.title = 'Kanji tuần 1' AND c.join_code = 'XYZ789'$q$,
    '23503', 'fk_submission_assignment');
SELECT t.expect_error('6.6 bài đã nộp phải có thời điểm nộp',
    $q$UPDATE submission SET status = 'SUBMITTED'$q$, '23514', 'ck_submission_submitted');
UPDATE submission SET status = 'SUBMITTED', started_at = now(), submitted_at = now() + INTERVAL '8 days';
SELECT t.expect_equal('BR-31 (3) nộp sau hạn thì có cờ Trễ', (SELECT is_late::text FROM v_submission), 'true');

INSERT INTO assignment (classroom_id, assignment_type, title, exam_id, due_at)
SELECT classroom_id, 'EXAM', 'Đề tuần 1', (SELECT exam_id FROM exam WHERE title = 'Đề rút gọn N5 số 1'), now() + INTERVAL '7 days'
FROM classroom WHERE join_code = 'ABC123';
INSERT INTO submission (assignment_id, classroom_id, learner_id)
SELECT assignment_id, classroom_id, t.uid('learner1@test.vn') FROM assignment WHERE title = 'Đề tuần 1';
INSERT INTO exam_attempt (learner_id, exam_id, mode)
SELECT t.uid('gg@test.vn'), exam_id, 'PRACTICE' FROM exam WHERE title = 'Đề rút gọn N5 số 1';
SELECT t.expect_error('6.6 bài chưa bắt đầu thì chưa có lượt làm đề',
    $q$UPDATE submission SET exam_attempt_id = (SELECT exam_attempt_id FROM exam_attempt WHERE mode = 'MOCK')
       WHERE assignment_id = (SELECT assignment_id FROM assignment WHERE title = 'Đề tuần 1')$q$,
    '23514', 'ck_submission_attempt');
SELECT t.expect_ok('Bài giao đề trỏ tới lượt làm đề của chính học viên',
    $q$UPDATE submission SET status = 'IN_PROGRESS', started_at = now(),
              exam_attempt_id = (SELECT exam_attempt_id FROM exam_attempt WHERE mode = 'MOCK')
       WHERE assignment_id = (SELECT assignment_id FROM assignment WHERE title = 'Đề tuần 1')$q$);
SELECT t.expect_error('Bài làm không dùng lượt làm đề của người khác',
    $q$UPDATE submission SET exam_attempt_id = (SELECT exam_attempt_id FROM exam_attempt WHERE learner_id = t.uid('gg@test.vn'))
       WHERE assignment_id = (SELECT assignment_id FROM assignment WHERE title = 'Đề tuần 1')$q$,
    '23503', 'fk_submission_attempt');

-- =====================================================================
-- I. Nhật ký và thông báo (BR-34, FR-809)
-- =====================================================================
SELECT t.expect_error('BR-34 nhật ký trỏ đúng một đối tượng',
    $q$INSERT INTO audit_log (actor_id, action) VALUES (t.uid('admin1@test.vn'), 'UNLOCK')$q$, '23514', 'ck_audit_log_target');
SELECT t.expect_error('BR-34 nhật ký không trỏ hai đối tượng một lúc',
    $q$INSERT INTO audit_log (actor_id, action, target_user_id, target_exam_id)
       VALUES (t.uid('admin1@test.vn'), 'TAKE_DOWN', t.uid('learner1@test.vn'), (SELECT min(exam_id) FROM exam))$q$,
    '23514', 'ck_audit_log_target');
SELECT t.expect_error('FR-809 loại thông báo thuộc danh sách đã định',
    $q$INSERT INTO notification (recipient_id, event_type, message) VALUES (t.uid('learner1@test.vn'), 'SPAM', 'x')$q$,
    '23514', 'ck_notification_event');

-- =====================================================================
-- J. Quyền của tài khoản ứng dụng jlpt_app (roles.sql).
-- Cần quyền SET ROLE jlpt_app: có ở CI (superuser); tài khoản quản trị Azure thường không có.
-- =====================================================================
SELECT pg_has_role('jlpt_app', 'SET') AS can_set_app \gset
\if :can_set_app
SET ROLE jlpt_app;
SELECT t.expect_ok('Ứng dụng ghi nhật ký được',
    $q$INSERT INTO audit_log (actor_id, action, target_application_id, reason)
       VALUES (t.uid('admin1@test.vn'), 'APPROVE', (SELECT application_id FROM teacher_application), NULL)$q$);
SELECT t.expect_error('BR-34 ứng dụng không sửa nhật ký', 'UPDATE audit_log SET reason = ''x''', '42501', 'audit_log');
SELECT t.expect_error('BR-34 ứng dụng không xóa nhật ký', 'DELETE FROM audit_log', '42501', 'audit_log');
SELECT t.expect_error('BR-20 ứng dụng không xóa lịch sử sửa', 'DELETE FROM item_change', '42501', 'item_change');
SELECT t.expect_error('DB first: ứng dụng không tạo bảng', 'CREATE TABLE public.tmp_x (id int)', '42501', 'schema public');
SELECT t.expect_error('DB first: ứng dụng không xóa bảng', 'DROP TABLE exam_answer', '42501', 'exam_answer');
RESET ROLE;
\else
\echo 'Bỏ qua phần J: tài khoản hiện tại không SET ROLE jlpt_app được (phần này chạy ở CI).'
\endif

-- BR-22 mở rộng: Chủ đề câu hỏi cùng cấp và tên duy nhất trong cấp.
INSERT INTO question_topic(level_code, topic_name) VALUES ('N5', 'Test chủ đề'), ('N4', 'Test chủ đề');
SELECT t.expect_error('Chủ đề chỉ có cấp N5 hoặc N4',
    $q$INSERT INTO question_topic(level_code, topic_name) VALUES ('N3', 'Sai cấp')$q$, '23514', 'ck_question_topic_level');
SELECT t.expect_error('Tên chủ đề không được rỗng',
    $q$INSERT INTO question_topic(level_code, topic_name) VALUES ('N5', '  ')$q$, '23514', 'ck_question_topic_name');
SELECT t.expect_error('Chủ đề trùng tên trong cấp',
    $q$INSERT INTO question_topic(level_code, topic_name) VALUES ('N5', ' test chủ đề ')$q$, '23505', 'ux_question_topic_name');
SELECT t.expect_error('Chủ đề sai cấp',
    format('UPDATE question SET question_topic_id=%s WHERE question_id=%s',
        (SELECT question_topic_id FROM question_topic WHERE level_code='N4' AND topic_name='Test chủ đề'),
        t.make_question('N5', 'VOCABULARY', 'topic-test')), '23503', 'fk_question_topic');
SELECT t.expect_error('Bài tập ngữ pháp không có chủ đề câu hỏi',
    $q$UPDATE question SET question_topic_id=(SELECT question_topic_id FROM question_topic WHERE level_code='N5' AND topic_name='Test chủ đề')
       WHERE question_id=(SELECT question_id FROM question WHERE grammar_version_id IS NOT NULL LIMIT 1)$q$, '23514', 'ck_question_topic_bank_only');
SELECT t.expect_ok('Gán chủ đề cùng cấp',
    format('UPDATE question SET question_topic_id=%s WHERE question_id=%s',
        (SELECT question_topic_id FROM question_topic WHERE level_code='N5' AND topic_name='Test chủ đề'),
        (SELECT question_id FROM question WHERE prompt='topic-test')));
\echo 'Tất cả kiểm thử đều PASS.'
ROLLBACK;
