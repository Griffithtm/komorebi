import { useEffect, useRef, useState } from 'react'
import { AsyncState, Badge, Button, ButtonLink, Select } from '../../../shared/ui/index.js'
import { listPublicKana } from '../api/kanaApi.js'
import { readWritingReference, saveWritingAttempt } from '../api/writingApi.js'
import { gradeAttempt, graderVersion } from '../model/writingGrader.js'
import { isWritingMouse, writingInput, writingPoint, appendWritingPoint, finishWritingPoints } from '../model/mouseWriting.js'
import { useItemMastery } from '../model/useItemMastery.js'
import { GrammarMastery } from '../components/GrammarMastery.jsx'
import { writingFeedback } from '../model/writingFeedback.js'
import { writingDraftKey, readWritingDraft, writeWritingDraft } from '../model/writingDraft.js'
import styles from '../Practice.module.css'

export function MouseWritingPage({ role, href, settings }) {
  const [initialId] = useState(() => new URLSearchParams(globalThis.location.search).get('item_id'))
  const [itemId, setItemId] = useState(initialId ?? '')
  const [catalog, setCatalog] = useState(null)
  const [catalogError, setCatalogError] = useState(null)
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    if (!itemId) return
    const url = new URL(globalThis.location.href)
    url.searchParams.set('item_id', itemId)
    globalThis.history.replaceState(null, '', url)
  }, [itemId])
  useEffect(() => {
    const controller = new AbortController()
    Promise.all(['HIRAGANA', 'KATAKANA'].flatMap((script) => ['BASIC', 'VOICED'].map((group) =>
      listPublicKana({ script, group, signal: controller.signal })))).then((groups) => {
      if (controller.signal.aborted) return
      const items = groups.flat()
      setCatalog(items); setCatalogError(null)
      if (!initialId) setItemId((value) => value || items[0]?.id || '')
    }, (error) => { if (!controller.signal.aborted) setCatalogError(error) })
    return () => controller.abort()
  }, [initialId, revision])
  return <div className={styles.flow}>
    <header className={styles.heading}><h1>Luyện viết bằng chuột</h1><p>Viết từng nét bằng nút chuột trái. Tô theo mẫu hoặc tự nhớ viết.</p></header>
    {catalog ? <Select label="Chữ Kana" value={itemId} onChange={(e) => setItemId(e.target.value)}>
      {initialId && !catalog.some((item) => item.id === initialId) && <option value={initialId}>Chữ từ từ điển</option>}
      {catalog.map((item) => <option key={item.id} value={item.id}>{item.glyph} · {item.romaji}</option>)}
    </Select> : <AsyncState state={catalogError ? 'error' : 'loading'} title={catalogError ? 'Không tải được bảng chữ' : 'Đang tải bảng chữ…'}
      description={catalogError?.message} action={catalogError && <Button onClick={() => setRevision((v) => v + 1)}>Thử lại bảng chữ</Button>} />}
    {!catalog?.length && catalog && <AsyncState state="empty" title="Chưa có Kana để luyện viết" />}
    <div className={styles.row}>
      <ButtonLink variant="secondary" href={href('dictionary', 'search')}>Chọn Kanji từ từ điển</ButtonLink>
      <ButtonLink variant="secondary" href={href('practice', 'kana')}>Về bảng Kana</ButtonLink>
    </div>
    {itemId && <WritingReference key={role + ':' + (settings.user_id ?? '') + ':' + itemId} itemId={itemId} role={role} href={href} settings={settings} />}
  </div>
}

function WritingReference({ itemId, ...props }) {
  const [result, setResult] = useState(null)
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    setResult(null)
    readWritingReference(itemId, controller.signal).then(
      (data) => { if (!controller.signal.aborted) setResult({ data }) },
      (error) => { if (!controller.signal.aborted) setResult({ error }) },
    )
    return () => controller.abort()
  }, [itemId, revision])
  if (!result?.data) return <AsyncState state={!result ? 'loading' : result.error.status === 404 ? 'empty' : 'error'}
    title={!result ? 'Đang tải mẫu nét chuẩn…' : 'Không thể mở chữ cần viết'} description={result?.error?.message}
    action={result && <Button onClick={() => setRevision((v) => v + 1)}>Tải lại mẫu</Button>} />
  if (result.data.grader_version !== graderVersion) return <AsyncState state="error" title="Phiên bản bộ chấm đã thay đổi"
    description="Hãy tải lại trang để dùng phiên bản hiện tại." />
  return <MouseWriter key={revision} reference={result.data} onReload={() => setRevision((v) => v + 1)} {...props} />
}

function MouseWriter({ reference, role, href, settings, onReload }) {
  const authenticated = ['learner', 'teacher'].includes(role)
  const storageKey = writingDraftKey(settings.user_id, reference.item_id, !authenticated)
  const [restored] = useState(() => readWritingDraft(storageKey, reference))
  const [activity, setActivity] = useState(restored?.activity ?? 'TRACE')
  const [events, setEvents] = useState(restored?.events ?? [])
  const [draft, setDraft] = useState([])
  const active = useRef(null)
  const request = useRef(restored?.submission ?? null)
  const mounted = useRef(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(null)
  const [error, setError] = useState(null)
  const [message, setMessage] = useState(restored?.outdated ? 'Mẫu nét đã thay đổi. Bản viết cũ không được khôi phục; hãy bắt đầu lại.' :
    restored?.events?.length ? 'Đã khôi phục bản viết trong tab này. Nét đang kéo dở trước khi tải lại chưa được tính.' : 'Bắt đầu từ nét đầu tiên.')
  const [grid, setGrid] = useState(restored?.grid ?? settings.writing_grid)
  const [storageFailed, setStorageFailed] = useState(false)
  const mastery = useItemMastery(reference.item_id, authenticated)
  useEffect(() => { mounted.current = true; return () => { mounted.current = false } }, [])
  const strokes = reference.strokes.map((s) => s.points)
  const grade = gradeAttempt(strokes, events, activity)
  const accepted = events.filter((e) => e.type === 'STROKE').length - grade.stroke_error_count
  const locked = saving || Boolean(request.current) || grade.complete || events.length >= 256 || events.filter((e) => e.type === 'STROKE').length >= 128
  const showGuide = activity === 'TRACE' || grade.used_hint
  function persist(nextEvents, nextActivity = activity, nextGrid = grid) {
    if (storageKey) setStorageFailed(!writeWritingDraft(storageKey, {
      item_id: reference.item_id, reference_version: reference.reference_version, grader_version: reference.grader_version,
      activity: nextActivity, events: nextEvents, grid: nextGrid, submission: request.current,
    }))
  }
  function clear() {
    active.current = null; request.current = null
    setDraft([]); setEvents([]); setSaved(null); setError(null); setMessage('Đã bắt đầu lượt mới.')
    persist([])
  }
  function start(event) {
    if (!isWritingMouse(event) || locked || active.current) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    active.current = { id: event.pointerId, points: [writingPoint(event, event.currentTarget.getBoundingClientRect())] }
    setDraft(active.current.points)
  }
  function move(event) {
    if (active.current?.id !== event.pointerId) return
    active.current.points = appendWritingPoint(active.current.points, writingPoint(event, event.currentTarget.getBoundingClientRect()))
    setDraft(active.current.points)
  }
  function cancel(event) {
    if (active.current?.id !== event.pointerId) return
    active.current = null; setDraft([]); setMessage('Nét bị hủy chưa được tính. Hãy viết lại nét đó.')
  }
  function finish(event) {
    if (active.current?.id !== event.pointerId) return
    const points = finishWritingPoints(active.current.points, writingPoint(event, event.currentTarget.getBoundingClientRect()))
    active.current = null; setDraft([])
    event.currentTarget.releasePointerCapture(event.pointerId)
    if (points.every((p) => p[0] === points[0][0] && p[1] === points[0][1])) return
    const next = [...events, { type: 'STROKE', points }]
    const outcome = gradeAttempt(strokes, next, activity)
    persist(next)
    setEvents(next)
    setMessage(outcome.stroke_error_count > grade.stroke_error_count ? writingFeedback(strokes, accepted, points) :
      outcome.complete ? 'Đã đủ nét. Có thể kết thúc lượt.' : `Đúng nét ${accepted + 1}. Tiếp tục nét ${accepted + 2}.`)
  }
  async function save() {
    if (saving || saved || !events.some((e) => e.type === 'STROKE') || active.current) return
    if (!authenticated) { setMessage('Khách có thể luyện viết; hãy đăng nhập để lưu kết quả.'); return }
    request.current ??= writingInput(reference, activity, events)
    persist(events)
    setSaving(true); setError(null)
    try {
      const data = await saveWritingAttempt(request.current)
      if (!mounted.current) return
      setSaved(data); mastery.retry()
    } catch (failure) { if (mounted.current) setError(failure) }
    finally { if (mounted.current) setSaving(false) }
  }
  return <section className={styles.panel} aria-label="Lượt viết bằng chuột">
    <p lang="ja" className={styles.glyph}>{reference.glyph}</p>
    <p>Nhấn giữ chuột trái để viết một nét, nhả chuột rồi viết nét tiếp theo. Viết đủ lớn trong toàn bộ ô. Nét sai cần viết lại trước khi tiếp tục.</p>
    <Select label="Chế độ viết" value={activity} disabled={saving || Boolean(request.current)} onChange={(e) => {
      clear(); setActivity(e.target.value); persist([], e.target.value)
    }}>
      <option value="TRACE">Tô</option><option value="RECALL">Nhớ viết</option>
    </Select>
    <Select label="Lưới viết" value={grid} onChange={(e) => { setGrid(e.target.value); persist(events, activity, e.target.value) }}>
      <option value="CROSS">Đường chữ thập</option><option value="PLAIN">Lưới trống</option>
    </Select>
    <div className={styles.board}>
      <svg viewBox="0 0 100 100" role="img" aria-label="Ô viết bằng chuột trái" onPointerDown={start}
        onPointerMove={move} onPointerUp={finish} onPointerCancel={cancel} onLostPointerCapture={cancel}>
        {grid === 'CROSS' && <path d="M0 50H100M50 0V100" className={styles.boardLine} />}
        {showGuide && strokes.map((points, i) => <polyline key={'guide' + i} points={points.map(([x, y]) => `${x * 100},${y * 100}`).join(' ')}
          fill="none" stroke="currentColor" opacity={i === accepted ? .35 : .12} strokeWidth="2" />)}
        {showGuide && !grade.complete && <g aria-hidden="true">
          <circle cx={strokes[accepted][0][0] * 100} cy={strokes[accepted][0][1] * 100} r="1.5" fill="currentColor" />
          <text x={strokes[accepted][0][0] * 100 + 2} y={strokes[accepted][0][1] * 100} fontSize="4" fill="currentColor">{accepted + 1}</text>
        </g>}
        {[...events.filter((e) => e.type === 'STROKE').map((e) => e.points), ...(draft.length ? [draft] : [])].map((points, i) =>
          <polyline key={i} points={points.map(([x, y]) => `${x * 100},${y * 100}`).join(' ')} fill="none"
            stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />)}
      </svg>
    </div>
    <div className={styles.row}><Badge>Đúng {accepted}/{strokes.length} nét</Badge><Badge>Lỗi: {grade.stroke_error_count}</Badge>
      {grade.used_hint && <Badge tone="warning">Đã dùng gợi ý</Badge>}</div>
    <p role="status" aria-live="polite">{message}{grade.used_hint && ' Mẫu gợi ý đã hiện; Nhớ viết không được tính đạt.'}</p>
    {showGuide && !grade.complete && <p>Đang chờ nét {accepted + 1}/{strokes.length}. Chấm và số trên mẫu chỉ điểm bắt đầu nét đang chờ.</p>}
    <p className={styles.muted}>Phản hồi nét được hiển thị ngay. Bấm Kết thúc và lưu lượt để máy chủ chấm và ghi kết quả; chỉ thông báo Đã lưu xác nhận lượt đã được ghi. Có thể luyện nhiều lần, nhưng tối đa 3 lượt có thưởng XP cho mỗi chữ trong ngày.</p>
    <p className={styles.muted}>Muốn thử gợi ý tự động: viết sai cùng một nét 3 lần trong cùng lượt. Bắt đầu lượt mới sẽ xóa nét và đặt lại toàn bộ số lỗi.</p>
    <p className={styles.muted}>Các nét đã nhả chuột được giữ khi F5 trong tab này. Kết quả chính thức vẫn cần máy chủ xác nhận.</p>
    {storageFailed && <p role="alert">Không thể lưu bản viết trong trình duyệt. F5 có thể làm mất các nét và mã lượt đang gửi.</p>}
    {request.current && !saved && !saving && !error && <p role="status">Lượt này đã được gửi trước khi tải lại. Bấm xác nhận để lấy kết quả bằng cùng mã lượt.</p>}
    <div className={styles.row}>
      {activity === 'RECALL' && settings.show_stroke_hint && <Button variant="secondary" disabled={locked || grade.used_hint}
        onClick={() => { const next = [...events, { type: 'HINT' }]; persist(next); setEvents(next); setMessage('Đã bật mẫu gợi ý.') }}>Gợi ý nét</Button>}
      <Button variant="secondary" disabled={saving} onClick={clear}>Bắt đầu lượt mới</Button>
      <Button disabled={saving || Boolean(saved) || !events.some((e) => e.type === 'STROKE') || (activity === 'TRACE' && !grade.complete)} onClick={save}>
        {saving ? 'Đang lưu…' : request.current && !saved ? error ? 'Gửi lại cùng lượt' : 'Xác nhận lại lượt đã gửi' : authenticated ? 'Kết thúc và lưu lượt' : 'Kết thúc lượt luyện'}</Button>
    </div>
    {!authenticated && <p>Khách luyện viết không ghi XP. <a href={href('account', 'login', 'guest')}>Đăng nhập để lưu</a></p>}
    {error && <AsyncState state={[401, 403].includes(error.status) ? 'forbidden' : 'error'} title="Chưa xác nhận lưu lượt viết"
      description={error.message} action={error.status === 401 ? <a href={href('account', 'login', 'guest')}>Đăng nhập lại</a> :
        error.error_code === 'WRITING_REFERENCE_CHANGED' && <Button onClick={onReload}>Tải mẫu mới và bắt đầu lại</Button>} />}
    {saved && <p role="status">Đã lưu: {saved.is_passed === null ? 'Hoàn tất Tô' : saved.is_passed ? 'Đạt' : 'Chưa đạt'} · {saved.stroke_error_count} lỗi · {saved.used_hint ? 'Có gợi ý' : 'Không gợi ý'} · +{saved.xp_awarded} XP.</p>}
    {authenticated && <GrammarMastery mastery={mastery} href={href} label="Mức thuộc của chữ" errorTitle="Không tải được mức thuộc của chữ" />}
  </section>
}
