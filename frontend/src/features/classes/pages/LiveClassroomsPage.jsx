import { AsyncState, Badge, Button, Dialog, Select, TextField } from '../../../shared/ui/index.js'
import { useState } from 'react'
import { useLiveClassrooms } from '../model/useLiveClassrooms.js'
import { ClassMembersPanel } from './ClassMembersPanel.jsx'
import styles from './ClassesFlowPage.module.css'

function ClassForm({ model, classroom, busy }) {
  return <form className={styles.form} onSubmit={(event) => model.save(event, classroom?.id)}>
    <TextField label="Tên lớp" name="name" required maxLength={100} defaultValue={classroom?.name ?? ''} />
    <TextField label="Mô tả lớp" name="description" maxLength={500} defaultValue={classroom?.description ?? ''} />
    <Button type="submit" disabled={busy}>{classroom ? 'Lưu thay đổi' : 'Tạo lớp'}</Button>
  </form>
}

export function LiveClassroomsPage({ role, href }) {
  const model = useLiveClassrooms(role)
  const [action, setAction] = useState(null)
  const { active, feedback, items, state } = model
  const busy = Boolean(feedback.busy)
  const error = state.error ?? (feedback.error?.status === 401 ? feedback.error : null)

  if (error?.status === 401 || error?.status === 403) {
    return <AsyncState state="forbidden" title={error.status === 401 ? 'Bạn cần đăng nhập để quản lý lớp' : 'Bạn không có quyền thực hiện thao tác'}
      description={error.message} action={<a href={href('account', 'login', 'guest')}>Đi đến đăng nhập</a>} />
  }

  if (state.loading) return <AsyncState state="loading" title="Đang tải lớp học…" />
  if (state.error) return <AsyncState state="error" description={state.error.message}
    action={<Button variant="secondary" onClick={model.reload}>Thử lại</Button>} />

  function submitAction() {
    if (!action) return
    const handler = model[action.name]
    setAction(null)
    handler(action.id)
  }

  const status = ({ status: value }) => value === 'ACTIVE' ? 'Đang mở' : 'Đã lưu trữ'

  return <>
    {feedback.error && <p role="alert" className={styles.error}>{feedback.error.message}</p>}
    {feedback.message && <p role="status" className={styles.status}>{feedback.message}</p>}
    {role === 'learner' ? <>
      <section className={styles.panel}>
        <h2>Vào lớp bằng mã</h2>
        <p>Mã lớp có 6 ký tự do giáo viên cung cấp.</p>
        <form className={styles.form} onSubmit={model.join}>
          <TextField label="Mã lớp" name="code" required pattern="[A-Za-z0-9]{6}" maxLength={6} />
          <label className={styles.consent}><input type="checkbox" name="consent" required /> Tôi đã đọc thông báo: giáo viên lớp có thể xem kết quả bài làm và tổng quan tiến độ của tôi (số ngày học liên tiếp và tỉ lệ thuộc).</label>
          <Button disabled={busy} type="submit">Vào lớp</Button>
        </form>
      </section>
      <section className={styles.panel}>
        <h2>Lớp đã tham gia</h2>
        {!items.length && <AsyncState state="empty" title="Bạn chưa tham gia lớp nào" />}
        {items.map((item) => <article className={styles.entry} key={item.id}>
          <h3>{item.name}</h3><Badge>{status(item)}</Badge>
          {item.description && <p>{item.description}</p>}
          <Button disabled={busy} variant="secondary" onClick={() => setAction({ name: 'leave', id: item.id, title: 'Rời lớp', text: 'Kết quả bài đã làm vẫn được giữ cho giáo viên.' })}>Rời lớp</Button>
        </article>)}
      </section>
    </> : <>
      <section className={styles.panel}>
        <h2>Tạo lớp</h2><ClassForm model={model} busy={busy} />
      </section>
      <section className={styles.panel}>
        <h2>Lớp đang quản lý</h2>
        {!active ? <AsyncState state="empty" title="Bạn chưa tạo lớp nào" /> : <>
          <Select label="Chọn lớp" value={active.id} disabled={busy} onChange={(event) => model.select(event.target.value)}>
            {items.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
          </Select>
          <p>{active.name} <Badge>{status(active)}</Badge></p>
          <p>Mã tham gia <strong className={styles.code}>{active.join_code}</strong></p>
          <p>{active.member_count}/50 thành viên</p>
          <div className={styles.actions}>
            <Button disabled={busy} variant="secondary"
              onClick={() => setAction({ name: 'rotate', id: active.id, title: 'Đổi mã lớp', text: 'Mã đang dùng sẽ hết hiệu lực.' })}>Đổi mã lớp</Button>
            {active.status === 'ACTIVE'
              ? <Button disabled={busy} variant="secondary"
                onClick={() => setAction({ name: 'archive', id: active.id, title: 'Lưu trữ lớp', text: 'Các bài giao đang mở sẽ đóng.' })}>Lưu trữ lớp</Button>
              : <Button disabled={busy} variant="secondary" onClick={() => model.restore(active.id)}>Khôi phục lớp</Button>}
          </div>
          <ClassForm model={model} classroom={active} busy={busy} key={active.id} />
        </>}
      </section>
      {active && <ClassMembersPanel key={active.id} classId={active.id} href={href}
        onMemberCountChange={model.updateMemberCount} />}
    </>}
    {action && <Dialog title={action.title} open onClose={() => setAction(null)}>
      <p>{action.text}</p>
      <div className={styles.actions}>
        <Button variant="secondary" onClick={() => setAction(null)}>Hủy</Button>
        <Button onClick={submitAction}>Xác nhận</Button>
      </div>
    </Dialog>}
  </>
}
