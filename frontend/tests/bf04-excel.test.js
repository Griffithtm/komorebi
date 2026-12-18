import test from 'node:test'
import assert from 'node:assert/strict'
import { bankFromWorkbook, grammarFromWorkbook, readWorkbook, templateWorkbook } from '../src/features/exams/model/authoringExcel.js'

test('templates contain workbook and expected sheets', async () => {
  for (const [kind, sheet] of [['grammar', 'Exercises'], ['bank', 'Questions']]) {
    const bytes = new Uint8Array(await templateWorkbook(kind).arrayBuffer())
    const text = new TextDecoder().decode(bytes)
    assert.equal(new DataView(bytes.buffer).getUint32(0, true), 0x04034b50)
    assert.ok(text.includes('xl/workbook.xml'))
    assert.ok(text.includes('name="' + sheet + '"'))
  }
})

test('grammar import validates options and preserves correct answer', () => {
  const grammar = { point_code: 'N5-1', title: 'は', level: 'N5', lesson_no: '1', structure: 'A は B', explanation: 'Chủ đề', source: 'SELF' }
  const exercise = { type: 'SINGLE_CHOICE', prompt: 'A', option_1: 'a', option_2: 'b', option_3: 'c', option_4: 'd', correct_option: '2' }
  const sheets = { Grammar: [grammar], Examples: [], Exercises: [exercise] }
  assert.equal(grammarFromWorkbook(sheets).exercises[0].options[1].is_correct, true)
  assert.throws(() => grammarFromWorkbook({ ...sheets, Exercises: [{ ...exercise, correct_option: '5' }] }))
})

test('bank import rejects listening without audio or group', () => {
  const question = { level: 'N5', section: 'LISTENING', type: 'SINGLE_CHOICE', prompt: 'A', source: 'SELF' }
  assert.throws(() => bankFromWorkbook({ Questions: [question] }))
  const group = { level: 'N5', section: 'LISTENING', source: 'SELF', audio_key: 'a.mp3' }
  assert.equal(bankFromWorkbook({ Groups: [group] })[0].kind, 'group')
})

test('rejects non-xlsx and malformed files', async () => {
  await assert.rejects(readWorkbook(new File(['x'], 'a.csv')))
  await assert.rejects(readWorkbook(new File(['x'], 'a.xlsx')))
})
