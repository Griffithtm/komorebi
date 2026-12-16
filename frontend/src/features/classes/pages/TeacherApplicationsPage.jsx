import { useState } from 'react'
import { AsyncState, Badge, Button, ButtonLink, Dialog, Select, TextField } from '../../../shared/ui/index.js'
import { applicationStatus, formatDeadline } from '../model/classView.js'
import { useOwnTeacherApplication, useTeacherApplicationReview, useTeacherManagement } from '../model/useTeacherApplications.js'
import { ClassReport, ToggleReport } from '../components/ClassReport.jsx'
import { ProfileVisibility } from '../components/ClassActions.jsx'
import { ClassIcon } from '../components/ClassIcon.jsx'
import people from './Teachers.module.css'
import styles from './ClassesFlowPage.module.css'

const statusTone = { APPROVED: 'success', REJECTED: 'danger', PENDING: 'warning', SUSPENDED: 'warning' }

function RequestError({ error, retry, href }) {
  if (error.status === 401) return <AsyncState state="forbidden" title="Vui lòng đăng nhập"
    action={<a className={styles.link} href={href('account', 'login', 'guest')}>Đăng nhập</a>} />
  if (error.status === 403) return <AsyncState state="forbidden" description={error.message} />
  return <AsyncState state="error" title="Không tải được đơn giáo viên" description={error.message}
    action={<Button onClick={retry}>Thử lại</Button>} />
}

function ApplicationDetails({ application }) {
  const {
    full_name: name, submitted_at: submittedAt, decided_at: decidedAt, decision_reason: reason,
    experience, certificate, specialty, region, contact_channel: contact, status,
  } = application
  return <>
    <div className={people.identity}>
      <span className={people.symbol}><ClassIcon name="user" /></span>
      <h2>{name}</h2>
      <Badge tone={statusTone[status]}>{applicationStatus[status]}</Badge>
    </div>
    <dl className={people.facts + ' ' + people.columns}>
      <div className={decidedAt ? undefined : people.wide}><dt>Thời điểm nộp</dt><dd>{formatDeadline(submittedAt)}</dd></div>
      {decidedAt && <div><dt>Thời điểm xét đơn</dt><dd>{formatDeadline(decidedAt)}</dd></div>}
      <div><dt>Chuyên môn</dt><dd>{specialty}</dd></div>
      <div><dt>Khu vực</dt><dd>{region}</dd></div>
      <div className={people.wide}><dt>Kinh nghiệm{application.is_experience_public ? '' : ' · riêng tư'}</dt><dd>{experience}</dd></div>
      {certificate && <div><dt>Chứng chỉ{application.is_certificate_public ? '' : ' · riêng tư'}</dt><dd>{certificate}</dd></div>}
      <div><dt>Kênh liên hệ{application.is_contact_public ? '' : ' · riêng tư'}</dt><dd>{contact}</dd></div>
      {reason && <div className={people.wide}><dt>Lý do</dt><dd>{reason}</dd></div>}
    </dl>
  </>
}

function ApplicationForm({ previous, submit, busy }) {
  return <form className={styles.panel} onSubmit={submit}>
    <div className={people.identity}>
      <span className={people.symbol}><ClassIcon name="file" /></span>
      <div>
        <h2>Nộp đơn giáo viên</h2>
        <p className={people.meta}>Sau khi được duyệt, bạn có thể tạo lớp và giao bài cho học viên.</p>
      </div>
    </div>
    <div className={styles.form + ' ' + people.columns}>
      <TextField name="region" label="Khu vực" maxLength={100} defaultValue={previous?.region} required />
      <TextField name="specialty" label="Chuyên môn" maxLength={200} defaultValue={previous?.specialty} required />
      <label className={styles.longField + ' ' + people.wide}>Kinh nghiệm
        <textarea name="experience" rows={4} placeholder="Mô tả lớp đã dạy, trình độ học viên và cách bạn hỗ trợ việc học." maxLength={2000} defaultValue={previous?.experience} required />
      </label>
      <TextField name="certificate" label="Chứng chỉ (tùy chọn)" maxLength={200} defaultValue={previous?.certificate ?? ''} />
      <TextField name="contact_channel" label="Kênh liên hệ" maxLength={300} defaultValue={previous?.contact_channel} required />
    </div>
    <fieldset className={styles.publicFields + ' ' + people.privacy}>
      <legend><ClassIcon name="eye" />Thông tin công khai sau khi đơn được duyệt</legend>
      <p className={styles.muted}>Danh bạ hiển thị tên, khu vực và chuyên môn. Chọn thêm thông tin bạn muốn chia sẻ.</p>
      <div className={people.choices}>
        <label className={styles.consent}><input type="checkbox" name="is_experience_public" defaultChecked={previous?.is_experience_public} />Kinh nghiệm</label>
        <label className={styles.consent}><input type="checkbox" name="is_certificate_public" defaultChecked={previous?.is_certificate_public} />Chứng chỉ</label>
        <label className={styles.consent}><input type="checkbox" name="is_contact_public" defaultChecked={previous?.is_contact_public} />Kênh liên hệ</label>
      </div>
    </fieldset>
    <Button type="submit" disabled={busy}>{busy ? 'Đang nộp…' : 'Nộp đơn'}<ClassIcon name="arrow" /></Button>
  </form>
}

function MutationFeedback({ mutation }) {
  return <>
    {mutation.error && <p className={styles.error} role="alert">{mutation.error.message}</p>}
    {mutation.notice && <p className={styles.status} role="status">{mutation.notice}</p>}
  </>
}

export function OwnTeacherApplicationPage({ href }) {
  const { data: latest, loading, error, refresh, replace, submit, withdraw, mutation } = useOwnTeacherApplication()
  if (loading) return <AsyncState state="loading" title="Đang tải đơn giáo viên…" />
  if (error) return <RequestError error={error} retry={refresh} href={href} />
  const canSubmit = !latest || latest.status === 'REJECTED' || latest.status === 'WITHDRAWN'

  return <>
    <MutationFeedback mutation={mutation} />
    {latest && <section className={styles.panel}>
      <ApplicationDetails application={latest} />
      {latest.status === 'PENDING' && <div className={styles.actions}>
        <Button disabled={mutation.busy} variant="secondary" onClick={refresh}>Kiểm tra trạng thái</Button>
        <Button disabled={mutation.busy} variant="danger" onClick={withdraw}>Rút đơn đang chờ</Button>
      </div>}
      {latest.status === 'APPROVED' && <ButtonLink href={href('classes', 'dashboard', 'teacher')}>
        Đến trang giảng dạy<ClassIcon name="arrow" />
      </ButtonLink>}
    </section>}
    {latest?.status === 'APPROVED' && <ProfileVisibility application={latest} update={replace} />}
    {latest && <ToggleReport key={latest.id + latest.status} report="applicationHistory" />}
    {canSubmit && <ApplicationForm key={latest?.id} previous={latest} submit={submit} busy={mutation.busy} />}
  </>
}

export function TeacherApplicationReviewPage({ href }) {
  const {
    id, select, statusFilter, setStatusFilter, query, setQuery,
    decisionValue, setDecisionValue, pending, detail, mutation, decide,
  } = useTeacherApplicationReview()
  const selected = detail.data

  return <div className={styles.stack}>
    <header className={styles.header}>
      <h1>Xét đơn giáo viên</h1>
      <p>Chọn người nộp để xem hồ sơ và xét quyền giảng dạy.</p>
    </header>
    <MutationFeedback mutation={mutation} />
    <section className={styles.panel} aria-label="Bộ lọc đơn giáo viên">
      <div className={people.filters}>
        <Select label="Trạng thái đơn" value={statusFilter}
          onChange={(event) => { setStatusFilter(event.currentTarget.value); select('') }}>
          {Object.entries(applicationStatus).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          <option value="ALL">Tất cả trạng thái</option>
        </Select>
        <TextField type="search" label="Tìm theo tên, chuyên môn hoặc khu vực" value={query}
          onChange={(event) => setQuery(event.currentTarget.value)} maxLength={100} />
      </div>
    </section>

    {pending.loading && <AsyncState state="loading" title="Đang tải danh sách đơn…" />}
    {pending.error && <RequestError error={pending.error} retry={pending.refresh} href={href} />}
    {pending.data?.length === 0 && <div className={styles.panel + ' ' + people.empty}>
      <span className={people.symbol}><ClassIcon name="file" /></span>
      <AsyncState state="empty" title="Không có đơn giáo viên khớp bộ lọc."
        description="Thử chọn trạng thái khác hoặc xóa từ khóa tìm kiếm." />
    </div>}
    {pending.data?.length > 0 && <div className={id ? people.review : undefined}>
      <section className={styles.panel}>
        <h2>Danh sách đơn ({pending.data.length})</h2>
        {pending.data.map(({ id: applicationId, full_name: name, submitted_at: submittedAt, status }) => (
          <Button key={applicationId} variant="text" className={people.request}
            aria-label={name} aria-pressed={id === applicationId} disabled={mutation.busy}
            onClick={() => { select(applicationId); setDecisionValue('') }}>
            <span>{name}
              <time className={people.meta} dateTime={submittedAt}><ClassIcon name="clock" />{formatDeadline(submittedAt)}</time>
            </span>
            <Badge tone={statusTone[status]}>{applicationStatus[status] ?? status}</Badge>
          </Button>
        ))}
      </section>
      {id && <section className={styles.panel}>
        {detail.loading && <AsyncState state="loading" title="Đang tải chi tiết đơn…" />}
        {detail.error && <RequestError error={detail.error} retry={detail.refresh} href={href} />}
        {selected && <>
          <ApplicationDetails application={selected} />
          {selected.previous_rejection_reason && <p>Lý do từ chối lần trước: {selected.previous_rejection_reason}</p>}
          {selected.status === 'PENDING' && <form className={styles.form} onSubmit={decide} key={selected.id}>
            <Select name="decision" label="Quyết định" value={decisionValue}
              onChange={(event) => setDecisionValue(event.currentTarget.value)} required>
              <option value="" disabled>Chọn quyết định</option>
              <option value="APPROVED">Duyệt đơn</option>
              <option value="REJECTED">Từ chối</option>
            </Select>
            <label className={styles.longField}>Lý do {decisionValue === 'REJECTED' ? '(bắt buộc khi từ chối)' : '(tùy chọn)'}
              <textarea name="reason" rows={4} maxLength={1000} required={decisionValue === 'REJECTED'} />
            </label>
            <Button type="submit" variant={decisionValue === 'REJECTED' ? 'danger' : 'primary'} disabled={mutation.busy || !decisionValue}>
              {mutation.busy ? 'Đang cập nhật…' : decisionValue === 'REJECTED' ? 'Từ chối đơn' : 'Duyệt đơn'}
            </Button>
          </form>}
        </>}
      </section>}
    </div>}
  </div>
}

export function ManageTeachersPage({ href }) {
  const { list, mutation, selected, select, change } = useTeacherManagement()
  const [status, setStatus] = useState('')
  const [query, setQuery] = useState('')
  const needle = query.trim().toLocaleLowerCase('vi')

  if (list.loading) return <AsyncState state="loading" title="Đang tải danh sách giáo viên…" />
  if (list.error) return <RequestError error={list.error} retry={list.refresh} href={href} />
  const teachers = list.data.filter((teacher) => (!status || teacher.status === status) &&
    [teacher.full_name, teacher.region, teacher.specialty].some((value) => value.toLocaleLowerCase('vi').includes(needle)))
  const suspend = selected?.status === 'APPROVED'
  const action = suspend ? 'Tạm ngưng giáo viên' : 'Khôi phục giáo viên'

  return <>
    {!selected && <MutationFeedback mutation={mutation} />}
    <div className={styles.panel + ' ' + people.filters}>
      <TextField type="search" label="Tìm giáo viên" placeholder="Tên, khu vực hoặc chuyên môn" value={query} onChange={(event) => setQuery(event.target.value)} />
      <Select label="Trạng thái giáo viên" value={status} onChange={(event) => setStatus(event.target.value)}>
        <option value="">Tất cả</option>
        <option value="APPROVED">Đang hoạt động</option>
        <option value="SUSPENDED">Tạm ngưng</option>
      </Select>
    </div>
    {teachers.length === 0 ? <AsyncState state="empty" title="Không có giáo viên phù hợp" /> :
      <section className={styles.panel} aria-label="Danh sách giáo viên">
        <p className={people.count} role="status">{teachers.length} giáo viên</p>
        {teachers.map((teacher) => <article key={teacher.id} className={people.teacher}>
          <div className={people.identity}>
            <span className={people.symbol}><ClassIcon name="user" /></span>
            <div>
              <h2>{teacher.full_name}</h2>
              <p className={people.meta}>{teacher.specialty} · {teacher.region}</p>
            </div>
          </div>
          <Badge tone={statusTone[teacher.status]}>
            {teacher.status === 'APPROVED' ? 'Đang hoạt động' : applicationStatus[teacher.status]}
          </Badge>
          <Button variant="secondary" disabled={mutation.busy} onClick={() => select(teacher.id)}>
            {teacher.status === 'APPROVED' ? 'Tạm ngưng giáo viên' : 'Khôi phục giáo viên'}
          </Button>
          {teacher.decision_reason && <p className={people.wide}>Lý do tạm ngưng: {teacher.decision_reason}</p>}
        </article>)}
      </section>}
    {selected && <Dialog open onClose={() => select('')} title={action}
      description={suspend ? 'Hồ sơ công khai sẽ bị ẩn, lớp sẽ được lưu trữ và bài đang mở sẽ đóng.'
        : 'Giáo viên sẽ lấy lại quyền giảng dạy. Giáo viên tự khôi phục từng lớp khi cần.'}>
      <form className={styles.form} onSubmit={change}>
        <p><strong>{selected.full_name}</strong></p>
        {suspend && <ClassReport report="suspensionImpact" firstId={selected.id} />}
        <MutationFeedback mutation={mutation} />
        <label className={styles.longField}>{suspend ? 'Lý do tạm ngưng' : 'Lý do khôi phục (tùy chọn)'}
          <textarea name="reason" rows={4} maxLength={1000} required={suspend} disabled={mutation.busy} />
        </label>
        <div className={styles.actions}>
          <Button variant="secondary" disabled={mutation.busy} onClick={() => select('')}>Hủy</Button>
          <Button type="submit" variant={suspend ? 'danger' : 'primary'} disabled={mutation.busy}>
            {mutation.busy ? 'Đang cập nhật…' : action}
          </Button>
          {mutation.error?.status === 409 && <Button variant="text" onClick={() => { select(''); list.refresh() }}>
            Tải lại danh sách
          </Button>}
        </div>
      </form>
    </Dialog>}
  </>
}
