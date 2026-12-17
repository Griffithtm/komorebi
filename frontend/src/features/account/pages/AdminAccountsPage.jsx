import { AsyncState, Badge, Button, ButtonLink, Dialog, Select, Table, TextField } from '../../../shared/ui/index.js'
import { formatVietnamDateTime } from '../../../shared/lib/formatDate.js'
import { buildAdminDeepLink } from '../model/useAdminDashboard.js'
import {
  accountStatusLabels, accountTypeLabels, getDeletionCountdown, isTemporarilyLocked, useAdminAccounts,
} from '../model/useAdminAccounts.js'
import styles from './AccountFlow.module.css'

const auditColumns = [
  { key: 'created_at', label: 'Thời gian' },
  { key: 'action', label: 'Hành động' },
  { key: 'actor_name', label: 'Người thao tác' },
  { key: 'reason', label: 'Lý do' },
]

const actionCopy = {
  deactivate: { title: 'Vô hiệu hóa tài khoản', submit: 'Vô hiệu hóa tài khoản', variant: 'danger' },
  reactivate: { title: 'Kích hoạt lại tài khoản', submit: 'Kích hoạt lại', variant: 'primary' },
  unlock: { title: 'Mở khóa tạm thời', submit: 'Mở khóa tài khoản', variant: 'primary' },
}

const bulkCopy = {
  deactivate: { title: 'Vô hiệu hóa hàng loạt', submit: 'Vô hiệu hóa đã chọn', variant: 'danger' },
  reactivate: { title: 'Kích hoạt lại hàng loạt', submit: 'Kích hoạt đã chọn', variant: 'primary' },
  unlock: { title: 'Mở khóa tạm hàng loạt', submit: 'Mở khóa đã chọn', variant: 'primary' },
}

export function AdminAccountsPage({ href }) {
  const model = useAdminAccounts()
  const hasFilters = Boolean(model.query || model.accountType || (model.tab === 'all' && (model.status || model.lockedOnly)))

  if (model.failure?.status === 401 || model.failure?.status === 403) {
    return (
      <section className={styles.panel}>
        <AsyncState state="forbidden" description={model.failure.message}
          action={<ButtonLink href={href('account', 'login', 'guest')}>Đăng nhập quản trị</ButtonLink>} />
      </section>
    )
  }

  const tabs = [
    ['all', 'Tất cả'],
    ['locked', `Tạm khóa 15p (${model.tabCounts.locked})`],
    ['inactive', `Bị khóa INACTIVE (${model.tabCounts.inactive})`],
    ['first-login', `Chưa đổi MK (${model.tabCounts.firstLogin})`],
    ['pending-deletion', `Chờ xóa 30 ngày (${model.tabCounts.pendingDeletion})`],
  ]

  const items = model.listState?.items ?? []
  const selectedAccount = model.detail?.account
  const dialogMeta = model.actionDialog ? actionCopy[model.actionDialog.kind] : null
  const bulkMeta = model.bulkDialog ? bulkCopy[model.bulkDialog.kind] : null
  const allOnPageSelected = items.length > 0 && items.every((u) => model.selectedIds.has(u.user_id))

  const accountColumns = [
    { key: 'select', label: 'Chọn' },
    { key: 'name', label: 'Họ tên' },
    { key: 'email', label: 'Email' },
    { key: 'role', label: 'Vai trò' },
    ...(model.tab === 'locked' ? [{ key: 'locked_info', label: 'Khóa tạm (lần sai · đến)' }] : []),
    ...(model.tab === 'pending-deletion' ? [{ key: 'deletion_info', label: 'Hạn xóa 30 ngày' }] : []),
    { key: 'status', label: 'Trạng thái' },
    { key: 'actions', label: 'Thao tác' },
  ]

  return (
    <div className={styles.flow}>
      {model.notice && <p role="status" className={styles.success}>{model.notice}</p>}

      {model.bulkReport && model.bulkReport.failures.length > 0 && (
        <div role="alert" className={styles.error}>
          <div className={styles.toolbar}>
            <strong>Một số tài khoản không thực hiện được ({model.bulkReport.failures.length}/{model.bulkReport.total}):</strong>
            <Button type="button" variant="text" onClick={model.dismissBulkReport}>Đóng</Button>
          </div>
          <ul>
            {model.bulkReport.failures.map((f, idx) => (
              <li key={idx}>{f.label}: {f.message}</li>
            ))}
          </ul>
        </div>
      )}

      <nav className={styles.tabs} aria-label="Nhóm quản lý tài khoản và bảo mật">
        {tabs.map(([id, label]) => (
          <button key={id} type="button" className={styles.tab}
            aria-current={model.tab === id ? 'page' : undefined}
            onClick={() => model.setTab(id)}>
            {label}
          </button>
        ))}
      </nav>

      <section className={styles.panel} aria-label="Danh sách tài khoản">
        <div className={styles.toolbar}>
          <div>
            <h2>Danh sách tài khoản ({model.listState?.total ?? 0})</h2>
            <p className={styles.meta}>Bấm họ tên để xem chi tiết; đánh dấu nhiều dòng để thao tác hàng loạt.</p>
          </div>
          <div className={styles.controls}>
            {model.tab === 'locked' && items.length > 0 && (
              <Button type="button" variant="secondary" onClick={model.unlockAllLocked} disabled={model.bulkPending}>
                Mở khóa tất cả ({model.tabCounts.locked})
              </Button>
            )}
            <Button type="button" variant="secondary" onClick={model.exportAllCsv}
              disabled={model.exportingCsv || !(model.listState?.total > 0)}>
              {model.exportingCsv ? 'Đang xuất CSV…' : 'Xuất CSV (toàn bộ lọc)'}
            </Button>
          </div>
        </div>

        <div className={styles.filterGrid}>
          <TextField label="Tìm theo tên hoặc email" value={model.query}
            onChange={(event) => model.setQuery(event.currentTarget.value)} maxLength={100} />
          <Select label="Vai trò" value={model.accountType}
            onChange={(event) => model.setAccountType(event.currentTarget.value)}>
            <option value="">Tất cả vai trò</option>
            {Object.entries(accountTypeLabels).map(([code, label]) => (
              <option key={code} value={code}>{label}</option>
            ))}
          </Select>
          {model.tab === 'all' && (
            <>
              <Select label="Trạng thái" value={model.status}
                onChange={(event) => model.setStatus(event.currentTarget.value)}>
                <option value="">Tất cả trạng thái</option>
                {Object.entries(accountStatusLabels).map(([code, label]) => (
                  <option key={code} value={code}>{label}</option>
                ))}
              </Select>
              <label className={styles.option}>
                <input type="checkbox" checked={model.lockedOnly}
                  onChange={(event) => model.setLockedOnly(event.currentTarget.checked)} />
                Chỉ tài khoản tạm khóa 15p
              </label>
            </>
          )}
        </div>

        <div className={styles.toolbar}>
          <div className={styles.controls}>
            {hasFilters && <Button type="button" variant="text" onClick={model.clearFilters}>Xóa bộ lọc</Button>}
            {items.length > 0 && (
              <Button type="button" variant="text" onClick={() => model.toggleSelectAll(items)}>
                {allOnPageSelected ? 'Bỏ chọn trang này' : 'Chọn cả trang này'}
              </Button>
            )}
          </div>
          {model.selectedIds.size > 0 && (
            <div className={styles.bulkBar}>
              <Badge>Đã chọn: {model.selectedIds.size}</Badge>
              <Button type="button" variant="secondary" onClick={() => model.openBulkAction('unlock')}>Mở khóa hàng loạt</Button>
              <Button type="button" variant="secondary" onClick={() => model.openBulkAction('reactivate')}>Kích hoạt hàng loạt</Button>
              <Button type="button" variant="danger" onClick={() => model.openBulkAction('deactivate')}>Vô hiệu hóa hàng loạt</Button>
              <Button type="button" variant="text" onClick={model.clearSelection}>Bỏ chọn</Button>
            </div>
          )}
        </div>

        {model.failure && <AsyncState state="error" description={model.failure.message}
          action={<Button variant="secondary" onClick={model.refresh}>Thử lại</Button>} />}
        {!model.failure && !model.listState && <AsyncState state="loading" />}
        {!model.failure && model.listState && items.length === 0 && (
          <AsyncState state="empty" title="Không có tài khoản nào trong mục này."
            action={hasFilters ? <Button variant="secondary" onClick={model.clearFilters}>Xóa bộ lọc</Button> : undefined} />
        )}
        {!model.failure && items.length > 0 && (
          <>
            <Table caption="Danh sách tài khoản hệ thống" columns={accountColumns} rows={items.map((user) => {
              const countdown = getDeletionCountdown(user.deletion_requested_at)
              return {
                id: user.user_id,
                select: <input type="checkbox" className={styles.rowCheckbox} aria-label={`Chọn ${user.full_name || user.email}`}
                  checked={model.selectedIds.has(user.user_id)}
                  onChange={() => model.toggleSelect(user.user_id)} />,
                name: <Button type="button" variant="text" onClick={() => model.setSelectedId(user.user_id)}>{user.full_name}</Button>,
                email: user.email ?? '—',
                role: accountTypeLabels[user.account_type] ?? user.account_type,
                locked_info: `${user.failed_login_count} lần · ${formatVietnamDateTime(user.locked_until)}`,
                deletion_info: <Badge tone={countdown.urgent ? 'danger' : 'warning'}>
                  {countdown.urgent ? `Sắp xóa · ${countdown.label}` : countdown.label}
                </Badge>,
                status: <div className={styles.controls}>
                  <Badge tone={user.status === 'ACTIVE' ? 'success' : user.status === 'INACTIVE' ? 'danger' : 'warning'}>
                    {user.status === 'INACTIVE' ? 'Bị khóa (INACTIVE)' : accountStatusLabels[user.status] ?? user.status}
                  </Badge>
                  {isTemporarilyLocked(user) && <Badge tone="warning">Tạm khóa 15p</Badge>}
                  {user.must_change_password && <Badge tone="neutral">Chưa đổi MK</Badge>}
                </div>,
                actions: <div className={styles.controls}>
                  {user.status === 'ACTIVE' && (
                    <Button type="button" variant="secondary" onClick={() => model.openAction('deactivate', user)}>Vô hiệu hóa</Button>
                  )}
                  {user.status === 'INACTIVE' && (
                    <Button type="button" variant="secondary" onClick={() => model.openAction('reactivate', user)}>Kích hoạt</Button>
                  )}
                  {isTemporarilyLocked(user) && (
                    <Button type="button" variant="secondary" onClick={() => model.openAction('unlock', user)}>Mở khóa tạm</Button>
                  )}
                </div>,
              }
            })} />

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
      </section>

      {model.selectedId && (
        <section className={styles.panel} aria-label="Chi tiết tài khoản">
          <div className={styles.toolbar}>
            <h2>Chi tiết tài khoản</h2>
            <div className={styles.controls}>
              {selectedAccount && (
                <ButtonLink variant="secondary"
                  href={buildAdminDeepLink(href, 'audit', { target_user_id: selectedAccount.user_id })}>
                  Xem toàn bộ nhật ký tài khoản này
                </ButtonLink>
              )}
              <Button type="button" variant="text" onClick={() => model.setSelectedId('')}>Đóng chi tiết</Button>
            </div>
          </div>
          {model.detailLoading && <AsyncState state="loading" title="Đang tải chi tiết tài khoản…" />}
          {model.detailError && <AsyncState state="error" description={model.detailError.message} />}
          {selectedAccount && (
            <>
              <dl className={styles.detailGrid}>
                <div><dt>Họ và tên</dt><dd>{selectedAccount.full_name ?? '—'}</dd></div>
                <div><dt>Email</dt><dd>{selectedAccount.email ?? '—'}</dd></div>
                <div><dt>Vai trò</dt><dd>{accountTypeLabels[selectedAccount.account_type] ?? selectedAccount.account_type}</dd></div>
                <div><dt>Trạng thái</dt><dd>{accountStatusLabels[selectedAccount.status] ?? selectedAccount.status}</dd></div>
                <div><dt>Xác minh email</dt><dd>{selectedAccount.email_verified ? 'Đã xác minh' : 'Chưa xác minh'}</dd></div>
                <div><dt>Đổi MK lần đầu</dt><dd>{selectedAccount.must_change_password ? 'Bắt buộc' : 'Không'}</dd></div>
                <div><dt>Số lần nhập sai / Khóa tạm</dt><dd>{selectedAccount.failed_login_count} · {selectedAccount.locked_until ? formatVietnamDateTime(selectedAccount.locked_until) : 'Không bị khóa'}</dd></div>
                <div><dt>Đơn giáo viên</dt><dd>{selectedAccount.teacher_application_status ?? 'Chưa nộp'}</dd></div>
                <div><dt>Đăng nhập gần nhất</dt><dd>{formatVietnamDateTime(selectedAccount.last_login_at)}</dd></div>
                <div><dt>Ngày tạo</dt><dd>{formatVietnamDateTime(selectedAccount.created_at)}</dd></div>
              </dl>

              <div className={styles.controls}>
                {selectedAccount.status === 'ACTIVE' && (
                  <Button type="button" variant="danger" onClick={() => model.openAction('deactivate', selectedAccount)}>Vô hiệu hóa tài khoản</Button>
                )}
                {selectedAccount.status === 'INACTIVE' && (
                  <Button type="button" variant="secondary" onClick={() => model.openAction('reactivate', selectedAccount)}>Kích hoạt lại</Button>
                )}
                {isTemporarilyLocked(selectedAccount) && (
                  <Button type="button" variant="secondary" onClick={() => model.openAction('unlock', selectedAccount)}>Mở khóa tạm</Button>
                )}
              </div>

              <h3>Lịch sử thao tác gần nhất</h3>
              {!model.detail.recent_audit_logs?.length ? (
                <p className={styles.meta}>Chưa có thao tác quản trị nào lên tài khoản này.</p>
              ) : (
                <Table caption="Nhật ký thao tác của tài khoản" columns={auditColumns}
                  rows={model.detail.recent_audit_logs.map((log) => ({
                    id: log.audit_log_id,
                    created_at: formatVietnamDateTime(log.created_at),
                    action: <Badge>{log.action}</Badge>,
                    actor_name: log.actor_name,
                    reason: log.reason ?? '—',
                  }))} />
              )}
            </>
          )}
        </section>
      )}

      <Dialog open={Boolean(model.actionDialog)} onClose={model.closeAction}
        title={dialogMeta?.title ?? ''}
        description={model.actionDialog ? `Tài khoản: ${model.actionDialog.user.full_name} (${model.actionDialog.user.email}). Thao tác sẽ được ghi vào nhật ký quản trị.` : ''}>
        <form className={styles.form} onSubmit={model.submitAction}>
          <TextField name="reason" label="Lý do thao tác" maxLength={1000}
            required={model.actionDialog?.kind === 'deactivate'} />
          {model.mutationError && <p role="alert" className={styles.error}>{model.mutationError}</p>}
          <div className={styles.controls}>
            <Button type="button" variant="secondary" onClick={model.closeAction} disabled={model.mutationPending}>Hủy</Button>
            <Button type="submit" variant={dialogMeta?.variant ?? 'primary'} disabled={model.mutationPending}>
              {dialogMeta?.submit ?? 'Thực hiện'}
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog open={Boolean(model.bulkDialog)} onClose={model.closeBulkAction}
        title={bulkMeta?.title ?? ''}
        description={`Áp dụng cho ${model.selectedIds.size} tài khoản đã chọn (bảo toàn BR-09 chặn khóa Admin cuối).`}>
        <form className={styles.form} onSubmit={model.submitBulkAction}>
          <TextField name="reason" label="Lý do chung cho cả nhóm" maxLength={1000}
            required={model.bulkDialog?.kind === 'deactivate'} />
          <div className={styles.controls}>
            <Button type="button" variant="secondary" onClick={model.closeBulkAction} disabled={model.bulkPending}>Hủy</Button>
            <Button type="submit" variant={bulkMeta?.variant ?? 'primary'} disabled={model.bulkPending}>
              {bulkMeta?.submit ?? 'Thực hiện'}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  )
}
