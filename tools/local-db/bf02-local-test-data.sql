-- Generated local test data. No schema changes. Safe to rerun without replacing existing progress.
BEGIN;
DO $$ BEGIN
 IF current_database() <> 'komorebi' THEN RAISE EXCEPTION 'Expected local komorebi database'; END IF;
 IF NOT EXISTS (SELECT 1 FROM user_account WHERE email='bf02-a-d57e26@example.test') THEN RAISE EXCEPTION 'Test account A missing'; END IF;
END $$;
INSERT INTO topic(topic_name,level_code,sort_order)
 SELECT 'BF02 TEST N5 — dữ liệu kiểm thử local','N5',coalesce(max(sort_order),0)+1 FROM topic WHERE level_code='N5'
 HAVING NOT EXISTS(SELECT 1 FROM topic WHERE topic_name='BF02 TEST N5 — dữ liệu kiểm thử local' AND level_code='N5');
INSERT INTO study_item(item_type,item_text,level_code,topic_id,stroke_count,stroke_svg_key,meaning_en)
 SELECT 'KANJI','日','N5',topic_id,4,'kanjivg/065e5.svg','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N5 — dữ liệu kiểm thử local' AND level_code='N5'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'ngày' FROM study_item s WHERE item_type='KANJI' AND item_text='日'
 AND true AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,stroke_count,stroke_svg_key,meaning_en)
 SELECT 'KANJI','月','N5',topic_id,4,'kanjivg/06708.svg','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N5 — dữ liệu kiểm thử local' AND level_code='N5'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'tháng' FROM study_item s WHERE item_type='KANJI' AND item_text='月'
 AND true AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,stroke_count,stroke_svg_key,meaning_en)
 SELECT 'KANJI','火','N5',topic_id,4,'kanjivg/0706b.svg','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N5 — dữ liệu kiểm thử local' AND level_code='N5'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'lửa' FROM study_item s WHERE item_type='KANJI' AND item_text='火'
 AND true AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,stroke_count,stroke_svg_key,meaning_en)
 SELECT 'KANJI','水','N5',topic_id,4,'kanjivg/06c34.svg','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N5 — dữ liệu kiểm thử local' AND level_code='N5'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'nước' FROM study_item s WHERE item_type='KANJI' AND item_text='水'
 AND true AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,stroke_count,stroke_svg_key,meaning_en)
 SELECT 'KANJI','木','N5',topic_id,4,'kanjivg/06728.svg','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N5 — dữ liệu kiểm thử local' AND level_code='N5'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'cây' FROM study_item s WHERE item_type='KANJI' AND item_text='木'
 AND true AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,stroke_count,stroke_svg_key,meaning_en)
 SELECT 'KANJI','土','N5',topic_id,3,'kanjivg/0571f.svg','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N5 — dữ liệu kiểm thử local' AND level_code='N5'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'đất' FROM study_item s WHERE item_type='KANJI' AND item_text='土'
 AND true AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,stroke_count,stroke_svg_key,meaning_en)
 SELECT 'KANJI','山','N5',topic_id,3,'kanjivg/05c71.svg','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N5 — dữ liệu kiểm thử local' AND level_code='N5'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'núi' FROM study_item s WHERE item_type='KANJI' AND item_text='山'
 AND true AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,stroke_count,stroke_svg_key,meaning_en)
 SELECT 'KANJI','川','N5',topic_id,3,'kanjivg/05ddd.svg','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N5 — dữ liệu kiểm thử local' AND level_code='N5'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'sông' FROM study_item s WHERE item_type='KANJI' AND item_text='川'
 AND true AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,stroke_count,stroke_svg_key,meaning_en)
 SELECT 'KANJI','人','N5',topic_id,2,'kanjivg/04eba.svg','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N5 — dữ liệu kiểm thử local' AND level_code='N5'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'người' FROM study_item s WHERE item_type='KANJI' AND item_text='人'
 AND true AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,stroke_count,stroke_svg_key,meaning_en)
 SELECT 'KANJI','口','N5',topic_id,3,'kanjivg/053e3.svg','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N5 — dữ liệu kiểm thử local' AND level_code='N5'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'miệng' FROM study_item s WHERE item_type='KANJI' AND item_text='口'
 AND true AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,stroke_count,stroke_svg_key,meaning_en)
 SELECT 'KANJI','目','N5',topic_id,5,'kanjivg/076ee.svg','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N5 — dữ liệu kiểm thử local' AND level_code='N5'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'mắt' FROM study_item s WHERE item_type='KANJI' AND item_text='目'
 AND true AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,stroke_count,stroke_svg_key,meaning_en)
 SELECT 'KANJI','手','N5',topic_id,4,'kanjivg/0624b.svg','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N5 — dữ liệu kiểm thử local' AND level_code='N5'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'tay' FROM study_item s WHERE item_type='KANJI' AND item_text='手'
 AND true AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,stroke_count,stroke_svg_key,meaning_en)
 SELECT 'KANJI','先','N5',topic_id,6,'kanjivg/05148.svg','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N5 — dữ liệu kiểm thử local' AND level_code='N5'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'trước' FROM study_item s WHERE item_type='KANJI' AND item_text='先'
 AND true AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,stroke_count,stroke_svg_key,meaning_en)
 SELECT 'KANJI','生','N5',topic_id,5,'kanjivg/0751f.svg','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N5 — dữ liệu kiểm thử local' AND level_code='N5'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'sinh' FROM study_item s WHERE item_type='KANJI' AND item_text='生'
 AND true AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,stroke_count,stroke_svg_key,meaning_en)
 SELECT 'KANJI','上','N5',topic_id,3,'kanjivg/04e0a.svg','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N5 — dữ liệu kiểm thử local' AND level_code='N5'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'trên' FROM study_item s WHERE item_type='KANJI' AND item_text='上'
 AND true AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,stroke_count,stroke_svg_key,meaning_en)
 SELECT 'KANJI','下','N5',topic_id,3,'kanjivg/04e0b.svg','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N5 — dữ liệu kiểm thử local' AND level_code='N5'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'dưới' FROM study_item s WHERE item_type='KANJI' AND item_text='下'
 AND true AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,stroke_count,stroke_svg_key,meaning_en)
 SELECT 'KANJI','中','N5',topic_id,4,'kanjivg/04e2d.svg','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N5 — dữ liệu kiểm thử local' AND level_code='N5'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'giữa' FROM study_item s WHERE item_type='KANJI' AND item_text='中'
 AND true AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,stroke_count,stroke_svg_key,meaning_en)
 SELECT 'KANJI','本','N5',topic_id,5,'kanjivg/0672c.svg','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N5 — dữ liệu kiểm thử local' AND level_code='N5'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'sách' FROM study_item s WHERE item_type='KANJI' AND item_text='本'
 AND true AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,stroke_count,stroke_svg_key,meaning_en)
 SELECT 'KANJI','学','N5',topic_id,8,'kanjivg/05b66.svg','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N5 — dữ liệu kiểm thử local' AND level_code='N5'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'học' FROM study_item s WHERE item_type='KANJI' AND item_text='学'
 AND true AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,stroke_count,stroke_svg_key,meaning_en)
 SELECT 'KANJI','校','N5',topic_id,10,'kanjivg/06821.svg','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N5 — dữ liệu kiểm thử local' AND level_code='N5'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'trường' FROM study_item s WHERE item_type='KANJI' AND item_text='校'
 AND true AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,reading,meaning_en)
 SELECT 'WORD','日本語','N5',topic_id,'にほんご','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N5 — dữ liệu kiểm thử local' AND level_code='N5'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'tiếng Nhật' FROM study_item s WHERE item_type='WORD' AND item_text='日本語'
 AND reading='にほんご' AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,reading,meaning_en)
 SELECT 'WORD','学校','N5',topic_id,'がっこう','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N5 — dữ liệu kiểm thử local' AND level_code='N5'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'trường học' FROM study_item s WHERE item_type='WORD' AND item_text='学校'
 AND reading='がっこう' AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,reading,meaning_en)
 SELECT 'WORD','先生','N5',topic_id,'せんせい','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N5 — dữ liệu kiểm thử local' AND level_code='N5'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'giáo viên' FROM study_item s WHERE item_type='WORD' AND item_text='先生'
 AND reading='せんせい' AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,reading,meaning_en)
 SELECT 'WORD','学生','N5',topic_id,'がくせい','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N5 — dữ liệu kiểm thử local' AND level_code='N5'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'học sinh' FROM study_item s WHERE item_type='WORD' AND item_text='学生'
 AND reading='がくせい' AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,reading,meaning_en)
 SELECT 'WORD','入口','N5',topic_id,'いりぐち','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N5 — dữ liệu kiểm thử local' AND level_code='N5'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'lối vào' FROM study_item s WHERE item_type='WORD' AND item_text='入口'
 AND reading='いりぐち' AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,reading,meaning_en)
 SELECT 'WORD','出口','N5',topic_id,'でぐち','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N5 — dữ liệu kiểm thử local' AND level_code='N5'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'lối ra' FROM study_item s WHERE item_type='WORD' AND item_text='出口'
 AND reading='でぐち' AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,reading,meaning_en)
 SELECT 'WORD','毎日','N5',topic_id,'まいにち','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N5 — dữ liệu kiểm thử local' AND level_code='N5'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'mỗi ngày' FROM study_item s WHERE item_type='WORD' AND item_text='毎日'
 AND reading='まいにち' AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,reading,meaning_en)
 SELECT 'WORD','今日','N5',topic_id,'きょう','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N5 — dữ liệu kiểm thử local' AND level_code='N5'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'hôm nay' FROM study_item s WHERE item_type='WORD' AND item_text='今日'
 AND reading='きょう' AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,reading,meaning_en)
 SELECT 'WORD','名前','N5',topic_id,'なまえ','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N5 — dữ liệu kiểm thử local' AND level_code='N5'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'tên' FROM study_item s WHERE item_type='WORD' AND item_text='名前'
 AND reading='なまえ' AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,reading,meaning_en)
 SELECT 'WORD','家族','N5',topic_id,'かぞく','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N5 — dữ liệu kiểm thử local' AND level_code='N5'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'gia đình' FROM study_item s WHERE item_type='WORD' AND item_text='家族'
 AND reading='かぞく' AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,reading,meaning_en)
 SELECT 'WORD','電話','N5',topic_id,'でんわ','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N5 — dữ liệu kiểm thử local' AND level_code='N5'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'điện thoại' FROM study_item s WHERE item_type='WORD' AND item_text='電話'
 AND reading='でんわ' AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,reading,meaning_en)
 SELECT 'WORD','電車','N5',topic_id,'でんしゃ','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N5 — dữ liệu kiểm thử local' AND level_code='N5'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'tàu điện' FROM study_item s WHERE item_type='WORD' AND item_text='電車'
 AND reading='でんしゃ' AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,reading,meaning_en)
 SELECT 'WORD','水曜日','N5',topic_id,'すいようび','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N5 — dữ liệu kiểm thử local' AND level_code='N5'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'thứ Tư' FROM study_item s WHERE item_type='WORD' AND item_text='水曜日'
 AND reading='すいようび' AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,reading,meaning_en)
 SELECT 'WORD','月曜日','N5',topic_id,'げつようび','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N5 — dữ liệu kiểm thử local' AND level_code='N5'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'thứ Hai' FROM study_item s WHERE item_type='WORD' AND item_text='月曜日'
 AND reading='げつようび' AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,reading,meaning_en)
 SELECT 'WORD','火曜日','N5',topic_id,'かようび','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N5 — dữ liệu kiểm thử local' AND level_code='N5'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'thứ Ba' FROM study_item s WHERE item_type='WORD' AND item_text='火曜日'
 AND reading='かようび' AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,reading,meaning_en)
 SELECT 'WORD','木曜日','N5',topic_id,'もくようび','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N5 — dữ liệu kiểm thử local' AND level_code='N5'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'thứ Năm' FROM study_item s WHERE item_type='WORD' AND item_text='木曜日'
 AND reading='もくようび' AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,reading,meaning_en)
 SELECT 'WORD','朝','N5',topic_id,'あさ','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N5 — dữ liệu kiểm thử local' AND level_code='N5'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'buổi sáng' FROM study_item s WHERE item_type='WORD' AND item_text='朝'
 AND reading='あさ' AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,reading,meaning_en)
 SELECT 'WORD','手','N5',topic_id,'て','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N5 — dữ liệu kiểm thử local' AND level_code='N5'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'tay' FROM study_item s WHERE item_type='WORD' AND item_text='手'
 AND reading='て' AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,reading,meaning_en)
 SELECT 'WORD','本','N5',topic_id,'ほん','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N5 — dữ liệu kiểm thử local' AND level_code='N5'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'quyển sách' FROM study_item s WHERE item_type='WORD' AND item_text='本'
 AND reading='ほん' AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,reading,meaning_en)
 SELECT 'WORD','店','N5',topic_id,'みせ','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N5 — dữ liệu kiểm thử local' AND level_code='N5'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'cửa tiệm' FROM study_item s WHERE item_type='WORD' AND item_text='店'
 AND reading='みせ' AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO topic(topic_name,level_code,sort_order)
 SELECT 'BF02 TEST N4 — dữ liệu kiểm thử local','N4',coalesce(max(sort_order),0)+1 FROM topic WHERE level_code='N4'
 HAVING NOT EXISTS(SELECT 1 FROM topic WHERE topic_name='BF02 TEST N4 — dữ liệu kiểm thử local' AND level_code='N4');
INSERT INTO study_item(item_type,item_text,level_code,topic_id,stroke_count,stroke_svg_key,meaning_en)
 SELECT 'KANJI','世','N4',topic_id,5,'kanjivg/04e16.svg','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N4 — dữ liệu kiểm thử local' AND level_code='N4'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'đời' FROM study_item s WHERE item_type='KANJI' AND item_text='世'
 AND true AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,stroke_count,stroke_svg_key,meaning_en)
 SELECT 'KANJI','界','N4',topic_id,9,'kanjivg/0754c.svg','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N4 — dữ liệu kiểm thử local' AND level_code='N4'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'giới' FROM study_item s WHERE item_type='KANJI' AND item_text='界'
 AND true AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,stroke_count,stroke_svg_key,meaning_en)
 SELECT 'KANJI','楽','N4',topic_id,13,'kanjivg/0697d.svg','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N4 — dữ liệu kiểm thử local' AND level_code='N4'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'vui' FROM study_item s WHERE item_type='KANJI' AND item_text='楽'
 AND true AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,stroke_count,stroke_svg_key,meaning_en)
 SELECT 'KANJI','道','N4',topic_id,12,'kanjivg/09053.svg','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N4 — dữ liệu kiểm thử local' AND level_code='N4'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'đường' FROM study_item s WHERE item_type='KANJI' AND item_text='道'
 AND true AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,stroke_count,stroke_svg_key,meaning_en)
 SELECT 'KANJI','駅','N4',topic_id,14,'kanjivg/099c5.svg','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N4 — dữ liệu kiểm thử local' AND level_code='N4'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'nhà ga' FROM study_item s WHERE item_type='KANJI' AND item_text='駅'
 AND true AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,stroke_count,stroke_svg_key,meaning_en)
 SELECT 'KANJI','朝','N4',topic_id,12,'kanjivg/0671d.svg','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N4 — dữ liệu kiểm thử local' AND level_code='N4'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'buổi sáng' FROM study_item s WHERE item_type='KANJI' AND item_text='朝'
 AND true AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,stroke_count,stroke_svg_key,meaning_en)
 SELECT 'KANJI','泳','N4',topic_id,8,'kanjivg/06cf3.svg','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N4 — dữ liệu kiểm thử local' AND level_code='N4'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'bơi' FROM study_item s WHERE item_type='KANJI' AND item_text='泳'
 AND true AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,stroke_count,stroke_svg_key,meaning_en)
 SELECT 'KANJI','音','N4',topic_id,9,'kanjivg/097f3.svg','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N4 — dữ liệu kiểm thử local' AND level_code='N4'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'âm' FROM study_item s WHERE item_type='KANJI' AND item_text='音'
 AND true AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,stroke_count,stroke_svg_key,meaning_en)
 SELECT 'KANJI','映','N4',topic_id,9,'kanjivg/06620.svg','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N4 — dữ liệu kiểm thử local' AND level_code='N4'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'chiếu' FROM study_item s WHERE item_type='KANJI' AND item_text='映'
 AND true AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,stroke_count,stroke_svg_key,meaning_en)
 SELECT 'KANJI','夏','N4',topic_id,10,'kanjivg/0590f.svg','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N4 — dữ liệu kiểm thử local' AND level_code='N4'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'mùa hè' FROM study_item s WHERE item_type='KANJI' AND item_text='夏'
 AND true AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,reading,meaning_en)
 SELECT 'WORD','世界','N4',topic_id,'せかい','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N4 — dữ liệu kiểm thử local' AND level_code='N4'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'thế giới' FROM study_item s WHERE item_type='WORD' AND item_text='世界'
 AND reading='せかい' AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,reading,meaning_en)
 SELECT 'WORD','会議','N4',topic_id,'かいぎ','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N4 — dữ liệu kiểm thử local' AND level_code='N4'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'cuộc họp' FROM study_item s WHERE item_type='WORD' AND item_text='会議'
 AND reading='かいぎ' AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,reading,meaning_en)
 SELECT 'WORD','外国','N4',topic_id,'がいこく','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N4 — dữ liệu kiểm thử local' AND level_code='N4'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'nước ngoài' FROM study_item s WHERE item_type='WORD' AND item_text='外国'
 AND reading='がいこく' AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,reading,meaning_en)
 SELECT 'WORD','教室','N4',topic_id,'きょうしつ','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N4 — dữ liệu kiểm thử local' AND level_code='N4'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'phòng học' FROM study_item s WHERE item_type='WORD' AND item_text='教室'
 AND reading='きょうしつ' AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,reading,meaning_en)
 SELECT 'WORD','山道','N4',topic_id,'やまみち','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N4 — dữ liệu kiểm thử local' AND level_code='N4'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'đường núi' FROM study_item s WHERE item_type='WORD' AND item_text='山道'
 AND reading='やまみち' AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,reading,meaning_en)
 SELECT 'WORD','料理','N4',topic_id,'りょうり','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N4 — dữ liệu kiểm thử local' AND level_code='N4'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'món ăn' FROM study_item s WHERE item_type='WORD' AND item_text='料理'
 AND reading='りょうり' AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,reading,meaning_en)
 SELECT 'WORD','図書館','N4',topic_id,'としょかん','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N4 — dữ liệu kiểm thử local' AND level_code='N4'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'thư viện' FROM study_item s WHERE item_type='WORD' AND item_text='図書館'
 AND reading='としょかん' AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,reading,meaning_en)
 SELECT 'WORD','散歩','N4',topic_id,'さんぽ','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N4 — dữ liệu kiểm thử local' AND level_code='N4'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'đi dạo' FROM study_item s WHERE item_type='WORD' AND item_text='散歩'
 AND reading='さんぽ' AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,reading,meaning_en)
 SELECT 'WORD','切符','N4',topic_id,'きっぷ','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N4 — dữ liệu kiểm thử local' AND level_code='N4'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'vé' FROM study_item s WHERE item_type='WORD' AND item_text='切符'
 AND reading='きっぷ' AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,reading,meaning_en)
 SELECT 'WORD','夏休み','N4',topic_id,'なつやすみ','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N4 — dữ liệu kiểm thử local' AND level_code='N4'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'kỳ nghỉ hè' FROM study_item s WHERE item_type='WORD' AND item_text='夏休み'
 AND reading='なつやすみ' AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,reading,meaning_en)
 SELECT 'WORD','病院','N4',topic_id,'びょういん','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N4 — dữ liệu kiểm thử local' AND level_code='N4'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'bệnh viện' FROM study_item s WHERE item_type='WORD' AND item_text='病院'
 AND reading='びょういん' AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,reading,meaning_en)
 SELECT 'WORD','写真','N4',topic_id,'しゃしん','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N4 — dữ liệu kiểm thử local' AND level_code='N4'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'ảnh chụp' FROM study_item s WHERE item_type='WORD' AND item_text='写真'
 AND reading='しゃしん' AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,reading,meaning_en)
 SELECT 'WORD','服','N4',topic_id,'ふく','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N4 — dữ liệu kiểm thử local' AND level_code='N4'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'quần áo' FROM study_item s WHERE item_type='WORD' AND item_text='服'
 AND reading='ふく' AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,reading,meaning_en)
 SELECT 'WORD','駅前','N4',topic_id,'えきまえ','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N4 — dữ liệu kiểm thử local' AND level_code='N4'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'trước ga' FROM study_item s WHERE item_type='WORD' AND item_text='駅前'
 AND reading='えきまえ' AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,reading,meaning_en)
 SELECT 'WORD','海岸','N4',topic_id,'かいがん','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N4 — dữ liệu kiểm thử local' AND level_code='N4'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'bờ biển' FROM study_item s WHERE item_type='WORD' AND item_text='海岸'
 AND reading='かいがん' AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,reading,meaning_en)
 SELECT 'WORD','手紙','N4',topic_id,'てがみ','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N4 — dữ liệu kiểm thử local' AND level_code='N4'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'thư tay' FROM study_item s WHERE item_type='WORD' AND item_text='手紙'
 AND reading='てがみ' AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,reading,meaning_en)
 SELECT 'WORD','音楽','N4',topic_id,'おんがく','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N4 — dữ liệu kiểm thử local' AND level_code='N4'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'âm nhạc' FROM study_item s WHERE item_type='WORD' AND item_text='音楽'
 AND reading='おんがく' AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,reading,meaning_en)
 SELECT 'WORD','駐車','N4',topic_id,'ちゅうしゃ','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N4 — dữ liệu kiểm thử local' AND level_code='N4'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'đỗ xe' FROM study_item s WHERE item_type='WORD' AND item_text='駐車'
 AND reading='ちゅうしゃ' AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,reading,meaning_en)
 SELECT 'WORD','運転','N4',topic_id,'うんてん','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N4 — dữ liệu kiểm thử local' AND level_code='N4'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'lái xe' FROM study_item s WHERE item_type='WORD' AND item_text='運転'
 AND reading='うんてん' AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,topic_id,reading,meaning_en)
 SELECT 'WORD','新聞','N4',topic_id,'しんぶん','BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name='BF02 TEST N4 — dữ liệu kiểm thử local' AND level_code='N4'
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,'báo' FROM study_item s WHERE item_type='WORD' AND item_text='新聞'
 AND reading='しんぶん' AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,point_code,lesson_no)
 SELECT 'GRAMMAR','TEST · Giới thiệu với は／です','N5','BF02-TEST-WA',coalesce(max(lesson_no),0)+1 FROM study_item WHERE level_code='N5'
 HAVING NOT EXISTS(SELECT 1 FROM study_item WHERE point_code='BF02-TEST-WA');
 INSERT INTO grammar_version(item_id,version_no,status,structure,explanation,source,source_note,created_by,published_at)
 SELECT item_id,1,'PUBLISHED','A は B です','は nêu chủ đề; です kết thúc câu lịch sự.','SELF','BF02 LOCAL TEST FIXTURE — ví dụ tự soạn để test',(SELECT user_id FROM user_account WHERE email='bf02-a-d57e26@example.test'),now()
 FROM study_item s WHERE point_code='BF02-TEST-WA' AND NOT EXISTS(SELECT 1 FROM grammar_version g WHERE g.item_id=s.item_id);
 INSERT INTO example_sentence(grammar_version_id,sort_order,sentence_ja,meaning_vi,source)
 SELECT g.grammar_version_id,1,'{私|わたし}は{学生|がくせい}です。','Tôi là học sinh.','SELF' FROM grammar_version g JOIN study_item s USING(item_id)
 WHERE s.point_code='BF02-TEST-WA' AND NOT EXISTS(SELECT 1 FROM example_sentence e WHERE e.grammar_version_id=g.grammar_version_id);
INSERT INTO question(grammar_version_id,sort_order,question_type,prompt,explanation,created_by)
 SELECT g.grammar_version_id,1,'SINGLE_CHOICE','わたし（　）学生です。','は nêu chủ đề; です kết thúc câu lịch sự.',g.created_by
 FROM grammar_version g JOIN study_item s USING(item_id) WHERE s.point_code='BF02-TEST-WA'
 AND NOT EXISTS(SELECT 1 FROM question q WHERE q.grammar_version_id=g.grammar_version_id AND q.sort_order=1);
 INSERT INTO question_option(question_id,option_no,content,is_correct)
 SELECT q.question_id,v.n,v.content,v.n=2 FROM question q JOIN grammar_version g USING(grammar_version_id) JOIN study_item s ON s.item_id=g.item_id
 CROSS JOIN (VALUES (1,'を'),(2,'は'),(3,'に'),(4,'で')) v(n,content)
 WHERE s.point_code='BF02-TEST-WA' AND q.sort_order=1 ON CONFLICT DO NOTHING;
INSERT INTO question(grammar_version_id,sort_order,question_type,prompt,explanation,created_by)
 SELECT g.grammar_version_id,2,'STAR_ORDER','わたし ／ ★ ／ 学生 ／ です。★ に入る成分は？','Thứ tự: わたし は 学生 です。Vị trí ★ là は。',g.created_by
 FROM grammar_version g JOIN study_item s USING(item_id) WHERE s.point_code='BF02-TEST-WA'
 AND NOT EXISTS(SELECT 1 FROM question q WHERE q.grammar_version_id=g.grammar_version_id AND q.sort_order=2);
 INSERT INTO question_option(question_id,option_no,content,is_correct)
 SELECT q.question_id,v.n,v.content,v.n=3 FROM question q JOIN grammar_version g USING(grammar_version_id) JOIN study_item s ON s.item_id=g.item_id
 CROSS JOIN (VALUES (1,'です'),(2,'学生'),(3,'は'),(4,'わたし')) v(n,content)
 WHERE s.point_code='BF02-TEST-WA' AND q.sort_order=2 ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,point_code,lesson_no)
 SELECT 'GRAMMAR','TEST · Sở hữu với の','N5','BF02-TEST-NO',coalesce(max(lesson_no),0)+1 FROM study_item WHERE level_code='N5'
 HAVING NOT EXISTS(SELECT 1 FROM study_item WHERE point_code='BF02-TEST-NO');
 INSERT INTO grammar_version(item_id,version_no,status,structure,explanation,source,source_note,created_by,published_at)
 SELECT item_id,1,'PUBLISHED','A の B','の nối hai danh từ để chỉ sở hữu hoặc quan hệ.','SELF','BF02 LOCAL TEST FIXTURE — ví dụ tự soạn để test',(SELECT user_id FROM user_account WHERE email='bf02-a-d57e26@example.test'),now()
 FROM study_item s WHERE point_code='BF02-TEST-NO' AND NOT EXISTS(SELECT 1 FROM grammar_version g WHERE g.item_id=s.item_id);
 INSERT INTO example_sentence(grammar_version_id,sort_order,sentence_ja,meaning_vi,source)
 SELECT g.grammar_version_id,1,'これは{私|わたし}の{本|ほん}です。','Đây là sách của tôi.','SELF' FROM grammar_version g JOIN study_item s USING(item_id)
 WHERE s.point_code='BF02-TEST-NO' AND NOT EXISTS(SELECT 1 FROM example_sentence e WHERE e.grammar_version_id=g.grammar_version_id);
INSERT INTO question(grammar_version_id,sort_order,question_type,prompt,explanation,created_by)
 SELECT g.grammar_version_id,1,'SINGLE_CHOICE','これは わたし（　）本です。','の nối hai danh từ để chỉ sở hữu hoặc quan hệ.',g.created_by
 FROM grammar_version g JOIN study_item s USING(item_id) WHERE s.point_code='BF02-TEST-NO'
 AND NOT EXISTS(SELECT 1 FROM question q WHERE q.grammar_version_id=g.grammar_version_id AND q.sort_order=1);
 INSERT INTO question_option(question_id,option_no,content,is_correct)
 SELECT q.question_id,v.n,v.content,v.n=2 FROM question q JOIN grammar_version g USING(grammar_version_id) JOIN study_item s ON s.item_id=g.item_id
 CROSS JOIN (VALUES (1,'が'),(2,'の'),(3,'を'),(4,'に')) v(n,content)
 WHERE s.point_code='BF02-TEST-NO' AND q.sort_order=1 ON CONFLICT DO NOTHING;
INSERT INTO question(grammar_version_id,sort_order,question_type,prompt,explanation,created_by)
 SELECT g.grammar_version_id,2,'STAR_ORDER','わたし ／ ★ ／ 学生 ／ です。★ に入る成分は？','Thứ tự: わたし は 学生 です。Vị trí ★ là は。',g.created_by
 FROM grammar_version g JOIN study_item s USING(item_id) WHERE s.point_code='BF02-TEST-NO'
 AND NOT EXISTS(SELECT 1 FROM question q WHERE q.grammar_version_id=g.grammar_version_id AND q.sort_order=2);
 INSERT INTO question_option(question_id,option_no,content,is_correct)
 SELECT q.question_id,v.n,v.content,v.n=3 FROM question q JOIN grammar_version g USING(grammar_version_id) JOIN study_item s ON s.item_id=g.item_id
 CROSS JOIN (VALUES (1,'です'),(2,'学生'),(3,'は'),(4,'わたし')) v(n,content)
 WHERE s.point_code='BF02-TEST-NO' AND q.sort_order=2 ON CONFLICT DO NOTHING;
INSERT INTO study_item(item_type,item_text,level_code,point_code,lesson_no)
 SELECT 'GRAMMAR','TEST · Khả năng với ことができる','N4','BF02-TEST-KOTO',coalesce(max(lesson_no),0)+1 FROM study_item WHERE level_code='N4'
 HAVING NOT EXISTS(SELECT 1 FROM study_item WHERE point_code='BF02-TEST-KOTO');
 INSERT INTO grammar_version(item_id,version_no,status,structure,explanation,source,source_note,created_by,published_at)
 SELECT item_id,1,'PUBLISHED','V辞書形 + ことができる','Diễn đạt khả năng thực hiện hành động.','SELF','BF02 LOCAL TEST FIXTURE — ví dụ tự soạn để test',(SELECT user_id FROM user_account WHERE email='bf02-a-d57e26@example.test'),now()
 FROM study_item s WHERE point_code='BF02-TEST-KOTO' AND NOT EXISTS(SELECT 1 FROM grammar_version g WHERE g.item_id=s.item_id);
 INSERT INTO example_sentence(grammar_version_id,sort_order,sentence_ja,meaning_vi,source)
 SELECT g.grammar_version_id,1,'{日本語|にほんご}を{話|はな}すことができます。','Tôi có thể nói tiếng Nhật.','SELF' FROM grammar_version g JOIN study_item s USING(item_id)
 WHERE s.point_code='BF02-TEST-KOTO' AND NOT EXISTS(SELECT 1 FROM example_sentence e WHERE e.grammar_version_id=g.grammar_version_id);
INSERT INTO question(grammar_version_id,sort_order,question_type,prompt,explanation,created_by)
 SELECT g.grammar_version_id,1,'SINGLE_CHOICE','日本語を話す（　）ができます。','Diễn đạt khả năng thực hiện hành động.',g.created_by
 FROM grammar_version g JOIN study_item s USING(item_id) WHERE s.point_code='BF02-TEST-KOTO'
 AND NOT EXISTS(SELECT 1 FROM question q WHERE q.grammar_version_id=g.grammar_version_id AND q.sort_order=1);
 INSERT INTO question_option(question_id,option_no,content,is_correct)
 SELECT q.question_id,v.n,v.content,v.n=2 FROM question q JOIN grammar_version g USING(grammar_version_id) JOIN study_item s ON s.item_id=g.item_id
 CROSS JOIN (VALUES (1,'まで'),(2,'こと'),(3,'とき'),(4,'から')) v(n,content)
 WHERE s.point_code='BF02-TEST-KOTO' AND q.sort_order=1 ON CONFLICT DO NOTHING;
INSERT INTO question(grammar_version_id,sort_order,question_type,prompt,explanation,created_by)
 SELECT g.grammar_version_id,2,'STAR_ORDER','わたし ／ ★ ／ 学生 ／ です。★ に入る成分は？','Thứ tự: わたし は 学生 です。Vị trí ★ là は。',g.created_by
 FROM grammar_version g JOIN study_item s USING(item_id) WHERE s.point_code='BF02-TEST-KOTO'
 AND NOT EXISTS(SELECT 1 FROM question q WHERE q.grammar_version_id=g.grammar_version_id AND q.sort_order=2);
 INSERT INTO question_option(question_id,option_no,content,is_correct)
 SELECT q.question_id,v.n,v.content,v.n=3 FROM question q JOIN grammar_version g USING(grammar_version_id) JOIN study_item s ON s.item_id=g.item_id
 CROSS JOIN (VALUES (1,'です'),(2,'学生'),(3,'は'),(4,'わたし')) v(n,content)
 WHERE s.point_code='BF02-TEST-KOTO' AND q.sort_order=2 ON CONFLICT DO NOTHING;
WITH targets AS (
 SELECT s.item_id,row_number() OVER(PARTITION BY s.item_type ORDER BY s.item_id) n
 FROM study_item s WHERE s.meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%' AND level_code='N5'
) INSERT INTO mastery(learner_id,item_id,mastery_level,due_on)
 SELECT u.user_id,t.item_id,CASE WHEN n<=2 THEN 4 ELSE 3 END,
 public.vn_date(now())+CASE WHEN n<=2 THEN 1 ELSE 0 END
 FROM targets t CROSS JOIN user_account u WHERE u.email='bf02-a-d57e26@example.test' AND n<=4 ON CONFLICT DO NOTHING;
INSERT INTO mastery(learner_id,item_id,mastery_level,due_on)
 SELECT u.user_id,s.item_id,1,public.vn_date(now()) FROM user_account u CROSS JOIN study_item s
 WHERE u.email='bf02-a-d57e26@example.test' AND ((s.item_type='KANA' AND s.item_text IN ('を','ん','ヲ','ン')) OR s.point_code LIKE 'BF02-TEST-%')
 ON CONFLICT DO NOTHING;
UPDATE user_account SET current_level='N5' WHERE email='bf02-a-d57e26@example.test' AND current_level IS DISTINCT FROM 'N5';
COMMIT;
SELECT item_type,level_code,count(*) FROM study_item GROUP BY item_type,level_code ORDER BY item_type,level_code;
SELECT scope_type,scope_key,mastered_count,item_count,percent FROM v_learner_progress WHERE learner_id=(SELECT user_id FROM user_account WHERE email='bf02-a-d57e26@example.test');
