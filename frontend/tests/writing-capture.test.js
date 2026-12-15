import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

function setup() {
  const elements = new Map()
  function element() {
    const listeners = {}, capture = new Set()
    return { value: '', textContent: '', disabled: false, clientLeft: 2, clientTop: 2,
      clientWidth: 400, clientHeight: 400, children: [],
      addEventListener: (name, handler) => { listeners[name] = handler },
      fire: (name, event = {}) => listeners[name]?.(event),
      add(option) { if (!this.value) this.value = option.value },
      setPointerCapture: (id) => capture.add(id), hasPointerCapture: (id) => capture.has(id),
      releasePointerCapture: (id) => capture.delete(id),
      getBoundingClientRect: () => ({ left: 10, top: 20 }),
      replaceChildren() { this.children = [] }, append(child) { this.children.push(child) },
      setAttribute() {}, click() {},
    }
  }
  const get = (id) => {
    if (!elements.has(id)) elements.set(id, element())
    return elements.get(id)
  }
  get('split').value = 'holdout'
  get('scenario').value = 'natural'
  let saved = '[]', failSave = false
  vm.runInNewContext(readFileSync(new URL('../tools/writing-spike/capture.js', import.meta.url), 'utf8'), {
    document: { getElementById: get, createElementNS: element, createElement: element },
    Option: function(text, value) { this.value = value },
    localStorage: { getItem: () => saved, setItem: (_, value) => {
      if (failSave) throw new Error('Full')
      saved = value
    } },
    crypto: { randomUUID: () => 'test-sample' },
  })
  const pointer = (overrides = {}) => ({ pointerId: 1, pointerType: 'mouse', isPrimary: true,
    button: 0, clientX: 112, clientY: 122, ...overrides })
  const stroke = () => {
    get('board').fire('pointerdown', pointer())
    get('board').fire('pointerup', pointer({ clientX: 312 }))
  }
  return { get, pointer, stroke, samples: () => JSON.parse(saved), fail: () => { failSave = true } }
}

test('human capture preserves device, normalized raw coordinates and independent review labels', () => {
  const { get, stroke, samples } = setup()
  stroke()
  get('save').fire('click')
  assert.equal(samples().length, 1)
  const sample = samples()[0]
  assert.equal(sample.split, 'holdout')
  assert.equal(sample.reviewer_label, null)
  assert.equal(sample.reviewer, null)
  assert.equal(sample.strokes[0].pointer_type, 'mouse')
  assert.deepEqual(sample.strokes[0].points, [[0.25, 0.25], [0.75, 0.25]])
})
test('cancel, lost capture, taps and secondary pointers cannot create human strokes', () => {
  for (const name of ['pointercancel', 'lostpointercapture', 'tap', 'secondary']) {
    const { get, pointer, samples } = setup()
    get('board').fire('pointerdown', pointer(name === 'secondary' ? { isPrimary: false } : {}))
    if (name !== 'tap' && name !== 'secondary') get('board').fire(name, pointer())
    get('board').fire('pointerup', pointer())
    get('save').fire('click')
    assert.equal(samples().length, 0, name)
  }
})
test('storage failure retains drawing; changing target resets the whole sample', () => {
  const { get, stroke, samples, fail } = setup()
  stroke()
  fail()
  get('save').fire('click')
  assert.equal(samples().length, 0)
  assert.equal(get('board').children.length, 1)
  get('glyph').value = '日'
  get('glyph').fire('change')
  assert.equal(get('board').children.length, 0)
  assert.equal(get('target').textContent, '日')
})

test('mouse scope rejects touch, pen, right button and non-primary input', () => {
  for (const overrides of [{ pointerType: 'touch' }, { pointerType: 'pen' }, { button: 2 }, { isPrimary: false }]) {
    const { get, pointer, samples } = setup()
    get('board').fire('pointerdown', pointer(overrides))
    get('board').fire('pointerup', pointer({ ...overrides, clientX: 312 }))
    get('save').fire('click')
    assert.equal(samples().length, 0)
  }
})
