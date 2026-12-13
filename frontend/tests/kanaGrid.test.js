import test from 'node:test'
import assert from 'node:assert/strict'
import { groupKanaRows } from '../src/features/practice/model/kanaGrid.js'

test('bảng Kana giữ đúng cột thưa theo vị trí trả về', () => {
  const first = { rowNo: 8, colNo: 1, glyph: 'や' }
  const third = { rowNo: 8, colNo: 3, glyph: 'ゆ' }
  const last = { rowNo: 8, colNo: 5, glyph: 'よ' }
  assert.deepEqual(groupKanaRows([first, third, last]), [
    { number: 8, cells: [first, null, third, null, last] },
  ])
  assert.deepEqual(groupKanaRows([]), [])
})
