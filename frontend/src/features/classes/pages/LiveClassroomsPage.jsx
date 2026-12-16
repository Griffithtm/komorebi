import { AsyncState, Badge, Button, ButtonLink, Dialog, Select, TextField } from '../../../shared/ui/index.js'
import { useState } from 'react'
import { useLiveClassrooms } from '../model/useLiveClassrooms.js'
import { ClassMembersPanel } from './ClassMembersPanel.jsx'
import { ClassReport, ReportPicker } from '../components/ClassReport.jsx'
import { teacherReports } from '../model/useClassActivity.js'
import { ClassIcon } from '../components/ClassIcon.jsx'
import { useCopyClassCode } from '../model/useCopyClassCode.js'
import styles from './ClassesFlowPage.module.css'
import rooms from './Classrooms.module.css'

function ClassStatus({ status }) {
  const active = status === 'ACTIVE'
  return <Badge tone={active ? 'success' : 'neutral'}>{active ? 'Đang hoạt động' : 'Đã lưu trữ'}</Badge>
}

function JoinCode({ code, active }) {
  const { result, copy } = useCopyClassCode(code)
  return <div className={rooms.invite}>
    <div>
      <span>Mã tham gia</span>
      <strong className={styles.code}>{code}</strong>
    </div>
    {active && <Button variant="secondary" aria-label="Sao chép mã tham gia" onClick={copy}>
      <ClassIcon name={result === 'copied' ? 'check' : 'copy'} />
      <span role="status">{result === 'copied' ? 'Đã chép' : 'Sao chép'}</span>
    </Button>}
    {result === 'manual' && <span role="status">Chọn mã để sao chép thủ công.</span>}
  </div>
}

function ClassForm({ model, classroom, busy, onClose }) {
  return <form className={styles.form} onSubmit={async (event) => {
    if (await model.save(event, classroom?.id)) onClose?.()
  }}>
    <TextField label="Tên lớp" name="name" required maxLength={100} placeholder="N5 - Lớp cuối tuần" defaultValue={classroom?.name ?? ''} />
    <label className={styles.longField}>Mô tả lớp
      <textarea name="description" rows={3} maxLength={500} placeholder="Nội dung, lịch học hoặc lưu ý cho học viên"
        defaultValue={classroom?.description ?? ''} />
    </label>
    <div className={rooms.dialogActions}>
      <Button disabled={busy} variant="secondary" onClick={onClose}>Hủy</Button>
      <Button type="submit" disabled={busy}>{classroom ? 'Lưu thay đổi' : 'Tạo lớp'}</Button>
    </div>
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
  const activeCount = items.filter((item) => item.status === 'ACTIVE').length
  const header = <header className={styles.titleRow}>
    <div className={styles.header}>
      <h1>{title}</h1>
      {!current && !state.loading && !error && <p>
        {activeCount} lớp đang hoạt động · {items.length - activeCount} lớp đã lưu trữ
      </p>}
    </div>
    {current
      ? <div className={styles.actions}>
        <Button variant="text" onClick={() => setShowClass(false)}>
          <ClassIcon name="back" />Về danh sách lớp
        </Button>
        {teaching && <ButtonLink variant="secondary" href={href('classes', 'gradebook') + '?class=' + current.id}>
          <ClassIcon name="chart" />Bảng điểm
        </ButtonLink>}
        {teaching && current.status === 'ACTIVE' && <ButtonLink href={href('classes', 'assignments') + '?class=' + current.id}>
          <ClassIcon name="file" />Giao bài
        </ButtonLink>}
      </div>
      : <Button disabled={state.loading || Boolean(error)} onClick={() => setForm(teaching ? 'create' : 'join')}>
        <ClassIcon name="plus" />{teaching ? 'Tạo lớp' : 'Vào lớp bằng mã'}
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
    {!current ? <section className={styles.panel + ' ' + rooms.catalog} aria-label="Danh sách lớp">
      <div className={rooms.filters} role="search" aria-label="Lọc lớp học">
        <div className={rooms.search}>
          <TextField type="search" label="Tìm lớp học" placeholder="Tên hoặc mô tả lớp"
            value={search} onChange={(event) => setSearch(event.target.value)} />
          <ClassIcon name="search" />
        </div>
        {teaching && <Select label="Trạng thái lớp" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
          <option value="">Tất cả</option>
          <option value="ACTIVE">Đang hoạt động</option>
          <option value="ARCHIVED">Đã lưu trữ</option>
        </Select>}
      </div>
      {visible.length ? visible.map((item) => <article className={rooms.row} key={item.id}>
        <div className={rooms.identity}>
          <span className={styles.iconBox}><ClassIcon name={teaching ? 'school' : 'book'} /></span>
          <div>
            <h2>{item.name}</h2>
            {item.description && <p className={rooms.description}>{item.description}</p>}
          </div>
        </div>
        <div className={rooms.meta}>
          <ClassStatus status={item.status} />
          {item.member_count != null && <span><ClassIcon name="users" />{item.member_count} học viên</span>}
        </div>
        <Button variant="secondary" onClick={() => {
          model.select(item.id)
          setShowClass(true)
        }}>{teaching ? 'Quản lý lớp' : 'Mở lớp học'}<ClassIcon name="arrow" /></Button>
      </article>) : <AsyncState state="empty" title={items.length ? 'Không có lớp phù hợp' : teaching
        ? 'Bạn chưa tạo lớp nào' : 'Bạn chưa tham gia lớp nào'}
        action={items.length > 0 && <Button variant="secondary" onClick={() => {
          setStatusFilter('')
          setSearch('')
        }}>Xóa bộ lọc</Button>} />}
    </section> : <div className={rooms.detail}>
      <section className={styles.panel + ' ' + rooms.settings}>
        <div className={rooms.overview}>
          <div className={rooms.info}>
            <h2>Thông tin lớp</h2>
            <div className={rooms.meta}>
              <ClassStatus status={current.status} />
              {current.member_count != null && <span><ClassIcon name="users" />{current.member_count}/50 thành viên</span>}
            </div>
            {current.description && <p>{current.description}</p>}
            {current.status === 'ARCHIVED' && <p>Lớp đã ngừng nhận học viên. Các bài đã đóng vẫn được giữ trong lịch sử.</p>}
          </div>
          {teaching && <JoinCode key={current.join_code} code={current.join_code} active={current.status === 'ACTIVE'} />}
        </div>
        {teaching ? <div className={rooms.controls}>
          <Button disabled={busy} variant="secondary" onClick={() => setForm('edit')}>
            <ClassIcon name="edit" />Sửa thông tin lớp
          </Button>
          <Button disabled={busy} variant="secondary"
            onClick={() => setAction({ name: 'rotate', id: current.id, title: 'Đổi mã lớp', text: 'Mã đang dùng sẽ hết hiệu lực.' })}>
            <ClassIcon name="refresh" />Đổi mã lớp
          </Button>
          {current.status === 'ACTIVE'
            ? <Button disabled={busy} variant="text"
              onClick={() => setAction({ name: 'archive', id: current.id, title: 'Lưu trữ lớp', text: 'Các bài đang mở sẽ đóng. Khôi phục lớp không mở lại các bài này.' })}>
              <ClassIcon name="archive" />Lưu trữ lớp
            </Button>
            : <Button disabled={busy} onClick={() => model.restore(current.id)}>
              <ClassIcon name="undo" />Khôi phục lớp
            </Button>}
        </div> : <div className={rooms.controls}>
          <ButtonLink href={href('classes', 'assignments')}><ClassIcon name="list" />Bài được giao</ButtonLink>
          <Button disabled={busy} variant="text" className={rooms.danger}
            onClick={() => setAction({ name: 'leave', id: current.id, title: 'Rời lớp', text: 'Kết quả bài đã làm vẫn được giữ cho giáo viên.' })}>
            <ClassIcon name="logout" />Rời lớp
          </Button>
        </div>}
      </section>
      {teaching ? <ReportPicker title="Báo cáo lớp" choices={teacherReports} key={current.id + ':' + current.member_count} classId={current.id} />
        : <section className={styles.panel}>
          <h2>Tiến độ của tôi</h2>
          <ClassReport report="classSummary" firstId={current.id} />
        </section>}
      {teaching && <ClassMembersPanel key={current.id} classId={current.id} href={href}
        onMemberCountChange={model.updateMemberCount} />}
    </div>}
    {form && <Dialog title={form === 'join' ? 'Vào lớp bằng mã' : form === 'edit' ? 'Sửa thông tin lớp' : 'Tạo lớp'}
      open onClose={() => setForm(null)}>
      {feedback.error && <p role="alert" className={styles.error}>{feedback.error.message}</p>}
      {form === 'join' ? <>
        <p className={styles.muted}>Mã lớp có 6 ký tự do giáo viên cung cấp.</p>
        <form className={styles.form} onSubmit={async (event) => {
          if (await model.join(event)) setForm(null)
        }}>
          <TextField label="Mã lớp" name="code" className={rooms.joinInput} autoCapitalize="characters" spellCheck={false} required pattern="[A-Za-z0-9]{6}" maxLength={6} />
          <label className={styles.consent}><input type="checkbox" name="consent" required /> Tôi đồng ý cho giáo viên lớp xem kết quả bài làm và tổng quan tiến độ của tôi (số ngày học liên tiếp và tỉ lệ thuộc).</label>
          <div className={rooms.dialogActions}>
            <Button disabled={busy} variant="secondary" onClick={() => setForm(null)}>Hủy</Button>
            <Button disabled={busy} type="submit">Vào lớp</Button>
          </div>
        </form>
      </> : <ClassForm model={model} classroom={form === 'edit' ? current : undefined} busy={busy}
        onClose={() => setForm(null)} />}
    </Dialog>}
    {action && <Dialog title={action.title} open onClose={() => setAction(null)}>
      <p>{action.text}</p>
      {action.name === 'archive' && <ClassReport report="archiveImpact" firstId={action.id} />}
      {feedback.error && <p role="alert" className={styles.error}>{feedback.error.message}</p>}
      <div className={rooms.dialogActions}>
        <Button variant="secondary" disabled={busy} onClick={() => setAction(null)}>Hủy</Button>
        <Button disabled={busy} variant={action.name === 'rotate' ? 'primary' : 'danger'} onClick={submitAction}>{action.title}</Button>
      </div>
    </Dialog>}
  </>
}
