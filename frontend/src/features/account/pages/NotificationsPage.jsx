import { AsyncState, Badge, Button, ButtonLink, Select, TextField } from '../../../shared/ui/index.js'
import { formatVietnamDateTime } from '../../../shared/lib/formatDate.js'
import {
  getAllowedNotificationEvents, matchesNotificationSearch, safeNotificationLink,
} from '../model/notificationGuards.js'
import { notificationEventLabels, useNotifications } from '../model/useNotifications.js'
import styles from './AccountFlow.module.css'

export function NotificationsPage({ href, role }) {
  const model = useNotifications()
  const allowedEvents = getAllowedNotificationEvents(role, Object.keys(notificationEventLabels))
  const allowedSet = new Set(allowedEvents)
  const filtered = model.unreadOnly || Boolean(model.eventType) || Boolean(model.search.trim())

  if (model.failure?.status === 401) {
    return (
      <section className={styles.panel}>
        <AsyncState state="forbidden" title="Vui lòng đăng nhập" description={model.failure.message}
          action={<ButtonLink href={href('account', 'login', 'guest')}>Đăng nhập</ButtonLink>} />
      </section>
    )
  }

  const visibleItems = (model.items ?? []).filter((note) =>
    (!note.event_type || allowedSet.has(note.event_type)) &&
    matchesNotificationSearch(note, model.search, notificationEventLabels))

  return (
    <section className={styles.panel} aria-label="Thông báo cá nhân">
      <div className={styles.noticeFilterRow}>
        <TextField label="Tìm theo nội dung" value={model.search} maxLength={100}
          onChange={(event) => model.setSearch(event.currentTarget.value)} />
        <Select label="Trạng thái đọc" value={model.unreadOnly ? 'unread' : 'all'}
          onChange={(event) => model.setUnreadOnly(event.currentTarget.value === 'unread')}>
          <option value="all">Tất cả</option>
          <option value="unread">Chỉ chưa đọc</option>
        </Select>
        <Select label="Loại sự kiện" value={model.eventType}
          onChange={(event) => model.setEventType(event.currentTarget.value)}>
          <option value="">Tất cả sự kiện của vai trò</option>
          {allowedEvents.map((code) => (
            <option key={code} value={code}>{notificationEventLabels[code] ?? code}</option>
          ))}
        </Select>
        <Button type="button" variant="secondary" disabled={model.pending || model.unreadCount === 0}
          onClick={model.markAllRead}>Đánh dấu tất cả đã đọc</Button>
      </div>

      {filtered && (
        <div className={styles.controls}>
          <Button type="button" variant="text" onClick={model.clearFilters}>Xóa bộ lọc</Button>
        </div>
      )}

      {model.success && <p role="status" className={styles.success}>{model.success}</p>}
      {model.failure && <AsyncState state="error" description={model.failure.message}
        action={<Button variant="secondary" onClick={model.refresh}>Thử lại</Button>} />}
      {!model.failure && !model.items && <AsyncState state="loading" />}
      {!model.failure && model.items && visibleItems.length === 0 && (
        <AsyncState state="empty"
          title={filtered ? 'Không có thông báo khớp bộ lọc.' : 'Bạn chưa có thông báo nào.'}
          action={filtered ? <Button variant="secondary" onClick={model.clearFilters}>Xóa bộ lọc</Button> : undefined} />
      )}
      {!model.failure && model.items && visibleItems.length > 0 && (
        <ul className={styles.list}>
          {visibleItems.map((note) => {
            const safeLink = safeNotificationLink(note.link_path, role, role === 'teacher' || model.isTeacher)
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
                  {safeLink && (
                    <Button type="button" variant="secondary" disabled={model.pending}
                      onClick={() => model.openNotification(note, safeLink.href)}>
                      {safeLink.label}
                    </Button>
                  )}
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
