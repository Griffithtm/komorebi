import { AsyncState, Badge, Button, Select } from '../../../shared/ui/index.js'
import { examSections } from '../model/liveExam.js'
import { useExamStart } from '../model/useExamStart.js'
import { usePublishedExams } from '../model/usePublishedExams.js'
import styles from './ExamsFlowPage.module.css'

const types = { FULL: 'Đầy đủ', SHORT: 'Rút gọn' }
export function PublishedExamCatalogPage({ href }) {
  const model = usePublishedExams()
  const { start, busy, error: actionError } = useExamStart(href)

  return (
    <div className={styles.shell}>
      <header className={styles.heading}>
        <h1>Kho đề JLPT</h1>
        <p>Chọn đề để luyện hoặc thi thử theo từng phần.</p>
        <a className={styles.link} href={href('exams', 'history')}>Xem lịch sử và tiếp tục lượt đang làm</a>
      </header>
      <section className={styles.panel} aria-label="Danh sách đề" aria-busy={model.loading}>
        <div className={styles.grid}>
          <Select label="Cấp JLPT" value={model.level} onChange={model.changeLevel}><option>N5</option><option>N4</option></Select>
          <Select label="Loại đề" value={model.examType} onChange={model.changeExamType}>
            <option value="">Tất cả</option>
            {Object.entries(types).map(([code, title]) => <option value={code} key={code}>{title}</option>)}
          </Select>
        </div>
        {model.loading && <AsyncState state="loading" title="Đang tải kho đề…" />}
        {model.error && <CatalogError error={model.error} href={href} retry={model.retry} />}
        {actionError && (actionError.status === 401
          ? <CatalogError error={actionError} href={href} />
          : <AsyncState state="error" title="Không thể mở lượt làm đề" description={actionError.message} />)}
        {model.items?.length === 0 && <AsyncState state="empty" title="Chưa có đề đã đăng phù hợp" />}
        {model.items?.map((item) => <article className={styles.entry} key={item.id}>
          <h2>{item.title}</h2>
          <div className={styles.row}>
            <Badge>{item.level}</Badge>
            <Badge>{types[item.exam_type]}</Badge>
            {!item.reviewed && <Badge>Chưa hậu kiểm</Badge>}
          </div>
          <ul>
            {item.sections.map((section) => <li key={section.code}>
              {examSections[section.code]} · {section.question_count} câu · {section.minutes} phút
            </li>)}
          </ul>
          <div className={styles.row}>
            <Button variant="secondary" disabled={busy} onClick={() => start(item.id, 'PRACTICE')}>Luyện đề</Button>
            <Button disabled={busy} onClick={() => start(item.id, 'MOCK')}>Thi thử</Button>
          </div>
        </article>)}
      </section>
    </div>
  )
}

function CatalogError({ error, href, retry }) {
  if (error.status === 401)
    return <AsyncState state="forbidden" title="Đăng nhập để xem kho đề"
      action={<a href={href('account', 'login', 'guest')}>Đăng nhập</a>} />
  if (error.status === 403) return <AsyncState state="forbidden" />
  return <AsyncState state="error" title="Không thể tải kho đề" description={error.message}
    action={<Button variant="secondary" onClick={retry}>Thử lại</Button>} />
}
