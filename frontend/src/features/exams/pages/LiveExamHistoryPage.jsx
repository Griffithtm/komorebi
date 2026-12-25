import { useEffect, useState } from 'react'
import { AsyncState, Badge, Button, Table, TextField } from '../../../shared/ui/index.js'
import { listExamAttempts } from '../api/examAttemptsApi.js'
import { attemptHref, examModes, examStates } from '../model/liveExam.js'
import styles from './ExamsFlowPage.module.css'

const dateFormatter = new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh',
})
const columns = [
  { key: 'title', label: 'Đề' }, { key: 'mode', label: 'Chế độ' }, { key: 'started', label: 'Bắt đầu' },
  { key: 'status', label: 'Trạng thái' }, { key: 'score', label: 'Điểm', numeric: true },
  { key: 'best', label: 'Cao nhất', numeric: true }, { key: 'action', label: 'Mở' },
]
const pageSize = 5

export function LiveExamHistoryPage({ href }) {
  const [revision, setRevision] = useState(0)
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [outcome, setOutcome] = useState(null)
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    listExamAttempts({ signal }).then(
      (items) => { if (!signal.aborted) setOutcome({ revision, items }) },
      (error) => { if (!signal.aborted) setOutcome({ revision, error }) },
    )
    return () => controller.abort()
  }, [revision])

  const loading = outcome?.revision !== revision
  const result = loading ? null : outcome
  const error = result?.error
  const normalize = (value) => String(value).toLocaleLowerCase('vi').normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd')
  const matches = result?.items?.filter((attempt) => normalize(attempt.exam_title).includes(normalize(query.trim())))
  const pageCount = Math.max(1, Math.ceil((matches?.length ?? 0) / pageSize))
  const currentPage = Math.min(page, pageCount)
  const rows = matches?.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((attempt) => ({
    id: attempt.id,
    title: <div className={styles.historyTitle}><strong>{attempt.exam_title}</strong><small className={styles.detail}>{attempt.level}</small></div>,
    mode: examModes[attempt.mode],
    started: <time dateTime={attempt.started_at}>{dateFormatter.format(new Date(attempt.started_at))}</time>,
    status: <Badge tone={attempt.status === 'SUBMITTED' ? 'success' : attempt.status === 'IN_PROGRESS' ? 'warning' : 'neutral'}>{examStates[attempt.status]}</Badge>,
    score: attempt.total_score == null ? '—' : attempt.total_score + '/180',
    best: attempt.best_score == null ? '—' : attempt.best_score + '/180',
    action: attempt.status === 'ABANDONED' ? '—' : <a className={styles.link} href={attemptHref(href, attempt.id)}>
      {attempt.status === 'IN_PROGRESS' ? 'Tiếp tục làm đề' : 'Xem kết quả'}
    </a>,
  }))
  return (
    <div className={styles.shell + ' ' + styles.historyPage}>
      <header className={styles.titleRow}>
        <div className={styles.heading}>
          <h1>Những lần thử sức</h1>
          <p>Xem lại kết quả và tiếp tục những lượt còn đang làm.</p>
        </div>
        <a className={styles.secondaryLink} href={href('exams', 'catalog')}>Tìm một đề mới</a>
      </header>
      <section className={styles.panel} aria-label="Lượt làm đề của tôi" aria-busy={loading}>
        <TextField type="search" label="Tìm theo tên đề" value={query} onChange={(event) => {
          setQuery(event.target.value); setPage(1)
        }} />
        {loading && <AsyncState state="loading" title="Đang tải lịch sử…" />}
        {error?.status === 401 && <AsyncState state="forbidden" title="Đăng nhập để xem lịch sử"
          action={<a href={href('account', 'login', 'guest')}>Đăng nhập</a>} />}
        {error?.status === 403 && <AsyncState state="forbidden" />}
        {error && ![401, 403].includes(error.status) && <AsyncState state="error"
          description={error.message} action={<Button variant="secondary" onClick={() => setRevision((count) => count + 1)}>Thử lại</Button>} />}
        {rows?.length === 0 && <AsyncState state="empty" title={query.trim() && result.items.length
          ? 'Không tìm thấy đề phù hợp' : 'Bạn chưa có lượt làm đề'} />}
        {Boolean(rows?.length) && <div className={styles.tableRegion}>
          <Table caption="Lịch sử làm đề cá nhân" columns={columns} rows={rows} />
        </div>}
        {pageCount > 1 && <nav className={styles.row} aria-label="Phân trang lịch sử">
          <Button variant="secondary" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>Trang trước</Button>
          <span role="status">Trang {currentPage} / {pageCount}</span>
          <Button variant="secondary" disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)}>Trang sau</Button>
        </nav>}
      </section>
    </div>
  )
}
