import { useState } from 'react'
import { AsyncState, Button, Dialog, Select, Table, TextField } from '../../../shared/ui/index.js'
import { assignToTopic, createTopic, dictionaryItemsPath, dictionaryTopicStatsPath, deleteTopic, removeTopicItem, renameTopic, reorderTopics } from '../api/catalogApi.js'
import { useCatalogRequest } from '../model/useCatalogRequest.js'
import { ErrorState } from './PublicDictionaryPage.jsx'
import styles from './Dictionary.module.css'

// Content Manager quản lý chủ đề của một cấp: tạo, đổi tên, đổi thứ tự, gán kanji và từ (R-14 đến R-16).
export function DictionaryTopicManagePage() {
  const [level, setLevel] = useState(() => new URLSearchParams(globalThis.location?.search).get('level') === 'N4' ? 'N4' : 'N5')
  const [selected, setSelected] = useState(null)
  const [state, setState] = useState({})
  const [revision, setRevision] = useState(0)
  const [deleting, setDeleting] = useState(null)
  const topics = useCatalogRequest(dictionaryTopicStatsPath(level))
  const unassigned = useCatalogRequest(dictionaryItemsPath({ level, without_topic: true, limit: 100 }))
  const list = topics.data?.items ?? []
  const topic = list.find((item) => item.id === selected) ?? list[0]
  // Đang lưu hoặc danh sách đang tải lại: thứ tự trên màn có thể chưa mới, nên khóa thao tác để không gửi thứ tự cũ.
  const busy = state.saving || topics.state !== 'ready'

  // Mọi thao tác sửa đi qua đây: khóa nút khi đang lưu, báo kết quả, rồi tải lại danh sách chủ đề.
  async function run(action, notice) {
    if (busy) return false
    setState({ saving: true })
    try {
      await action()
      setState({ notice })
      setRevision((value) => value + 1)
      topics.retry()
      unassigned.retry?.()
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

  // BR-19: cấp nằm trong URL để mở thẳng màn từ tổng quan.
  function changeLevel(value) {
    const url = new URL(globalThis.location.href)
    url.searchParams.set('level', value)
    globalThis.history.replaceState(null, '', url)
    setLevel(value)
    setSelected(null)
    setState({})
  }

  return (
    <div className={styles.flow}>
      <section className={styles.panel}>
        <Select label="Cấp JLPT" value={level} disabled={state.saving} onChange={(event) => changeLevel(event.target.value)}>
          <option>N5</option><option>N4</option>
        </Select>
        <form className={styles.inlineForm} onSubmit={create}>
          <TextField name="name" label={`Tên chủ đề mới (thêm vào cuối ${level})`} required maxLength={100} disabled={busy} />
          <Button type="submit" disabled={busy}>Thêm chủ đề</Button>
        </form>
        {state.error && <p role="alert">{state.error}</p>}
        {state.notice && <p role="status">{state.notice}</p>}
      </section>
      <section className={styles.panel}>
        <h2>Thứ tự chủ đề {level}</h2>
        {topics.state === 'loading' && !topics.data && <AsyncState state="loading" />}
        {topics.state === 'error' && <ErrorState request={topics} />}
        {topics.data && !list.length && <AsyncState state="empty" title={`Chưa có chủ đề ${level}`} />}
        {list.map((item, index) => (
          // key gồm tên để ô tên nạp lại sau khi đổi tên hoặc tải lại
          <form key={item.id + item.name} className={styles.inlineForm} onSubmit={(event) => rename(event, item)}>
            <TextField name="name" label={`${index + 1}. ${item.kanji_count} kanji · ${item.word_count} từ · ${item.unverified_count} chưa kiểm`} defaultValue={item.name} required maxLength={100} disabled={busy} />
            <Button type="submit" variant="secondary" disabled={busy}>Đổi tên</Button>
            <Button variant="text" aria-label={`Đưa ${item.name} lên`} disabled={busy || index === 0} onClick={() => move(index, -1)}>Lên</Button>
            <Button variant="text" aria-label={`Đưa ${item.name} xuống`} disabled={busy || index === list.length - 1} onClick={() => move(index, 1)}>Xuống</Button>
            <Button variant="text" disabled={busy || item.item_count !== 0} onClick={() => setDeleting(item)}>Xóa</Button>
            <Button variant="text" disabled={busy} aria-current={item.id === topic?.id} onClick={() => setSelected(item.id)}>Xem mục</Button>
          </form>
        ))}
      </section>
      <UnassignedItems key={level + ':' + (topic?.id ?? '')} request={unassigned} topic={topic} busy={busy} run={run} />
      {topic && <TopicItems key={topic.id + ":" + revision} topic={topic} busy={busy} run={run} />}
      <Dialog open={Boolean(deleting)} onClose={() => setDeleting(null)} title="Xóa chủ đề rỗng" description={deleting ? 'Xóa “' + deleting.name + '”? Các chủ đề còn lại sẽ được đánh lại thứ tự.' : ''}>
        {state.error && <p role="alert">{state.error}</p>}
        <Button disabled={busy} onClick={async () => {
          if (await run(() => deleteTopic(deleting.id), 'Đã xóa chủ đề rỗng.')) setDeleting(null)
        }}>Xác nhận xóa</Button>
        <Button variant="secondary" disabled={state.saving} onClick={() => setDeleting(null)}>Hủy</Button>
      </Dialog>
    </div>
  )
}

// BR-19, BR-20: xem, gỡ và tìm thêm mục cùng cấp vào chủ đề đang chọn.
function TopicItems({ topic, busy, run }) {
  const [query, setQuery] = useState('')
  const members = useCatalogRequest(dictionaryItemsPath({ topic_id: topic.id, limit: 100 }))
  const results = useCatalogRequest(query ? dictionaryItemsPath({ q: query, level: topic.level, limit: 20 }) : null)
  const memberIds = new Set(members.data?.items.map((item) => item.id))

  // BR-20: tải lại thành viên sau mỗi thao tác đã ghi lịch sử thành công.
  async function change(action, notice) {
    if (await run(action, notice)) members.retry?.()
  }

  return (
    <section className={styles.panel}>
      <h2>Mục trong "{topic.name}"</h2>
      {members.state === 'loading' && !members.data && <AsyncState state="loading" />}
      {members.state === 'error' && <ErrorState request={members} />}
      {members.data && (members.data.items.length ? (
        <Table caption={`Kanji và từ thuộc ${topic.name}`} columns={[{ key: 'text', label: 'Mục từ' }, { key: 'meaning_vi', label: 'Nghĩa' }, { key: 'remove', label: 'Thao tác' }]}
          rows={members.data.items.map((item) => ({ ...item, text: <span lang="ja">{item.text}</span>,
            remove: <Button variant="text" disabled={busy || members.state !== 'ready'} onClick={() => change(() => removeTopicItem(topic.id, item.id), 'Đã gỡ ' + item.text + ' khỏi chủ đề.')}>Gỡ</Button>,
          }))} />
      ) : <AsyncState state="empty" title="Chủ đề chưa có mục nào" />)}
      {members.data?.has_more && <p className={styles.hint}>Chỉ hiện 100 mục đầu.</p>}
      <h3>Gán thêm mục cùng cấp {topic.level}</h3>
      <form className={styles.inlineForm} onSubmit={(event) => { event.preventDefault(); setQuery(new FormData(event.currentTarget).get('q').trim()) }}>
        <TextField name="q" label="Tìm kanji hoặc từ" type="search" required disabled={busy} />
        <Button type="submit" variant="secondary" disabled={busy}>Tìm</Button>
      </form>
      {results.state === 'loading' && <AsyncState state="loading" />}
      {results.state === 'error' && <ErrorState request={results} />}
      {results.state === 'ready' && !results.data.items.length && <AsyncState state="empty" title="Không tìm thấy mục từ" />}
      <ul className={styles.list}>
        {results.data?.items.map((item) => (
          <li key={item.id} className={styles.listItem}>
            <span><span lang="ja">{item.text}</span> · {item.meaning_vi ?? 'chưa có nghĩa'}</span>
            {/* Gán sang chủ đề này sẽ chuyển mục khỏi chủ đề cũ; mỗi lần đổi ghi lịch sử trường Chủ đề */}
            <Button variant="secondary" disabled={busy || members.state !== 'ready' || memberIds.has(item.id)} onClick={() => change(() => assignToTopic(topic.id, [item.id]), 'Đã gán ' + item.text + ' vào chủ đề.')}>
              {memberIds.has(item.id) ? 'Đã thuộc chủ đề' : 'Gán vào chủ đề'}
            </Button>
          </li>
        ))}
      </ul>
    </section>
  )
}

// BR-19: chọn nhiều mục chưa có chủ đề cùng cấp, giữ lựa chọn khi gán thất bại.
function UnassignedItems({ request, topic, busy, run }) {
  const [checked, setChecked] = useState([])
  const list = request.data?.items ?? []
  const selected = checked.filter((id) => list.some((item) => item.id === id))
  const disabled = busy || request.state !== 'ready' || !topic

  // BR-19: một lần gán dùng API mảng hiện có, chỉ bỏ chọn khi lưu thành công.
  async function assign() {
    if (await run(() => assignToTopic(topic.id, selected), 'Đã gán các mục đã chọn.')) setChecked([])
  }

  return (
    <section className={styles.panel}>
      <h2>Mục chưa có chủ đề</h2>
      {topic ? <p>Gán vào “{topic.name}”. Chọn “Xem mục” bên trên để đổi chủ đề.</p> : <p>Tạo chủ đề trước khi gán mục.</p>}
      {request.state === 'loading' && <AsyncState state="loading" />}
      {request.state === 'error' && <ErrorState request={request} />}
      {request.state === 'ready' && !list.length && <AsyncState state="empty" title="Không còn mục chưa có chủ đề ở cấp này" />}
      {list.length > 0 && <Table caption="Mục chưa có chủ đề trong cấp đang chọn" columns={[
        { key: 'check', label: 'Chọn' }, { key: 'text', label: 'Mục từ' }, { key: 'meaning_vi', label: 'Nghĩa' },
      ]} rows={list.map((item) => ({ ...item,
        text: <span lang="ja">{item.text}</span>,
        check: <input type="checkbox" aria-label={'Chọn ' + item.text} disabled={disabled} checked={selected.includes(item.id)}
          onChange={(event) => setChecked(event.target.checked ? [...selected, item.id] : selected.filter((id) => id !== item.id))} />,
      }))} />}
      {request.data?.has_more && <p className={styles.hint}>Hiện 100 mục đầu; gán xong sẽ tải các mục tiếp theo.</p>}
      <Button disabled={disabled || !selected.length} onClick={assign}>Gán các mục đã chọn ({selected.length})</Button>
    </section>
  )
}
