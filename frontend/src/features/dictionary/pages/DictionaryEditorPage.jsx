import { useState } from 'react'
import { AsyncState, Badge, Button, Select, Table, TextField } from '../../../shared/ui/index.js'
import { dictionaryChangesPath, dictionaryDetailPath, dictionaryItemsPath, dictionaryTopicsPath, updateDictionaryItem } from '../api/catalogApi.js'
import { itemChanges, onlyChanged } from '../model/itemChanges.js'
import { useCatalogRequest } from '../model/useCatalogRequest.js'
import styles from './Dictionary.module.css'

const fieldLabels = {
  MEANING_VI: 'Nghĩa tiếng Việt', MEANING_EN: 'Nghĩa tiếng Anh', MEANING_VI_VERIFIED: 'Xác nhận nghĩa', ONYOMI: 'Âm On',
  KUNYOMI: 'Âm Kun', HAN_VIET: 'Hán-Việt', READING: 'Cách đọc', FURIGANA: 'Furigana', LEVEL: 'Cấp', TOPIC: 'Chủ đề',
  STROKE_COUNT: 'Số nét', RADICAL: 'Bộ thủ', PART_OF_SPEECH: 'Từ loại', EXAMPLE: 'Câu ví dụ',
}
const verifiedText = { true: 'đã kiểm', false: 'chưa kiểm' }
const formatTime = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' })

function RequestError({ request }) {
  return <AsyncState state="error" description={request.error.message} action={<Button variant="secondary" onClick={request.retry}>Thử lại</Button>} />
}

// Content Manager tìm một kanji hoặc từ, sửa và lưu ngay, xem lịch sử sửa (R-11 đến R-13).
export function DictionaryEditorPage() {
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(null)
  const results = useCatalogRequest(query ? dictionaryItemsPath({ q: query, limit: 20 }) : null)

  function search(event) {
    event.preventDefault()
    setQuery(new FormData(event.currentTarget).get('q').trim())
  }

  return (
    <div className={styles.columns}>
      <section className={styles.panel}>
        <h2>Chọn mục cần sửa</h2>
        <form className={styles.inlineForm} onSubmit={search}>
          <TextField name="q" label="Từ khóa" type="search" required hint="Nhật, kana, romaji, tiếng Việt hoặc âm Hán-Việt" />
          <Button type="submit" variant="secondary">Tìm</Button>
        </form>
        {results.state === 'loading' && !results.data && <AsyncState state="loading" />}
        {results.state === 'error' && <RequestError request={results} />}
        {results.state === 'ready' && !results.data.items.length && <AsyncState state="empty" title="Không tìm thấy mục từ" />}
        {results.data?.has_more && <p className={styles.hint}>Chỉ hiện 20 mục đầu. Gõ cụ thể hơn để tìm mục khác.</p>}
        <ul className={styles.list}>
          {results.data?.items.map((item) => (
            <li key={item.id} className={styles.listItem}>
              <button className={styles.linkButton} type="button" aria-current={selected === item.id} onClick={() => setSelected(item.id)}>
                <span lang="ja">{item.text}</span> · {item.meaning_vi ?? 'chưa có nghĩa'}
              </button>
              <span className={styles.hint}>{item.kind === 'KANJI' ? 'Kanji' : 'Từ'} · {item.level}{!item.meaning_vi_verified && ' · chưa kiểm'}</span>
            </li>
          ))}
        </ul>
      </section>
      {selected && <ItemEditor key={selected} id={selected} onSaved={results.retry} />}
    </div>
  )
}

function ItemEditor({ id, onSaved }) {
  const detail = useCatalogRequest(dictionaryDetailPath(id))
  const changes = useCatalogRequest(dictionaryChangesPath(id))
  const [saved, setSaved] = useState(null)   // mục trả về sau khi lưu, thay cho bản đã tải
  const [state, setState] = useState({})
  const entry = saved ?? detail.data
  const topics = useCatalogRequest(entry ? dictionaryTopicsPath(entry.item.level) : null)

  if (!entry) return <section className={styles.panel}>{detail.state === 'error' ? <RequestError request={detail} /> : <AsyncState state="loading" />}</section>
  const { item } = entry

  async function save(event) {
    event.preventDefault()
    if (state.saving) return
    const form = event.currentTarget
    // Giá trị lúc mở form lấy từ defaultValue của chính các ô; ô chủ đề là select nên lấy từ mục đã tải.
    const initial = Object.fromEntries([...form.elements].filter((field) => field.name).map((field) =>
      [field.name, field.type === 'checkbox' ? (field.defaultChecked ? 'on' : undefined) : field.defaultValue]))
    const body = onlyChanged(
      itemChanges(item.kind, { ...initial, topic_id: entry.topic?.id ?? '' }, entry.examples),
      itemChanges(item.kind, Object.fromEntries(new FormData(form)), entry.examples))
    if (!Object.keys(body).length) {
      setState({ notice: 'Chưa có thay đổi nào để lưu.' })
      return
    }
    setState({ saving: true })
    try {
      setSaved(await updateDictionaryItem(id, body))
      setState({ notice: 'Đã lưu. Thay đổi có hiệu lực ngay.' })
      changes.retry?.()
      onSaved?.()
    } catch (error) {
      setState({ error: error.message })
    }
  }

  return (
    <section className={styles.panel}>
      <h2>Biên tập <span lang="ja">{item.text}</span> <Badge>{item.level} · {item.kind === 'KANJI' ? 'Kanji' : 'Từ'}</Badge></h2>
      {/* key đổi sau mỗi lần lưu để form nạp lại giá trị mới từ máy chủ */}
      <form className={styles.form} key={JSON.stringify(entry)} onSubmit={save}>
        <TextField name="meanings" label="Nghĩa tiếng Việt" hint="Nhiều nghĩa cách nhau bằng dấu ;, nghĩa đầu là nghĩa chính" defaultValue={entry.meanings_vi.join('; ')} required />
        <label><input type="checkbox" name="verified" defaultChecked={item.meaning_vi_verified} /> Đã kiểm nghĩa tiếng Việt</label>
        <TextField name="meaning_en" label="Nghĩa tiếng Anh" defaultValue={entry.meaning_en ?? ''} maxLength={300} />
        {item.kind === 'KANJI' ? (
          <div className={styles.grid}>
            <TextField name="han_viet" label="Âm Hán-Việt" defaultValue={entry.han_viet ?? ''} maxLength={100} />
            <TextField name="onyomi" label="Âm On" lang="ja" defaultValue={entry.onyomi ?? ''} maxLength={100} />
            <TextField name="kunyomi" label="Âm Kun" lang="ja" defaultValue={entry.kunyomi ?? ''} maxLength={100} />
            <TextField name="radical" label="Bộ thủ" lang="ja" defaultValue={entry.radical ?? ''} maxLength={10} />
            <TextField name="stroke_count" label="Số nét" type="number" min={1} max={30} defaultValue={entry.stroke_count ?? ''} />
          </div>
        ) : (
          <div className={styles.grid}>
            <TextField name="reading" label="Cách đọc" lang="ja" defaultValue={item.reading ?? ''} required maxLength={40} />
            <TextField name="furigana" label="Furigana" lang="ja" hint="Dạng {学|がっ}{校|こう}" defaultValue={entry.furigana ?? ''} maxLength={200} />
            <TextField name="part_of_speech" label="Từ loại" defaultValue={entry.part_of_speech ?? ''} maxLength={50} />
          </div>
        )}
        <Select name="topic_id" label="Chủ đề" defaultValue={entry.topic?.id ?? ''}>
          <option value="">Chưa gán chủ đề</option>
          {/* Khi danh sách chủ đề chưa tải xong vẫn giữ chủ đề hiện tại để lưu không làm mất chủ đề */}
          {(topics.data?.items ?? (entry.topic ? [entry.topic] : [])).map((topic) => <option key={topic.id} value={topic.id}>{topic.name}</option>)}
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
      <h3>Lịch sử sửa</h3>
      {changes.state === 'loading' && !changes.data && <AsyncState state="loading" />}
      {changes.state === 'error' && <RequestError request={changes} />}
      {changes.data && (changes.data.items.length ? (
        <Table caption="Thay đổi mục từ, mới nhất trước" columns={[
          { key: 'time', label: 'Thời gian' }, { key: 'field', label: 'Trường' }, { key: 'old_value', label: 'Trước' },
          { key: 'new_value', label: 'Sau' }, { key: 'who', label: 'Người sửa' },
        ]} rows={changes.data.items.map((change) => ({
          ...change, ...(change.field_name === 'MEANING_VI_VERIFIED' && { old_value: verifiedText[change.old_value], new_value: verifiedText[change.new_value] }),
          time: formatTime.format(new Date(change.changed_at)), field: fieldLabels[change.field_name] ?? change.field_name,
          who: `${change.changed_by} · ${change.source === 'IMPORT' ? 'nhập tệp' : 'sửa tay'}`,
        }))} />
      ) : <p className={styles.hint}>Mục này chưa có thay đổi nào.</p>)}
    </section>
  )
}
