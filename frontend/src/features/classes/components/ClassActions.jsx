import { useState } from 'react'
import { Button, Dialog, TextField } from '../../../shared/ui/index.js'
import { formatDeadline } from '../model/classView.js'
import { useActivity, useClassChange } from '../model/useClassActivity.js'
import { ClassIcon } from './ClassIcon.jsx'
import { ReportBody } from './ClassReport.jsx'
import styles from '../pages/ClassesFlowPage.module.css'

function ChangeResult({ action, message }) {
  if (action.error) return <p className={styles.error} role="alert">{action.error.message}</p>
  if (action.affected != null) return <p className={styles.status} role="status">{message}</p>
  return null
}

export function ProfileVisibility({ application, update }) {
  const action = useClassChange()
  const preview = useActivity('publicProfile')
  return <section className={styles.panel}>
    <h2>Hồ sơ công khai</h2>
    <ReportBody report="publicProfile" data={preview} />
    <form className={styles.form} onSubmit={(event) => action.saveVisibility(event, (_, flags) => {
      update({ ...application, ...flags })
      preview.refresh()
    })}>
      <fieldset className={styles.publicFields} disabled={action.busy}>
        <legend>Thông tin cho phép hiển thị thêm</legend>
        {Object.entries({ experience: 'Kinh nghiệm', certificate: 'Chứng chỉ', contact: 'Kênh liên hệ' })
          .map(([key, label]) => <label className={styles.consent} key={key}>
            <input type="checkbox" name={key} defaultChecked={application['is_' + key + '_public']} />{label}
          </label>)}
      </fieldset>
      <ChangeResult action={action} message="Đã cập nhật hồ sơ công khai." />
      <Button type="submit" disabled={action.busy}>Lưu quyền hiển thị</Button>
    </form>
  </section>
}

function ReminderPreview({ assignment, close }) {
  const ids = [assignment.class_id, assignment.id]
  const data = useActivity('reminderAudience', ...ids)
  const action = useClassChange()
  const count = data.items?.filter((item) => !item.reminded).length ?? 0
  return <Dialog open onClose={close} title="Nhắc hạn nộp"
    description="Chỉ gửi thông báo trong ứng dụng cho học viên đang học, chưa nộp và chưa được nhắc ở hạn này.">
    <h3>{assignment.title}</h3>
    <ReportBody report="reminderAudience" data={data} />
    <ChangeResult action={action} message={'Đã gửi ' + action.affected + ' thông báo.'} />
    <div className={styles.actions}>
      <Button variant="secondary" onClick={close}>Đóng</Button>
      <Button disabled={action.busy || !count}
        onClick={() => action.change('sendReminders', ids, undefined, data.refresh)}>
        {action.busy ? 'Đang gửi…' : 'Nhắc ' + count + ' học viên'}
      </Button>
    </div>
  </Dialog>
}

export function ReminderButton({ assignment }) {
  const [open, setOpen] = useState(false)
  return <>
    <Button variant="secondary" onClick={() => setOpen(true)}><ClassIcon name="bell" size={16} />Xem và nhắc hạn</Button>
    {open && <ReminderPreview assignment={assignment} close={() => setOpen(false)} />}
  </>
}

export function GroupAction({ classroom, assignments, assignment, entries, refresh }) {
  const [open, setOpen] = useState(false)
  const action = useClassChange()
  const extending = Boolean(assignments)
  const choices = extending
    ? assignments.filter((a) => a.status === 'OPEN').map((a) => ({ id: a.id, label: a.title + ' · ' + formatDeadline(a.due_at) }))
    : entries.filter((s) => s.membership_status === 'ACTIVE' && s.progress && s.submission_status === 'SUBMITTED' &&
      !s.feedback.comment).map((s) => ({ id: s.learner_id, label: s.learner_name }))
  const title = extending ? 'Gia hạn nhiều bài' : 'Nhận xét nhóm'
  const ids = extending ? [classroom.id] : [assignment.class_id, assignment.id]
  const save = action.submit(extending ? 'extendDeadlines' : 'groupFeedback', ids, (count) => {
    setOpen(false)
    refresh(count)
  })
  if (!choices.length) return null
  return <>
    <Button variant="secondary" onClick={() => { action.clear(); setOpen(true) }}><ClassIcon name={extending ? 'calendar' : 'edit'} size={16} />{title}</Button>
    {open && <Dialog open title={title} onClose={() => setOpen(false)}
      description={extending ? 'Hạn mới phải sau tất cả hạn cũ đã chọn. Nếu có bài không hợp lệ, cả nhóm giữ nguyên.'
        : 'Chỉ hiển thị học viên đã nộp và chưa có nhận xét. Mỗi người chỉ thấy nhận xét của mình.'}>
      <form className={styles.form} onSubmit={save}>
        <fieldset className={styles.publicFields} disabled={action.busy}>
          <legend>{extending ? classroom.name : assignment.title}</legend>
          <div className={styles.choiceList}>
            {choices.map(({ id, label }) => <label key={id} className={styles.consent}>
              <input type="checkbox" name="selected" value={id} />{label}
            </label>)}
          </div>
        </fieldset>
        {extending ? <TextField name="deadline" type="datetime-local" label="Hạn mới (giờ Việt Nam)" required />
          : <label className={styles.longField}>Nhận xét chung<textarea name="comment" rows={4} maxLength={1000} required /></label>}
        <ChangeResult action={action} message="Đã lưu." />
        <div className={styles.actions}>
          <Button variant="secondary" onClick={() => setOpen(false)} disabled={action.busy}>Hủy</Button>
          <Button type="submit" disabled={action.busy}>{action.busy ? 'Đang lưu…' :
            extending ? 'Gia hạn các bài đã chọn' : 'Lưu cho học viên đã chọn'}</Button>
        </div>
      </form>
    </Dialog>}
  </>
}
