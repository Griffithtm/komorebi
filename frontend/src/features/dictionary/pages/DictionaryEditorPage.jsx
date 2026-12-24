import { useState } from 'react'
import { AsyncState, Badge, Button, Dialog, Select, Table, TextField } from '../../../shared/ui/index.js'
import { createDictionaryItem, verifyDictionaryItems, dictionaryChangesPath, dictionaryDetailPath, dictionaryItemsPath, dictionaryTopicsPath, updateDictionaryItem, revertDictionaryChange } from '../api/catalogApi.js'
import { editorItemFromSearch, editorSelectionUrl } from '../model/dashboard.js'
import { itemChangeLabels as fieldLabels, itemChanges, onlyChanged, canRevertChange } from '../model/itemChanges.js'
import { useCatalogRequest } from '../model/useCatalogRequest.js'
import { ErrorState } from './PublicDictionaryPage.jsx'
import styles from './Dictionary.module.css'

const verifiedText = { true: 'đã kiểm', false: 'chưa kiểm' }
const formatTime = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' })

// Content Manager tìm một kanji hoặc từ, sửa và lưu ngay, xem lịch sử sửa (R-11 đến R-13).
export function DictionaryEditorPage() {
  const [filters, setFilters] = useState(() => Object.fromEntries(
    [...new URLSearchParams(globalThis.location?.search)].filter(([name]) => ['q', 'kind', 'level', 'topic_id', 'verified', 'example_source'].includes(name))))
  const [creating, setCreating] = useState(false)
  const [checked, setChecked] = useState([])
  const [verifying, setVerifying] = useState(false)
  const [editing, setEditing] = useState(false)
  const [revision, setRevision] = useState(0)
  const [selected, setSelected] = useState(() => editorItemFromSearch(globalThis.location?.search))
  const results = useCatalogRequest(dictionaryItemsPath({ ...filters, limit: 20 }))

  function search(event) {
    event.preventDefault()
    if (verifying) return
    const values = Object.fromEntries(new FormData(event.currentTarget))
    const next = { ...filters, ...values, q: values.q.trim() }
    const url = editorSelectionUrl(globalThis.location.href, null)
    for (const [name, value] of Object.entries(next)) {
      if (value) url.searchParams.set(name, value)
      else url.searchParams.delete(name)
    }
    globalThis.history.replaceState(null, '', url)
    setFilters(next)
    setChecked([])
    setSelected(null)
    setEditing(false)
  }

  // BR-20: mục đang chọn và URL phải khớp nhau để tải lại không mở nhầm mục.
  function selectItem(id) {
    const url = editorSelectionUrl(globalThis.location.href, id)
    globalThis.history.replaceState(null, '', url)
    if (selected !== id) setEditing(false)
    setSelected(id)
  }

  return (
    <div className={styles.columns}>
      <section className={styles.panel}>
        <h2>Chọn mục cần sửa</h2>
        <form className={styles.inlineForm} onSubmit={search}>
          <TextField name="q" label="Từ khóa" type="search" maxLength={100} defaultValue={filters.q ?? ''} hint="Nhật, kana, romaji, tiếng Việt hoặc âm Hán-Việt" />
          <Select name="verified" label="Nghĩa tiếng Việt" defaultValue={filters.verified ?? ''}>
            <option value="">Tất cả</option><option value="false">Chưa kiểm</option><option value="true">Đã kiểm</option>
          </Select>
          <Select name="example_source" label="Nguồn câu ví dụ" defaultValue={filters.example_source ?? ''}>
            <option value="">Tất cả</option><option value="AI_ASSISTED">AI hỗ trợ</option><option value="SELF">Tự soạn</option><option value="TATOEBA">Tatoeba</option>
          </Select>
          <Button type="submit" variant="secondary" disabled={verifying}>Tìm</Button>
        </form>
        <Button variant="secondary" disabled={verifying} onClick={() => setCreating(!creating)}>{creating ? 'Đóng biểu mẫu tạo' : 'Thêm mục'}</Button>
        {creating && <CreateItemForm disabled={verifying} onCreated={(id) => { setSelected(id); setEditing(false); setCreating(false); results.retry?.() }} />}
        <BulkVerifyBar ids={checked} disabled={editing || verifying || results.state !== 'ready'} onBusy={setVerifying} onVerified={() => {
          setChecked([]); setRevision((value) => value + 1); results.retry?.()
        }} />
        {editing && <p className={styles.hint}>Lưu thay đổi ở mục đang biên tập trước khi xác nhận nhiều mục.</p>}
        {results.state === 'loading' && !results.data && <AsyncState state="loading" />}
        {results.state === 'error' && <ErrorState request={results} />}
        {results.state === 'ready' && !results.data.items.length && <AsyncState state="empty" title="Không tìm thấy mục từ" />}
        {results.data?.has_more && <p className={styles.hint}>Chỉ hiện 20 mục đầu. Gõ cụ thể hơn để tìm mục khác.</p>}
        <ul className={styles.list}>
          {results.data?.items.map((item) => (
            <li key={item.id} className={styles.listItem}>
              <label><input type="checkbox" checked={checked.includes(item.id)} disabled={verifying || results.state !== 'ready'}
                onChange={(event) => setChecked((ids) => event.target.checked ? [...ids, item.id] : ids.filter((id) => id !== item.id))} /> Chọn <span lang="ja">{item.text}</span></label>
              <button className={styles.linkButton} type="button" disabled={verifying} aria-current={selected === item.id} onClick={() => selectItem(item.id)}>
                <span lang="ja">{item.text}</span> · {item.meaning_vi ?? 'chưa có nghĩa'}
              </button>
              <span className={styles.hint}>{item.kind === 'KANJI' ? 'Kanji' : 'Từ'} · {item.level}{!item.meaning_vi_verified && ' · chưa kiểm'}</span>
            </li>
          ))}
        </ul>
      </section>
      {selected && <ItemEditor key={selected + ":" + revision} id={selected} onSaved={results.retry} onDirty={setEditing} dirty={editing} onBusy={setVerifying} />}
    </div>
  )
}

// BR-20: xác nhận nghĩa các mục đã chọn, báo đúng số mục vừa đổi và giữ lựa chọn khi lỗi.
function BulkVerifyBar({ ids, disabled, onBusy, onVerified }) {
  const [state, setState] = useState({})

  // BR-20: khóa thao tác trong khi lưu để không gửi lặp cùng nhóm.
  async function verify() {
    if (disabled || !ids.length) return
    onBusy(true)
    setState({})
    try {
      const result = await verifyDictionaryItems(ids)
      setState({ notice: 'Đã xác nhận nghĩa ' + result.updated + ' mục.' })
      onVerified()
    } catch (error) {
      setState({ error: error.message })
    } finally {
      onBusy(false)
    }
  }

  return <div className={styles.form}>
    <Button disabled={disabled || !ids.length || ids.length > 100} onClick={verify}>Xác nhận nghĩa các mục đã chọn ({ids.length})</Button>
    {state.notice && <p role="status">{state.notice}</p>}
    {state.error && <p role="alert">{state.error}</p>}
  </div>
}

// BR-19: tạo kanji hoặc từ theo cùng trường bắt buộc của tệp nhập, chọn chủ đề cùng cấp.
function CreateItemForm({ onCreated, disabled }) {
  const [kind, setKind] = useState('KANJI')
  const [level, setLevel] = useState('N5')
  const [state, setState] = useState({})
  const topics = useCatalogRequest(dictionaryTopicsPath(''))

  // BR-19: giữ dữ liệu người nhập khi backend từ chối mục mới.
  async function create(event) {
    event.preventDefault()
    if (state.saving || disabled) return
    const body = Object.fromEntries(new FormData(event.currentTarget))
    if (!body.topic_id) delete body.topic_id
    if (body.stroke_count) body.stroke_count = Number(body.stroke_count)
    setState({ saving: true })
    try {
      const result = await createDictionaryItem(body)
      onCreated(result.item.id)
    } catch (error) {
      setState({ error: error.message })
    }
  }

  return <form className={styles.form} onSubmit={create}>
    <h3>Thêm mục từ</h3>
    <fieldset className={styles.form} disabled={state.saving || disabled}>
      <legend>Thông tin mục mới</legend>
      <Select name="kind" label="Loại mục" value={kind} onChange={(event) => setKind(event.target.value)}>
        <option value="KANJI">Kanji</option><option value="WORD">Từ</option>
      </Select>
      <TextField name="text" label={kind === 'KANJI' ? 'Chữ kanji' : 'Từ tiếng Nhật'} lang="ja" required maxLength={100} />
      <Select name="level" label="Cấp JLPT" value={level} onChange={(event) => setLevel(event.target.value)}><option>N5</option><option>N4</option></Select>
      <TextField name="meaning_vi" label="Nghĩa tiếng Việt" required hint="Nhiều nghĩa cách nhau bằng dấu ;" />
      {kind === 'KANJI' ? <TextField name="stroke_count" label="Số nét" type="number" min={1} max={30} required />
        : <TextField name="reading" label="Cách đọc" lang="ja" required maxLength={40} />}
      {topics.state === 'loading' && <AsyncState state="loading" />}
      {topics.state === 'error' && <ErrorState request={topics} />}
      <Select key={level} name="topic_id" label="Chủ đề" defaultValue="" disabled={topics.state !== 'ready'}>
        <option value="">Chưa gán chủ đề</option>
        {topics.data?.items.filter((topic) => topic.level === level).map((topic) => <option key={topic.id} value={topic.id}>{topic.name}</option>)}
      </Select>
      {state.error && <p role="alert">{state.error}</p>}
      <Button type="submit">{state.saving ? 'Đang tạo…' : 'Tạo mục'}</Button>
    </fieldset>
  </form>
}

function ItemEditor({ id, onSaved, onDirty, dirty, onBusy }) {
  const detail = useCatalogRequest(dictionaryDetailPath(id))
  const [historyFilters, setHistoryFilters] = useState(() => {
    const query = new URLSearchParams(globalThis.location?.search)
    return { source: query.get('source') ?? '', field: query.get('field') ?? '' }
  })
  const changes = useCatalogRequest(dictionaryChangesPath(id, historyFilters))
  const [reverting, setReverting] = useState(false)
  const [saved, setSaved] = useState(null)   // mục trả về sau khi lưu, thay cho bản đã tải
  const [state, setState] = useState({})
  const entry = saved ?? detail.data
  const [editedLevel, setEditedLevel] = useState(null)
  const level = editedLevel ?? entry?.item.level
  const topics = useCatalogRequest(level ? dictionaryTopicsPath(level) : null)

  if (!entry) return <section className={styles.panel}>{detail.state === 'error' ? <ErrorState request={detail} /> : <AsyncState state="loading" />}</section>
  const { item } = entry

  // BR-20: giữ bộ lọc lịch sử trong URL để mở lại đúng phần cần kiểm.
  function filterHistory(next) {
    const url = new URL(globalThis.location.href)
    for (const name of ['source', 'field']) {
      if (next[name]) url.searchParams.set(name, next[name])
      else url.searchParams.delete(name)
    }
    globalThis.history.replaceState(null, '', url)
    setHistoryFilters(next)
  }

  async function save(event) {
    event.preventDefault()
    if (state.saving) return
    const form = event.currentTarget
    // Giá trị lúc mở form lấy từ defaultValue của chính các ô; ô chủ đề là select nên lấy từ mục đã tải.
    const initial = Object.fromEntries([...form.elements].filter((field) => field.name).map((field) =>
      [field.name, field.type === 'checkbox' ? (field.defaultChecked ? 'on' : undefined) : field.defaultValue]))
    const body = onlyChanged(
      itemChanges(item.kind, { ...initial, level: item.level, topic_id: entry.topic?.id ?? '' }, entry.examples),
      itemChanges(item.kind, Object.fromEntries(new FormData(form)), entry.examples))
    if (!Object.keys(body).length) {
      onDirty(false)
      setState({ notice: 'Chưa có thay đổi nào để lưu.' })
      return
    }
    setState({ saving: true })
    onBusy(true)
    try {
      setSaved(await updateDictionaryItem(id, body))
      setEditedLevel(null)
      onDirty(false)
      setState({ notice: 'Đã lưu. Thay đổi có hiệu lực ngay.' })
      changes.retry?.()
      onSaved?.()
    } catch (error) {
      setState({ error: error.message })
    } finally {
      onBusy(false)
    }
  }

  return (
    <section className={styles.panel}>
      <h2>Biên tập <span lang="ja">{item.text}</span> <Badge>{item.level} · {item.kind === 'KANJI' ? 'Kanji' : 'Từ'}</Badge></h2>
      {/* key đổi sau mỗi lần lưu để form nạp lại giá trị mới từ máy chủ */}
      <form className={styles.form} key={JSON.stringify(entry)} inert={state.saving || reverting || undefined} onSubmit={save} onChange={() => onDirty(true)}>
        <TextField name="meanings" label="Nghĩa tiếng Việt" hint="Nhiều nghĩa cách nhau bằng dấu ;, nghĩa đầu là nghĩa chính" defaultValue={entry.meanings_vi.join('; ')} required />
        <label><input type="checkbox" name="verified" defaultChecked={item.meaning_vi_verified} /> Đã kiểm nghĩa tiếng Việt</label>
        <TextField name="meaning_en" label="Nghĩa tiếng Anh" defaultValue={entry.meaning_en ?? ''} maxLength={300} />
        {item.kind === 'KANJI' ? (
          <div className={styles.grid}>
            <TextField name="han_viet" label="Âm Hán-Việt" defaultValue={entry.han_viet ?? ''} maxLength={100} />
            <TextField name="onyomi" label="Âm On" lang="ja" defaultValue={entry.onyomi ?? ''} maxLength={100} />
            <TextField name="kunyomi" label="Âm Kun" lang="ja" defaultValue={entry.kunyomi ?? ''} maxLength={100} />
            <TextField name="radical" label="Bộ thủ" lang="ja" defaultValue={entry.radical ?? ''} maxLength={10} />
            <TextField name="stroke_count" label="Số nét" type="number" min={1} max={30} defaultValue={entry.stroke_count ?? ''} required={entry.stroke_count != null} />
          </div>
        ) : (
          <div className={styles.grid}>
            <TextField name="reading" label="Cách đọc" lang="ja" defaultValue={item.reading ?? ''} required maxLength={40} />
            <TextField name="furigana" label="Furigana" lang="ja" hint="Dạng {学|がっ}{校|こう}" defaultValue={entry.furigana ?? ''} maxLength={200} />
            <TextField name="part_of_speech" label="Từ loại" defaultValue={entry.part_of_speech ?? ''} maxLength={50} />
          </div>
        )}
        <Select name="level" label="Cấp JLPT" value={level} onChange={(event) => setEditedLevel(event.target.value)}><option>N5</option><option>N4</option></Select>
        {topics.state === 'loading' && <AsyncState state="loading" />}
        {topics.state === 'error' && <ErrorState request={topics} />}
        <Select key={level} name="topic_id" label="Chủ đề" defaultValue={level === item.level ? entry.topic?.id ?? '' : ''}>
          <option value="">Chưa gán chủ đề</option>
          {/* Khi danh sách chủ đề chưa tải xong vẫn giữ chủ đề hiện tại để lưu không làm mất chủ đề */}
          {(topics.data?.items ?? (level === item.level && entry.topic ? [entry.topic] : [])).map((topic) => <option key={topic.id} value={topic.id}>{topic.name}</option>)}
        </Select>
        {item.kind === 'WORD' && (
          <fieldset className={styles.form}>
            <legend>Câu ví dụ (xóa trắng câu để bỏ; hàng cuối để thêm câu mới)</legend>
            {[...entry.examples, null].map((example, index) => (
              <div key={index} className={styles.grid}>
                <TextField name={`sentence_${index}`} label={`Câu ${index + 1}`} lang="ja" defaultValue={example?.sentence_ja ?? ''} maxLength={500}
                  hint={example?.source === 'TATOEBA' ? `Nguồn Tatoeba #${example.source_ref}` : undefined} />
                <TextField name={`example_meaning_${index}`} label={`Nghĩa câu ${index + 1}`} defaultValue={example?.meaning_vi ?? ''} maxLength={500} />
              </div>
            ))}
          </fieldset>
        )}
        {state.error && <p role="alert">{state.error}</p>}
        {state.notice && <p role="status">{state.notice}</p>}
        <div><Button type="submit" disabled={state.saving}>{state.saving ? 'Đang lưu…' : 'Lưu mục từ'}</Button></div>
      </form>
      <ItemHistory id={id} request={changes} filters={historyFilters} onFilter={filterHistory} disabled={dirty || state.saving || reverting}
        onBusy={(busy) => { setReverting(busy); onBusy(busy) }} onReverted={(entry) => {
          setSaved(entry); setEditedLevel(null); setState({}); onSaved?.()
        }} />
    </section>
  )
}

// BR-20: lọc lịch sử và xác nhận trước khi yêu cầu backend hoàn tác một trường.
function ItemHistory({ id, request, filters, onFilter, disabled, onBusy, onReverted }) {
  const [pending, setPending] = useState(null)
  const [state, setState] = useState({})

  // BR-20: khóa form đang xem trong khi hoàn tác để không làm mất bản sửa dở.
  async function revert() {
    if (!pending || disabled || state.reverting) return
    setState({ reverting: true })
    onBusy(true)
    try {
      const entry = await revertDictionaryChange(id, pending.id)
      onReverted(entry)
      request.retry?.()
      setPending(null)
      setState({ notice: 'Đã hoàn tác và ghi lịch sử mới.' })
    } catch (error) {
      setState({ error: error.message })
    } finally {
      onBusy(false)
    }
  }

  return <div className={styles.form}>
    <h3>Lịch sử sửa</h3>
    <div className={styles.inlineForm}>
      <Select label="Nguồn thay đổi" value={filters.source} disabled={state.reverting} onChange={(event) => onFilter({ ...filters, source: event.target.value })}>
        <option value="">Tất cả</option><option value="IMPORT">Nhập tệp</option><option value="MANUAL">Sửa tay</option>
      </Select>
      <Select label="Trường thay đổi" value={filters.field} disabled={state.reverting} onChange={(event) => onFilter({ ...filters, field: event.target.value })}>
        <option value="">Tất cả</option>
        {Object.entries(fieldLabels).map(([field, label]) => <option key={field} value={field}>{label}</option>)}
      </Select>
    </div>
    {disabled && !state.reverting && <p className={styles.hint}>Lưu các thay đổi đang sửa trước khi hoàn tác.</p>}
    {request.state === 'loading' && <AsyncState state="loading" />}
    {request.state === 'error' && <ErrorState request={request} />}
    {state.reverting && <AsyncState state="loading" title="Đang hoàn tác…" />}
    {state.notice && <p role="status">{state.notice}</p>}
    {state.error && !pending && <p role="alert">{state.error}</p>}
    {request.state === 'ready' && (request.data.items.length ? <Table caption="Thay đổi mục từ, mới nhất trước" columns={[
      { key: 'time', label: 'Thời gian' }, { key: 'field', label: 'Trường' }, { key: 'old_value', label: 'Trước' },
      { key: 'new_value', label: 'Sau' }, { key: 'who', label: 'Người sửa' }, { key: 'action', label: 'Thao tác' },
    ]} rows={request.data.items.map((change) => ({
      ...change, ...(change.field_name === 'MEANING_VI_VERIFIED' && { old_value: verifiedText[change.old_value], new_value: verifiedText[change.new_value] }),
      time: formatTime.format(new Date(change.changed_at)), field: fieldLabels[change.field_name] ?? change.field_name,
      who: change.changed_by + ' · ' + (change.source === 'IMPORT' ? 'nhập tệp' : 'sửa tay'),
      action: canRevertChange(change) && <Button variant="secondary" disabled={disabled || state.reverting} onClick={() => {
        setState({}); setPending(change)
      }}>Hoàn tác</Button>,
    }))} /> : <AsyncState state="empty" title="Không có thay đổi khớp bộ lọc" />)}
    <Dialog open={Boolean(pending)} onClose={() => setPending(null)} title="Hoàn tác thay đổi?"
      description={pending ? 'Khôi phục trường ' + (fieldLabels[pending.field_name] ?? pending.field_name) + ' về giá trị trước lần thay đổi này. Thao tác sẽ ghi một dòng lịch sử mới.' : undefined}>
      {state.error && <p role="alert">{state.error}</p>}
      <Button variant="secondary" disabled={state.reverting} onClick={() => setPending(null)}>Hủy</Button>
      <Button disabled={disabled || state.reverting} onClick={revert}>{state.reverting ? 'Đang hoàn tác…' : 'Hoàn tác thay đổi'}</Button>
    </Dialog>
  </div>
}
