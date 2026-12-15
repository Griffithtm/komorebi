import { useEffect, useRef, useState } from 'react'
import { AsyncState, Badge, Button, Select, TextField } from '../../../shared/ui/index.js'
import { dictionaryItemsPath, dictionaryTopicsPath } from '../api/catalogApi.js'
import { useCatalogRequest } from '../model/useCatalogRequest.js'
import { MasteryBadge, PublicDictionaryDetail } from './PublicDictionaryDetail.jsx'
import styles from './Dictionary.module.css'

const pageSize = 30

function LevelField(props) {
  return <Select label="Cấp JLPT" name="level" {...props}><option value="">Mọi cấp</option><option>N5</option><option>N4</option></Select>
}

// Khối báo lỗi kèm nút Thử lại, dùng chung cho các màn từ điển.
export function ErrorState({ request }) {
  return <AsyncState state="error" description={request.error.message} action={<Button variant="secondary" onClick={request.retry}>Thử lại</Button>} />
}

function DictionaryResults({ filters, title, role, href }) {
  const [offset, setOffset] = useState(0)
  const [selected, setSelected] = useState(null)
  const detailHeading = useRef(null)
  const entryButton = useRef(null)
  const request = useCatalogRequest(dictionaryItemsPath({ ...filters, limit: pageSize, offset }))
  const items = request.data?.items ?? []

  useEffect(() => {
    if (selected) detailHeading.current?.focus()
  }, [selected])

  function changePage(newOffset) {
    setSelected(null)
    setOffset(newOffset)
  }

  function closeDetail() {
    setSelected(null)
    entryButton.current?.focus()
  }

  return (
    <div className={styles.flow}>
      {selected && <section className={styles.flow} aria-labelledby="dictionary-detail-title">
        <div className={styles.detailHeader}>
          <h2 id="dictionary-detail-title" ref={detailHeading} tabIndex={-1}>Chi tiết mục từ</h2>
          <Button variant="secondary" onClick={closeDetail}>Về kết quả tra cứu</Button>
        </div>
        <PublicDictionaryDetail id={selected} role={role} href={href} selectEntry={setSelected} />
      </section>}
      <section className={styles.results} aria-label={title}>
        {request.state === 'loading' && <AsyncState state="loading" />}
        {request.state === 'error' && <ErrorState request={request} />}
        {request.state === 'ready' && (items.length ? (
          <ul className={styles.resultGrid}>{items.map((item) => (
            <li key={item.id} className={styles.resultCard}>
              <div className={styles.row}><Badge>{item.level} · {item.kind === 'KANJI' ? 'Kanji' : 'Từ vựng'}</Badge><MasteryBadge level={item.mastery_level} /></div>
              <h2><button type="button" className={styles.entryTitle} aria-current={selected === item.id}
                onClick={(event) => { entryButton.current = event.currentTarget; setSelected(item.id) }}>
                <span lang="ja">{item.text}</span>
              </button></h2>
              {item.meaning_vi && <p>{item.meaning_vi}</p>}
              {item.reading && <p lang="ja" className={styles.hint}>{item.reading}</p>}
              {item.meaning_vi && !item.meaning_vi_verified && <div><Badge tone="warning">Nghĩa chưa kiểm</Badge></div>}
            </li>
          ))}</ul>
        ) : <AsyncState state="empty" title={filters.topic_id ? 'Chủ đề chưa có mục từ' : 'Không tìm thấy mục từ'} />)}
        {request.state === 'ready' && (offset > 0 || request.data.has_more) && (
          <nav className={styles.row} aria-label="Phân trang kết quả">
            <Button variant="secondary" disabled={offset === 0} onClick={() => changePage(offset - pageSize)}>Trang trước</Button>
            <span>Trang {offset / pageSize + 1}</span>
            <Button variant="secondary" disabled={!request.data.has_more} onClick={() => changePage(offset + pageSize)}>Trang sau</Button>
          </nav>
        )}
      </section>
    </div>
  )
}

export function PublicDictionarySearch({ role, href }) {
  const [filters, setFilters] = useState(() => {
    const params = new URLSearchParams(globalThis.location?.search)
    return Object.fromEntries([...params].filter(([name]) => ['q', 'kind', 'level', 'radical', 'stroke_count', 'mastery'].includes(name) && (name !== 'mastery' || role === 'learner' || role === 'teacher')))
  })

  function search(event) {
    event.preventDefault()
    const values = Object.fromEntries(new FormData(event.currentTarget))
    const next = { ...values, q: values.q.trim() }
    const url = new URL(globalThis.location.href)
    for (const [name, value] of Object.entries(next)) {
      if (value) url.searchParams.set(name, value)
      else url.searchParams.delete(name)
    }
    globalThis.history.replaceState(null, '', url)
    setFilters(next)
  }

  return (
    <>
      <form className={styles.filters} onSubmit={search}>
        <TextField name="q" label="Bạn muốn tìm gì?" type="search" maxLength={100}
          defaultValue={filters.q ?? ''} placeholder="Ví dụ: 山, yama, núi, Sơn" />
        <Select label="Loại nội dung" name="kind" defaultValue={filters.kind ?? ''}><option value="">Tất cả</option><option value="KANJI">Kanji</option><option value="WORD">Từ vựng</option></Select>
        <LevelField defaultValue={filters.level ?? ''} />
        <TextField name="radical" label="Bộ thủ (khớp đúng)" maxLength={10} defaultValue={filters.radical ?? ''} />
        <TextField name="stroke_count" label="Số nét" type="number" min={1} max={30} step={1} defaultValue={filters.stroke_count ?? ''} />
        {(role === 'learner' || role === 'teacher') && <Select name="mastery" label="Trạng thái thuộc" defaultValue={filters.mastery ?? ''}>
          <option value="">Tất cả</option><option value="NEW">Chưa học</option><option value="LEARNING">Đang học</option><option value="MASTERED">Đã thuộc</option>
        </Select>}
        <Button type="submit">Tra cứu</Button>
      </form>
      <DictionaryResults key={JSON.stringify(filters)} filters={filters} title="Kết quả tra cứu" role={role} href={href} />
    </>
  )
}

export function PublicDictionaryTopics({ role, href }) {
  const [level, setLevel] = useState('')
  const [topicId, setTopicId] = useState('')
  const request = useCatalogRequest(dictionaryTopicsPath(level))
  const topics = request.data?.items ?? []
  const suggested = topics.find((item) => item.id === request.data?.suggested_topic_id)
  // Chưa chọn chủ đề thì mở sẵn chủ đề gợi ý (chủ đề đầu tiên chưa thuộc hết, chỉ có khi là Learner).
  const topic = topics.find((item) => item.id === topicId) ?? suggested ?? topics[0]

  return (
    <>
      <section className={styles.panel}>
        <div className={styles.grid}>
          <LevelField value={level} onChange={(event) => { setLevel(event.target.value); setTopicId('') }} />
          {topic && (
            <Select name="topic" label="Chủ đề" value={topic.id} onChange={(event) => setTopicId(event.target.value)}>
              {topics.map((item) => <option key={item.id} value={item.id}>
                {item.name} · {item.level} · {item.item_count} mục{typeof item.mastered_percent === 'number' && ` · thuộc ${item.mastered_percent}%`}
              </option>)}
            </Select>
          )}
        </div>
        {suggested && <p className={styles.hint}>Gợi ý học tiếp: <strong>{suggested.name}</strong> (đã thuộc {suggested.mastered_percent}%)</p>}
        {request.state === 'loading' && <AsyncState state="loading" title="Đang tải chủ đề…" />}
        {request.state === 'error' && <ErrorState request={request} />}
        {request.state === 'ready' && !topic && <AsyncState state="empty" title="Chưa có chủ đề cho cấp này" />}
      </section>
      {topic && <DictionaryResults key={topic.id} filters={{ level: topic.level, topic_id: topic.id }} title={topic.name} role={role} href={href} />}
    </>
  )
}
