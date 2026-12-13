import { useState } from 'react'
import { AsyncState, Button, Select, TextField } from '../../../shared/ui/index.js'
import { dictionaryItemsPath, dictionaryTopicsPath } from '../api/catalogApi.js'
import { useCatalogRequest } from '../model/useCatalogRequest.js'
import { PublicDictionaryDetail } from './PublicDictionaryDetail.jsx'
import styles from './Dictionary.module.css'

const pageSize = 30

function LevelField(props) {
  return <Select label="Cấp JLPT" name="level" {...props}><option value="">Mọi cấp</option><option>N5</option><option>N4</option></Select>
}

function ErrorState({ request }) {
  return <AsyncState state="error" description={request.error.message} action={<Button variant="secondary" onClick={request.retry}>Thử lại</Button>} />
}

function DictionaryResults({ filters, title, role, href }) {
  const [offset, setOffset] = useState(0)
  const [selected, setSelected] = useState(null)
  const request = useCatalogRequest(dictionaryItemsPath({ ...filters, limit: pageSize, offset }))
  const items = request.data?.items ?? []

  function changePage(newOffset) {
    setSelected(null)
    setOffset(newOffset)
  }

  return (
    <div className={styles.columns}>
      <section className={styles.panel}>
        <h2>{title}</h2>
        {request.state === 'loading' && <AsyncState state="loading" />}
        {request.state === 'error' && <ErrorState request={request} />}
        {request.state === 'ready' && (items.length ? (
          <ul className={styles.list}>{items.map((item) => (
            <li key={item.id} className={styles.listItem}>
              <button type="button" className={styles.linkButton} aria-current={selected === item.id} onClick={() => setSelected(item.id)}>
                <span lang="ja">{item.text}</span>{item.meaning_vi && ` · ${item.meaning_vi}`}
              </button>
              <span className={styles.hint}>{item.reading && <><span lang="ja">{item.reading}</span> · </>}{item.level}</span>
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
      <PublicDictionaryDetail id={selected} role={role} href={href} selectEntry={setSelected} />
    </div>
  )
}

export function PublicDictionarySearch({ role, href }) {
  const [filters, setFilters] = useState({})

  function search(event) {
    event.preventDefault()
    const values = Object.fromEntries(new FormData(event.currentTarget))
    setFilters({ ...values, q: values.q.trim() })
  }

  return (
    <>
      <form className={styles.panel} onSubmit={search}>
        <TextField name="q" label="Từ khóa" type="search" maxLength={100} hint="Chữ Nhật, kana, romaji, tiếng Việt hoặc âm Hán-Việt" />
        <div className={styles.grid}>
          <Select label="Loại mục" name="kind"><option value="">Kanji và từ vựng</option><option value="KANJI">Kanji</option><option value="WORD">Từ vựng</option></Select>
          <LevelField />
        </div>
        <div><Button type="submit">Tra cứu</Button></div>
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
  const topic = topics.find((item) => item.id === topicId) ?? topics[0]

  return (
    <>
      <section className={styles.panel}>
        <div className={styles.grid}>
          <LevelField value={level} onChange={(event) => { setLevel(event.target.value); setTopicId('') }} />
          {topic && (
            <Select name="topic" label="Chủ đề" value={topic.id} onChange={(event) => setTopicId(event.target.value)}>
              {topics.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.level} · {item.item_count} mục</option>)}
            </Select>
          )}
        </div>
        {request.state === 'loading' && <AsyncState state="loading" title="Đang tải chủ đề…" />}
        {request.state === 'error' && <ErrorState request={request} />}
        {request.state === 'ready' && !topic && <AsyncState state="empty" title="Chưa có chủ đề cho cấp này" />}
      </section>
      {topic && <DictionaryResults key={topic.id} filters={{ level: topic.level, topic_id: topic.id }} title={topic.name} role={role} href={href} />}
    </>
  )
}
