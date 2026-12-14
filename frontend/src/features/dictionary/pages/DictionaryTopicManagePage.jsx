import { useState } from 'react'
import { AsyncState, Button, Select, Table, TextField } from '../../../shared/ui/index.js'
import { assignToTopic, createTopic, dictionaryItemsPath, dictionaryTopicsPath, renameTopic, reorderTopics } from '../api/catalogApi.js'
import { useCatalogRequest } from '../model/useCatalogRequest.js'
import styles from './Dictionary.module.css'

function RequestError({ request }) {
  return <AsyncState state="error" description={request.error.message} action={<Button variant="secondary" onClick={request.retry}>Thử lại</Button>} />
}

// Content Manager quản lý chủ đề của một cấp: tạo, đổi tên, đổi thứ tự, gán kanji và từ (R-14 đến R-16).
export function DictionaryTopicManagePage() {
  const [level, setLevel] = useState('N5')
  const [selected, setSelected] = useState(null)
  const [state, setState] = useState({})
  const topics = useCatalogRequest(dictionaryTopicsPath(level))
  const list = topics.data?.items ?? []
  const topic = list.find((item) => item.id === selected) ?? list[0]

  // Mọi thao tác sửa đi qua đây: khóa nút khi đang lưu, báo kết quả, rồi tải lại danh sách chủ đề.
  async function run(action, notice) {
    if (state.saving) return false
    setState({ saving: true })
    try {
      await action()
      setState({ notice })
      topics.retry()
      return true
    } catch (error) {
      setState({ error: error.message })
      return false
    }
  }

  async function create(event) {
    event.preventDefault()
    const form = event.currentTarget
    const name = new FormData(form).get('name').trim()
    if (name && await run(() => createTopic(name, level), `Đã thêm "${name}" vào cuối ${level}.`)) form.reset()
  }

  function rename(event, item) {
    event.preventDefault()
    const name = new FormData(event.currentTarget).get('name').trim()
    if (name && name !== item.name) run(() => renameTopic(item.id, name), `Đã đổi tên thành "${name}".`)
  }

  function move(index, step) {
    const ids = list.map((item) => item.id)
    ;[ids[index], ids[index + step]] = [ids[index + step], ids[index]]
    run(() => reorderTopics(level, ids), 'Đã lưu thứ tự mới.')
  }

  return (
    <div className={styles.flow}>
      <section className={styles.panel}>
        <Select label="Cấp JLPT" value={level} onChange={(event) => { setLevel(event.target.value); setSelected(null); setState({}) }}>
          <option>N5</option><option>N4</option>
        </Select>
        <form className={styles.inlineForm} onSubmit={create}>
          <TextField name="name" label={`Tên chủ đề mới (thêm vào cuối ${level})`} required maxLength={100} disabled={state.saving} />
          <Button type="submit" disabled={state.saving}>Thêm chủ đề</Button>
        </form>
        {state.error && <p role="alert">{state.error}</p>}
        {state.notice && <p role="status">{state.notice}</p>}
      </section>
      <section className={styles.panel}>
        <h2>Thứ tự chủ đề {level}</h2>
        {topics.state === 'loading' && !topics.data && <AsyncState state="loading" />}
        {topics.state === 'error' && <RequestError request={topics} />}
        {topics.data && !list.length && <AsyncState state="empty" title={`Chưa có chủ đề ${level}`} />}
        {list.map((item, index) => (
          // key gồm tên để ô tên nạp lại sau khi đổi tên hoặc tải lại
          <form key={item.id + item.name} className={styles.inlineForm} onSubmit={(event) => rename(event, item)}>
            <TextField name="name" label={`${index + 1}. ${item.item_count} mục`} defaultValue={item.name} required maxLength={100} disabled={state.saving} />
            <Button type="submit" variant="secondary" disabled={state.saving}>Đổi tên</Button>
            <Button variant="text" aria-label={`Đưa ${item.name} lên`} disabled={state.saving || index === 0} onClick={() => move(index, -1)}>Lên</Button>
            <Button variant="text" aria-label={`Đưa ${item.name} xuống`} disabled={state.saving || index === list.length - 1} onClick={() => move(index, 1)}>Xuống</Button>
            <Button variant="text" aria-current={item.id === topic?.id} onClick={() => setSelected(item.id)}>Xem mục</Button>
          </form>
        ))}
      </section>
      {topic && <TopicItems key={topic.id} topic={topic} onAssigned={topics.retry} />}
    </div>
  )
}

function TopicItems({ topic, onAssigned }) {
  const [query, setQuery] = useState('')
  const [state, setState] = useState({})
  const members = useCatalogRequest(dictionaryItemsPath({ topic_id: topic.id, limit: 100 }))
  const results = useCatalogRequest(query ? dictionaryItemsPath({ q: query, level: topic.level, limit: 20 }) : null)
  const memberIds = new Set(members.data?.items.map((item) => item.id))

  async function assign(item) {
    if (state.saving) return
    setState({ saving: true })
    try {
      await assignToTopic(topic.id, [item.id])
      setState({ notice: `Đã gán ${item.text} vào "${topic.name}".` })
      members.retry()
      onAssigned()
    } catch (error) {
      setState({ error: error.message })
    }
  }

  return (
    <section className={styles.panel}>
      <h2>Mục trong "{topic.name}"</h2>
      {members.state === 'loading' && !members.data && <AsyncState state="loading" />}
      {members.state === 'error' && <RequestError request={members} />}
      {members.data && (members.data.items.length ? (
        <Table caption={`Kanji và từ thuộc ${topic.name}`} columns={[{ key: 'text', label: 'Mục từ' }, { key: 'meaning_vi', label: 'Nghĩa' }]}
          rows={members.data.items.map((item) => ({ ...item, text: <span lang="ja">{item.text}</span> }))} />
      ) : <AsyncState state="empty" title="Chủ đề chưa có mục nào" />)}
      {members.data?.has_more && <p className={styles.hint}>Chỉ hiện 100 mục đầu.</p>}
      <h3>Gán thêm mục cùng cấp {topic.level}</h3>
      <form className={styles.inlineForm} onSubmit={(event) => { event.preventDefault(); setQuery(new FormData(event.currentTarget).get('q').trim()) }}>
        <TextField name="q" label="Tìm kanji hoặc từ" type="search" required />
        <Button type="submit" variant="secondary">Tìm</Button>
      </form>
      {state.error && <p role="alert">{state.error}</p>}
      {state.notice && <p role="status">{state.notice}</p>}
      {results.state === 'error' && <RequestError request={results} />}
      {results.state === 'ready' && !results.data.items.length && <AsyncState state="empty" title="Không tìm thấy mục từ" />}
      <ul className={styles.list}>
        {results.data?.items.map((item) => (
          <li key={item.id} className={styles.listItem}>
            <span><span lang="ja">{item.text}</span> · {item.meaning_vi ?? 'chưa có nghĩa'}</span>
            {/* Gán sang chủ đề này sẽ chuyển mục khỏi chủ đề cũ; mỗi lần đổi ghi lịch sử trường Chủ đề */}
            <Button variant="secondary" disabled={state.saving || memberIds.has(item.id)} onClick={() => assign(item)}>
              {memberIds.has(item.id) ? 'Đã thuộc chủ đề' : 'Gán vào chủ đề'}
            </Button>
          </li>
        ))}
      </ul>
    </section>
  )
}
