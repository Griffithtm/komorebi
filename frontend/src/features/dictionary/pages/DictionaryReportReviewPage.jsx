import { useState } from 'react'
import { AsyncState, Badge, Button, Select, TextField } from '../../../shared/ui/index.js'
import { dictionaryDetailPath, dictionaryReviewPath, dictionaryReviewQueuePath, handleDictionaryReport } from '../api/catalogApi.js'
import { useCatalogRequest } from '../model/useCatalogRequest.js'
import styles from './Dictionary.module.css'

const labels = { OPEN: 'Chờ xử lý', RESOLVED: 'Đã sửa', DISMISSED: 'Đã bác bỏ' }

function RequestIssue({ request, href }) {
  if (request.state === 'loading') return <AsyncState state="loading" />
  if (request.error?.status === 401)
    return <AsyncState state="forbidden" title="Đăng nhập bằng tài khoản biên tập" action={<a href={href('account', 'login', 'guest')}>Đăng nhập</a>} />
  if (request.error?.status === 403) return <AsyncState state="forbidden" description={request.error.message} />
  return request.error && <AsyncState state="error" description={request.error.message} action={<Button variant="secondary" onClick={request.retry}>Thử lại</Button>} />
}

function ReviewForm({ report, onHandled }) {
  const meaning = useCatalogRequest(dictionaryDetailPath(report.item_id))
  const [action, setAction] = useState('DISMISSED')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    if (saving) return
    const values = Object.fromEntries(new FormData(event.currentTarget))
    const note = values.note.trim()
    const correctedMeaning = values.meaning?.trim()
    if (!note || (action === 'RESOLVED' && !correctedMeaning)) {
      setError('Nhập ghi chú và điền nghĩa mới nếu cần sửa.')
      return
    }

    setSaving(true)
    setError('')
    try {
      const handled = await handleDictionaryReport(report.id, {
        status: action, handler_note: note, corrected_meaning_vi: correctedMeaning ?? null,
      })
      onHandled(handled)
    } catch (failure) {
      setError(failure.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className={styles.form} onSubmit={submit}>
      <Select label="Kết quả xử lý" value={action} disabled={saving} onChange={(event) => setAction(event.target.value)}>
        <option value="DISMISSED">Bác bỏ báo lỗi</option>
        <option value="RESOLVED">Sửa nghĩa tiếng Việt chính</option>
      </Select>
      {action === 'RESOLVED' && (
        <TextField name="meaning" label="Nghĩa tiếng Việt mới" hint={meaning.data?.item.meaning_vi ? `Nghĩa hiện tại: ${meaning.data.item.meaning_vi}` : undefined} required maxLength={200} disabled={saving} />
      )}
      <TextField name="note" label="Ghi chú gửi người báo lỗi" required maxLength={1000} disabled={saving} />
      {error && <p role="alert">{error}</p>}
      <div><Button type="submit" disabled={saving}>{saving ? 'Đang lưu…' : 'Lưu kết quả'}</Button></div>
    </form>
  )
}

function ReviewDetail({ id, href, onHandled }) {
  const request = useCatalogRequest(dictionaryReviewPath(id))
  const [handled, setHandled] = useState(null)
  const report = handled ?? request.data

  function finish(result) {
    setHandled(result)
    onHandled()
  }

  return (
    <section className={styles.panel} aria-label="Chi tiết báo lỗi">
      {!id && <AsyncState state="empty" title="Chọn báo lỗi để xem chi tiết" />}
      <RequestIssue request={request} href={href} />
      {report && (
        <>
          <div className={styles.row}><Badge>{labels[report.status]}</Badge><strong lang="ja">{report.item_text}</strong></div>
          <p>{report.description}</p>
          {report.handler_note && <p>{report.handler_note}</p>}
          {report.status === 'OPEN' && <ReviewForm report={report} onHandled={finish} />}
          {handled && <p role="status">Đã lưu kết quả và thông báo cho người gửi.</p>}
        </>
      )}
    </section>
  )
}

export function DictionaryReportReviewPage({ href }) {
  const request = useCatalogRequest(dictionaryReviewQueuePath)
  const [selected, setSelected] = useState(null)
  const reports = request.data?.items ?? []

  return (
    <div className={styles.columns}>
      <section className={styles.panel}>
        <h2>Hàng chờ Kanji và từ vựng</h2>
        <RequestIssue request={request} href={href} />
        {request.state === 'ready' && reports.length === 0 && <AsyncState state="empty" title="Chưa có báo lỗi cần xử lý" />}
        {reports.length > 0 && (
          <ul className={styles.list}>{reports.map((report) => (
            <li className={styles.listItem} key={report.id}>
              <button type="button" className={styles.linkButton} aria-current={selected === report.id} onClick={() => setSelected(report.id)}>
                <strong lang="ja">{report.item_text}</strong><span> · Báo lỗi #{report.id}</span>
              </button>
              <p>{report.description}</p>
            </li>
          ))}</ul>
        )}
      </section>
      {![401, 403].includes(request.error?.status) && <ReviewDetail key={selected} id={selected} href={href} onHandled={request.retry} />}
    </div>
  )
}
