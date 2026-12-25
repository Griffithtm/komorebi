import { useEffect, useRef, useState } from 'react'
import { AsyncState, Badge, Button, ButtonLink, Select, Table, TextField } from '../../../shared/ui/index.js'
import { importContentManagersCsv, listAuditLogs } from '../api/adminApi.js'
import { collectAllPages, downloadCsv } from '../model/csvExport.js'
import { buildCsvFileFromRows, groupCsvImportBatches, parseCsvContent } from '../model/csvImportHelpers.js'
import { AdminCsvSidebar } from './AdminCsvSidebar.jsx'
import styles from './AccountFlow.module.css'

const stagingColumns = [
  { key: 'line', label: 'STT' },
  { key: 'full_name', label: 'Họ tên' },
  { key: 'email', label: 'Email' },
  { key: 'password', label: 'Mật khẩu tạm' },
  { key: 'status', label: 'Trạng thái' },
  { key: 'actions', label: 'Xóa' },
]

function mergePreviewResults(rows, preview) {
  const byRow = new Map((preview?.rows ?? []).map((item) => [item.row, item]))
  return rows.map((row, idx) => {
    const res = byRow.get(idx + 2)
    return res ? { ...row, status: res.status, error: res.error ?? '' } : row
  })
}

export function AdminCsvImportPage({ href }) {
  const fileRef = useRef(null)
  const [rows, setRows] = useState([])
  const [filter, setFilter] = useState('ALL')
  const [search, setSearch] = useState('')
  const [showPasswords, setShowPasswords] = useState(false)
  const [dragging, setDragging] = useState(false)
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
    collectAllPages((p, size) => listAuditLogs({ action: 'CREATE_ACCOUNT', page: p, page_size: size }, controller.signal), 50, 3)
      .then((items) => { if (!controller.signal.aborted) setBatches(groupCsvImportBatches(items)) })
      .catch((err) => { if (!controller.signal.aborted) setBatchFailure(err) })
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

  async function processCsvFile(file) {
    if (!file) return
    setPending(true); setError(''); setNotice('')
    try {
      const parsed = parseCsvContent(await file.text())
      const normalizedFile = buildCsvFileFromRows(parsed, file.name || 'content-managers.csv')
      const preview = await importContentManagersCsv(normalizedFile, true)
      setRows(mergePreviewResults(parsed, preview))
      setDirty(false); setFilter('ALL')
      setNotice(`Đã nạp ${parsed.length} dòng từ ${file.name}.`)
    } catch (err) {
      setError(err.message || 'Không thể đọc hoặc kiểm tra tệp CSV.')
    } finally {
      setPending(false)
    }
  }

  function addEmptyRow() {
    if (rows.length >= 100) { setError('Mỗi lần chỉ nhập tối đa 100 tài khoản.'); return }
    setError(''); setDirty(true)
    setRows((prev) => [
      ...prev,
      { id: `new-${Date.now()}-${prev.length}`, full_name: '', email: '', temporary_password: '', status: 'UNCHECKED', error: '' },
    ])
  }

  const updateRow = (id, field, value) => {
    setDirty(true)
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value, status: 'UNCHECKED', error: '' } : r)))
  }

  const deleteRow = (id) => { setDirty(true); setRows((prev) => prev.filter((r) => r.id !== id)) }
  const removeNonValidRows = () => { setDirty(true); setRows((prev) => prev.filter((r) => r.status === 'VALID')) }

  function exportProblemRows() {
    const bad = rows.filter((r) => r.status === 'ERROR' || r.status === 'SKIPPED')
    if (!bad.length) return
    downloadCsv(
      'komorebi-import-errors.csv',
      ['full_name', 'email', 'temporary_password', 'status', 'error'],
      bad.map((r) => [r.full_name, r.email, r.temporary_password, r.status, r.error]),
    )
    setNotice(`Đã xuất ${bad.length} dòng lỗi/trùng.`)
  }

  async function runDryCheck() {
    if (!rows.length) return
    setPending(true); setError(''); setNotice('')
    try {
      const preview = await importContentManagersCsv(buildCsvFileFromRows(rows), true)
      setRows((prev) => mergePreviewResults(prev, preview))
      setDirty(false)
      setNotice(`Kiểm tra xong: ${preview.valid_count} hợp lệ, ${preview.skipped_count ?? 0} bỏ qua, ${preview.error_count} lỗi.`)
    } catch (err) {
      setError(err.message || 'Không thể kiểm tra danh sách.')
    } finally {
      setPending(false)
    }
  }

  async function confirmCreate() {
    if (!rows.length || dirty) return
    setPending(true); setError(''); setNotice('')
    try {
      const result = await importContentManagersCsv(buildCsvFileFromRows(rows), false)
      const remaining = rows.filter((r) => r.status === 'ERROR' || r.status === 'SKIPPED')
      setRows(remaining)
      setDirty(false); setReloadHistory((n) => n + 1)
      setNotice(
        remaining.length > 0
          ? `Đã tạo ${result.created_count} Biên tập viên. Giữ lại ${remaining.length} dòng lỗi/bỏ qua để sửa hoặc xuất.`
          : `Đã tạo thành công ${result.created_count} tài khoản Biên tập viên.`,
      )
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
  const needsCheck = dirty || uncheckedCount > 0
  const needle = search.trim().toLowerCase()
  const visibleRows = rows.filter((r) => {
    if (filter !== 'ALL' && r.status !== filter) return false
    return !needle || `${r.full_name} ${r.email}`.toLowerCase().includes(needle)
  })

  return (
    <div className={styles.flow}>
      {notice && <p role="status" className={styles.success}>{notice}</p>}
      {error && <p role="alert" className={styles.error}>{error}</p>}

      <div className={styles.importLayout}>
        <section className={styles.panel} aria-label="Bảng nhập Biên tập viên">
          <input ref={fileRef} type="file" accept=".csv,text/csv" hidden
            onChange={(e) => { const f = e.currentTarget.files?.[0]; e.currentTarget.value = ''; processCsvFile(f) }} />

          {rows.length === 0 ? (
            <div className={dragging ? `${styles.dropzone} ${styles.dropzoneActive}` : styles.dropzone}
              onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => { e.preventDefault(); setDragging(false); processCsvFile(e.dataTransfer.files?.[0]) }}>
              <h2>Chọn hoặc kéo thả tệp .csv</h2>
              <div className={styles.controls}>
                <Button type="button" disabled={pending} onClick={() => fileRef.current?.click()}>Chọn tệp .csv</Button>
                <Button type="button" variant="text" disabled={pending} onClick={addEmptyRow}>+ Thêm dòng thủ công</Button>
              </div>
            </div>
          ) : (
            <>
              <div className={styles.toolbar}>
                <div className={styles.controls}>
                  <Badge>Tổng: {rows.length}</Badge>
                  <Badge tone="success">Hợp lệ: {validCount}</Badge>
                  {skippedCount > 0 && <Badge tone="warning">Bỏ qua: {skippedCount}</Badge>}
                  {errorCount > 0 && <Badge tone="danger">Lỗi: {errorCount}</Badge>}
                </div>
                <div className={styles.controls}>
                  <Button type="button" variant="secondary" disabled={pending} onClick={() => fileRef.current?.click()}>Chọn tệp khác</Button>
                  <Button type="button" variant="secondary" disabled={pending || rows.length >= 100} onClick={addEmptyRow}>+ Thêm dòng</Button>
                </div>
              </div>

              <div className={styles.stagingFilterRow}>
                <TextField label="Tìm trong bảng" value={search} maxLength={100} onChange={(e) => setSearch(e.currentTarget.value)} />
                <Select label="Trạng thái" value={filter} onChange={(e) => setFilter(e.currentTarget.value)}>
                  <option value="ALL">Tất cả ({rows.length})</option>
                  <option value="VALID">Hợp lệ ({validCount})</option>
                  <option value="SKIPPED">Bỏ qua ({skippedCount})</option>
                  <option value="ERROR">Lỗi ({errorCount})</option>
                  <option value="UNCHECKED">Chưa kiểm ({uncheckedCount})</option>
                </Select>
                <label className={styles.option}>
                  <input type="checkbox" checked={showPasswords} onChange={(e) => setShowPasswords(e.currentTarget.checked)} />
                  Hiện mật khẩu
                </label>
              </div>

              {!visibleRows.length ? (
                <AsyncState state="empty" title="Không có dòng nào khớp bộ lọc."
                  action={<Button variant="secondary" onClick={() => { setFilter('ALL'); setSearch('') }}>Xem tất cả</Button>} />
              ) : (
                <div className={styles.tableCompact}>
                  <Table caption="Danh sách Biên tập viên chuẩn bị nhập" columns={stagingColumns} rows={visibleRows.map((row) => ({
                    id: row.id,
                    line: rows.indexOf(row) + 1,
                    full_name: <input className={styles.cellInput} aria-label="Họ tên" value={row.full_name} maxLength={100}
                      onChange={(e) => updateRow(row.id, 'full_name', e.currentTarget.value)} />,
                    email: <input className={styles.cellInput} aria-label="Email" type="email" value={row.email} maxLength={254}
                      onChange={(e) => updateRow(row.id, 'email', e.currentTarget.value)} />,
                    password: <input className={styles.cellInput} aria-label="Mật khẩu tạm"
                      type={showPasswords ? 'text' : 'password'} value={row.temporary_password} maxLength={72}
                      onChange={(e) => updateRow(row.id, 'temporary_password', e.currentTarget.value)} />,
                    status: row.status === 'VALID' ? <Badge tone="success">Hợp lệ</Badge>
                      : row.status === 'SKIPPED' ? <div className={styles.controls}><Badge tone="warning">Bỏ qua</Badge><span className={styles.meta}>{row.error}</span></div>
                        : row.status === 'ERROR' ? <div className={styles.controls}><Badge tone="danger">Lỗi</Badge><span className={styles.meta}>{row.error}</span></div>
                          : <Badge tone="neutral">Chưa kiểm</Badge>,
                    actions: <Button type="button" variant="text" className={styles.rowDeleteButton} onClick={() => deleteRow(row.id)}>Xóa</Button>,
                  }))} />
                </div>
              )}

              <div className={styles.toolbar}>
                <div className={styles.controls}>
                  {(skippedCount + errorCount > 0) && <>
                    <Button type="button" variant="secondary" disabled={pending} onClick={exportProblemRows}>Xuất dòng lỗi</Button>
                    <Button type="button" variant="text" disabled={pending} onClick={removeNonValidRows}>Xóa dòng lỗi</Button>
                  </>}
                </div>
                {needsCheck ? (
                  <Button type="button" disabled={pending} onClick={runDryCheck}>{pending ? 'Đang kiểm tra…' : 'Kiểm tra dữ liệu'}</Button>
                ) : (
                  <Button type="button" disabled={pending || validCount === 0} onClick={confirmCreate}>
                    {pending ? 'Đang tạo…' : `Tạo ${validCount} Biên tập viên`}
                  </Button>
                )}
              </div>
            </>
          )}
        </section>

        <AdminCsvSidebar href={href} batches={batches} batchFailure={batchFailure}
          selectedBatch={selectedBatch} onSelectBatch={setSelectedBatch}
          onRefresh={() => setReloadHistory((n) => n + 1)} />
      </div>
    </div>
  )
}
