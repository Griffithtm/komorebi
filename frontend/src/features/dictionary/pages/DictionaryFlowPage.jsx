import { AsyncState, Badge, Button, Select, TextField } from '../../../shared/ui/index.js'
import { reportQuery } from '../model/catalog.js'
import { useDictionary } from '../model/useDictionary.js'
import { DictionaryDashboardPage } from './DictionaryDashboardPage.jsx'
import { DictionaryEditorPage } from './DictionaryEditorPage.jsx'
import { DictionaryImportPage } from './DictionaryImportPage.jsx'
import { DictionaryReportsPage } from './DictionaryReportsPage.jsx'
import { DictionaryTopicManagePage } from './DictionaryTopicManagePage.jsx'
import { DictionaryReportReviewPage } from './DictionaryReportReviewPage.jsx'
import { PublicDictionarySearch, PublicDictionaryTopics } from './PublicDictionaryPage.jsx'
import styles from './Dictionary.module.css'

const allowed = {
  dashboard: ['content-manager'],
  search: ['guest', 'learner', 'teacher', 'content-manager', 'admin'],
  topics: ['learner', 'teacher', 'content-manager'],
  import: ['content-manager'],
  editor: ['content-manager'],
  reports: ['learner', 'content-manager', 'admin'],
  credits: ['guest', 'learner', 'teacher', 'content-manager', 'admin'],
  resources: ['guest', 'learner', 'teacher', 'content-manager', 'admin'],
}

const titles = {
  dashboard: 'Tổng quan biên tập',
  search: 'Tra cứu',
  topics: 'Chủ đề học',
  import: 'Nhập nội dung từ điển',
  editor: 'Biên tập mục từ',
  reports: 'Báo lỗi nội dung',
  credits: 'Nguồn và giấy phép',
  resources: 'Tài nguyên tham khảo',
}

function CreditsPage() {
  return (
    <article className={styles.panel}>
      <h2>Thông tin nguồn dữ liệu</h2>
      <p>Câu ví dụ từ điển hiển thị nguồn ngay dưới từng câu.</p>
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

// Tài nguyên tham khảo vẫn là bản xem trước lưu trong trình duyệt (chưa có API).
function ResourcesPreview({ role }) {
  const model = useDictionary(role)
  return (
    <>
      <p className={styles.hint}>Bản xem trước. Dữ liệu trên màn này được lưu trong trình duyệt.</p>
      <ResourcesPage model={model} role={role} />
      <p className={styles.notice} role="status">{model.feedback}</p>
    </>
  )
}

const pages = { dashboard: DictionaryDashboardPage, search: PublicDictionarySearch, topics: PublicDictionaryTopics, credits: CreditsPage, import: DictionaryImportPage, editor: DictionaryEditorPage, resources: ResourcesPreview }

export function DictionaryFlowPage({ role, screen = 'search', href }) {
  if (!Object.hasOwn(allowed, screen)) return <AsyncState state="empty" title="Không tìm thấy màn từ điển" action={<a href={href('dictionary', 'search')}>Về từ điển</a>} />
  if (!allowed[screen].includes(role)) return <AsyncState state="forbidden" action={<a href={href('dictionary', 'search')}>Về từ điển</a>} />
  const Page = screen === 'topics' && role === 'content-manager' ? DictionaryTopicManagePage : pages[screen]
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
