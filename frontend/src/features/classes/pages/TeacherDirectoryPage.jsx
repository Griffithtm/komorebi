import { AsyncState, Button, TextField } from '../../../shared/ui/index.js'
import { teacherContactHref, useTeacherDirectory } from '../model/useTeacherDirectory.js'
import { ClassIcon } from '../components/ClassIcon.jsx'
import people from './Teachers.module.css'
import styles from './ClassesFlowPage.module.css'

function TeacherProfile({ teacher }) {
  const { full_name: name, region, specialty, experience, certificate, contact_channel: contact } = teacher
  const contactHref = contact ? teacherContactHref(contact) : null

  return <article className={styles.panel}>
    <div className={people.identity}>
      <span className={people.symbol}><ClassIcon name="user" /></span>
      <div>
        <h2>{name}</h2>
        <p className={people.meta}><ClassIcon name="location" />{region}</p>
      </div>
    </div>
    <p className={people.specialty}>{specialty}</p>
    <details className={people.details}>
      <summary aria-label={`Xem hồ sơ ${name}`}>Xem hồ sơ</summary>
      <dl className={people.facts}>
        {experience && <div><dt>Kinh nghiệm</dt><dd>{experience}</dd></div>}
        {certificate && <div><dt>Chứng chỉ</dt><dd>{certificate}</dd></div>}
        {contact && <div><dt>Kênh liên hệ</dt><dd>{contactHref
          ? <a className={styles.link} href={contactHref} rel="noreferrer">{contact}</a>
          : contact}</dd></div>}
      </dl>
      {!experience && !certificate && !contact && <p>Giáo viên công khai khu vực và chuyên môn.</p>}
    </details>
  </article>
}

export function TeacherDirectoryPage() {
  const { state, items, error, filtered, search, retry } = useTeacherDirectory()

  return <>
    <form className={styles.panel + ' ' + people.filters} onSubmit={search} aria-label="Lọc danh bạ giáo viên">
      <TextField name="region" label="Khu vực" placeholder="Ví dụ Hà Nội" maxLength={100} />
      <TextField name="specialty" label="Chuyên môn" placeholder="Ví dụ JLPT N5" maxLength={200} />
      <Button type="submit"><ClassIcon name="search" />Tìm giáo viên</Button>
    </form>
    {state === 'loading' && <AsyncState state="loading" title="Đang tải danh bạ…" />}
    {state === 'error' && <AsyncState state="error" title="Không tải được danh bạ giáo viên"
      description={error?.message} action={<Button onClick={retry}>Thử lại</Button>} />}
    {state === 'ready' && items.length === 0 && <AsyncState state="empty"
      title={filtered ? 'Không tìm thấy giáo viên phù hợp' : 'Chưa có hồ sơ giáo viên công khai'}
      description={filtered ? 'Xóa bớt từ khóa rồi thử tìm lại.' : undefined} />}
    {items.length > 0 && <>
      <p className={people.count} role="status">{items.length} giáo viên{filtered ? ' phù hợp' : ''}</p>
      <div className={people.directory}>
        {items.map((teacher, index) => (
          <TeacherProfile key={`${teacher.full_name}-${index}`} teacher={teacher} />
        ))}
      </div>
    </>}
  </>
}
