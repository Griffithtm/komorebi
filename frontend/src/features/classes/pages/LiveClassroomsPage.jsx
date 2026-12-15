import { AsyncState, Badge, Button, Dialog, Select, TextField } from '../../../shared/ui/index.js'
import { useState } from 'react'
import { useLiveClassrooms } from '../model/useLiveClassrooms.js'
import { ClassMembersPanel } from './ClassMembersPanel.jsx'
import { ClassReport, ReportPicker } from '../components/ClassReport.jsx'
import { teacherReports } from '../model/useClassActivity.js'
import styles from './ClassesFlowPage.module.css'

function ClassForm({ model, classroom, busy, onSaved }) {
  return <form className={styles.form} onSubmit={async (event) => {
    if (await model.save(event, classroom?.id)) onSaved?.()
  }}>
    <TextField label="Tên lớp" name="name" required maxLength={100} defaultValue={classroom?.name ?? ''} />
    <TextField label="Mô tả lớp" name="description" maxLength={500} defaultValue={classroom?.description ?? ''} />
    <Button type="submit" disabled={busy}>{classroom ? 'Lưu thay đổi' : 'Tạo lớp'}</Button>
  </form>
}

export function LiveClassroomsPage({ role, href }) {
  const model = useLiveClassrooms(role)
  const [action, setAction] = useState(null)
  const [form, setForm] = useState(null)
  const [showClass, setShowClass] = useState(false)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const { active, feedback, items, state } = model
  const teaching = role === 'teacher'
  const busy = Boolean(feedback.busy)
  const error = state.error ?? (feedback.error?.status === 401 ? feedback.error : null)
  const status = ({ status: value }) => value === 'ACTIVE' ? 'Đang hoạt động' : 'Đã lưu trữ'
  const query = search.trim().toLocaleLowerCase('vi')
  const visible = items.filter((item) => (!statusFilter || item.status === statusFilter) &&
    (item.name + ' ' + (item.description ?? '')).toLocaleLowerCase('vi').includes(query))
  const current = showClass ? active : null

  async function submitAction() {
    if (!action) return
    const succeeded = await model[action.name](action.id)
    if (!succeeded) return
    if (action.name === 'leave') setShowClass(false)
    setAction(null)
  }

  const title = current?.name ?? (teaching ? 'Lớp đang giảng dạy' : 'Những lớp bạn đang học')
  const header = <header className={styles.titleRow}>
    <div className={styles.header}>
      <h1>{title}</h1>
      {!current && teaching && <p>Chỉ các lớp bạn sở hữu. Khôi phục lớp không mở lại bài đã đóng.</p>}
      {!current && !teaching && <p>Đồng hành cùng giáo viên và những chặng học chung.</p>}
    </div>
    {current
      ? <Button variant="secondary" onClick={() => setShowClass(false)}>Về danh sách lớp</Button>
      : <Button disabled={state.loading || Boolean(error)} onClick={() => setForm(teaching ? 'create' : 'join')}>
        {teaching ? 'Tạo lớp' : 'Vào lớp bằng mã'}
      </Button>}
  </header>
  if (error?.status === 401 || error?.status === 403) {
    return <>{header}<AsyncState state="forbidden" title={error.status === 401 ? 'Bạn cần đăng nhập để quản lý lớp' : 'Bạn không có quyền thực hiện thao tác'}
      description={error.message} action={<a href={href('account', 'login', 'guest')}>Đi đến đăng nhập</a>} /></>
  }

  if (state.loading) return <>{header}<AsyncState state="loading" title="Đang tải lớp học…" /></>
  if (state.error) return <>{header}<AsyncState state="error" description={state.error.message}
    action={<Button variant="secondary" onClick={model.reload}>Thử lại</Button>} /></>

  return <>
    {header}
    {feedback.error && !form && !action && <p role="alert" className={styles.error}>{feedback.error.message}</p>}
    {feedback.message && <p role="status" className={styles.status}>{feedback.message}</p>}
    {!current ? <>
      <div className={styles.filters}>
        {teaching && <Select label="Trạng thái lớp" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
          <option value="">Tất cả</option>
          <option value="ACTIVE">Đang hoạt động</option>
          <option value="ARCHIVED">Đã lưu trữ</option>
        </Select>}
        <TextField type="search" label="Tìm lớp học" value={search} onChange={(event) => setSearch(event.target.value)} />
      </div>
      {visible.length ? <div className={styles.browseGrid}>
        {visible.map((item) => <article className={styles.card} key={item.id}>
          <Badge>{status(item)}</Badge>
          <h2>{item.name}</h2>
          {item.description && <p>{item.description}</p>}
          {item.member_count != null && <p>{item.member_count} học viên</p>}
          <Button onClick={() => {
            model.select(item.id)
            setShowClass(true)
          }}>{teaching ? 'Quản lý lớp' : 'Mở lớp học'}</Button>
        </article>)}
      </div> : <AsyncState state="empty" title={items.length ? 'Không có lớp phù hợp' : teaching
        ? 'Bạn chưa tạo lớp nào' : 'Bạn chưa tham gia lớp nào'} />}
    </> : <>
      <section className={styles.card}>
        <div className={styles.titleRow}>
          <h2>Thông tin lớp</h2>
          <Badge>{status(current)}</Badge>
        </div>
        {current.description && <p>{current.description}</p>}
        <div className={styles.actions}>
          {teaching && <p>Mã tham gia <strong className={styles.code}>{current.join_code}</strong></p>}
          {current.member_count != null && <p>{current.member_count}/50 thành viên</p>}
        </div>
        {teaching ? <div className={styles.actions}>
          <Button disabled={busy} variant="secondary" onClick={() => setForm('edit')}>Sửa thông tin lớp</Button>
          <Button disabled={busy} variant="secondary"
            onClick={() => setAction({ name: 'rotate', id: current.id, title: 'Đổi mã lớp', text: 'Mã đang dùng sẽ hết hiệu lực.' })}>Đổi mã lớp</Button>
          {current.status === 'ACTIVE'
            ? <Button disabled={busy} variant="secondary"
              onClick={() => setAction({ name: 'archive', id: current.id, title: 'Lưu trữ lớp', text: 'Các bài giao đang mở sẽ đóng.' })}>Lưu trữ lớp</Button>
            : <Button disabled={busy} variant="secondary" onClick={() => model.restore(current.id)}>Khôi phục lớp</Button>}
        </div> : <div className={styles.actions}>
          <a className={styles.secondaryLink} href={href('classes', 'assignments')}>Bài được giao</a>
          <Button disabled={busy} variant="secondary" onClick={() => setAction({ name: 'leave', id: current.id, title: 'Rời lớp', text: 'Kết quả bài đã làm vẫn được giữ cho giáo viên.' })}>Rời lớp</Button>
        </div>}
      </section>
      {teaching ? <ReportPicker title="Báo cáo lớp" choices={teacherReports} key={current.id + ':' + current.member_count} classId={current.id} />
        : <ClassReport report="classSummary" firstId={current.id} />}
      {teaching && <ClassMembersPanel key={current.id} classId={current.id} href={href}
        onMemberCountChange={model.updateMemberCount} />}
    </>}
    {form && <Dialog title={form === 'join' ? 'Vào lớp bằng mã' : form === 'edit' ? 'Sửa thông tin lớp' : 'Tạo lớp'}
      open onClose={() => setForm(null)}>
      {feedback.error && <p role="alert" className={styles.error}>{feedback.error.message}</p>}
      {form === 'join' ? <>
        <p>Mã lớp có 6 ký tự do giáo viên cung cấp.</p>
        <form className={styles.form} onSubmit={async (event) => {
          if (await model.join(event)) setForm(null)
        }}>
          <TextField label="Mã lớp" name="code" required pattern="[A-Za-z0-9]{6}" maxLength={6} />
          <label className={styles.consent}><input type="checkbox" name="consent" required /> Tôi đồng ý cho giáo viên lớp xem kết quả bài làm và tổng quan tiến độ của tôi (số ngày học liên tiếp và tỉ lệ thuộc).</label>
          <Button disabled={busy} type="submit">Vào lớp</Button>
        </form>
      </> : <ClassForm model={model} classroom={form === 'edit' ? current : undefined} busy={busy}
        onSaved={() => setForm(null)} />}
      <Button variant="text" disabled={busy} onClick={() => setForm(null)}>Hủy</Button>
    </Dialog>}
    {action && <Dialog title={action.title} open onClose={() => setAction(null)}>
      <p>{action.text}</p>
      {action.name === 'archive' && <ClassReport report="archiveImpact" firstId={action.id} />}
      {feedback.error && <p role="alert" className={styles.error}>{feedback.error.message}</p>}
      <div className={styles.actions}>
        <Button variant="secondary" disabled={busy} onClick={() => setAction(null)}>Hủy</Button>
        <Button disabled={busy} onClick={submitAction}>Xác nhận</Button>
      </div>
    </Dialog>}
  </>
}
