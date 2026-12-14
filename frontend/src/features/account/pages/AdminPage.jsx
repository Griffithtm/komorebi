import { AsyncState, Badge, Button, Select, Table, TextField } from '../../../shared/ui/index.js'
import { formatDemoDate, roleLabels } from '../model/accountDemo.js'
import { useAdminPreview } from '../model/useAdminPreview.js'
import styles from './AccountFlow.module.css'

const auditColumns = [{ key:'date',label:'Thời gian' }, { key:'actor',label:'Người thao tác' }, { key:'action',label:'Hành động' }, { key:'target',label:'Đối tượng' }, { key:'reason',label:'Lý do' }]
const accountColumns = [
  { key: 'name', label: 'Họ tên' },
  { key: 'email', label: 'Email' },
  { key: 'role', label: 'Vai trò' },
  { key: 'status', label: 'Trạng thái' },
  { key: 'actions', label: 'Thao tác' },
]

export function AdminPage({ screen, getTeacherRequests, onTeacherDecision, onNotice }) {
  const model = useAdminPreview(getTeacherRequests, onTeacherDecision, onNotice)
  return <>
    <p role="status" className={styles.meta}>{model.message}</p>
    {screen === 'audit' ? <section className={styles.panel}>
      <TextField label="Lọc theo người, đối tượng hoặc thao tác" value={model.query} onChange={model.changeQuery} />
      <Table caption="Nhật ký mẫu" columns={auditColumns} rows={model.audit
        .filter((entry) => [entry.actor,entry.action,entry.target].join(' ').toLowerCase().includes(model.query.toLowerCase()))
        .map((entry) => ({ ...entry,date:formatDemoDate(entry.at) }))} />
    </section> : screen === 'teacher-requests' ? <section className={styles.panel}>
      <h2>Danh sách đơn</h2>
      {!model.applications.length && <AsyncState state="empty" />}
      {model.applications.map((entry) => <article className={styles.listItem} key={entry.id}>
        <h3>{entry.name}</h3><Badge>{{PENDING:'Đang chờ',APPROVED:'Đã duyệt',REJECTED:'Từ chối',WITHDRAWN:'Đã rút',SUSPENDED:'Tạm ngưng'}[entry.status]}</Badge>
        <p>{entry.experience} · {entry.certification}</p><p>{entry.specialty} · {entry.region} · {entry.contact}</p>
        {entry.reason && <p>Lý do: {entry.reason}</p>}
        {entry.status === 'PENDING' && <form className={styles.form}
          onSubmit={(event) => model.review(event, entry.id, event.nativeEvent.submitter.value)}>
          <TextField name="reason" label="Lý do từ chối" maxLength={200} />
          <div className={styles.controls}><Button type="submit" value="APPROVED">Duyệt đơn</Button>
            <Button type="submit" value="REJECTED" variant="secondary">Từ chối</Button></div>
        </form>}
      </article>)}
    </section> : <>
      <section className={styles.panel}>
        <h2>Tài khoản mẫu</h2>
        <div className={styles.fields}>
          <TextField label="Tìm theo tên hoặc email" value={model.query} onChange={model.changeQuery} />
          <Select label="Lọc theo vai trò" value={model.role} onChange={model.changeRole}>
            <option value="">Tất cả</option>{Object.entries(roleLabels).filter(([role]) => role !== 'guest').map(([role,label]) => <option key={role} value={role}>{label}</option>)}
          </Select>
        </div>
        {!model.users.length ? <AsyncState state="empty" /> : (
          <Table caption="Danh sách tài khoản" columns={accountColumns} rows={model.users.map((user) => ({
            id: user.id,
            name: user.name,
            email: user.email,
            role: roleLabels[user.role],
            status: <Badge>{user.status === 'ACTIVE' ? 'Hoạt động' : user.status === 'INACTIVE' ? 'Vô hiệu hóa' : 'Chờ xóa'}</Badge>,
            actions: <div className={styles.controls}>
              {['ACTIVE', 'INACTIVE'].includes(user.status) && <Button variant="secondary"
                onClick={() => model.changeStatus(user, user.status === 'ACTIVE' ? 'disable' : 'enable')}>
                {user.status === 'ACTIVE' ? 'Vô hiệu hóa' : 'Kích hoạt'}
              </Button>}
              {user.lockedUntil > Date.now() && <Button variant="secondary"
                onClick={() => model.changeStatus(user, 'unlock')}>Mở khóa tạm</Button>}
            </div>,
          }))} />
        )}
      </section>
      <section className={styles.panel}>
        <h2>Tạo tài khoản nhân sự</h2>
        <form className={styles.form} onSubmit={model.create}>
          <TextField name="name" label="Họ tên mẫu" required maxLength={100} />
          <TextField name="email" label="Email mẫu" type="email" required hint="Dùng địa chỉ thuộc komorebi.test." />
          <Select name="role" label="Vai trò"><option value="content-manager">Biên tập viên</option><option value="admin">Quản trị viên</option></Select>
          <Button type="submit">Tạo tài khoản mẫu</Button>
        </form>
      </section>
    </>}
  </>
}
