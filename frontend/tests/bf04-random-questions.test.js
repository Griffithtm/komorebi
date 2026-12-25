import assert from 'node:assert/strict'
import test from 'node:test'
import { chooseRandomQuestions } from '../src/features/exams/model/randomQuestions.js'

const item = (value, ...topics) => ({ value, topics })

test('chọn đúng số câu chưa chọn trong chủ đề, không đổi dữ liệu gốc', () => {
  const items = Array.from({ length: 8 }, (_, i) => item('Q:' + i, i === 7 ? 'B' : 'A'))
  const selected = new Set(['Q:0'])
  const result = chooseRandomQuestions(items, selected, 'A', 5, () => 0)
  assert.equal(result.length, 5)
  assert.equal(new Set(result).size, 5)
  assert.ok(result.every((value) => value !== 'Q:0' && value !== 'Q:7'))
  assert.equal(items[0].value, 'Q:0')
  assert.deepEqual([...selected], ['Q:0'])
  assert.notDeepEqual(result, chooseRandomQuestions(items, selected, 'A', 5, () => 0.99))
})

test('giữ nguyên nhóm và tìm đúng tổng, bỏ nhóm khác chủ đề', () => {
  const items = [
    item('G:1', 'A', 'A', 'A'), item('G:2', 'A', 'A'), item('G:3', 'A', 'A'),
    item('G:4', 'A', 'B'), item('Q:1', 'B'),
  ]
  const result = chooseRandomQuestions(items, new Set(), 'A', 4, () => 0.99)
  assert.deepEqual(new Set(result), new Set(['G:2', 'G:3']))
  assert.equal(chooseRandomQuestions(items, new Set(), 'A', 1), null)
})

test('từ chối thiếu chủ đề, số lượng sai hoặc không đủ câu', () => {
  const items = [item('Q:1', 'A')]
  for (const count of [0, -1, 1.5, NaN, Infinity, 2]) {
    assert.equal(chooseRandomQuestions(items, new Set(), 'A', count), null)
  }
  assert.equal(chooseRandomQuestions(items, new Set(), '', 1), null)
  assert.equal(chooseRandomQuestions(items, new Set(['Q:1']), 'A', 1), null)
})
