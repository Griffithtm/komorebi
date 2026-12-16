import { useId, useRef, useState } from 'react'
import { AsyncState, Badge, Button, Dialog } from '../../../shared/ui/index.js'
import { useClassMembers } from '../model/useClassMembers.js'
import { ToggleReport } from '../components/ClassReport.jsx'
import { formatVietnamDate } from '../../../shared/lib/formatDate.js'
import { ClassIcon } from '../components/ClassIcon.jsx'
import styles from './ClassesFlowPage.module.css'
import rooms from './Classrooms.module.css'

export function ClassMembersPanel({ classId, href, onMemberCountChange }) {
  const model = useClassMembers(classId, onMemberCountChange)
  const [target, setTarget] = useState(null)
  const headingId = useId()
  const heading = useRef(null)

  async function confirm() {
    if (!target) return
    setTarget(null)
    if (await model.change('remove', target.learner_id)) heading.current?.focus()
  }

  const error = model.error ?? model.feedback.error
  const denied = error?.status === 401 || error?.status === 403
  const action = denied
    ? <a className={styles.link} href={href('account', 'login', 'guest')}>Đi đến đăng nhập</a>
    : <Button variant="secondary" onClick={model.retry}>Thử lại</Button>
  return <section className={styles.panel + ' ' + rooms.members} aria-labelledby={headingId} aria-busy={model.loading || model.feedback.busy}>
    <h2 id={headingId} ref={heading} tabIndex={-1}><ClassIcon name="users" />Thành viên lớp</h2>
    {model.loading && <AsyncState state="loading" title="Đang tải thành viên…" />}
    {error && <AsyncState state={denied ? 'forbidden' : 'error'} description={error.message} action={action} />}
    {model.feedback.message && <p className={styles.status} role="status">{model.feedback.message}</p>}
    {!model.loading && !model.error && model.items.length === 0 &&
      <AsyncState state="empty" title="Lớp chưa có học viên" description="Gửi mã tham gia cho học viên để họ vào lớp." />}
    {!denied && model.items.map((member) => <article className={rooms.member} key={member.learner_id}>
      <div className={rooms.identity}>
        <span className={rooms.avatar} aria-hidden="true">{member.full_name.at(0)?.toLocaleUpperCase('vi')}</span>
        <div>
          <h3>{member.full_name}</h3>
          <small>Tham gia <time dateTime={member.joined_at}>{formatVietnamDate(member.joined_at)}</time></small>
        </div>
      </div>
      <div className={rooms.states}>
        {member.status === 'ACTIVE' ? <Badge tone="success">Đang học</Badge> : <Badge>Đã rời lớp</Badge>}
        {member.is_blocked && <Badge tone="warning">Đang chặn</Badge>}
        {member.status === 'REMOVED' && !member.is_blocked && <Badge>Đã bỏ chặn</Badge>}
      </div>
      <ToggleReport className={rooms.results} report="memberResults" firstId={classId} secondId={member.learner_id} />
      {member.status === 'ACTIVE' && <Button variant="text" className={rooms.danger} disabled={model.feedback.busy}
        aria-label={'Xóa học viên ' + member.full_name} onClick={() => setTarget(member)}>
        <ClassIcon name="trash" />Xóa khỏi lớp
      </Button>}
      {member.is_blocked && <Button variant="secondary" disabled={model.feedback.busy}
        aria-label={'Bỏ chặn ' + member.full_name}
        onClick={async () => {
          if (await model.change('unblock', member.learner_id)) heading.current?.focus()
        }}><ClassIcon name="undo" />Bỏ chặn</Button>}
    </article>)}
    <Dialog open={target !== null} onClose={() => setTarget(null)}
      title={target ? 'Xóa ' + target.full_name + ' khỏi lớp?' : 'Xóa học viên khỏi lớp'}
      description="Học viên sẽ nhận thông báo và cần được bỏ chặn trước khi dùng mã vào lại. Kết quả bài làm đã có vẫn được giữ.">
      <div className={rooms.dialogActions}>
        <Button variant="secondary" onClick={() => setTarget(null)}>Hủy</Button>
        <Button variant="danger" onClick={confirm}>Xóa học viên</Button>
      </div>
    </Dialog>
  </section>
}
