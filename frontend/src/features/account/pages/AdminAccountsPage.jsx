import { useRef } from 'react'
import { AsyncState, Badge, Button, ButtonLink, Dialog, Select, Table, TextField } from '../../../shared/ui/index.js'
import { formatVietnamDateTime } from '../../../shared/lib/formatDate.js'
import { downloadCsv } from '../model/csvExport.js'
import {
  accountStatusLabels, accountTypeLabels, isTemporarilyLocked, useAdminAccounts,
} from '../model/useAdminAccounts.js'
import styles from './AccountFlow.module.css'

const accountColumns = [
  { key: 'name', label: 'Họ tên' },
  { key: 'email', label: 'Email' },
  { key: 'role', label: 'Vai trò' },
  { key: 'status', label: 'Trạng thái' },
  { key: 'actions', label: 'Thao tác' },
]

const auditColumns = [
  { key: 'created_at', label: 'Thời gian' },
  { key: 'action', label: 'Hành động' },
  { key: 'actor_name', label: 'Người thao tác' },
  { key: 'reason', label: 'Lý do' },
]

const previewColumns = [
  { key: 'row', label: 'Dòng' },
  { key: 'full_name', label: 'Họ tên' },
  { key: 'email', label: 'Email' },
  { key: 'status', label: 'Kết quả kiểm tra' },
]

const actionCopy = {
  deactivate: { title: 'Vô hiệu hóa tài khoản', submit: 'Vô hiệu hóa tài khoản', variant: 'danger' },
  reactivate: { title: 'Kích hoạt lại tài khoản', submit: 'Kích hoạt lại', variant: 'primary' },
  unlock: { title: 'Mở khóa tạm thời', submit: 'Mở khóa tài khoản', variant: 'primary' },
}

export function AdminAccountsPage({ href }) {
  const model = useAdminAccounts()
  const csvInputRef = useRef(null)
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
  const selectedAccount = model.detail?.account
  const dialogMeta = model.actionDialog ? actionCopy[model.actionDialog.kind] : null

  function exportAccountsCsv() {
    downloadCsv(
      'komorebi-accounts.csv',
      ['ID', 'Họ và tên', 'Email', 'Vai trò', 'Trạng thái', 'Xác minh email', 'Đổi MK lần đầu', 'Khóa tạm đến', 'Ngày tạo'],
      items.map((u) => [
        u.user_id, u.full_name ?? '', u.email ?? '', u.account_type, u.status,
        u.email_verified ? 'Đã xác minh' : 'Chưa xác minh',
        u.must_change_password ? 'Bắt buộc' : 'Không',
        u.locked_until ?? '', u.created_at ?? '',
      ]),
    )
  }

  return (
    <div className={styles.flow}>
      {model.notice && <p role="status" className={styles.success}>{model.notice}</p>}

      <section className={styles.panel} aria-label="Danh sách tài khoản">
        <div className={styles.toolbar}>
          <div>
            <h2>Danh sách tài khoản ({model.listState?.total ?? 0})</h2>
            <p className={styles.meta}>Bấm vào họ tên để xem chi tiết tài khoản, trạng thái đơn giáo viên và lịch sử thao tác.</p>
          </div>
          <div className={styles.controls}>
            <input ref={csvInputRef} type="file" accept=".csv,text/csv" hidden onChange={model.previewCsv} />
            <Button type="button" variant="secondary" onClick={exportAccountsCsv} disabled={!items.length}>Xuất CSV</Button>
            <Button type="button" variant="secondary" onClick={model.downloadCsvTemplate}>Tải file mẫu (.csv)</Button>
            <Button type="button" disabled={model.importPending}
              onClick={() => csvInputRef.current?.click()}>
              {model.importPending ? 'Đang kiểm tra CSV…' : 'Nhập Biên tập viên (.csv)'}
            </Button>
          </div>
        </div>

        {model.importError && (
          <div role="alert" className={styles.error}>
            <p>{model.importError}</p>
            {model.importErrors.length > 0 && (
              <ul>
                {model.importErrors.map((err, idx) => (
                  <li key={idx}>Dòng {err.row} ({err.field}): {err.message}</li>
                ))}
              </ul>
            )}
          </div>
        )}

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
            Chỉ tài khoản đang khóa tạm
          </label>
        </div>

        {hasFilters && (
          <div className={styles.controls}>
            <Button type="button" variant="text" onClick={model.clearFilters}>Xóa bộ lọc</Button>
          </div>
        )}

        {model.failure && <AsyncState state="error" description={model.failure.message}
          action={<Button variant="secondary" onClick={model.refresh}>Thử lại</Button>} />}
        {!model.failure && !model.listState && <AsyncState state="loading" />}
        {!model.failure && model.listState && items.length === 0 && (
          <AsyncState state="empty" title="Không có tài khoản khớp bộ lọc."
            action={hasFilters ? <Button variant="secondary" onClick={model.clearFilters}>Xóa bộ lọc</Button> : undefined} />
        )}
        {!model.failure && items.length > 0 && (
          <>
            <Table caption="Danh sách tài khoản hệ thống" columns={accountColumns} rows={items.map((user) => ({
              id: user.user_id,
              name: <Button type="button" variant="text" onClick={() => model.setSelectedId(user.user_id)}>{user.full_name}</Button>,
              email: user.email ?? '—',
              role: accountTypeLabels[user.account_type] ?? user.account_type,
              status: <div className={styles.controls}>
                <Badge tone={user.status === 'ACTIVE' ? 'success' : user.status === 'INACTIVE' ? 'danger' : 'warning'}>
                  {accountStatusLabels[user.status] ?? user.status}
                </Badge>
                {isTemporarilyLocked(user) && <Badge tone="warning">Khóa tạm</Badge>}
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
      </section>

      {model.selectedId && (
        <section className={styles.panel} aria-label="Chi tiết tài khoản">
          <div className={styles.toolbar}>
            <h2>Chi tiết tài khoản</h2>
            <Button type="button" variant="text" onClick={() => model.setSelectedId('')}>Đóng chi tiết</Button>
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

      <Dialog open={Boolean(model.importPreview)} onClose={model.closeImportPreview}
        title="Xem trước danh sách Biên tập viên (.csv)"
        description={model.importPreview
          ? `Tệp ${model.importPreview.file?.name ?? ''} · Tổng ${model.importPreview.total_rows} dòng (${model.importPreview.valid_count} tạo mới, ${model.importPreview.skipped_count ?? 0} đã có — bỏ qua, ${model.importPreview.error_count} lỗi).`
          : ''}>
        {model.importPreview && (
          <div className={styles.form}>
            <div className={styles.controls}>
              <Badge>Tổng: {model.importPreview.total_rows}</Badge>
              <Badge tone="success">Tạo mới: {model.importPreview.valid_count}</Badge>
              {(model.importPreview.skipped_count ?? 0) > 0 && (
                <Badge tone="warning">Đã có (bỏ qua): {model.importPreview.skipped_count}</Badge>
              )}
              {model.importPreview.error_count > 0 && (
                <Badge tone="danger">Lỗi: {model.importPreview.error_count}</Badge>
              )}
            </div>
            <Table caption="Danh sách kiểm tra trước khi nhập" columns={previewColumns}
              rows={(model.importPreview.rows ?? []).map((item) => ({
                id: `${item.row}-${item.email}`,
                row: item.row,
                full_name: item.full_name || '—',
                email: item.email || '—',
                status: item.status === 'VALID'
                  ? <Badge tone="success">Tạo mới</Badge>
                  : item.status === 'SKIPPED'
                    ? <div className={styles.controls}>
                        <Badge tone="warning">Bỏ qua</Badge>
                        <span>{item.error}</span>
                      </div>
                    : <div className={styles.controls}>
                        <Badge tone="danger">Lỗi — bỏ qua</Badge>
                        <span>{item.error}</span>
                      </div>,
              }))} />
            <div className={styles.controls}>
              <Button type="button" variant="secondary" onClick={model.closeImportPreview} disabled={model.importPending}>
                Hủy
              </Button>
              <Button type="button" onClick={model.confirmImportCsv}
                disabled={!model.importPreview.can_import || model.importPending}>
                {model.importPending
                  ? 'Đang tạo tài khoản…'
                  : `Xác nhận tạo ${model.importPreview.valid_count} Biên tập viên`}
              </Button>
            </div>
          </div>
        )}
      </Dialog>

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
    </div>
  )
}
