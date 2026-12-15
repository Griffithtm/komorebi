import { useState } from 'react'
import { AsyncState, Badge, Button, TextField } from '../../../shared/ui/index.js'
import { dictionaryReportsPath, submitDictionaryReport } from '../api/catalogApi.js'
import { dictionaryKinds } from '../model/catalog.js'
import { useCatalogRequest } from '../model/useCatalogRequest.js'
import styles from './Dictionary.module.css'

const statusLabels = { OPEN: 'Chờ xử lý', RESOLVED: 'Đã xử lý', DISMISSED: 'Đã bác bỏ' }
const reportTime = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short', timeStyle: 'short' })

// kind, target, label lấy từ đường dẫn của nút "Báo lỗi" (reportHref). Backend tự kiểm nội dung có tồn tại và được thấy không.
function ReportForm({ kind, target, label, afterSubmit }) {
  const [state, setState] = useState({})

  async function submit(event) {
    event.preventDefault()
    if (state.pending || state.sent) return
    const description = String(new FormData(event.currentTarget).get('description') ?? '').trim()
    if (!description) {
      setState({ error: 'Nhập mô tả lỗi.' })
      return
    }

    setState({ pending: true })
    try {
      await submitDictionaryReport(kind, target, description)
      setState({ sent: true })
      afterSubmit()
    } catch (error) {
      setState({ error: error.message })
    }
  }

  return (
    <section className={styles.panel}>
      <h2>Gửi báo lỗi</h2>
      <p>{dictionaryKinds[kind]}{label && <> · <span lang="ja">{label}</span></>}</p>
      {state.sent ? <p role="status">Đã gửi báo lỗi.</p> : (
        <form className={styles.form} onSubmit={submit}>
          <TextField name="description" label="Mô tả lỗi" required maxLength={1000} error={state.error} />
          <div><Button type="submit" disabled={state.pending}>{state.pending ? 'Đang gửi…' : 'Gửi báo lỗi'}</Button></div>
        </form>
      )}
    </section>
  )
}

export function DictionaryReportsPage({ preset, href }) {
  const request = useCatalogRequest(dictionaryReportsPath)
  const reports = request.data?.items ?? []

  function reloadReports() {
    request.retry?.()
  }

  if (request.state === 'error' && request.error.status === 401)
    return <AsyncState state="forbidden" title="Đăng nhập để gửi và xem báo lỗi" action={<a href={href('account', 'login', 'guest')}>Đăng nhập</a>} />
  if (request.state === 'error' && request.error.status === 403)
    return <AsyncState state="forbidden" description={request.error.message} />

  return (
    <>
      {preset.target ? <ReportForm key={preset.kind + preset.target} {...preset} afterSubmit={reloadReports} />
        : <p><a href={href('dictionary', 'search')}>Tìm mục từ cần báo lỗi</a></p>}
      <section className={styles.panel}>
        <h2>Báo lỗi của tôi</h2>
        {request.state === 'loading' && !request.data && <AsyncState state="loading" />}
        {request.state === 'error' && <AsyncState state="error" description={request.error.message} action={<Button variant="secondary" onClick={request.retry}>Thử lại</Button>} />}
        {request.state === 'ready' && !reports.length && <AsyncState state="empty" title="Chưa có báo lỗi" />}
        {reports.length > 0 && (
          <ul className={styles.list}>{reports.map((report) => (
            <li key={report.id} className={styles.listItem}>
              <div className={styles.row}>
                <Badge>{statusLabels[report.status]}</Badge><Badge>{dictionaryKinds[report.item_kind.toLowerCase()]}</Badge>
                <strong lang="ja">{report.item_text}</strong>
              </div>
              <p>{report.description}</p>
              {report.handler_note && <p>{report.handler_note}</p>}
              <time dateTime={report.created_at} className={styles.hint}>{reportTime.format(new Date(report.created_at))}</time>
            </li>
          ))}</ul>
        )}
      </section>
    </>
  )
}
