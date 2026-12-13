import { AsyncState } from '../../../shared/ui/index.js'
import { findAccountRoute, listAccountRoutes } from '../model/routes.js'
import { FeedbackPage } from './CommunicationPage.jsx'
import { AdminPage } from './AdminPage.jsx'
import { LiveAccountPage } from './LiveAccountPage.jsx'
import { PasswordResetPage } from './PasswordResetPage.jsx'
import { liveScreens } from '../model/useLiveAccount.js'
import styles from './AccountFlow.module.css'

export function AccountFlowPage(props) {
  const { role, screen, href } = props
  const route = findAccountRoute(screen, role)
  if (!route) return <AsyncState state="forbidden" action={<a href={href()}>Về trang vai trò</a>} />
  const live = screen === 'recover' || liveScreens.includes(screen)
  const Page = screen === 'recover' ? PasswordResetPage : live ? LiveAccountPage
    : ['feedback','feedback-inbox'].includes(screen) ? FeedbackPage : AdminPage
  return <div className={styles.flow}>
    <header className={styles.heading}><h1>{route.label}</h1>{!live && <p>Dùng thông tin mẫu để thử luồng tài khoản.</p>}</header>
    <nav className={styles.tabs} aria-label="Mục tài khoản">
      {listAccountRoutes(role, screen).map(({ id,label }) => <a className={styles.tab} aria-current={id === screen ? 'page' : undefined} key={id} href={href('account',id)}>{label}</a>)}
    </nav>
    <Page {...props} />
  </div>
}
