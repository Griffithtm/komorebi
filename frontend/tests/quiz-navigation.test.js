import assert from 'node:assert/strict'
import test from 'node:test'
import { resolveQuizSettings, vocabularyModes } from '../src/features/practice/model/quizSettings.js'
import { practiceHref } from '../src/features/practice/model/paths.js'
import { startQuiz } from '../src/features/practice/api/kanaQuizApi.js'
import { parsePortalRoute } from '../src/app/portalRoutes.js'

test('T01: legacy kanji giữ Vocabulary Quiz và cấp N4', () => {
  assert.deepEqual(resolveQuizSettings('?mode=kanji-meaning&level=N4'),
    { kind: 'vocabulary', mode: 'KANJI_MEANING', level: 'N4' })
})

test('T02: item được encode không trở thành targeted quiz', () => {
  assert.deepEqual(resolveQuizSettings('?mode=kanji-meaning&item=%E5%AD%A6&level=N4'),
    { kind: 'vocabulary', mode: 'KANJI_MEANING', level: 'N4' })
})

test('T03: legacy word chọn WORD_MEANING', () => {
  assert.deepEqual(resolveQuizSettings('?mode=word-meaning&level=N5'),
    { kind: 'vocabulary', mode: 'WORD_MEANING', level: 'N5' })
})

test('T04: canonical Vocabulary Quiz giữ đủ năm mode của contract', () => {
  const modes = ['KANJI_MEANING', 'WORD_READING', 'WORD_MEANING', 'MEANING_WORD', 'LISTEN_WORD']
  assert.deepEqual(vocabularyModes.map(([id]) => id), modes)
  for (const mode of modes) {
    assert.deepEqual(resolveQuizSettings(`?type=vocabulary&mode=${mode}&level=N4`),
      { kind: 'vocabulary', mode, level: 'N4' })
  }
})

test('T05: Vocabulary Quiz thiếu hoặc rỗng mode dùng default', () => {
  for (const search of ['?type=vocabulary', '?type=vocabulary&mode=']) {
    assert.deepEqual(resolveQuizSettings(search),
      { kind: 'vocabulary', mode: 'KANJI_MEANING', level: 'N5' })
  }
})

test('T06: canonical type cũng nhận hai legacy alias', () => {
  assert.deepEqual(resolveQuizSettings('?type=vocabulary&mode=word-meaning&level=N4'),
    { kind: 'vocabulary', mode: 'WORD_MEANING', level: 'N4' })
  assert.deepEqual(resolveQuizSettings('?type=vocabulary&mode=kanji-meaning&level=N4'),
    { kind: 'vocabulary', mode: 'KANJI_MEANING', level: 'N4' })
})

test('T07: không query và explicit Kana giữ READ', () => {
  for (const search of ['', '?type=kana', '?mode=READ']) {
    assert.deepEqual(resolveQuizSettings(search), { kind: 'kana', mode: 'READ', level: 'N5' })
  }
})

test('T08: Kana nhận LISTEN có hoặc không explicit type', () => {
  for (const search of ['?type=kana&mode=LISTEN', '?mode=LISTEN']) {
    assert.deepEqual(resolveQuizSettings(search), { kind: 'kana', mode: 'LISTEN', level: 'N5' })
  }
})

test('T09: explicit Kana thắng cả legacy và uppercase vocabulary mode', () => {
  for (const mode of ['kanji-meaning', 'word-meaning', 'WORD_MEANING']) {
    assert.deepEqual(resolveQuizSettings(`?type=kana&mode=${mode}`),
      { kind: 'kana', mode: 'READ', level: 'N5' })
  }
})

test('T10: explicit Vocabulary không nhận mode Kana', () => {
  for (const mode of ['READ', 'LISTEN']) {
    assert.deepEqual(resolveQuizSettings(`?type=vocabulary&mode=${mode}`),
      { kind: 'vocabulary', mode: 'KANJI_MEANING', level: 'N5' })
  }
})

test('T11: uppercase vocabulary mode không tự suy kind khi thiếu type', () => {
  assert.deepEqual(resolveQuizSettings('?mode=WORD_MEANING'),
    { kind: 'kana', mode: 'READ', level: 'N5' })
})

test('T12: type thiếu, rỗng hoặc invalid cho phép legacy alias suy kind', () => {
  for (const prefix of ['', 'type=&', 'type=invalid&']) {
    assert.deepEqual(resolveQuizSettings(`?${prefix}mode=word-meaning`),
      { kind: 'vocabulary', mode: 'WORD_MEANING', level: 'N5' })
  }
})

test('T13: invalid và sai case fallback bằng whitelist', () => {
  for (const search of ['?mode=unknown', '?type=VOCABULARY&mode=WORD_MEANING', '?Type=vocabulary&Mode=WORD_MEANING']) {
    assert.deepEqual(resolveQuizSettings(search), { kind: 'kana', mode: 'READ', level: 'N5' })
  }
  for (const level of ['n4', 'N3', '', 'N4+']) {
    assert.deepEqual(resolveQuizSettings(`?type=vocabulary&mode=word_meaning&level=${level}`),
      { kind: 'vocabulary', mode: 'KANJI_MEANING', level: 'N5' })
  }
  for (const mode of ['__proto__', 'constructor', 'toString']) {
    assert.equal(resolveQuizSettings(`?mode=${mode}`).kind, 'kana')
  }
})

test('T14: duplicate type lấy giá trị đầu tiên', () => {
  assert.equal(resolveQuizSettings('?type=vocabulary&type=kana&mode=WORD_MEANING').kind, 'vocabulary')
  assert.deepEqual(resolveQuizSettings('?type=kana&type=vocabulary&mode=WORD_MEANING'),
    { kind: 'kana', mode: 'READ', level: 'N5' })
})

test('T15: duplicate mode lấy giá trị đầu tiên', () => {
  assert.equal(resolveQuizSettings('?mode=word-meaning&mode=kanji-meaning').mode, 'WORD_MEANING')
  assert.equal(resolveQuizSettings('?mode=kanji-meaning&mode=word-meaning').mode, 'KANJI_MEANING')
  assert.equal(resolveQuizSettings('?mode=&mode=word-meaning').kind, 'kana')
})

test('T16: duplicate level không bỏ qua giá trị rỗng đầu tiên', () => {
  assert.equal(resolveQuizSettings('?level=N4&level=N5').level, 'N4')
  assert.equal(resolveQuizSettings('?level=&level=N4').level, 'N5')
})

test('T17: không trim hoặc chọn giá trị hợp lệ tiếp theo', () => {
  for (const search of ['?type=&type=vocabulary&mode=WORD_MEANING', '?mode=+word-meaning', '?mode=word-meaning+']) {
    assert.deepEqual(resolveQuizSettings(search), { kind: 'kana', mode: 'READ', level: 'N5' })
  }
})

test('T18: URLSearchParams decode percent encoding và fallback an toàn', () => {
  assert.equal(resolveQuizSettings('?mode=word%2Dmeaning').mode, 'WORD_MEANING')
  for (const mode of ['%E0%A4%A', '%', 'Word-Meaning', 'word%20meaning']) {
    assert.deepEqual(resolveQuizSettings(`?mode=${mode}`), { kind: 'kana', mode: 'READ', level: 'N5' })
  }
})

test('T19: existing adapter gửi settings hiện tại, không ép preset vào request', async (t) => {
  const preset = resolveQuizSettings('?mode=word-meaning&level=N5')
  const selected = { level: 'N4', mode: 'WORD_READING', count: 10 }
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/api/v1/study/vocabulary-quiz')
    assert.equal(options.method, 'POST')
    assert.equal(options.headers.get('X-Komorebi-Request'), '1')
    assert.deepEqual(JSON.parse(options.body), selected)
    return Response.json({ questions: [] })
  })
  await startQuiz(preset.kind, selected)
  assert.equal(preset.mode, 'WORD_MEANING')
})

test('T20: unknown query không lọt settings; request Kana giữ đúng contract', async (t) => {
  const query = '?type=kana&mode=LISTEN&level=N4&item=学&word=x&kind=word&return=bad&script=bad&count=999&unknown=x'
  assert.deepEqual(resolveQuizSettings(query), { kind: 'kana', mode: 'LISTEN', level: 'N4' })
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/api/v1/study/kana-quiz')
    assert.deepEqual(JSON.parse(options.body), { script: 'KATAKANA', mode: 'READ', count: 20 })
    return Response.json({ questions: [] })
  })
  await startQuiz('kana', { script: 'KATAKANA', mode: 'READ', count: 20 })
})

test('T21: role routing hiện hữu không được cấp quyền bởi quiz settings', () => {
  assert.equal(parsePortalRoute('/guest/practice/quiz').permitted, false)
  assert.equal(parsePortalRoute('/learner/practice/quiz').permitted, true)
  assert.equal(parsePortalRoute('/teacher/practice/quiz').permitted, true)
})

test('R01: review links preserve Kana choice and vocabulary type/level', () => {
  const href = (flow, screen) => '/learner/' + flow + '/' + screen
  assert.equal(practiceHref(href, 'quiz', { type: 'kana', mode: 'READ' }),
    '/learner/practice/quiz?type=kana&mode=READ')
  assert.equal(practiceHref(href, 'quiz', { type: 'vocabulary', mode: 'KANJI_MEANING', level: 'N4' }),
    '/learner/practice/quiz?type=vocabulary&mode=KANJI_MEANING&level=N4')
  assert.equal(practiceHref(href, 'quiz', { type: 'vocabulary', mode: 'WORD_MEANING', level: 'N4' }),
    '/learner/practice/quiz?type=vocabulary&mode=WORD_MEANING&level=N4')
  assert.equal(practiceHref(href, 'grammar', { item: '42', level: 'N4', status: 'DUE' }),
    '/learner/practice/grammar?item=42&level=N4&status=DUE')
})
