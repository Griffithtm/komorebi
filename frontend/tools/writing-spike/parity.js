import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { gradeAttempt } from './grader.js'

const resources = JSON.parse(readFileSync(new URL('../../../backend/src/Komorebi.Infrastructure/Practice/writing-references.json', import.meta.url)))
const cases = []
for (const glyph of 'あいうえおかきくけこ日月火水木金土人山川') {
  const key = 'kanjivg/' + glyph.codePointAt(0).toString(16).padStart(5, '0') + '.svg'
  const reference = resources[key]
  const strokes = reference.map((points) => ({ type: 'STROKE', points }))
  const wrong = { type: 'STROKE', points: [[0, 0], [.001, .001]] }
  for (const [name, events, activity] of [
    ['recall', strokes, 'RECALL'], ['trace', strokes, 'TRACE'],
    ['two-errors', [wrong, wrong, ...strokes], 'RECALL'],
    ['three-errors', [wrong, wrong, wrong, ...strokes], 'RECALL'],
    ['hint', [{ type: 'HINT' }, ...strokes], 'RECALL'], ['incomplete', strokes.slice(0, -1), 'RECALL'],
    ...strokes.map((stroke, i) => ['reverse-' + i, strokes.map((s, j) => j === i ? { ...s, points: stroke.points.toReversed() } : s), 'RECALL']),
    ...strokes.map((_, i) => ['missing-' + i, strokes.filter((_, j) => i !== j), 'RECALL']),
    ...strokes.flatMap((_, i) => strokes.slice(i + 1).map((__, offset) => {
      const swapped = strokes.slice(), j = i + offset + 1
      ;[swapped[i], swapped[j]] = [swapped[j], swapped[i]]
      return ['swapped-' + i + '-' + j, swapped, 'RECALL']
    })),
  ]) {
    const expected = gradeAttempt(reference, events, activity)
    assert.equal(expected.is_passed, name === 'trace' ? null : ['recall', 'two-errors'].includes(name))
    cases.push({ key, name, activity, events, expected })
  }
}
writeFileSync(new URL('../../tests/fixtures/writing-parity.json', import.meta.url), JSON.stringify(cases))
