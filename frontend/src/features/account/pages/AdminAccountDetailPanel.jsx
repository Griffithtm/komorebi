import { AsyncState, Badge, Button, ButtonLink, Table } from '../../../shared/ui/index.js'
import { formatVietnamDateTime } from '../../../shared/lib/formatDate.js'
import { accountStatusLabels, accountTypeLabels, isTemporarilyLocked } from '../model/useAdminAccounts.js'
import { buildAdminDeepLink } from '../model/useAdminDashboard.js'
import { auditActionLabels } from '../model/useAuditLogs.js'
import styles from './AccountFlow.module.css'

const auditColumns = [
  { key: 'created_at', label: 'Thời gian' },
  { key: 'action', label: 'Hành động' },
  { key: 'actor_name', label: 'Người thao tác' },
  { key: 'reason', label: 'Lý do' },
]

export function AdminAccountDetailPanel({
  selectedId,
  detail,
  detailLoading,
  detailError,
  href,
  onClose,
  onOpenAction,
}) {
  if (!selectedId) return null
  const acc = detail?.account
  const isDeleted = acc?.status === 'DELETED'

  return (
    <section className={styles.panel} aria-label="Chi tiết tài khoản">
      <div className={styles.toolbar}>
        <h2>Chi tiết tài khoản</h2>
        <div className={styles.controls}>
          {acc && (
            <ButtonLink variant="secondary"
              href={buildAdminDeepLink(href, 'audit', { target_user_id: acc.user_id })}>
              Xem nhật ký tài khoản
            </ButtonLink>
          )}
          <Button type="button" variant="text" onClick={onClose}>Đóng</Button>
        </div>
      </div>

      {detailLoading && <AsyncState state="loading" title="Đang tải chi tiết tài khoản…" />}
      {detailError && <AsyncState state="error" description={detailError.message} />}

      {acc && (
        <>
          <dl className={styles.detailGrid}>
            <div><dt>Họ và tên</dt><dd>{isDeleted ? `Tài khoản đã xóa (#${acc.user_id})` : acc.full_name ?? '—'}</dd></div>
            <div><dt>Email</dt><dd>{isDeleted ? 'Đã ẩn danh (BR-10)' : acc.email ?? '—'}</dd></div>
            <div><dt>Vai trò</dt><dd>{accountTypeLabels[acc.account_type] ?? acc.account_type}</dd></div>
            <div><dt>Trạng thái</dt><dd>{accountStatusLabels[acc.status] ?? acc.status}</dd></div>
            <div><dt>Xác minh email</dt><dd>{acc.email_verified ? 'Đã xác minh' : 'Chưa xác minh'}</dd></div>
            <div><dt>Đổi MK lần đầu</dt><dd>{acc.must_change_password ? 'Bắt buộc' : 'Không'}</dd></div>
            <div>
              <dt>Nhập sai / Khóa tạm</dt>
              <dd>{acc.failed_login_count} · {acc.locked_until ? formatVietnamDateTime(acc.locked_until) : 'Không bị khóa'}</dd>
            </div>
            <div><dt>Đơn giáo viên</dt><dd>{acc.teacher_application_status ?? 'Chưa nộp'}</dd></div>
            <div><dt>Đăng nhập gần nhất</dt><dd>{formatVietnamDateTime(acc.last_login_at)}</dd></div>
            <div><dt>Ngày tạo</dt><dd>{formatVietnamDateTime(acc.created_at)}</dd></div>
          </dl>

          {!isDeleted && (
            <div className={styles.controls}>
              {acc.status === 'ACTIVE' && (
                <Button type="button" variant="danger" onClick={() => onOpenAction('deactivate', acc)}>Vô hiệu hóa</Button>
              )}
              {acc.status === 'INACTIVE' && (
                <Button type="button" variant="secondary" onClick={() => onOpenAction('reactivate', acc)}>Kích hoạt lại</Button>
              )}
              {isTemporarilyLocked(acc) && (
                <Button type="button" variant="secondary" onClick={() => onOpenAction('unlock', acc)}>Mở khóa tạm</Button>
              )}
            </div>
          )}

          <h3>Lịch sử thao tác gần nhất</h3>
          {!detail.recent_audit_logs?.length ? (
            <p className={styles.meta}>Chưa có thao tác quản trị nào.</p>
          ) : (
            <div className={styles.tableCompact}>
              <Table caption="Nhật ký thao tác của tài khoản" columns={auditColumns}
                rows={detail.recent_audit_logs.map((log) => ({
                  id: log.audit_log_id,
                  created_at: formatVietnamDateTime(log.created_at),
                  action: <Badge>{auditActionLabels[log.action] ?? log.action}</Badge>,
                  actor_name: log.actor_name,
                  reason: log.reason ?? '—',
                }))} />
            </div>
          )}
        </>
      )}
    </section>
  )
}
