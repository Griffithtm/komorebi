import { AsyncState, Button, TextField } from '../../../shared/ui/index.js'
import { teacherContactHref, useTeacherDirectory } from '../model/useTeacherDirectory.js'
import styles from './ClassesFlowPage.module.css'

function TeacherProfile({ teacher }) {
  const { full_name: name, region, specialty, experience, certificate, contact_channel: contact } = teacher
  const contactHref = contact ? teacherContactHref(contact) : null

  return <article className={styles.entry}>
    <h2>{name}</h2>
    <p>{region} · {specialty}</p>
    <details>
      <summary className={styles.summary} aria-label={`Xem hồ sơ ${name}`}>Xem hồ sơ</summary>
      <dl className={styles.definition}>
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

  return <section className={styles.panel}>
    <form className={styles.form} onSubmit={search} aria-label="Lọc danh bạ giáo viên">
      <div className={styles.panels}>
        <TextField name="region" label="Khu vực" maxLength={100} />
        <TextField name="specialty" label="Chuyên môn" maxLength={200} />
      </div>
      <Button type="submit">Tìm giáo viên</Button>
    </form>
    {state === 'loading' && <AsyncState state="loading" title="Đang tải danh bạ…" />}
    {state === 'error' && <AsyncState state="error" title="Không tải được danh bạ giáo viên"
      description={error?.message} action={<Button onClick={retry}>Thử lại</Button>} />}
    {state === 'ready' && items.length === 0 && <AsyncState state="empty"
      title={filtered ? 'Không tìm thấy giáo viên phù hợp' : 'Chưa có hồ sơ giáo viên công khai'} />}
    {items.map((teacher, index) => (
      <TeacherProfile key={`${teacher.full_name}-${index}`} teacher={teacher} />
    ))}
  </section>
}
