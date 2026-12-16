import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'
import { kanji, words } from '../../frontend/src/features/practice/model/library.js'

// Explicit local test content, not a curriculum import or a schema migration.
const references = JSON.parse(fs.readFileSync(new URL('../../backend/src/Komorebi.Infrastructure/Practice/writing-references.json', import.meta.url), 'utf8'))
const quote = (value) => "'" + String(value).replaceAll("'", "''") + "'"
const key = (glyph) => 'kanjivg/' + glyph.codePointAt(0).toString(16).padStart(5, '0') + '.svg'
const candidates = [...kanji, { glyph: '学', meaning: 'học', level: 'N5' }, { glyph: '校', meaning: 'trường', level: 'N5' }]
const selected = candidates.filter((item) => references[key(item.glyph)])
if (selected.filter((item) => item.level === 'N5').length < 20) throw new Error('Need twenty N5 references before seeding')
let sql = `BEGIN;
DO $$ BEGIN
 IF current_database() <> 'komorebi' THEN RAISE EXCEPTION 'Expected local komorebi database'; END IF;
 IF NOT EXISTS (SELECT 1 FROM user_account WHERE email='bf02-a-d57e26@example.test') THEN RAISE EXCEPTION 'Test account A missing'; END IF;
END $$;
`
for (const level of ['N5', 'N4']) {
  const name = 'BF02 TEST ' + level + ' — dữ liệu kiểm thử local'
  sql += `INSERT INTO topic(topic_name,level_code,sort_order)
 SELECT ${quote(name)},${quote(level)},coalesce(max(sort_order),0)+1 FROM topic WHERE level_code=${quote(level)}
 HAVING NOT EXISTS(SELECT 1 FROM topic WHERE topic_name=${quote(name)} AND level_code=${quote(level)});
`
  for (const item of [...selected, ...words].filter((item) => item.level === level)) {
    const isWord = Boolean(item.reading)
    sql += `INSERT INTO study_item(item_type,item_text,level_code,topic_id,${isWord ? 'reading' : 'stroke_count,stroke_svg_key'},meaning_en)
 SELECT ${quote(isWord ? 'WORD' : 'KANJI')},${quote(item.glyph)},${quote(level)},topic_id,${isWord ? quote(item.reading) : references[key(item.glyph)].length + ',' + quote(key(item.glyph))},'BF02 LOCAL TEST FIXTURE; level/content for functional testing'
 FROM topic WHERE topic_name=${quote(name)} AND level_code=${quote(level)}
 ON CONFLICT DO NOTHING;
 INSERT INTO item_meaning(item_id,sort_order,meaning_vi)
 SELECT item_id,1,${quote(item.meaning)} FROM study_item s WHERE item_type=${quote(isWord ? 'WORD' : 'KANJI')} AND item_text=${quote(item.glyph)}
 AND ${isWord ? 'reading=' + quote(item.reading) : 'true'} AND meaning_en LIKE 'BF02 LOCAL TEST FIXTURE%'
 AND NOT EXISTS(SELECT 1 FROM item_meaning m WHERE m.item_id=s.item_id) ON CONFLICT DO NOTHING;
`
  }
}
const lessons = [
  ['BF02-TEST-WA', 'N5', 'TEST · Giới thiệu với は／です', 'A は B です', 'は nêu chủ đề; です kết thúc câu lịch sự.', '{私|わたし}は{学生|がくせい}です。', 'Tôi là học sinh.'],
  ['BF02-TEST-NO', 'N5', 'TEST · Sở hữu với の', 'A の B', 'の nối hai danh từ để chỉ sở hữu hoặc quan hệ.', 'これは{私|わたし}の{本|ほん}です。', 'Đây là sách của tôi.'],
  ['BF02-TEST-KOTO', 'N4', 'TEST · Khả năng với ことができる', 'V辞書形 + ことができる', 'Diễn đạt khả năng thực hiện hành động.', '{日本語|にほんご}を{話|はな}すことができます。', 'Tôi có thể nói tiếng Nhật.'],
]
for (const [code, level, title, structure, explanation, sentence, translation] of lessons) {
  sql += `INSERT INTO study_item(item_type,item_text,level_code,point_code,lesson_no)
 SELECT 'GRAMMAR',${quote(title)},${quote(level)},${quote(code)},coalesce(max(lesson_no),0)+1 FROM study_item WHERE level_code=${quote(level)}
 HAVING NOT EXISTS(SELECT 1 FROM study_item WHERE point_code=${quote(code)});
 INSERT INTO grammar_version(item_id,version_no,status,structure,explanation,source,source_note,created_by,published_at)
 SELECT item_id,1,'PUBLISHED',${quote(structure)},${quote(explanation)},'SELF','BF02 LOCAL TEST FIXTURE — ví dụ tự soạn để test',(SELECT user_id FROM user_account WHERE email='bf02-a-d57e26@example.test'),now()
 FROM study_item s WHERE point_code=${quote(code)} AND NOT EXISTS(SELECT 1 FROM grammar_version g WHERE g.item_id=s.item_id);
 INSERT INTO example_sentence(grammar_version_id,sort_order,sentence_ja,meaning_vi,source)
 SELECT g.grammar_version_id,1,${quote(sentence)},${quote(translation)},'SELF' FROM grammar_version g JOIN study_item s USING(item_id)
 WHERE s.point_code=${quote(code)} AND NOT EXISTS(SELECT 1 FROM example_sentence e WHERE e.grammar_version_id=g.grammar_version_id);
`
  const choices = code.endsWith('WA') ? ['を', 'は', 'に', 'で'] : code.endsWith('NO') ? ['が', 'の', 'を', 'に'] : ['まで', 'こと', 'とき', 'から']
  const prompt = code.endsWith('WA') ? 'わたし（　）学生です。' : code.endsWith('NO') ? 'これは わたし（　）本です。' : '日本語を話す（　）ができます。'
  for (const order of [1, 2]) {
    const contents = order === 1 ? choices : ['です', '学生', 'は', 'わたし']
    const correct = order === 1 ? 2 : 3
    sql += `INSERT INTO question(grammar_version_id,sort_order,question_type,prompt,explanation,created_by)
 SELECT g.grammar_version_id,${order},${quote(order === 1 ? 'SINGLE_CHOICE' : 'STAR_ORDER')},${quote(order === 1 ? prompt : 'わたし ／ ★ ／ 学生 ／ です。★ に入る成分は？')},${quote(order === 1 ? explanation : 'Thứ tự: わたし は 学生 です。Vị trí ★ là は。')},g.created_by
 FROM grammar_version g JOIN study_item s USING(item_id) WHERE s.point_code=${quote(code)}
 AND NOT EXISTS(SELECT 1 FROM question q WHERE q.grammar_version_id=g.grammar_version_id AND q.sort_order=${order});
 INSERT INTO question_option(question_id,option_no,content,is_correct)
 SELECT q.question_id,v.n,v.content,v.n=${correct} FROM question q JOIN grammar_version g USING(grammar_version_id) JOIN study_item s ON s.item_id=g.item_id
 CROSS JOIN (VALUES ${contents.map((content, index) => '(' + (index + 1) + ',' + quote(content) + ')').join(',')}) v(n,content)
 WHERE s.point_code=${quote(code)} AND q.sort_order=${order} ON CONFLICT DO NOTHING;
`
  }
}
// Only add test progress; never overwrite attempts or existing mastery.
sql += `WITH targets AS (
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
`
const output = new URL('./bf02-local-test-data.sql', import.meta.url)
fs.writeFileSync(output, '-- Generated local test data. No schema changes. Safe to rerun without replacing existing progress.\n' + sql)
if (process.argv.includes('--apply')) {
  const result = spawnSync('C:/Program Files/PostgreSQL/16/bin/psql.exe', ['-h', 'localhost', '-p', '5432', '-U', 'jlpt_app', '-d', 'komorebi', '-v', 'ON_ERROR_STOP=1', '-f', fileURLToPath(output)], { encoding: 'utf8', env: process.env })
  process.stdout.write(result.stdout ?? '')
  process.stderr.write(result.stderr ?? '')
  if (result.error) throw result.error
  process.exitCode = result.status ?? 1
} else console.info('Generated ' + fileURLToPath(output) + '; pass --apply to seed the explicitly named local test database.')
