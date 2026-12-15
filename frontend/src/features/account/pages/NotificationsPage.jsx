import { AsyncState, Badge, Button, Select } from '../../../shared/ui/index.js'
import { formatVietnamDateTime } from '../../../shared/lib/formatDate.js'
import { notificationPath } from '../model/useLiveAccount.js'
import { notificationEventLabels, useNotifications } from '../model/useNotifications.js'
import styles from './AccountFlow.module.css'

export function NotificationsPage({ href }) {
  const model = useNotifications()
  const filtered = model.unreadOnly || Boolean(model.eventType)

  if (model.failure?.status === 401) {
    return <AsyncState state="forbidden" title="Vui lòng đăng nhập"
      action={<a href={href('account', 'login', 'guest')}>Đăng nhập</a>} />
  }

  return (
    <section className={styles.panel} aria-label="Thông báo cá nhân">
      <div className={styles.toolbar}>
        <div className={styles.fields}>
          <Select label="Trạng thái đọc" value={model.unreadOnly ? 'unread' : 'all'}
            onChange={(event) => model.setUnreadOnly(event.currentTarget.value === 'unread')}>
            <option value="all">Tất cả</option>
            <option value="unread">Chỉ chưa đọc</option>
          </Select>
          <Select label="Loại sự kiện" value={model.eventType}
            onChange={(event) => model.setEventType(event.currentTarget.value)}>
            <option value="">Tất cả sự kiện</option>
            {Object.entries(notificationEventLabels).map(([code, label]) => (
              <option key={code} value={code}>{label}</option>
            ))}
          </Select>
        </div>
        <div className={styles.controls}>
          {filtered && <Button type="button" variant="text" onClick={model.clearFilters}>Xóa bộ lọc</Button>}
          <Button type="button" variant="secondary" disabled={model.pending || model.unreadCount === 0}
            onClick={model.markAllRead}>Đánh dấu tất cả đã đọc</Button>
        </div>
      </div>

      {model.success && <p role="status" className={styles.success}>{model.success}</p>}
      {model.failure && <AsyncState state="error" description={model.failure.message}
        action={<Button variant="secondary" onClick={model.refresh}>Thử lại</Button>} />}
      {!model.failure && !model.items && <AsyncState state="loading" />}
      {!model.failure && model.items && model.items.length === 0 && (
        <AsyncState state="empty"
          title={filtered ? 'Không có thông báo khớp bộ lọc.' : 'Bạn chưa có thông báo nào.'}
          action={filtered ? <Button variant="secondary" onClick={model.clearFilters}>Xóa bộ lọc</Button> : undefined} />
      )}
      {!model.failure && model.items && model.items.length > 0 && (
        <ul className={styles.list}>
          {model.items.map((note) => {
            const link = notificationPath(note.link_path)
            return (
              <li key={note.notification_id} className={styles.noticeRow}>
                <div>
                  <div className={styles.controls}>
                    <Badge tone={note.read_at ? 'neutral' : 'success'}>{note.read_at ? 'Đã đọc' : 'Chưa đọc'}</Badge>
                    {note.event_type && <span className={styles.meta}>{notificationEventLabels[note.event_type] ?? note.event_type}</span>}
                  </div>
                  <h2>{note.message}</h2>
                  <p className={styles.meta}>{formatVietnamDateTime(note.created_at)}</p>
                </div>
                <div className={styles.controls}>
                  {link && <a className={styles.noticeLink} href={link}>Mở nội dung</a>}
                  {!note.read_at && (
                    <Button type="button" variant="text" disabled={model.pending}
                      onClick={() => model.markRead(note.notification_id)}>Đánh dấu đã đọc</Button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
