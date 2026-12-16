-- Dữ liệu kiểm thử BF-04. Chạy bằng tài khoản quản trị trên DB local.
-- BR-22: câu nghe có audio và bốn lựa chọn. BR-23: chỉ bổ sung phần nghe còn trống của đề nháp rút gọn.
-- Không đổi câu đã có, đề đã đăng hoặc lượt làm bài.
BEGIN;
DO $$
DECLARE
    manager_id bigint;
    question_id_new bigint;
    item record;
    exam_row record;
    idx integer;
BEGIN
    SELECT user_id INTO manager_id FROM user_account
    WHERE account_type = 'CONTENT_MANAGER' AND status = 'ACTIVE' ORDER BY user_id LIMIT 1;
    IF manager_id IS NULL THEN RAISE EXCEPTION 'Cần tài khoản Content Manager đang hoạt động'; END IF;

    FOR item IN SELECT * FROM (VALUES
        ('N5',1,'Người nói đi học bằng gì?', ARRAY['Tàu điện','Xe buýt','Xe đạp','Đi bộ'],1),
        ('N5',2,'Người nói thức dậy lúc mấy giờ?', ARRAY['6 giờ','7 giờ','8 giờ','9 giờ'],2),
        ('N5',3,'Người nói mua mấy quả táo?', ARRAY['Một','Hai','Ba','Bốn'],3),
        ('N5',4,'Chủ nhật người nói làm gì?', ARRAY['Đi học','Mua sắm','Xem phim','Đọc sách ở nhà'],4),
        ('N5',5,'Thư viện ở đâu so với nhà ga?', ARRAY['Bên phải','Bên trái','Phía trước','Phía sau'],1),
        ('N4',1,'Cuộc họp ngày mai bắt đầu lúc nào?', ARRAY['14 giờ','12 giờ','15 giờ','16 giờ'],1),
        ('N4',2,'Vì sao người nói mang ô?', ARRAY['Trời nắng','Có vẻ sắp mưa','Trời lạnh','Để tặng bạn'],2),
        ('N4',3,'Người nói trả sách vào ngày nào?', ARRAY['Hôm nay','Tuần trước','Hôm qua','Ngày mai'],3),
        ('N4',4,'Ai nấu ăn giỏi?', ARRAY['Chị gái','Cả hai','Không ai','Em trai'],4),
        ('N4',5,'Vì sao người nói đợi bạn ở ga?', ARRAY['Máy bay bị trễ','Bạn bị ốm','Tàu bị hủy','Trời mưa'],1)
    ) AS data(level_code, number, prompt, options, correct_no)
    LOOP
        SELECT q.question_id INTO question_id_new FROM question q
        WHERE q.level_code = item.level_code AND q.section_code = 'LISTENING'
          AND q.source_note = 'BF04 listening fixture ' || item.level_code || '-' || item.number
          AND q.taken_down_at IS NULL ORDER BY q.question_id LIMIT 1;
        IF question_id_new IS NULL THEN
            INSERT INTO question(level_code,section_code,question_type,prompt,audio_key,source,source_note,created_by)
            VALUES(item.level_code,'LISTENING','SINGLE_CHOICE',item.prompt,
                lower(item.level_code) || '-' || item.number || '.mp3','AI_ASSISTED',
                'BF04 listening fixture ' || item.level_code || '-' || item.number,manager_id)
            RETURNING question_id INTO question_id_new;
            FOR idx IN 1..4 LOOP
                INSERT INTO question_option(question_id,option_no,content,is_correct)
                VALUES(question_id_new,idx,item.options[idx],idx = item.correct_no);
            END LOOP;
        END IF;
    END LOOP;

    FOR exam_row IN SELECT e.exam_id,e.level_code FROM exam e
        WHERE e.exam_type = 'SHORT' AND e.status = 'DRAFT'
          AND NOT EXISTS (SELECT 1 FROM exam_question eq WHERE eq.exam_id=e.exam_id AND eq.section_code='LISTENING')
          AND NOT EXISTS (SELECT 1 FROM exam_attempt a WHERE a.exam_id=e.exam_id)
    LOOP
        INSERT INTO exam_question(exam_id,question_id,level_code,section_code,sort_order)
        SELECT exam_row.exam_id,q.question_id,exam_row.level_code,'LISTENING',
               row_number() OVER (ORDER BY q.source_note)::smallint
        FROM question q WHERE q.level_code=exam_row.level_code AND q.section_code='LISTENING'
          AND q.source_note LIKE 'BF04 listening fixture %' AND q.taken_down_at IS NULL;
    END LOOP;
END $$;
COMMIT;
