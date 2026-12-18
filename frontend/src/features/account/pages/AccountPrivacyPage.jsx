import { useEffect, useState } from 'react'
import { AsyncState, Button, ButtonLink, Dialog, TextField } from '../../../shared/ui/index.js'
import { formatVietnamDateTime } from '../../../shared/lib/formatDate.js'
import { exportAccountData, getAccount, logout, requestDeletion } from '../api/accountApi.js'
import { downloadCsv } from '../model/csvExport.js'
import styles from './AccountFlow.module.css'

export function AccountPrivacyPage({ href }) {
  const [account, setAccount] = useState(null)
  const [exportData, setExportData] = useState(null)
  const [failure, setFailure] = useState(null)
  const [pending, setPending] = useState(false)
  const [notice, setNotice] = useState('')
  const [previewOpen, setPreviewOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [confirmEmail, setConfirmEmail] = useState('')
  const [reload, setReload] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setFailure(null)
    Promise.all([
      getAccount(controller.signal),
      exportAccountData().catch((err) => {
        if (err?.status === 401 || err?.status === 403) throw err
        return null
      }),
    ]).then(
      ([acc, exp]) => {
        if (controller.signal.aborted) return
        setAccount(acc)
        setExportData(exp)
      },
      (err) => {
        if (!controller.signal.aborted) setFailure(err)
      },
    )
    return () => controller.abort()
  }, [reload])

  if (failure?.status === 401 || failure?.status === 403) {
    return (
      <section className={styles.panel}>
        <AsyncState state="forbidden" description={failure.message}
          action={<ButtonLink href={href('account', 'login', 'guest')}>Đăng nhập</ButtonLink>} />
      </section>
    )
  }
  if (failure) {
    return (
      <section className={styles.panel}>
        <AsyncState state="error" description={failure.message}
          action={<Button variant="secondary" onClick={() => setReload((n) => n + 1)}>Thử lại</Button>} />
      </section>
    )
  }
  if (!account) {
    return (
      <section className={styles.panel}>
        <AsyncState state="loading" title="Đang tổng hợp dữ liệu cá nhân…" />
      </section>
    )
  }

  async function ensureExport() {
    if (exportData) return exportData
    setPending(true)
    try {
      const fresh = await exportAccountData()
      setExportData(fresh)
      return fresh
    } catch (err) {
      setFailure(err)
      return null
    } finally {
      setPending(false)
    }
  }

  async function handleOpenPreview() {
    const data = await ensureExport()
    if (data) setPreviewOpen(true)
  }

  async function handleDownloadJson() {
    const data = await ensureExport()
    if (!data) return
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'komorebi-account-data.json'
    link.click()
    URL.revokeObjectURL(url)
    setNotice('Đã tải bản sao lưu dữ liệu cá nhân (JSON).')
  }

  async function exportTableCsv(kind) {
    const data = await ensureExport()
    if (!data) return
    if (kind === 'mastery') {
      downloadCsv('komorebi-mastery.csv', ['Item ID', 'Mức thuộc', 'Ngày đến hạn', 'Cập nhật'],
        (data.mastery ?? []).map((m) => [m.item_id, m.mastery_level, m.due_on, m.updated_at]))
    } else if (kind === 'practice') {
      downloadCsv('komorebi-practice-attempts.csv', ['Attempt ID', 'Hoạt động', 'Item ID', 'Đạt', 'Lỗi nét', 'Gợi ý', 'XP', 'Thời điểm'],
        (data.practice_attempts ?? []).map((p) => [p.practice_attempt_id, p.activity, p.item_id, p.is_passed ?? '', p.stroke_error_count ?? '', p.used_hint ?? '', p.xp_awarded, p.practiced_at]))
    } else if (kind === 'exams') {
      downloadCsv('komorebi-exam-attempts.csv', ['Attempt ID', 'Exam ID', 'Chế độ', 'Trạng thái', 'Bắt đầu', 'Kết thúc', 'XP'],
        (data.exam_attempts ?? []).map((e) => [e.exam_attempt_id, e.exam_id, e.mode, e.status, e.started_at, e.finished_at ?? '', e.xp_awarded]))
    } else {
      downloadCsv('komorebi-submissions.csv', ['Assignment ID', 'Classroom ID', 'Trạng thái', 'Nộp lúc', 'Nhận xét GV'],
        (data.submissions ?? []).map((s) => [s.assignment_id, s.classroom_id, s.status, s.submitted_at ?? '', s.teacher_comment ?? '']))
    }
    setNotice('Đã xuất bảng dữ liệu ra tệp CSV.')
  }

  async function submitDeletion(event) {
    event.preventDefault()
    setPending(true)
    setNotice('')
    try {
      await requestDeletion()
      await logout()
      setDeleteOpen(false)
      globalThis.location.assign(href('account', 'login', 'guest'))
    } catch (err) {
      setDeleteOpen(false)
      setFailure(err)
    } finally {
      setPending(false)
    }
  }

  const emailMatched = confirmEmail.trim().toLowerCase() === String(account.email ?? '').toLowerCase()
  const masteryCount = exportData?.mastery?.length ?? 0
  const practiceCount = exportData?.practice_attempts?.length ?? 0
  const examCount = exportData?.exam_attempts?.length ?? 0
  const submissionCount = exportData?.submissions?.length ?? 0

  return (
    <div className={styles.flow}>
      {notice && <p role="status" className={styles.success}>{notice}</p>}

      <section className={styles.metricsGrid} aria-label="Tổng quan dữ liệu cá nhân">
        <article className={styles.metricCard}>
          <p className={styles.meta}>Mục đã ghi nhận (Mastery)</p>
          <p className={styles.metricValue}>{masteryCount}</p>
          <Button type="button" variant="secondary" className={styles.metricAction}
            disabled={pending || !masteryCount} onClick={() => exportTableCsv('mastery')}>Xuất CSV</Button>
        </article>
        <article className={styles.metricCard}>
          <p className={styles.meta}>Lượt luyện tập</p>
          <p className={styles.metricValue}>{practiceCount}</p>
          <Button type="button" variant="secondary" className={styles.metricAction}
            disabled={pending || !practiceCount} onClick={() => exportTableCsv('practice')}>Xuất CSV</Button>
        </article>
        <article className={styles.metricCard}>
          <p className={styles.meta}>Lượt thi JLPT</p>
          <p className={styles.metricValue}>{examCount}</p>
          <Button type="button" variant="secondary" className={styles.metricAction}
            disabled={pending || !examCount} onClick={() => exportTableCsv('exams')}>Xuất CSV</Button>
        </article>
        <article className={styles.metricCard}>
          <p className={styles.meta}>Bài nộp lớp học</p>
          <p className={styles.metricValue}>{submissionCount}</p>
          <Button type="button" variant="secondary" className={styles.metricAction}
            disabled={pending || !submissionCount} onClick={() => exportTableCsv('submissions')}>Xuất CSV</Button>
        </article>
      </section>

      <section className={styles.panel} aria-label="Sao lưu dữ liệu cá nhân">
        <h2>1. Xem trước &amp; Tải bản sao lưu (FR-109)</h2>
        <p className={styles.meta}>
          Dữ liệu được chụp nhất quán trong 1 transaction RepeatableRead lúc{' '}
          {exportData?.exported_at ? formatVietnamDateTime(exportData.exported_at) : '—'}.
        </p>
        <div className={styles.controls}>
          <Button type="button" variant="secondary" onClick={handleOpenPreview} disabled={pending}>Xem trước JSON</Button>
          <Button type="button" onClick={handleDownloadJson} disabled={pending}>Tải dữ liệu tổng hợp (JSON)</Button>
        </div>
      </section>

      <section className={styles.panel} aria-label="Yêu cầu xóa tài khoản">
        <h2>2. Yêu cầu xóa tài khoản · Hàng đợi 30 ngày (BR-10)</h2>
        <p className={styles.meta}>
          Khuyên bạn tải bản sao lưu trước khi tiếp tục. Tài khoản sẽ chuyển sang PENDING_DELETION trong 30 ngày
          (có thể đăng nhập lại để hủy) trước khi AccountPurgeJob xóa trắng 8 cột cá nhân.
        </p>
        <div className={styles.controls}>
          <Button type="button" variant="danger" disabled={pending}
            onClick={() => { setConfirmEmail(''); setDeleteOpen(true) }}>Yêu cầu xóa tài khoản</Button>
          <ButtonLink variant="text" href={href('account', 'profile', account.role === 'TEACHER' ? 'teacher' : 'learner')}>
            Quay lại Hồ sơ
          </ButtonLink>
        </div>
      </section>

      <Dialog open={previewOpen} onClose={() => setPreviewOpen(false)}
        title="Xem trước dữ liệu cá nhân (JSON)"
        description="Bản chụp nhất quán 5 bảng từ GET /api/v1/account/me?view=FULL.">
        {exportData && <pre className={styles.jsonPreview}>{JSON.stringify(exportData, null, 2)}</pre>}
        <div className={styles.controls}>
          <Button type="button" variant="secondary" onClick={() => setPreviewOpen(false)}>Đóng</Button>
          <Button type="button" onClick={handleDownloadJson} disabled={pending}>Tải tệp JSON</Button>
        </div>
      </Dialog>

      <Dialog open={deleteOpen} onClose={() => setDeleteOpen(false)}
        title="Xác nhận yêu cầu xóa tài khoản"
        description={`Nhập chính xác email ${account.email} để xác nhận đưa tài khoản vào hàng đợi xóa 30 ngày.`}>
        <form className={styles.form} onSubmit={submitDeletion}>
          <TextField label="Nhập lại email của bạn" type="email" value={confirmEmail}
            onChange={(event) => setConfirmEmail(event.currentTarget.value)} required />
          <div className={styles.controls}>
            <Button type="button" variant="secondary" onClick={() => setDeleteOpen(false)} disabled={pending}>Giữ tài khoản</Button>
            <Button type="submit" variant="danger" disabled={pending || !emailMatched}>Gửi yêu cầu xóa</Button>
          </div>
        </form>
      </Dialog>
    </div>
  )
}
