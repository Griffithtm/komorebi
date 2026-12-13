import { AsyncState, Badge, Button, Dialog, Select, TextField } from '../../../shared/ui/index.js'
import { formatDemoDate, roleLabels } from '../model/accountDemo.js'
import { feedbackStates, useFeedbackPreview, useNotificationsPreview } from '../model/useMemberPreview.js'
import styles from './AccountFlow.module.css'

export function NotificationsPage({ role }) {
  const notice = useNotificationsPreview(role)
  const unseen = notice.items.filter((item) => !item.read).length

  return (
    <section className={styles.panel} aria-label="Hộp thông báo">
      <div className={styles.controls}>
        <Badge>{unseen} chưa đọc</Badge>
        <Button variant="secondary" onClick={() => notice.markRead(null)} disabled={unseen === 0}>Đánh dấu tất cả đã đọc</Button>
      </div>
      {!notice.items.length ? <AsyncState state="empty" title="Bạn chưa có thông báo." /> : (
        <ul className={styles.list}>
          {notice.items.map((item) => (
            <li className={styles.listItem} key={item.id}>
              <p>{item.message}</p>
              <p className={styles.meta}>{formatDemoDate(item.at)} · {item.read ? 'Đã đọc' : 'Chưa đọc'}</p>
              {!item.read && <div><Button variant="text" onClick={() => notice.markRead(item.id)}>Đánh dấu đã đọc</Button></div>}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export function FeedbackPage({ role, screen, onNotice }) {
  const feedback = useFeedbackPreview(role, onNotice)
  const inbox = screen === 'feedback-inbox'
  return (
    <section className={styles.panel} aria-label={inbox ? 'Hộp thư góp ý' : 'Góp ý chung'}>
      {feedback.message && <p className={styles.success} role="status">{feedback.message}</p>}
      {feedback.error && <p className={styles.error} role="alert">{feedback.error}</p>}
      {inbox ? (
        <Select label="Trạng thái" value={feedback.filter} onChange={(event) => feedback.setFilter(event.target.value)}>
          <option value="all">Tất cả</option>
          {Object.entries(feedbackStates).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </Select>
      ) : (
        <form className={styles.form} onSubmit={feedback.submit}>
          <TextField label="Tiêu đề góp ý" name="subject" maxLength={100} required />
          <label className={styles.field}>Nội dung mẫu<textarea name="body" rows={4} maxLength={600} required /></label>
          <div><Button type="submit">Gửi góp ý mẫu</Button></div>
        </form>
      )}
      <h2>{inbox ? 'Góp ý nhận được' : 'Góp ý của bạn'}</h2>
      {!feedback.items.length ? <AsyncState state="empty" title="Chưa có góp ý." /> : (
        <ul className={styles.list}>
          {feedback.items.map((item) => (
            <li key={item.id} className={styles.listItem}>
              <div className={styles.controls}>
                <strong>{item.subject}</strong>
                <Badge tone={item.status === 'OPEN' ? 'warning' : 'neutral'}>{feedbackStates[item.status]}</Badge>
              </div>
              <div className={styles.detail}><p>{item.body}</p><p className={styles.meta}>{roleLabels[item.role]} · {formatDemoDate(item.at)}</p></div>
              {item.reason && <p>Phản hồi: {item.reason}</p>}
              {inbox && item.status === 'OPEN' && <div><Button variant="secondary" onClick={() => feedback.select(item.id)}>Phản hồi</Button></div>}
            </li>
          ))}
        </ul>
      )}
      <Dialog open={Boolean(feedback.selected)} onClose={() => feedback.select('')} title="Phản hồi góp ý"
        description={feedback.selected?.subject}>
        <form className={styles.form} onSubmit={feedback.resolve}>
          <Select label="Kết quả" name="feedback-status">
            <option value="RESOLVED">Đã xử lý</option><option value="DISMISSED">Không xử lý</option>
          </Select>
          <TextField label="Phản hồi" name="reason" maxLength={240} required />
          {feedback.error && <p className={styles.error} role="alert">{feedback.error}</p>}
          <div className={styles.controls}><Button variant="secondary" onClick={() => feedback.select('')}>Hủy</Button><Button type="submit">Lưu phản hồi</Button></div>
        </form>
      </Dialog>
    </section>
  )
}
