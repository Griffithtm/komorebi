import { useState } from 'react'
import { AsyncState, Badge, Button, ButtonLink, Dialog, Select, Table, TextField } from '../../../shared/ui/index.js'
import { formatVietnamDateTime } from '../../../shared/lib/formatDate.js'
import { listAuditLogs } from '../api/adminApi.js'
import { collectAllPages, downloadCsv } from '../model/csvExport.js'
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

const targetTypeLabels = {
  USER: 'Tài khoản (USER)',
  TEACHER_APPLICATION: 'Đơn giáo viên',
  EXAM: 'Đề thi',
  GRAMMAR_VERSION: 'Ngữ pháp',
  QUESTION: 'Câu hỏi',
  QUESTION_GROUP: 'Nhóm câu hỏi',
}

export function AuditLogPage({ href }) {
  const model = useAuditLogs()
  const [targetType, setTargetType] = useState('')
  const [exporting, setExporting] = useState(false)
  const hasFilters = Boolean(model.actor || model.action || model.targetUserId || model.from || model.to || targetType)

  if (model.failure?.status === 401 || model.failure?.status === 403) {
    return (
      <section className={styles.panel}>
        <AsyncState state="forbidden" description={model.failure.message}
          action={<ButtonLink href={href('account', 'login', 'guest')}>Đăng nhập quản trị</ButtonLink>} />
      </section>
    )
  }

  const rawItems = model.state?.items ?? []
  const items = targetType ? rawItems.filter((e) => e.target_type === targetType) : rawItems
  const actionCounts = Object.entries(
    items.reduce((acc, item) => {
      acc[item.action] = (acc[item.action] ?? 0) + 1
      return acc
    }, {}),
  )

  async function exportAllAuditCsv() {
    setExporting(true)
    try {
      const all = await collectAllPages((p, size) => listAuditLogs({
        actor: model.actor || undefined,
        action: model.action || undefined,
        target_user_id: model.targetUserId || undefined,
        from: model.from || undefined,
        to: model.to || undefined,
        page: p,
        page_size: size,
      }))
      const filtered = targetType ? all.filter((e) => e.target_type === targetType) : all
      downloadCsv(
        'komorebi-audit-logs.csv',
        ['Mã log', 'Thời gian (UTC)', 'Người thao tác', 'Email', 'Hành động', 'Loại đối tượng', 'Đối tượng', 'Lý do'],
        filtered.map((e) => [
          e.audit_log_id, e.created_at, e.actor_name, e.actor_email ?? '',
          e.action, e.target_type, e.target_label, e.reason ?? '',
        ]),
      )
    } finally {
      setExporting(false)
    }
  }

  return (
    <section className={styles.panel} aria-label="Nhật ký thao tác quản trị">
      <div className={styles.auditFilterRow}>
        <TextField label="Người thực hiện" value={model.actor}
          onChange={(event) => model.setActor(event.currentTarget.value)} maxLength={100} />
        <Select label="Loại thao tác" value={model.action}
          onChange={(event) => model.setAction(event.currentTarget.value)}>
          <option value="">Tất cả 12 thao tác</option>
          {Object.entries(auditActionLabels).map(([code, label]) => (
            <option key={code} value={code}>{label} ({code})</option>
          ))}
        </Select>
        <Select label="Loại đối tượng" value={targetType}
          onChange={(event) => setTargetType(event.currentTarget.value)}>
          <option value="">Tất cả đối tượng</option>
          {Object.entries(targetTypeLabels).map(([code, label]) => (
            <option key={code} value={code}>{label}</option>
          ))}
        </Select>
        <TextField label="Từ ngày" type="date" value={model.from}
          onChange={(event) => model.setFrom(event.currentTarget.value)} />
        <TextField label="Đến ngày" type="date" value={model.to}
          onChange={(event) => model.setTo(event.currentTarget.value)} />
      </div>

      {model.invalidRange && <p role="alert" className={styles.error}>Ngày bắt đầu không được lớn hơn ngày kết thúc.</p>}
      <div className={styles.toolbar}>
        <div className={styles.controls}>
          {model.targetUserId && (
            <Badge>Đang lọc theo tài khoản #{model.targetUserId}</Badge>
          )}
          {hasFilters && (
            <Button type="button" variant="text" onClick={() => { setTargetType(''); model.clearFilters() }}>
              Xóa bộ lọc
            </Button>
          )}
          {actionCounts.map(([act, cnt]) => (
            <Badge key={act} tone="neutral">{auditActionLabels[act] ?? act}: {cnt}</Badge>
          ))}
        </div>
        <Button type="button" variant="secondary" onClick={exportAllAuditCsv}
          disabled={exporting || !(model.state?.total > 0)}>
          {exporting ? 'Đang xuất CSV…' : 'Xuất CSV (toàn bộ lọc)'}
        </Button>
      </div>

      {model.failure && <AsyncState state="error" description={model.failure.message}
        action={<Button variant="secondary" onClick={model.refresh}>Thử lại</Button>} />}
      {!model.failure && !model.state && !model.invalidRange && <AsyncState state="loading" />}
      {!model.failure && model.state && items.length === 0 && (
        <AsyncState state="empty" title="Chưa có nhật ký thao tác khớp bộ lọc."
          action={hasFilters ? <Button variant="secondary" onClick={() => { setTargetType(''); model.clearFilters() }}>Xóa bộ lọc</Button> : undefined} />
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
