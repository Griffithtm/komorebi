import { AsyncState, Badge, Button, Select, Table, TextField } from '../../../shared/ui/index.js'
import { dictionaryKinds, reportQuery } from '../model/catalog.js'
import { useDictionary } from '../model/useDictionary.js'
import { useDictionaryView } from '../model/useDictionaryView.js'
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

function SearchFields({ view }) {
  return (
    <div className={styles.grid}>
      <TextField id="dict-search" label="Từ khóa" type="search" value={view.query} onChange={view.setQuery} hint="Nhật, kana, romaji, tiếng Việt hoặc âm Hán-Việt" />
      <Select id="dict-kind" label="Loại mục" value={view.kind} onChange={view.setKind}>
        <option value="">Kanji và từ vựng</option><option value="kanji">Kanji</option><option value="word">Từ vựng</option>
      </Select>
    </div>
  )
}

function EntryList({ view }) {
  if (!view.entries.length) return <AsyncState state="empty" title="Không tìm thấy mục từ" description="Thử từ khóa khác hoặc đổi bộ lọc." />
  return (
    <ul className={styles.list}>
      {view.entries.map((entry) => (
        <li key={entry.id} className={styles.listItem}>
          <button className={styles.linkButton} type="button" aria-current={view.entry?.id === entry.id} onClick={() => view.selectEntry(entry.id)}>
            <span lang="ja">{entry.text}</span> · {entry.meaning}
          </button>
          <span className={styles.hint}><span lang="ja">{entry.reading}</span> · {entry.level}</span>
        </li>
      ))}
    </ul>
  )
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

function ImportPage({ model }) {
  const { checks } = model
  const valid = checks.filter((item) => !item.error).length
  return (
    <section className={styles.panel}>
      <h2>Chọn tệp CSV hoặc JSON</h2>
      <p>Bản xem trước nhận tối đa 250 dòng. Các cột mẫu: <code>kind, text, reading, romaji, meaning, han, level, topicId</code>.</p>
      <p className={styles.hint}>Mã chủ đề: {model.catalog.topics.map(({ id, name }) => `${id} (${name})`).join(' · ')}</p>
      <TextField type="file" label="Tệp dữ liệu" accept=".csv,.json,text/csv,application/json" onChange={model.chooseFile} />
      {checks.length > 0 && (
        <>
          <p>{valid} dòng hợp lệ · {checks.length - valid} dòng bị bỏ qua</p>
          <Table caption="Xem trước nhập tệp" columns={[{ key: 'line', label: 'Dòng', numeric: true }, { key: 'text', label: 'Mục từ' }, { key: 'error', label: 'Kết quả' }]} rows={checks.map((row) => ({ ...row, error: row.error || 'Hợp lệ' }))} />
          <div><Button disabled={!valid} onClick={model.importChecked}>Nhập dòng hợp lệ</Button></div>
        </>
      )}
    </section>
  )
}

const formatTime = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' })

function EditPage({ view, model }) {
  const item = view.entry
  const history = model.catalog.history.filter((event) => event.itemId === item?.id)
  return (
    <div className={styles.columns}>
      <section className={styles.panel}><h2>Chọn mục cần sửa</h2><SearchFields view={view} /><EntryList view={view} /></section>
      {item && (
        <section className={styles.panel}>
          <h2>Biên tập <span lang="ja">{item.text}</span></h2>
          <form className={styles.form} key={item.id} onSubmit={(event) => model.saveEntry(event, item.id)}>
            <TextField name="meaning" label="Nghĩa tiếng Việt" defaultValue={item.meaning} required maxLength={180} />
            <TextField name="han" label="Âm Hán-Việt" defaultValue={item.han} />
            <TextField name="example" label="Chữ Nhật trong ví dụ" defaultValue={item.example} />
            <TextField name="exampleReading" label="Cách đọc ví dụ" defaultValue={item.exampleReading} />
            {item.kind === 'kanji' && <TextField name="mnemonic" label="Mẹo nhớ" defaultValue={item.mnemonic} />}
            <Select name="topicId" label="Chủ đề" defaultValue={item.topicId}>
              {model.catalog.topics.filter((topic) => topic.level === item.level).map((topic) => <option key={topic.id} value={topic.id}>{topic.name}</option>)}
            </Select>
            <label><input type="checkbox" name="verified" defaultChecked={item.verified} /> Đã kiểm nghĩa tiếng Việt</label>
            <div><Button type="submit">Lưu mục từ</Button></div>
          </form>
          <h3>Lịch sử sửa</h3>
          {history.length ? <Table caption="Thay đổi mục từ" columns={[{ key: 'date', label: 'Thời gian' }, { key: 'action', label: 'Thao tác' }, { key: 'before', label: 'Nghĩa trước' }, { key: 'after', label: 'Nghĩa sau' }]} rows={history.map((event) => ({ ...event, date: formatTime.format(event.date) }))} /> : <p className={styles.hint}>Mục này chưa có lịch sử thay đổi mẫu.</p>}
        </section>
      )}
    </div>
  )
}

function ReportsPage({ view, model, role, href }) {
  const preset = view.preset
  const staff = role !== 'learner'
  const reports = model.catalog.reports.filter((report) => !staff || (role === 'admin') !== ['kanji', 'word'].includes(report.kind))
  return (
    <>
      {!staff && (
        <form className={styles.panel} onSubmit={(event) => model.submitReport(event, preset)}>
          <h2>Gửi báo lỗi</h2>
          {preset.target ? <p>Đối tượng báo lỗi · {dictionaryKinds[preset.kind]} · {preset.label || preset.target}</p> : (
            <>
              <Select name="kind" label="Loại nội dung">{Object.entries(dictionaryKinds).map(([kind, label]) => <option key={kind} value={kind}>{label}</option>)}</Select>
              <Select name="target" label="Mục từ cần báo lỗi" required>{model.catalog.entries.map((entry) => <option key={entry.id} value={entry.id}>{entry.text} · {entry.meaning}</option>)}</Select>
              <p className={styles.hint}>Để báo lỗi đề, câu hỏi hoặc ngữ pháp, mở mục đó rồi chọn Báo lỗi nội dung.</p>
            </>
          )}
          <TextField name="description" label="Mô tả lỗi" required maxLength={240} />
          <div><Button type="submit">Gửi báo lỗi</Button></div>
        </form>
      )}
      <section className={styles.panel}>
        <h2>{staff ? 'Hàng chờ báo lỗi' : 'Báo lỗi đã gửi'}</h2>
        {!reports.length && <AsyncState state="empty" title="Chưa có báo lỗi" />}
        <ul className={styles.list}>
          {reports.map((report) => (
            <li key={report.id} className={styles.listItem}>
              <div className={styles.row}><Badge>{report.status === 'OPEN' ? 'Chờ xử lý' : report.status === 'RESOLVED' ? 'Đã xử lý' : 'Đã bác bỏ'}</Badge><strong>{report.label}</strong></div>
              <p>{report.description}</p>
              {report.note && <p className={styles.hint}>Ghi chú · {report.note}</p>}
              {staff && report.status === 'OPEN' && (
                <form className={styles.form} onSubmit={(event) => model.resolveReport(event, report, event.nativeEvent.submitter?.value || 'DISMISSED')}>
                  <TextField name="note" label="Ghi chú xử lý" required maxLength={160} />
                  <div className={styles.row}>
                    <a href={role === 'admin' ? href('exams', 'moderation') : href('dictionary', 'editor')}>{role === 'admin' ? 'Mở hậu kiểm' : 'Mở biên tập'}</a>
                    <Button type="submit" value="RESOLVED">Đánh dấu đã xử lý</Button>
                    <Button type="submit" value="DISMISSED" variant="secondary">Bác bỏ</Button>
                  </div>
                </form>
              )}
            </li>
          ))}
        </ul>
      </section>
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

const previews = { topics: TopicPreview, import: ImportPage, editor: EditPage, reports: ReportsPage, resources: ResourcesPage }

function DictionaryPreview({ role, screen, href, onNotice }) {
  const model = useDictionary(role, onNotice)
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

export function DictionaryFlowPage({ role, screen = 'search', href, onNotice }) {
  if (!Object.hasOwn(allowed, screen)) return <AsyncState state="empty" title="Không tìm thấy màn từ điển" action={<a href={href('dictionary', 'search')}>Về từ điển</a>} />
  if (!allowed[screen].includes(role)) return <AsyncState state="forbidden" action={<a href={href('dictionary', 'search')}>Về từ điển</a>} />
  const Page = screen === 'search' ? PublicDictionarySearch : screen === 'topics' && role !== 'content-manager' ? PublicDictionaryTopics : screen === 'credits' ? CreditsPage : DictionaryPreview
  const preset = screen === 'reports' && role === 'learner' ? reportQuery(globalThis.location?.search) : null
  const liveReports = preset && (!preset.target || ['kanji', 'word'].includes(preset.kind))
  const liveReview = screen === 'reports' && role === 'content-manager'
  return (
    <div className={styles.flow}>
      <header>
        <h1>{titles[screen]}</h1>
        {screen === 'search' && <p className={styles.description}>Một chữ, nhiều điều để khám phá. Tìm bằng tiếng Nhật, romaji, nghĩa Việt hoặc âm Hán-Việt.</p>}
      </header>
      {liveReports ? <DictionaryReportsPage itemId={preset.target} href={href} /> :
        liveReview ? <DictionaryReportReviewPage href={href} /> : <Page role={role} screen={screen} href={href} onNotice={onNotice} />}
    </div>
  )
}
