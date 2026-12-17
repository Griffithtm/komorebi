import { useEffect, useRef, useState } from 'react'
import { AsyncState, Badge, Button, ButtonLink, Dialog, Table, TextField } from '../../../shared/ui/index.js'
import { formatVietnamDateTime } from '../../../shared/lib/formatDate.js'
import { importContentManagersCsv, listAuditLogs } from '../api/adminApi.js'
import { downloadCsv } from '../model/csvExport.js'
import { buildCsvFileFromRows, groupCsvImportBatches, parseCsvContent } from '../model/csvImportHelpers.js'
import styles from './AccountFlow.module.css'

const stagingColumns = [
  { key: 'line', label: 'STT' },
  { key: 'full_name', label: 'Họ tên' },
  { key: 'email', label: 'Email' },
  { key: 'password', label: 'Mật khẩu tạm' },
  { key: 'status', label: 'Trạng thái' },
  { key: 'actions', label: 'Xóa' },
]

const batchColumns = [
  { key: 'at', label: 'Thời gian (UTC+7)' },
  { key: 'actor', label: 'Người nhập' },
  { key: 'count', label: 'Số Biên tập viên', align: 'right' },
  { key: 'detail', label: 'Chi tiết' },
]

const batchItemColumns = [
  { key: 'target_id', label: 'ID' },
  { key: 'target_label', label: 'Biên tập viên được tạo' },
  { key: 'at', label: 'Thời điểm' },
]

const statusFilters = [
  ['ALL', 'Tất cả'],
  ['VALID', 'Tạo mới'],
  ['SKIPPED', 'Bỏ qua'],
  ['ERROR', 'Lỗi'],
  ['UNCHECKED', 'Chưa kiểm'],
]

function mergePreviewResults(rows, preview) {
  const byRow = new Map((preview?.rows ?? []).map((item) => [item.row, item]))
  return rows.map((row, idx) => {
    const res = byRow.get(idx + 2)
    if (!res) return row
    return { ...row, status: res.status, error: res.error ?? '' }
  })
}

export function AdminCsvImportPage({ href }) {
  const fileRef = useRef(null)
  const [rows, setRows] = useState([])
  const [filter, setFilter] = useState('ALL')
  const [search, setSearch] = useState('')
  const [dirty, setDirty] = useState(false)
  const [pending, setPending] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  const [batches, setBatches] = useState(null)
  const [batchFailure, setBatchFailure] = useState(null)
  const [selectedBatch, setSelectedBatch] = useState(null)
  const [reloadHistory, setReloadHistory] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setBatchFailure(null)
    listAuditLogs({ action: 'CREATE_ACCOUNT', page: 1, page_size: 50 }, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) setBatches(groupCsvImportBatches(res?.items ?? []))
      })
      .catch((err) => {
        if (!controller.signal.aborted) setBatchFailure(err)
      })
    return () => controller.abort()
  }, [reloadHistory])

  if (batchFailure?.status === 401 || batchFailure?.status === 403) {
    return (
      <section className={styles.panel}>
        <AsyncState state="forbidden" description={batchFailure.message}
          action={<ButtonLink href={href('account', 'login', 'guest')}>Đăng nhập quản trị</ButtonLink>} />
      </section>
    )
  }

  function downloadTemplate() {
    downloadCsv(
      'komorebi-content-managers-template.csv',
      ['full_name', 'email', 'temporary_password'],
      [
        ['Biên tập viên Mẫu 1', 'cm.mau1@komorebi.local', 'Komorebi123!'],
        ['Biên tập viên Mẫu 2', 'cm.mau2@komorebi.local', 'Komorebi123!'],
      ],
    )
  }

  async function handleFileSelect(event) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return
    setPending(true)
    setError('')
    setNotice('')
    try {
      const parsed = parseCsvContent(await file.text())
      const preview = await importContentManagersCsv(file, true)
      setRows(mergePreviewResults(parsed, preview))
      setDirty(false)
      setFilter('ALL')
      setNotice(`Đã nạp ${parsed.length} dòng từ ${file.name}. Bạn có thể sửa trực tiếp trên bảng trước khi lưu.`)
    } catch (err) {
      setError(err.message || 'Không thể đọc hoặc kiểm tra tệp CSV.')
    } finally {
      setPending(false)
    }
  }

  function addEmptyRow() {
    if (rows.length >= 100) {
      setError('Mỗi lần chỉ nhập tối đa 100 tài khoản Biên tập viên.')
      return
    }
    setError('')
    setDirty(true)
    setRows((prev) => [
      ...prev,
      { id: `new-${Date.now()}-${prev.length}`, full_name: '', email: '', temporary_password: '', status: 'UNCHECKED', error: '' },
    ])
  }

  function updateRow(id, field, value) {
    setDirty(true)
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value, status: 'UNCHECKED', error: '' } : r)))
  }

  function deleteRow(id) {
    setDirty(true)
    setRows((prev) => prev.filter((r) => r.id !== id))
  }

  function removeNonValidRows() {
    setDirty(true)
    setRows((prev) => prev.filter((r) => r.status === 'VALID'))
  }

  function exportProblemRows() {
    const bad = rows.filter((r) => r.status === 'ERROR' || r.status === 'SKIPPED')
    if (!bad.length) return
    downloadCsv(
      'komorebi-import-errors.csv',
      ['full_name', 'email', 'temporary_password', 'status', 'error'],
      bad.map((r) => [r.full_name, r.email, r.temporary_password, r.status, r.error]),
    )
    setNotice(`Đã xuất ${bad.length} dòng lỗi/trùng ra tệp CSV để chỉnh sửa lại.`)
  }

  async function runDryCheck() {
    if (!rows.length) return
    setPending(true)
    setError('')
    setNotice('')
    try {
      const file = buildCsvFileFromRows(rows)
      const preview = await importContentManagersCsv(file, true)
      setRows((prev) => mergePreviewResults(prev, preview))
      setDirty(false)
      setNotice(`Kiểm tra hoàn tất: ${preview.valid_count} tạo mới, ${preview.skipped_count ?? 0} bỏ qua, ${preview.error_count} lỗi.`)
    } catch (err) {
      setError(err.message || 'Không thể kiểm tra danh sách hiện tại.')
    } finally {
      setPending(false)
    }
  }

  async function confirmCreate() {
    if (!rows.length || dirty) return
    setPending(true)
    setError('')
    setNotice('')
    try {
      const file = buildCsvFileFromRows(rows)
      const result = await importContentManagersCsv(file, false)
      const ignored = (result.skipped_count ?? 0) + (result.error_count ?? 0)
      setNotice(
        ignored > 0
          ? `Đã tạo ${result.created_count} Biên tập viên, bỏ qua ${ignored} dòng (trùng hoặc không hợp lệ).`
          : `Đã tạo thành công ${result.created_count} tài khoản Biên tập viên (bắt buộc đổi mật khẩu lần đầu).`,
      )
      setRows([])
      setDirty(false)
      setReloadHistory((n) => n + 1)
    } catch (err) {
      setError(err.message || 'Không thể tạo tài khoản Biên tập viên.')
    } finally {
      setPending(false)
    }
  }

  const validCount = rows.filter((r) => r.status === 'VALID').length
  const skippedCount = rows.filter((r) => r.status === 'SKIPPED').length
  const errorCount = rows.filter((r) => r.status === 'ERROR').length
  const uncheckedCount = rows.filter((r) => r.status === 'UNCHECKED').length
  const needle = search.trim().toLowerCase()
  const visibleRows = rows.filter((r) => {
    if (filter !== 'ALL' && r.status !== filter) return false
    if (!needle) return true
    return `${r.full_name} ${r.email}`.toLowerCase().includes(needle)
  })

  return (
    <div className={styles.flow}>
      {notice && <p role="status" className={styles.success}>{notice}</p>}
      {error && <p role="alert" className={styles.error}>{error}</p>}

      <section className={styles.panel} aria-label="Bảng rà soát nhập Biên tập viên">
        <div className={styles.toolbar}>
          <div>
            <h2>Bảng nhập &amp; chỉnh sửa trước khi lưu ({rows.length}/100 dòng)</h2>
            <p className={styles.meta}>Tải file .csv từ Excel rồi sửa trực tiếp tên, email hoặc mật khẩu ngay trên bảng.</p>
          </div>
          <div className={styles.controls}>
            <input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={handleFileSelect} />
            <Button type="button" variant="secondary" onClick={downloadTemplate}>Tải file mẫu (.csv)</Button>
            <Button type="button" variant="secondary" disabled={pending} onClick={() => fileRef.current?.click()}>Chọn tệp Excel (.csv)</Button>
            <Button type="button" variant="secondary" disabled={pending || rows.length >= 100} onClick={addEmptyRow}>+ Thêm dòng</Button>
            <ButtonLink variant="text" href={href('account', 'admin', 'admin')}>Quay lại Quản lý tài khoản</ButtonLink>
          </div>
        </div>

        {rows.length > 0 && (
          <>
            <div className={styles.toolbar}>
              <div className={styles.controls}>
                {statusFilters.map(([code, label]) => (
                  <Button key={code} type="button" variant={filter === code ? 'primary' : 'secondary'}
                    onClick={() => setFilter(code)}>
                    {label} ({code === 'ALL' ? rows.length : code === 'VALID' ? validCount : code === 'SKIPPED' ? skippedCount : code === 'ERROR' ? errorCount : uncheckedCount})
                  </Button>
                ))}
              </div>
              <TextField label="Tìm trong bảng" value={search} maxLength={100}
                onChange={(event) => setSearch(event.currentTarget.value)} />
            </div>

            <div className={styles.controls}>
              <Button type="button" variant="secondary" disabled={pending || (skippedCount + errorCount === 0)}
                onClick={exportProblemRows}>Xuất dòng lỗi/trùng (.csv)</Button>
              <Button type="button" variant="secondary" disabled={pending || (skippedCount + errorCount === 0)}
                onClick={removeNonValidRows}>Xóa dòng lỗi &amp; trùng</Button>
              <Button type="button" variant="secondary" disabled={pending} onClick={runDryCheck}>Kiểm tra lại (Dry-run)</Button>
              <Button type="button" disabled={pending || dirty || validCount === 0} onClick={confirmCreate}>
                {pending ? 'Đang xử lý…' : `Xác nhận tạo ${validCount} Biên tập viên`}
              </Button>
              {dirty && <span className={styles.meta}>Bạn vừa sửa bảng — bấm &quot;Kiểm tra lại&quot; trước khi tạo.</span>}
            </div>
          </>
        )}

        {!rows.length ? (
          <AsyncState state="empty" title="Chưa có dữ liệu nhập."
            description="Chọn tệp .csv từ Excel hoặc bấm &quot;+ Thêm dòng&quot; để nhập Biên tập viên mới." />
        ) : !visibleRows.length ? (
          <AsyncState state="empty" title="Không có dòng nào khớp bộ lọc."
            action={<Button variant="secondary" onClick={() => { setFilter('ALL'); setSearch('') }}>Xem tất cả</Button>} />
        ) : (
          <Table caption="Danh sách Biên tập viên chuẩn bị nhập" columns={stagingColumns} rows={visibleRows.map((row) => ({
            id: row.id,
            line: rows.indexOf(row) + 1,
            full_name: <input className={styles.cellInput} aria-label="Họ tên" value={row.full_name} maxLength={100}
              onChange={(event) => updateRow(row.id, 'full_name', event.currentTarget.value)} />,
            email: <input className={styles.cellInput} aria-label="Email" type="email" value={row.email} maxLength={254}
              onChange={(event) => updateRow(row.id, 'email', event.currentTarget.value)} />,
            password: <input className={styles.cellInput} aria-label="Mật khẩu tạm" value={row.temporary_password} maxLength={72}
              onChange={(event) => updateRow(row.id, 'temporary_password', event.currentTarget.value)} />,
            status: row.status === 'VALID'
              ? <Badge tone="success">Tạo mới</Badge>
              : row.status === 'SKIPPED'
                ? <div className={styles.controls}><Badge tone="warning">Bỏ qua</Badge><span>{row.error}</span></div>
                : row.status === 'ERROR'
                  ? <div className={styles.controls}><Badge tone="danger">Lỗi</Badge><span>{row.error}</span></div>
                  : <Badge tone="neutral">Chưa kiểm</Badge>,
            actions: <Button type="button" variant="secondary" className={styles.rowDeleteButton} onClick={() => deleteRow(row.id)}>Xóa</Button>,
          }))} />
        )}
      </section>

      <section className={styles.panel} aria-label="Lịch sử các lần nhập CSV">
        <div className={styles.toolbar}>
          <div>
            <h2>Lịch sử các lần nhập CSV gần đây</h2>
            <p className={styles.meta}>Tổng hợp từ nhật ký CREATE_ACCOUNT (audit_log) theo từng đợt nhập.</p>
          </div>
          <Button type="button" variant="secondary" onClick={() => setReloadHistory((n) => n + 1)}>Làm mới</Button>
        </div>

        {batchFailure && <AsyncState state="error" description={batchFailure.message}
          action={<Button variant="secondary" onClick={() => setReloadHistory((n) => n + 1)}>Thử lại</Button>} />}
        {!batchFailure && !batches && <AsyncState state="loading" />}
        {!batchFailure && batches && batches.length === 0 && (
          <AsyncState state="empty" title="Chưa có đợt nhập Biên tập viên từ CSV nào." />
        )}
        {!batchFailure && batches && batches.length > 0 && (
          <Table caption="Các đợt nhập Biên tập viên từ CSV" columns={batchColumns} rows={batches.map((b) => ({
            id: b.key,
            at: formatVietnamDateTime(b.at),
            actor: b.actor_email ? `${b.actor_name} (${b.actor_email})` : b.actor_name,
            count: b.count,
            detail: <Button type="button" variant="text" onClick={() => setSelectedBatch(b)}>Xem danh sách</Button>,
          }))} />
        )}
      </section>

      <Dialog open={Boolean(selectedBatch)} onClose={() => setSelectedBatch(null)}
        title="Chi tiết đợt nhập CSV"
        description={selectedBatch ? `${formatVietnamDateTime(selectedBatch.at)} · ${selectedBatch.actor_name} · ${selectedBatch.count} tài khoản` : ''}>
        {selectedBatch && (
          <Table caption="Danh sách Biên tập viên trong đợt nhập" columns={batchItemColumns} rows={selectedBatch.items.map((item) => ({
            id: item.audit_log_id,
            target_id: `#${item.target_id}`,
            target_label: item.target_label,
            at: formatVietnamDateTime(item.created_at),
          }))} />
        )}
        <div className={styles.controls}>
          <Button type="button" variant="secondary" onClick={() => setSelectedBatch(null)}>Đóng</Button>
        </div>
      </Dialog>
    </div>
  )
}
