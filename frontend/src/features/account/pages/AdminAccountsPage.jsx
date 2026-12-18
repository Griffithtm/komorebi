import { AsyncState, Badge, Button, ButtonLink, Dialog, Select, Table, TextField } from '../../../shared/ui/index.js'
import { formatVietnamDateTime } from '../../../shared/lib/formatDate.js'
import {
  accountStatusLabels, accountTypeLabels, getDeletionCountdown, isTemporarilyLocked, useAdminAccounts,
} from '../model/useAdminAccounts.js'
import { AdminAccountDetailPanel } from './AdminAccountDetailPanel.jsx'
import styles from './AccountFlow.module.css'

const actionCopy = {
  deactivate: { title: 'Vô hiệu hóa tài khoản', submit: 'Vô hiệu hóa', variant: 'danger' },
  reactivate: { title: 'Kích hoạt lại tài khoản', submit: 'Kích hoạt lại', variant: 'primary' },
  unlock: { title: 'Mở khóa tạm thời', submit: 'Mở khóa', variant: 'primary' },
}

const bulkCopy = {
  deactivate: { title: 'Vô hiệu hóa hàng loạt', submit: 'Vô hiệu hóa', variant: 'danger', key: 'deactivatable' },
  reactivate: { title: 'Kích hoạt lại hàng loạt', submit: 'Kích hoạt', variant: 'primary', key: 'reactivatable' },
  unlock: { title: 'Mở khóa tạm hàng loạt', submit: 'Mở khóa', variant: 'primary', key: 'unlockable' },
}

export function AdminAccountsPage({ href }) {
  const model = useAdminAccounts()
  const hasFilters = Boolean(model.query || model.accountType || model.status || model.lockedOnly)

  if (model.failure?.status === 401 || model.failure?.status === 403) {
    return (
      <section className={styles.panel}>
        <AsyncState state="forbidden" description={model.failure.message}
          action={<ButtonLink href={href('account', 'login', 'guest')}>Đăng nhập quản trị</ButtonLink>} />
      </section>
    )
  }

  const items = model.listState?.items ?? []
  const selectableItems = items.filter((u) => u.status !== 'DELETED')
  const allOnPageSelected = selectableItems.length > 0 && selectableItems.every((u) => model.selectedIds.has(u.user_id))
  const { unlockable, reactivatable, deactivatable } = model.selectionSummary
  const dialogMeta = model.actionDialog ? actionCopy[model.actionDialog.kind] : null
  const bulkMeta = model.bulkDialog ? bulkCopy[model.bulkDialog.kind] : null
  const eligibleCount = bulkMeta ? (model.selectionSummary[bulkMeta.key]?.length ?? 0) : 0

  const accountColumns = [
    {
      key: 'select',
      label: (
        <input type="checkbox" className={styles.rowCheckbox} aria-label="Chọn tất cả tài khoản trên trang này"
          checked={allOnPageSelected} disabled={!selectableItems.length}
          onChange={() => model.toggleSelectAll(selectableItems)} />
      ),
    },
    { key: 'name', label: 'Họ tên' },
    { key: 'email', label: 'Email' },
    { key: 'role', label: 'Vai trò' },
    ...(model.lockedOnly ? [{ key: 'locked_info', label: 'Khóa tạm' }] : []),
    ...(model.status === 'PENDING_DELETION' ? [{ key: 'deletion_info', label: 'Hạn xóa' }] : []),
    { key: 'status', label: 'Trạng thái' },
    { key: 'actions', label: 'Thao tác' },
  ]

  return (
    <div className={styles.flow}>
      {model.notice && <p role="status" className={styles.success}>{model.notice}</p>}

      {model.bulkReport && model.bulkReport.failures.length > 0 && (
        <div role="alert" className={styles.error}>
          <div className={styles.toolbar}>
            <strong>Không thực hiện được ({model.bulkReport.failures.length}/{model.bulkReport.total}):</strong>
            <Button type="button" variant="text" onClick={model.dismissBulkReport}>Đóng</Button>
          </div>
          <ul>{model.bulkReport.failures.map((f, idx) => <li key={idx}>{f.label}: {f.message}</li>)}</ul>
        </div>
      )}

      <section className={styles.panel} aria-label="Danh sách tài khoản">
        <div className={styles.toolbar}>
          <h2>Tài khoản ({model.listState?.total ?? 0})</h2>
          <div className={styles.controls}>
            {model.lockedOnly && items.length > 0 && (
              <Button type="button" variant="secondary" onClick={model.unlockAllLocked} disabled={model.bulkPending}>
                Mở khóa tất cả
              </Button>
            )}
            <Button type="button" variant="secondary" onClick={model.exportAllCsv}
              disabled={model.exportingCsv || !(model.listState?.total > 0)}>
              {model.exportingCsv ? 'Đang xuất…' : 'Xuất CSV'}
            </Button>
          </div>
        </div>

        <div className={styles.filterGrid}>
          <TextField label="Tìm theo tên hoặc email" value={model.query}
            onChange={(event) => model.setQuery(event.currentTarget.value)} maxLength={100} />
          <Select label="Vai trò" value={model.accountType}
            onChange={(event) => model.setAccountType(event.currentTarget.value)}>
            <option value="">Tất cả vai trò</option>
            {Object.entries(accountTypeLabels).map(([code, label]) => <option key={code} value={code}>{label}</option>)}
          </Select>
          <Select label="Trạng thái" value={model.status}
            onChange={(event) => model.setStatus(event.currentTarget.value)}>
            <option value="">Tất cả trạng thái</option>
            {Object.entries(accountStatusLabels).map(([code, label]) => <option key={code} value={code}>{label}</option>)}
          </Select>
          <label className={styles.option}>
            <input type="checkbox" checked={model.lockedOnly}
              onChange={(event) => model.setLockedOnly(event.currentTarget.checked)} />
            Chỉ tài khoản tạm khóa 15p
          </label>
        </div>

        {(hasFilters || model.selectedIds.size > 0) && (
          <div className={styles.toolbar}>
            <div className={styles.controls}>
              {hasFilters && <Button type="button" variant="text" onClick={model.clearFilters}>Xóa bộ lọc</Button>}
            </div>
            {model.selectedIds.size > 0 && (
              <div className={styles.bulkBar}>
                <Badge>Đã chọn: {model.selectedIds.size}</Badge>
                {unlockable.length > 0 && (
                  <Button type="button" variant="secondary" onClick={() => model.openBulkAction('unlock')}>Mở khóa tạm ({unlockable.length})</Button>
                )}
                {reactivatable.length > 0 && (
                  <Button type="button" variant="secondary" onClick={() => model.openBulkAction('reactivate')}>Kích hoạt ({reactivatable.length})</Button>
                )}
                {deactivatable.length > 0 && (
                  <Button type="button" variant="danger" onClick={() => model.openBulkAction('deactivate')}>Vô hiệu hóa ({deactivatable.length})</Button>
                )}
                <Button type="button" variant="text" onClick={model.clearSelection}>Bỏ chọn</Button>
              </div>
            )}
          </div>
        )}

        {model.failure && <AsyncState state="error" description={model.failure.message}
          action={<Button variant="secondary" onClick={model.refresh}>Thử lại</Button>} />}
        {!model.failure && !model.listState && <AsyncState state="loading" />}
        {!model.failure && model.listState && items.length === 0 && (
          <AsyncState state="empty" title="Không có tài khoản nào phù hợp."
            action={hasFilters ? <Button variant="secondary" onClick={model.clearFilters}>Xóa bộ lọc</Button> : undefined} />
        )}
        {!model.failure && items.length > 0 && (
          <>
            <div className={styles.tableCompact}>
              <Table caption="Danh sách tài khoản" columns={accountColumns} rows={items.map((user) => {
                const isDeleted = user.status === 'DELETED'
                const countdown = getDeletionCountdown(user.deletion_requested_at)
                return {
                  id: user.user_id,
                  select: isDeleted ? null : (
                    <input type="checkbox" className={styles.rowCheckbox} aria-label={`Chọn ${user.full_name || user.email}`}
                      checked={model.selectedIds.has(user.user_id)} onChange={() => model.toggleSelect(user.user_id)} />
                  ),
                  name: (
                    <Button type="button" variant="text" onClick={() => model.setSelectedId(user.user_id)}>
                      {isDeleted ? `Tài khoản đã xóa (#${user.user_id})` : user.full_name}
                    </Button>
                  ),
                  email: isDeleted ? <span className={styles.meta}>Đã ẩn danh (BR-10)</span> : user.email ?? '—',
                  role: accountTypeLabels[user.account_type] ?? user.account_type,
                  locked_info: `${user.failed_login_count} lần · ${formatVietnamDateTime(user.locked_until)}`,
                  deletion_info: <Badge tone={countdown.urgent ? 'danger' : 'warning'}>{countdown.label}</Badge>,
                  status: (
                    <div className={styles.controls}>
                      <Badge tone={user.status === 'ACTIVE' ? 'success' : user.status === 'INACTIVE' ? 'danger' : user.status === 'DELETED' ? 'neutral' : 'warning'}>
                        {accountStatusLabels[user.status] ?? user.status}
                      </Badge>
                      {isTemporarilyLocked(user) && <Badge tone="warning">Tạm khóa 15p</Badge>}
                      {user.must_change_password && !isDeleted && <Badge tone="neutral">Chưa đổi MK</Badge>}
                    </div>
                  ),
                  actions: isDeleted ? null : (
                    <div className={styles.controls}>
                      {user.status === 'ACTIVE' && (
                        <Button type="button" variant="secondary" onClick={() => model.openAction('deactivate', user)}>Vô hiệu hóa</Button>
                      )}
                      {user.status === 'INACTIVE' && (
                        <Button type="button" variant="secondary" onClick={() => model.openAction('reactivate', user)}>Kích hoạt</Button>
                      )}
                      {isTemporarilyLocked(user) && (
                        <Button type="button" variant="secondary" onClick={() => model.openAction('unlock', user)}>Mở khóa tạm</Button>
                      )}
                    </div>
                  ),
                }
              })} />
            </div>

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

      <AdminAccountDetailPanel selectedId={model.selectedId} detail={model.detail}
        detailLoading={model.detailLoading} detailError={model.detailError} href={href}
        onClose={() => model.setSelectedId('')} onOpenAction={model.openAction} />

      <Dialog open={Boolean(model.actionDialog)} onClose={model.closeAction}
        title={dialogMeta?.title ?? ''}
        description={model.actionDialog ? `${model.actionDialog.user.full_name} (${model.actionDialog.user.email})` : ''}>
        <form className={styles.form} onSubmit={model.submitAction}>
          <TextField name="reason" label="Lý do thao tác" maxLength={1000} required={model.actionDialog?.kind === 'deactivate'} />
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
        description={`Áp dụng cho ${eligibleCount} tài khoản hợp lệ trong ${model.selectedIds.size} dòng đã chọn.`}>
        <form className={styles.form} onSubmit={model.submitBulkAction}>
          <TextField name="reason" label="Lý do chung" maxLength={1000} required={model.bulkDialog?.kind === 'deactivate'} />
          <div className={styles.controls}>
            <Button type="button" variant="secondary" onClick={model.closeBulkAction} disabled={model.bulkPending}>Hủy</Button>
            <Button type="submit" variant={bulkMeta?.variant ?? 'primary'} disabled={model.bulkPending || eligibleCount === 0}>
              {bulkMeta?.submit ?? 'Thực hiện'}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  )
}
