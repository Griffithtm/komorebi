import { useEffect, useState } from 'react'
import { AsyncState, Badge, Button } from '../../../shared/ui/index.js'
import { listExamAttempts } from '../api/examAttemptsApi.js'
import { attemptHref, examModes, examStates } from '../model/liveExam.js'
import styles from './ExamsFlowPage.module.css'

const dateFormatter = new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh',
})

export function LiveExamHistoryPage({ href }) {
  const [revision, setRevision] = useState(0)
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
  return (
    <div className={styles.shell}>
      <header className={styles.heading}>
        <h1>Lịch sử làm đề</h1>
        <a className={styles.link} href={href('exams', 'catalog')}>Về kho đề</a>
      </header>
      <section className={styles.panel} aria-label="Lượt làm đề của tôi" aria-busy={loading}>
        {loading && <AsyncState state="loading" title="Đang tải lịch sử…" />}
        {error?.status === 401 && <AsyncState state="forbidden" title="Đăng nhập để xem lịch sử"
          action={<a href={href('account', 'login', 'guest')}>Đăng nhập</a>} />}
        {error?.status === 403 && <AsyncState state="forbidden" />}
        {error && ![401, 403].includes(error.status) && <AsyncState state="error"
          description={error.message} action={<Button variant="secondary" onClick={() => setRevision((count) => count + 1)}>Thử lại</Button>} />}
        {result?.items?.length === 0 && <AsyncState state="empty" title="Bạn chưa có lượt làm đề" />}
        {result?.items?.map((attempt) => <article className={styles.entry} key={attempt.id}>
          <h2>{attempt.exam_title}</h2>
          <div className={styles.row}>
            <Badge>{attempt.level}</Badge><Badge>{examModes[attempt.mode]}</Badge><Badge>{examStates[attempt.status]}</Badge>
          </div>
          <p>Bắt đầu <time dateTime={attempt.started_at}>{dateFormatter.format(new Date(attempt.started_at))}</time></p>
          {attempt.total_score !== null && <p>Điểm lượt này {attempt.total_score}/180</p>}
          {attempt.best_score !== null && <p>Điểm cao nhất của đề {attempt.best_score}/180</p>}
          {attempt.status !== 'ABANDONED' && <a className={styles.link} href={attemptHref(href, attempt.id)}>
            {attempt.status === 'IN_PROGRESS' ? 'Tiếp tục làm đề' : 'Xem kết quả'}
          </a>}
        </article>)}
      </section>
    </div>
  )
}
