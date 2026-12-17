import { useState } from 'react'
import { AsyncState, Badge, Button, Select, TextField } from '../../../shared/ui/index.js'
import { examSections } from '../model/liveExam.js'
import { useExamStart } from '../model/useExamStart.js'
import { usePublishedExams } from '../model/usePublishedExams.js'
import styles from './ExamsFlowPage.module.css'

const types = { SHORT: 'Rút gọn', FULL: 'Đầy đủ' }

export function PublishedExamCatalogPage({ href }) {
  const model = usePublishedExams()
  const [search, setSearch] = useState('')
  const [exam, setExam] = useState(null)
  const [mode, setMode] = useState('PRACTICE')
  const { start, busy, error: actionError, clearError } = useExamStart(href)
  const query = search.trim().toLocaleLowerCase('vi')
  const items = model.items?.filter((item) => (item.title + ' ' + item.level).toLocaleLowerCase('vi').includes(query))

  if (exam) return (
    <div className={styles.shell + ' ' + styles.catalogPage}>
      <header className={styles.titleRow}>
        <h1>{exam.title}</h1>
        <Button variant="secondary" onClick={() => setExam(null)} disabled={busy}>Về kho đề</Button>
      </header>
      <div className={styles.overview}>
        <section className={styles.panel}>
          <div className={styles.row}><Badge>{exam.level}</Badge><Badge>{types[exam.exam_type]}</Badge></div>
          <h2>Cấu trúc đề</h2>
          <ul className={styles.sectionList}>
            {exam.sections.map((section) => <li className={styles.entry} key={section.code}>
              <h3>{examSections[section.code]}</h3>
              <p>{section.question_count} câu · {section.minutes} phút</p>
            </li>)}
          </ul>
          <p className={styles.detail}>Điểm luyện tập, không phải điểm JLPT chính thức.</p>
        </section>
        <section className={styles.panel}>
          <h2>Chọn chế độ làm đề</h2>
          <fieldset className={styles.modeChoices} disabled={busy}>
            <legend>Chế độ</legend>
            <label className={styles.radio}>
              <input type="radio" name="exam-mode" value="PRACTICE" checked={mode === 'PRACTICE'} onChange={() => setMode('PRACTICE')} />
              Luyện đề · không tính giờ, có giải thích sau mỗi câu
            </label>
            <label className={styles.radio}>
              <input type="radio" name="exam-mode" value="MOCK" checked={mode === 'MOCK'} onChange={() => setMode('MOCK')} />
              Thi thử · tính giờ theo từng phần, xem đáp án sau khi nộp cả đề
            </label>
          </fieldset>
          <Button disabled={busy} onClick={() => start(exam.id, mode)}>Bắt đầu làm đề</Button>
          {actionError && (actionError.status === 401
            ? <CatalogError error={actionError} href={href} />
            : <AsyncState state="error" title="Không thể mở lượt làm đề" description={actionError.message} />)}
        </section>
      </div>
    </div>
  )

  return (
    <div className={styles.shell + ' ' + styles.catalogPage}>
      <header className={styles.titleRow}>
        <div className={styles.heading}>
          <h1>Kho đề JLPT</h1>
          <p>Luyện theo nhịp riêng, hoặc thử sức trong một phiên có giờ.</p>
        </div>
        <a className={styles.secondaryLink} href={href('exams', 'history')}>Lịch sử làm đề</a>
      </header>
      <section className={styles.shell} aria-label="Danh sách đề" aria-busy={model.loading}>
        <div className={styles.catalogFilters}>
          <Select label="Cấp JLPT" value={model.level} onChange={model.changeLevel}>
            <option value="">Tất cả</option><option>N5</option><option>N4</option>
          </Select>
          <Select label="Loại đề" value={model.examType} onChange={model.changeExamType}>
            <option value="">Tất cả</option>
            {Object.entries(types).map(([code, title]) => <option value={code} key={code}>{title}</option>)}
          </Select>
          <TextField type="search" label="Tìm đề JLPT" value={search} onChange={(event) => setSearch(event.target.value)} />
        </div>
        {model.loading && <AsyncState state="loading" title="Đang tải kho đề…" />}
        {model.error && <CatalogError error={model.error} href={href} retry={model.retry} />}
        {items?.length === 0 && <AsyncState state="empty" title="Chưa có đề phù hợp" />}
        {Boolean(items?.length) && <div className={styles.browseGrid}>
          {items.map((item) => <article className={styles.panel + ' ' + styles.examCard} key={item.id}>
            <div className={styles.row}>
              <Badge>{item.level} · {types[item.exam_type]}</Badge>
              <Badge tone={item.reviewed ? 'success' : 'warning'}>{item.reviewed ? 'Đã hậu kiểm' : 'Chưa hậu kiểm'}</Badge>
            </div>
            <h2>{item.title}</h2>
            <p>{item.sections.reduce((total, section) => total + section.question_count, 0)} câu · {item.sections.length} phần · {item.sections.reduce((total, section) => total + section.minutes, 0)} phút</p>
            <Button onClick={() => {
              clearError()
              setMode('PRACTICE')
              setExam(item)
            }}>Xem thông tin đề</Button>
          </article>)}
        </div>}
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
