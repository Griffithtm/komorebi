import { ButtonLink } from '../shared/ui/index.js'
import { LearnerDashboardPage } from '../features/practice/index.js'
import { PortalIcon } from './layouts/PortalLayout.jsx'
import { portalNavigation } from './portalRoutes.js'
import sakura from './sakura.jpg'
import kyoto from './japan-temple.jpg'
import tabi from './japan-spring.jpg'
import styles from './PortalHome.module.css'

const cultureCards = [
  {
    image: sakura, alt: 'Cành hoa anh đào nở trên nền trời xanh', term: '桜', reading: 'sakura',
    description: 'Hoa anh đào gắn với mùa xuân và những buổi ngắm hoa hanami.',
    flow: 'practice', screen: 'writing', query: { item: 'さ', script: 'hiragana' }, action: 'Thử viết chữ さ',
  },
  {
    image: kyoto, alt: 'Phố cổ Kyoto với tháp chùa và nhà gỗ', term: '京都', reading: 'Kyōto',
    description: 'Những con phố nhỏ và mái chùa lưu dấu kiến trúc của cố đô.',
    flow: 'practice', screen: 'kana', action: 'Bắt đầu với Kana',
  },
  {
    image: tabi, alt: 'Mái chùa Nhật Bản nhìn ra thành phố và núi lúc hoàng hôn', term: '旅', reading: 'tabi',
    description: 'Một chữ Kanji nghĩa là chuyến đi. Tìm hiểu ý nghĩa và thử viết từng nét.',
    flow: 'dictionary', screen: 'search', query: { q: '旅' }, action: 'Khám phá chữ 旅',
  },
]

const workspaceTitles = {
  teacher: 'Không gian giảng dạy',
  'content-manager': 'Không gian biên tập',
  admin: 'Tổng quan quản trị',
}

function Welcome({ href }) {
  return (
    <>
      <section className={styles.hero} aria-labelledby="portal-title">
        <div>
          <p className={styles.caption}><span lang="ja">木漏れ日</span> · Học từng chút, nhớ thật lâu</p>
          <h1 id="portal-title">Một khoảng lặng.<br />Một bước gần hơn<br />với tiếng Nhật.</h1>
          <p>Từ những nét kana đầu tiên đến JLPT N5–N4. Cùng Komorebi luyện viết, ôn đúng lúc và tìm niềm vui trong mỗi ngày học.</p>
          <div className={styles.row}>
            <ButtonLink href={href('account', 'register')}>Bắt đầu học miễn phí <PortalIcon name="arrow" /></ButtonLink>
            <ButtonLink href={href('practice', 'writing') + '?' + new URLSearchParams({ item: 'あ', script: 'hiragana' })}
              variant="secondary"><PortalIcon name="write" /> Thử viết một chữ</ButtonLink>
          </div>
          <p><small>Không cần tài khoản để tra cứu và xem thử.</small></p>
        </div>
        <div className={styles.art} aria-hidden="true">
          <div className={styles.sun} />
          <div className={styles.mountain} />
          <div className={styles.foothills} />
          <div className={styles.blossoms} />
        </div>
      </section>
      <div className={styles.grid}>
        <article className={styles.card}>
          <h2>Bảng chữ Kana</h2>
          <p>Làm quen hiragana và katakana, xem cách viết, rồi tự tay thử lại.</p>
          <ButtonLink href={href('practice', 'kana')} variant="text"><PortalIcon name="languages" /> Khám phá bảng Kana</ButtonLink>
        </article>
        <article className={styles.card}>
          <h2>Từ điển Nhật–Việt</h2>
          <p>Tra cứu chữ Nhật, romaji, nghĩa Việt và âm Hán-Việt.</p>
          <ButtonLink href={href('dictionary', 'search')} variant="text"><PortalIcon name="search" /> Mở từ điển</ButtonLink>
        </article>
      </div>
      <section className={styles.steps}>
        <h2>Học theo nhịp của bạn</h2>
        <p>Khám phá tiếng Nhật từ ba hình ảnh quen thuộc của văn hóa Nhật Bản.</p>
        <div className={styles.cultureGrid}>
          {cultureCards.map(({ image, alt, term, reading, description, flow, screen, query, action }) => (
            <article key={term} className={styles.card + ' ' + styles.cultureCard}>
              <img src={image} alt={alt} width="900" height="600" loading="lazy" />
              <div className={styles.cultureBody}>
                <h3><span lang="ja">{term}</span> <small>{reading}</small></h3>
                <p>{description}</p>
                <ButtonLink href={href(flow, screen) + (query ? '?' + new URLSearchParams(query) : '')}
                  variant="text" className={styles.cultureAction}>{action}<PortalIcon name="arrow" size={16} /></ButtonLink>
              </div>
            </article>
          ))}
        </div>
        <div className={styles.row}>
          <ButtonLink href={href('classes', 'teachers')} variant="secondary">Tìm người đồng hành</ButtonLink>
          <ButtonLink href={href('dictionary', 'credits')} variant="text">Nguồn dữ liệu và giấy phép</ButtonLink>
        </div>
      </section>
    </>
  )
}

export function PortalHome({ role, href }) {
  if (role.theme === 'guest') return <Welcome href={href} />
  if (role.theme === 'learner') return <LearnerDashboardPage href={href} />
  return (
    <>
      <header className={styles.workspaceIntro}>
        <h1>{workspaceTitles[role.theme]}</h1>
        <p>{role.description}</p>
      </header>
      <div className={styles.grid}>
        {portalNavigation[role.theme].map(({ label, items }) => (
          <section className={styles.card} key={label} aria-label={label}>
            <h2>{label}</h2>
            <ul className={styles.links}>
              {items.map(({ name, flow, screen }) => (
                <li key={screen + flow}><a href={href(flow, screen)}>{name}<PortalIcon name="next" size={16} /></a></li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  )
}
