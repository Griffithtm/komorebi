import { AsyncState, Badge, Button, ButtonLink, Dialog, Select, Table, TextField } from '../../../shared/ui/index.js'
import { formatVietnamDateTime } from '../../../shared/lib/formatDate.js'
import { downloadCsv } from '../model/csvExport.js'
import { auditActionLabels, useAuditLogs } from '../model/useAuditLogs.js'
import styles from './AccountFlow.module.css'

const columns = [
  { key: 'created_at', label: 'Thời gian' },
  { key: 'actor', label: 'Người thao tác' },
  { key: 'action', label: 'Hành động' },
  { key: 'target', label: 'Đối tượng' },
  { key: 'reason', label: 'Lý do' },
  { key: 'detail', label: 'Chi tiết' },
]

export function AuditLogPage({ href }) {
  const model = useAuditLogs()
  const hasFilters = Boolean(model.actor || model.action || model.from || model.to)

  if (model.failure?.status === 401 || model.failure?.status === 403) {
    return (
      <section className={styles.panel}>
        <AsyncState state="forbidden" description={model.failure.message}
          action={<ButtonLink href={href('account', 'login', 'guest')}>Đăng nhập quản trị</ButtonLink>} />
      </section>
    )
  }

  const items = model.state?.items ?? []

  function exportAuditCsv() {
    downloadCsv(
      'komorebi-audit-logs.csv',
      ['Mã log', 'Thời gian (UTC)', 'Người thao tác', 'Email', 'Hành động', 'Loại đối tượng', 'Đối tượng', 'Lý do'],
      items.map((e) => [
        e.audit_log_id, e.created_at, e.actor_name, e.actor_email ?? '',
        e.action, e.target_type, e.target_label, e.reason ?? '',
      ]),
    )
  }

  return (
    <section className={styles.panel} aria-label="Nhật ký thao tác quản trị">
      <div className={styles.filterGrid}>
        <TextField label="Người thực hiện" value={model.actor}
          onChange={(event) => model.setActor(event.currentTarget.value)} maxLength={100} />
        <Select label="Loại thao tác" value={model.action}
          onChange={(event) => model.setAction(event.currentTarget.value)}>
          <option value="">Tất cả 12 thao tác</option>
          {Object.entries(auditActionLabels).map(([code, label]) => (
            <option key={code} value={code}>{label} ({code})</option>
          ))}
        </Select>
        <TextField label="Từ ngày" type="date" value={model.from}
          onChange={(event) => model.setFrom(event.currentTarget.value)} />
        <TextField label="Đến ngày" type="date" value={model.to}
          onChange={(event) => model.setTo(event.currentTarget.value)} />
      </div>

      {model.invalidRange && <p role="alert" className={styles.error}>Ngày bắt đầu không được lớn hơn ngày kết thúc.</p>}
      <div className={styles.controls}>
        {hasFilters && <Button type="button" variant="text" onClick={model.clearFilters}>Xóa bộ lọc</Button>}
        <Button type="button" variant="secondary" onClick={exportAuditCsv} disabled={!items.length}>Xuất CSV</Button>
      </div>

      {model.failure && <AsyncState state="error" description={model.failure.message}
        action={<Button variant="secondary" onClick={model.refresh}>Thử lại</Button>} />}
      {!model.failure && !model.state && !model.invalidRange && <AsyncState state="loading" />}
      {!model.failure && model.state && items.length === 0 && (
        <AsyncState state="empty" title="Chưa có nhật ký thao tác khớp bộ lọc."
          action={hasFilters ? <Button variant="secondary" onClick={model.clearFilters}>Xóa bộ lọc</Button> : undefined} />
      )}
      {!model.failure && items.length > 0 && (
        <>
          <Table caption="Nhật ký thao tác chỉ đọc (lưu 180 ngày)" columns={columns} rows={items.map((entry) => ({
            id: entry.audit_log_id,
            created_at: formatVietnamDateTime(entry.created_at),
            actor: entry.actor_name,
            action: <Badge>{auditActionLabels[entry.action] ?? entry.action}</Badge>,
            target: entry.target_label,
            reason: entry.reason ?? '—',
            detail: <Button type="button" variant="text" onClick={() => model.openDetail(entry.audit_log_id)}>Chi tiết</Button>,
          }))} />

          <div className={styles.pagination}>
            <span className={styles.meta}>Trang {model.page} / {model.totalPages}</span>
            <div className={styles.controls}>
              <Button type="button" variant="secondary" disabled={model.page <= 1}
                onClick={() => model.setPage(model.page - 1)}>Trang trước</Button>
              <Button type="button" variant="secondary" disabled={model.page >= model.totalPages}
                onClick={() => model.setPage(model.page + 1)}>Trang sau</Button>
            </div>
          </div>
        </>
      )}

      <Dialog open={Boolean(model.selected)} onClose={model.closeDetail} title="Chi tiết bản ghi nhật ký"
        description="Nhật ký thao tác chỉ đọc theo BR-34, hệ thống tự động dọn sau 180 ngày.">
        {model.selected && (
          <dl className={styles.detailGrid}>
            <div><dt>Mã bản ghi</dt><dd>{model.selected.audit_log_id}</dd></div>
            <div><dt>Thời điểm (UTC+7)</dt><dd>{formatVietnamDateTime(model.selected.created_at)}</dd></div>
            <div><dt>Người thực hiện</dt><dd>{model.selected.actor_name} ({model.selected.actor_email})</dd></div>
            <div><dt>Hành động</dt><dd>{auditActionLabels[model.selected.action] ?? model.selected.action} ({model.selected.action})</dd></div>
            <div><dt>Loại đối tượng</dt><dd>{model.selected.target_type}</dd></div>
            <div><dt>Đối tượng</dt><dd>{model.selected.target_label} (#{model.selected.target_id})</dd></div>
            <div><dt>Lý do đầy đủ</dt><dd>{model.selected.reason ?? 'Không có lý do ghi kèm.'}</dd></div>
          </dl>
        )}
        <div className={styles.controls}>
          <Button type="button" variant="secondary" onClick={model.closeDetail}>Đóng</Button>
        </div>
      </Dialog>
    </section>
  )
}
