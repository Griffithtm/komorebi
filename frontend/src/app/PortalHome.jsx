import { portalNavigation } from './portalRoutes.js'
import styles from './PortalHome.module.css'

const starts = [
  ['Tài khoản', 'Đăng nhập với vai trò mẫu và xem hồ sơ học.', 'account', 'login', 'guest'],
  ['Kana và ôn luyện', 'Học bảng chữ, nghe phát âm, luyện viết và làm quiz.', 'practice', 'kana', 'guest'],
  ['Kanji và từ vựng', 'Tra cứu cách đọc, nghĩa và ví dụ theo cấp.', 'dictionary', 'search', 'guest'],
  ['Ngữ pháp và đề JLPT', 'Thử bài ngữ pháp và một lượt làm đề rút gọn.', 'exams', 'catalog', 'learner'],
  ['Giáo viên và lớp học', 'Tạo lớp, giao bài và theo dõi kết quả.', 'classes', 'dashboard', 'teacher'],
]

export function PortalHome({ role, href }) {
  return (
    <div className={styles.stack}>
      <section className={styles.hero} aria-labelledby="portal-title">
        <div>
          <p className={styles.kicker}>JLPT N5–N4</p>
          <h1 id="portal-title">{role.theme === 'guest' ? 'Học tiếng Nhật cùng Komorebi' : role.name}</h1>
          <p>{role.description}</p>
        </div>
        <span className={styles.glyph} lang="ja" aria-hidden="true">日本語</span>
      </section>
      {role.theme === 'guest' ? (
        <section aria-labelledby="portal-start">
          <h2 id="portal-start">Bắt đầu</h2>
          <div className={styles.grid}>
            {starts.map(([name, description, flow, screen, nextRole]) => (
              <article key={flow} className={styles.card}>
                <h3><a href={href(flow, screen, nextRole)}>{name}</a></h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </section>
      ) : (
        <div className={styles.grid}>
          {portalNavigation[role.theme].map(({ label, items }) => (
            <section className={styles.card} key={label} aria-label={label}>
              <h2>{label}</h2>
              <ul className={styles.links}>
                {items.map(({ name, flow, screen }) => <li key={screen + flow}><a href={href(flow, screen)}>{name}</a></li>)}
              </ul>
            </section>
          ))}
        </div>
      )}
      <a href={role.theme === 'guest' ? '/preview/guest' : role.path}>Xem các thành phần giao diện</a>
    </div>
  )
}
