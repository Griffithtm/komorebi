import { AsyncState, Badge, Button, Select, Table, TextField } from '../../../shared/ui/index.js'
import { reportQuery } from '../model/catalog.js'
import { useDictionary } from '../model/useDictionary.js'
import { useDictionaryView } from '../model/useDictionaryView.js'
import { DictionaryEditorPage } from './DictionaryEditorPage.jsx'
import { DictionaryImportPage } from './DictionaryImportPage.jsx'
import { DictionaryReportsPage } from './DictionaryReportsPage.jsx'
import { DictionaryReportReviewPage } from './DictionaryReportReviewPage.jsx'
import { PublicDictionarySearch, PublicDictionaryTopics } from './PublicDictionaryPage.jsx'
import styles from './Dictionary.module.css'

const allowed = {
  search: ['guest', 'learner', 'teacher', 'content-manager', 'admin'],
  topics: ['learner', 'teacher', 'content-manager'],
  import: ['content-manager'],
  editor: ['content-manager'],
  reports: ['learner', 'content-manager', 'admin'],
  credits: ['guest', 'learner', 'teacher', 'content-manager', 'admin'],
  resources: ['guest', 'learner', 'teacher', 'content-manager', 'admin'],
}

const titles = {
  search: 'Tra cứu',
  topics: 'Chủ đề học',
  import: 'Nhập nội dung từ điển',
  editor: 'Biên tập mục từ',
  reports: 'Báo lỗi nội dung',
  credits: 'Nguồn và giấy phép',
  resources: 'Tài nguyên tham khảo',
}

function FilterLevel({ value, onChange }) {
  return <Select id="dict-level" label="Cấp JLPT" value={value} onChange={onChange}><option value="">Mọi cấp</option><option>N5</option><option>N4</option></Select>
}

function TopicEditor({ model }) {
  return (
    <div className={styles.grid}>
      <form className={styles.panel} onSubmit={(event) => model.saveTopic(event)}>
        <h2>Tạo chủ đề</h2>
        <TextField name="name" label="Tên chủ đề" required maxLength={60} />
        <Select name="level" label="Cấp JLPT"><option>N5</option><option>N4</option></Select>
        <div><Button type="submit">Thêm chủ đề</Button></div>
      </form>
      <section className={styles.panel}>
        <h2>Thứ tự chủ đề</h2>
        {model.catalog.topics.map((topic) => (
          <form key={topic.id} className={styles.inlineForm} onSubmit={(event) => model.saveTopic(event, topic.id)}>
            <TextField name="name" label={`Chủ đề ${topic.level}`} defaultValue={topic.name} required maxLength={60} />
            <Button type="submit" variant="secondary">Lưu</Button>
            <Button variant="text" aria-label={`Đưa ${topic.name} lên`} onClick={() => model.moveTopic(topic.id, -1)}>Lên</Button>
            <Button variant="text" aria-label={`Đưa ${topic.name} xuống`} onClick={() => model.moveTopic(topic.id, 1)}>Xuống</Button>
          </form>
        ))}
      </section>
    </div>
  )
}

function TopicPreview({ view, model }) {
  return (
    <>
      <section className={styles.panel}>
        <div className={styles.grid}>
          <FilterLevel value={view.level} onChange={view.setLevel} />
          <Select id="dict-topic" label="Chủ đề" value={view.topic?.id ?? ''} onChange={view.setTopicId}>
            {view.topics.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.level}</option>)}
          </Select>
        </div>
        {view.topic ? (
          <>
            <h2>{view.topic.name}</h2>
            {view.topicItems.length ? (
              <Table caption="Mục trong chủ đề" columns={[{ key: 'text', label: 'Mục từ' }, { key: 'meaning', label: 'Nghĩa' }]} rows={view.topicItems.map((row) => ({ ...row, text: <span lang="ja">{row.text}</span> }))} />
            ) : <AsyncState state="empty" title="Chủ đề chưa có mục từ" />}
          </>
        ) : <AsyncState state="empty" />}
      </section>
      <TopicEditor model={model} />
    </>
  )
}

function CreditsPage() {
  return (
    <article className={styles.panel}>
      <h2>Thông tin nguồn dữ liệu</h2>
      <p>Câu ví dụ từ điển hiển thị nguồn ngay dưới từng câu. Bản xem trước biên tập sử dụng tư liệu minh họa nội bộ.</p>
      <ul>
        <li>Mẫu nét Kana và Kanji từ <a href="https://github.com/KanjiVG/kanjivg/releases/tag/r20250816">KanjiVG r20250816</a>, © Ulrich Apel, theo <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>. File SVG gốc được giữ nguyên.</li>
        <li>Âm thanh mẫu do nhóm tạo bằng Open JTalk và chuyển sang MP3. Giọng HTS Mei do MMDAgent Project Team phát hành, © 2009–2013 Department of Computer Science, Nagoya Institute of Technology, theo <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>.</li>
      </ul>
      <h3>Ảnh trang chủ</h3>
      <p>Ảnh văn hóa và phong cảnh dùng theo <a href="https://unsplash.com/license">giấy phép Unsplash</a>.</p>
      <ul>
        <li><a href="https://images.unsplash.com/photo-1522383225653-ed111181a951">Hoa anh đào</a></li>
        <li><a href="https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e">Phố cổ Kyoto</a></li>
        <li><a href="https://images.unsplash.com/photo-1545569341-9eb8b30979d9">Mái chùa lúc hoàng hôn</a></li>
      </ul>
      <h3>Tuyên bố độc lập</h3>
      <p>Komorebi là dự án học tập, không thuộc hoặc được bảo trợ bởi The Japan Foundation hay Japan Educational Exchanges and Services. Kết quả luyện tập không phải kết quả JLPT chính thức.</p>
    </article>
  )
}

function ResourcesPage({ role, model }) {
  return (
    <>
      {role === 'content-manager' && (
        <form className={styles.panel} onSubmit={model.saveResource}>
          <h2>Thêm tài nguyên</h2>
          <TextField name="title" label="Tên tài nguyên" required />
          <TextField name="source" label="Nguồn" required />
          <TextField name="url" label="Đường dẫn" type="url" required />
          <Select name="level" label="Cấp"><option>N5</option><option>N4</option></Select>
          <div><Button type="submit">Lưu tài nguyên</Button></div>
        </form>
      )}
      <section className={styles.panel}>
        <h2>Danh sách tham khảo</h2>
        {!model.catalog.resources.length && <AsyncState state="empty" />}
        <ul className={styles.list}>
          {model.catalog.resources.map((resource) => (
            <li key={resource.id} className={styles.listItem}>
              <div className={styles.row}><Badge>{resource.level}</Badge><a href={resource.url} target="_blank" rel="noreferrer">{resource.title}</a></div>
              <p>Nguồn · {resource.source}</p>
              {role === 'content-manager' && <div><Button variant="text" onClick={() => model.removeResource(resource.id)}>Gỡ tài nguyên</Button></div>}
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}

const previews = { topics: TopicPreview, resources: ResourcesPage }

function DictionaryPreview({ role, screen, href }) {
  const model = useDictionary(role)
  const view = useDictionaryView(model.catalog)
  const Page = previews[screen]
  return (
    <>
      <p className={styles.hint}>Bản xem trước. Dữ liệu trên màn này được lưu trong trình duyệt.</p>
      <Page model={model} view={view} role={role} href={href} />
      <p className={styles.notice} role="status">{model.feedback}</p>
    </>
  )
}

export function DictionaryFlowPage({ role, screen = 'search', href }) {
  if (!Object.hasOwn(allowed, screen)) return <AsyncState state="empty" title="Không tìm thấy màn từ điển" action={<a href={href('dictionary', 'search')}>Về từ điển</a>} />
  if (!allowed[screen].includes(role)) return <AsyncState state="forbidden" action={<a href={href('dictionary', 'search')}>Về từ điển</a>} />
  const Page = screen === 'search' ? PublicDictionarySearch : screen === 'topics' && role !== 'content-manager' ? PublicDictionaryTopics : screen === 'credits' ? CreditsPage : screen === 'import' ? DictionaryImportPage : screen === 'editor' ? DictionaryEditorPage : DictionaryPreview
  // Màn báo lỗi: Learner gửi và xem báo lỗi của mình; Content Manager và Admin xử lý hàng chờ của vai trò mình.
  const preset = screen === 'reports' && role === 'learner' ? reportQuery(globalThis.location?.search) : null
  const liveReview = screen === 'reports' && (role === 'content-manager' || role === 'admin')
  return (
    <div className={styles.flow}>
      <header>
        <h1>{titles[screen]}</h1>
        {screen === 'search' && <p className={styles.description}>Một chữ, nhiều điều để khám phá. Tìm bằng tiếng Nhật, romaji, nghĩa Việt hoặc âm Hán-Việt.</p>}
      </header>
      {preset ? <DictionaryReportsPage preset={preset} href={href} /> :
        liveReview ? <DictionaryReportReviewPage href={href} /> : <Page role={role} screen={screen} href={href} />}
    </div>
  )
}
