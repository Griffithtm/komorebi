const find = (id) => document.getElementById(id)
const board = find('board'), glyph = find('glyph'), status = find('status')
const key = 'komorebi-writing-human-corpus-v1'
let samples = [], strokes = [], active = null
try {
  const saved = JSON.parse(localStorage.getItem(key) ?? '[]')
  if (!Array.isArray(saved)) throw new Error('Invalid corpus')
  samples = saved
} catch {
  status.textContent = 'Không thể đọc bộ mẫu cũ. Xuất dữ liệu hoặc kiểm tra bộ nhớ trước khi giữ mẫu mới.'
  find('save').disabled = true
}
for (const letter of 'あいうえおかきくけこ日月火水木金土人山川') {
  glyph.add(new Option(letter, letter))
}
function redraw() {
  board.replaceChildren()
  for (const stroke of [...strokes, ...(active ? [active] : [])]) {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'polyline')
    path.setAttribute('points', stroke.points.map(([x, y]) => `${x * 400},${y * 400}`).join(' '))
    path.setAttribute('fill', 'none')
    path.setAttribute('stroke', 'currentColor')
    path.setAttribute('stroke-width', '3')
    board.append(path)
  }
}
function clear() {
  if (active && board.hasPointerCapture(active.pointer_id)) board.releasePointerCapture(active.pointer_id)
  active = null
  strokes = []
  find('target').textContent = glyph.value
  redraw()
}
function point(event) {
  const rect = board.getBoundingClientRect()
  const x = (event.clientX - rect.left - board.clientLeft) / board.clientWidth
  const y = (event.clientY - rect.top - board.clientTop) / board.clientHeight
  return [Math.max(0, Math.min(1, x)), Math.max(0, Math.min(1, y))]
}
board.addEventListener('pointerdown', (event) => {
  if (event.pointerType !== 'mouse' || active || !event.isPrimary || event.button !== 0) return
  board.setPointerCapture(event.pointerId)
  active = { pointer_id: event.pointerId, pointer_type: event.pointerType, points: [point(event)] }
  redraw()
})
board.addEventListener('pointermove', (event) => {
  if (active?.pointer_id !== event.pointerId) return
  active.points.push(point(event))
  redraw()
})
board.addEventListener('pointerup', (event) => {
  if (active?.pointer_id !== event.pointerId) return
  active.points.push(point(event))
  if (active.points.some((p) => p[0] !== active.points[0][0] || p[1] !== active.points[0][1])) {
    strokes.push({ pointer_type: active.pointer_type, points: active.points })
  }
  active = null
  board.releasePointerCapture(event.pointerId)
  redraw()
  status.textContent = `${strokes.length} nét trong mẫu hiện tại; ${samples.length} mẫu đã giữ.`
})
for (const name of ['pointercancel', 'lostpointercapture']) board.addEventListener(name, (event) => {
  if (active?.pointer_id !== event.pointerId) return
  active = null
  redraw()
  status.textContent = 'Đã bỏ nét bị hủy. Hãy viết lại nét đó.'
})
for (const id of ['glyph', 'split', 'scenario']) find(id).addEventListener('change', clear)
find('clear').addEventListener('click', clear)
find('save').addEventListener('click', () => {
  if (active || !strokes.length) {
    status.textContent = 'Hoàn thành ít nhất một nét trước khi giữ mẫu.'
    return
  }
  const sample = { sample_id: crypto.randomUUID(), glyph: glyph.value, split: find('split').value,
    requested_scenario: find('scenario').value, captured_at: new Date().toISOString(),
    reviewer_label: null, reviewer: null, strokes }
  const next = [...samples, sample]
  try {
    localStorage.setItem(key, JSON.stringify(next))
    samples = next
    clear()
    status.textContent = `Đã giữ ${samples.length} mẫu. Nhớ xuất JSON.`
  } catch {
    status.textContent = 'Không lưu được vào trình duyệt. Mẫu hiện tại được giữ trong ô; hãy xuất các mẫu trước đó và thử lại.'
  }
})
find('export').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify({ format: 'bf02-human-corpus-v1', samples }, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'bf02-human-corpus.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
})
clear()
