import { useState } from 'react'
import { AsyncState, Badge, Button, Dialog, Select, TextField } from '../../../shared/ui/index.js'
import { myDictionaryReportsPath, editMyDictionaryReport, withdrawMyDictionaryReport, submitDictionaryReport } from '../api/catalogApi.js'
import { dictionaryKinds } from '../model/catalog.js'
import { useCatalogRequest } from '../model/useCatalogRequest.js'
import styles from './Dictionary.module.css'

const statusLabels = { OPEN: 'Chờ xử lý', RESOLVED: 'Đã xử lý', DISMISSED: 'Đã bác bỏ' }
const reportTime = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short', timeStyle: 'short' })

// kind, target, label lấy từ đường dẫn của nút "Báo lỗi" (reportHref). Backend tự kiểm nội dung có tồn tại và được thấy không.
function ReportForm({ kind, target, label, afterSubmit, disabled }) {
  const [state, setState] = useState({})

  async function submit(event) {
    event.preventDefault()
    if (disabled || state.pending || state.sent) return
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
          <TextField name="description" label="Mô tả lỗi" required maxLength={1000} disabled={disabled || state.pending} error={state.error} />
          <div><Button type="submit" disabled={disabled || state.pending}>{state.pending ? 'Đang gửi…' : 'Gửi báo lỗi'}</Button></div>
        </form>
      )}
    </section>
  )
}

export function DictionaryReportsPage({ preset, href }) {
  const [status, setStatus] = useState(() => new URLSearchParams(globalThis.location?.search).get('status') ?? '')
  const [active, setActive] = useState(null)
  const request = useCatalogRequest(myDictionaryReportsPath(status))
  const reports = request.data?.items ?? []

  // BR-21: không đổi bộ lọc giữa lúc nhập sửa hoặc xác nhận rút.
  function filterStatus(value) {
    const url = new URL(globalThis.location.href)
    if (value) url.searchParams.set('status', value)
    else url.searchParams.delete('status')
    globalThis.history.replaceState(null, '', url)
    setStatus(value)
  }

  function reloadReports() {
    request.retry?.()
  }

  if (request.state === 'error' && request.error.status === 401)
    return <AsyncState state="forbidden" title="Đăng nhập để gửi và xem báo lỗi" action={<a href={href('account', 'login', 'guest')}>Đăng nhập</a>} />
  if (request.state === 'error' && request.error.status === 403)
    return <AsyncState state="forbidden" description={request.error.message} />

  return (
    <>
      {preset.target ? <ReportForm key={preset.kind + preset.target} {...preset} disabled={Boolean(active) || request.state !== 'ready'} afterSubmit={reloadReports} />
        : <p><a href={href('dictionary', 'search')}>Tìm mục từ cần báo lỗi</a></p>}
      <section className={styles.panel}>
        <h2>Báo lỗi của tôi</h2>
        <Select label="Trạng thái báo lỗi" value={status} disabled={Boolean(active)} onChange={(event) => filterStatus(event.target.value)}>
          <option value="">Tất cả</option><option value="OPEN">Chờ xử lý</option><option value="RESOLVED">Đã xử lý</option><option value="DISMISSED">Đã bác bỏ</option>
        </Select>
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
              {report.status === 'OPEN' && <OwnReportActions report={report} disabled={request.state !== 'ready' || Boolean(active) && active !== report.id} onActive={(value) => setActive(value ? report.id : null)} onSaved={reloadReports} />}
              <time dateTime={report.created_at} className={styles.hint}>{reportTime.format(new Date(report.created_at))}</time>
            </li>
          ))}</ul>
        )}
      </section>
    </>
  )
}

// BR-21: chỉ sửa/rút OPEN, giữ bản nhập khi lỗi, rút cần xác nhận.
function OwnReportActions({ report, disabled, onActive, onSaved }) {
  const [mode, setMode] = useState('')
  const [state, setState] = useState({})

  // BR-21: khóa bộ lọc trong lúc sửa, đóng hộp thoại vẫn chờ yêu cầu đang gửi xong.
  function open(value) {
    if (state.saving) {
      if (!value) setMode('')
      return
    }
    setMode(value)
    setState({})
    onActive(Boolean(value))
  }

  // BR-21: thành công mới tải lại; lỗi giữ biểu mẫu sửa.
  async function save(event) {
    event?.preventDefault()
    if (state.saving) return
    const description = event ? new FormData(event.currentTarget).get('description') : null
    setState({ saving: true })
    try {
      if (mode === 'edit') await editMyDictionaryReport(report.id, description)
      else await withdrawMyDictionaryReport(report.id)
      setState({ notice: mode === 'edit' ? 'Đã sửa mô tả.' : 'Đã rút báo lỗi.' })
      setMode('')
      onActive(false)
      onSaved()
    } catch (error) {
      setState({ error: error.message })
      if (mode === 'withdraw') onActive(false)
    }
  }

  return <div className={styles.flow}>
    {!mode && <div className={styles.row}>
      <Button variant="secondary" disabled={disabled || state.saving} onClick={() => open('edit')}>Sửa</Button>
      <Button variant="text" disabled={disabled || state.saving} onClick={() => open('withdraw')}>Rút</Button>
    </div>}
    {mode === 'edit' && <form className={styles.form} onSubmit={save}>
      <TextField name="description" label="Mô tả lỗi" defaultValue={report.description} required maxLength={1000} disabled={state.saving} />
      <div className={styles.row}><Button type="submit" disabled={state.saving}>Lưu mô tả</Button><Button variant="secondary" disabled={state.saving} onClick={() => open('')}>Hủy</Button></div>
    </form>}
    {state.error && <p role="alert">{state.error}</p>}
    {state.notice && <p role="status">{state.notice}</p>}
    <Dialog open={mode === 'withdraw'} onClose={() => open('')} title="Rút báo lỗi" description="Bạn muốn rút báo lỗi này? Báo lỗi sẽ bị xóa khỏi danh sách.">
      {state.error && <p role="alert">{state.error}</p>}
      <Button disabled={state.saving || disabled} onClick={() => save()}>Xác nhận rút</Button>
      <Button variant="secondary" disabled={state.saving} onClick={() => open('')}>Hủy</Button>
    </Dialog>
  </div>
}
