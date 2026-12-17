import { useEffect, useState } from 'react'
import { AsyncState, Badge, Button, ButtonLink, Table } from '../../../shared/ui/index.js'
import { formatVietnamDateTime } from '../../../shared/lib/formatDate.js'
import { listAdminAccounts, unlockAccount } from '../api/adminApi.js'
import { accountTypeLabels } from '../model/useAdminAccounts.js'
import styles from './AccountFlow.module.css'

const lockedColumns = [
  { key: 'name', label: 'Họ tên' },
  { key: 'email', label: 'Email' },
  { key: 'failures', label: 'Số lần sai', align: 'right' },
  { key: 'until', label: 'Khóa đến (UTC+7)' },
  { key: 'action', label: 'Thao tác' },
]

const firstLoginColumns = [
  { key: 'name', label: 'Họ tên' },
  { key: 'email', label: 'Email' },
  { key: 'role', label: 'Vai trò' },
  { key: 'created', label: 'Ngày tạo' },
]

const deletionColumns = [
  { key: 'name', label: 'Họ tên' },
  { key: 'email', label: 'Email' },
  { key: 'requested', label: 'Ngày yêu cầu' },
  { key: 'remaining', label: 'Thời hạn 30 ngày' },
]

function daysRemaining(requestedAt) {
  if (!requestedAt) return '—'
  const deadline = Date.parse(requestedAt) + 30 * 86_400_000
  const days = Math.max(0, Math.ceil((deadline - Date.now()) / 86_400_000))
  return days === 0 ? 'Đến hạn xóa' : `Còn ${days} ngày`
}

export function AdminSecurityPage({ href }) {
  const [data, setData] = useState(null)
  const [failure, setFailure] = useState(null)
  const [busyId, setBusyId] = useState('')
  const [notice, setNotice] = useState('')
  const [reload, setReload] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setFailure(null)
    Promise.all([
      listAdminAccounts({ locked_only: true, page_size: 50 }, controller.signal),
      listAdminAccounts({ status: 'ACTIVE', page_size: 50 }, controller.signal),
      listAdminAccounts({ status: 'PENDING_DELETION', page_size: 50 }, controller.signal),
    ]).then(
      ([lockedRes, activeRes, pendingRes]) => {
        if (controller.signal.aborted) return
        setData({
          locked: lockedRes.items ?? [],
          mustChange: (activeRes.items ?? []).filter((u) => u.must_change_password),
          pendingDeletion: pendingRes.items ?? [],
        })
      },
      (error) => { if (!controller.signal.aborted) setFailure(error) },
    )
    return () => controller.abort()
  }, [reload])

  async function quickUnlock(user) {
    setBusyId(user.user_id)
    setNotice('')
    try {
      await unlockAccount(user.user_id, 'Mở khóa nhanh từ màn Kiểm tra bảo mật')
      setNotice(`Đã mở khóa tạm cho ${user.full_name} (${user.email}).`)
      setReload((n) => n + 1)
    } catch (error) {
      setFailure(error)
    } finally {
      setBusyId('')
    }
  }

  if (failure?.status === 401 || failure?.status === 403) {
    return (
      <section className={styles.panel}>
        <AsyncState state="forbidden" description={failure.message}
          action={<ButtonLink href={href('account', 'login', 'guest')}>Đăng nhập quản trị</ButtonLink>} />
      </section>
    )
  }
  if (failure) {
    return (
      <section className={styles.panel}>
        <AsyncState state="error" description={failure.message}
          action={<Button variant="secondary" onClick={() => setReload((n) => n + 1)}>Thử lại</Button>} />
      </section>
    )
  }
  if (!data) {
    return (
      <section className={styles.panel}>
        <AsyncState state="loading" title="Đang kiểm tra trạng thái bảo mật tài khoản…" />
      </section>
    )
  }

  return (
    <div className={styles.flow}>
      {notice && <p role="status" className={styles.success}>{notice}</p>}

      <section className={styles.metricsGrid} aria-label="Tổng quan bảo mật">
        <article className={styles.metricCard}>
          <p className={styles.meta}>Đang khóa tạm 15 phút (BR-04)</p>
          <p className={styles.metricValue}>{data.locked.length}</p>
          <p className={styles.meta}>Tài khoản nhập sai mật khẩu 5 lần liên tiếp.</p>
        </article>
        <article className={styles.metricCard}>
          <p className={styles.meta}>Chưa đổi MK lần đầu (BR-02)</p>
          <p className={styles.metricValue}>{data.mustChange.length}</p>
          <p className={styles.meta}>Nhân sự mới tạo/nhập CSV đang bị khóa quyền cho tới khi đổi MK.</p>
        </article>
        <article className={styles.metricCard}>
          <p className={styles.meta}>Chờ xóa 30 ngày (BR-10)</p>
          <p className={styles.metricValue}>{data.pendingDeletion.length}</p>
          <p className={styles.meta}>Tài khoản sẽ được AccountPurgeJob ẩn danh sau 30 ngày.</p>
        </article>
      </section>

      <section className={styles.panel} aria-label="Tài khoản đang khóa tạm">
        <div className={styles.toolbar}>
          <h2>Tài khoản đang khóa tạm 15 phút ({data.locked.length})</h2>
          <Button type="button" variant="secondary" onClick={() => setReload((n) => n + 1)}>Làm mới</Button>
        </div>
        {!data.locked.length ? (
          <AsyncState state="empty" title="Không có tài khoản nào đang bị khóa tạm." />
        ) : (
          <Table caption="Danh sách tài khoản đang khóa tạm" columns={lockedColumns}
            rows={data.locked.map((u) => ({
              id: u.user_id,
              name: u.full_name ?? '—',
              email: u.email ?? '—',
              failures: u.failed_login_count,
              until: formatVietnamDateTime(u.locked_until),
              action: <Button type="button" variant="secondary" disabled={busyId === u.user_id}
                onClick={() => quickUnlock(u)}>Mở khóa</Button>,
            }))} />
        )}
      </section>

      <section className={styles.panel} aria-label="Nhân sự chưa đổi mật khẩu lần đầu">
        <h2>Nhân sự chưa đổi mật khẩu lần đầu ({data.mustChange.length})</h2>
        {!data.mustChange.length ? (
          <AsyncState state="empty" title="Tất cả nhân sự đã hoàn tất đổi mật khẩu lần đầu." />
        ) : (
          <Table caption="Tài khoản bắt buộc đổi mật khẩu lần đầu" columns={firstLoginColumns}
            rows={data.mustChange.map((u) => ({
              id: u.user_id,
              name: u.full_name ?? '—',
              email: u.email ?? '—',
              role: <Badge>{accountTypeLabels[u.account_type] ?? u.account_type}</Badge>,
              created: formatVietnamDateTime(u.created_at),
            }))} />
        )}
      </section>

      <section className={styles.panel} aria-label="Hàng đợi xóa tài khoản 30 ngày">
        <h2>Hàng đợi xóa tài khoản 30 ngày ({data.pendingDeletion.length})</h2>
        {!data.pendingDeletion.length ? (
          <AsyncState state="empty" title="Không có tài khoản nào đang chờ xóa." />
        ) : (
          <Table caption="Tài khoản đang trong thời gian chờ xóa 30 ngày" columns={deletionColumns}
            rows={data.pendingDeletion.map((u) => ({
              id: u.user_id,
              name: u.full_name ?? '—',
              email: u.email ?? '—',
              requested: formatVietnamDateTime(u.deletion_requested_at),
              remaining: <Badge tone="warning">{daysRemaining(u.deletion_requested_at)}</Badge>,
            }))} />
        )}
      </section>
    </div>
  )
}
