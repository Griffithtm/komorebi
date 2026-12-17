import { useEffect, useRef, useState } from 'react'
import {
  getAccount, getUnreadNotificationCount, listNotifications,
  readAllNotifications, readNotification, safeNotificationLink,
} from '../../features/account/index.js'
import { AsyncState, Button, ButtonLink } from '../../shared/ui/index.js'
import { roles } from '../roles.js'
import { usePortalMenu } from '../model/usePortalMenu.js'
import { portalHref, portalNavigation, isPortalItemCurrent } from '../portalRoutes.js'
import styles from './PortalLayout.module.css'

const iconPaths = {
  home: 'M3 10l9-7 9 7v10H3z M9 20v-6h6v6',
  languages: 'm5 8 6 6m-8 0 6-6 2-4 M2 4h13m-6-2v2 M13 21l5-10 5 10m-8-4h6',
  search: 'M11 17a6 6 0 1 0 0-12 6 6 0 0 0 0 12zm4.5-1.5L21 21',
  teachers: 'M2 10l10-5 10 5-10 5zm4 2v5c3 3 9 3 12 0v-5m4-2v6',
  login: 'M14 4h5a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-5M3 12h12m-4-4 4 4-4 4',
  user: 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0z M4 21v-2a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v2',
  book: 'M12 7C9 4 5 4 2 5v14c3-1 7-1 10 2 3-3 7-3 10-2V5c-3-1-7-1-10 2zm0 0v14',
  write: 'm5 15-1 5 5-1L20 8l-4-4L5 15zm9-9 4 4',
  clock: 'M22 12a10 10 0 1 0-20 0 10 10 0 0 0 20 0zM12 6v6l4 2',
  chart: 'M3 3v18h18M8 16v-3m5 3V8m5 8V5',
  bell: 'M18 8a6 6 0 1 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0',
  info: 'M22 12a10 10 0 1 0-20 0 10 10 0 0 0 20 0zM12 11v5m0-8h.01',
  panels: 'M3 4h18v16H3zm6 0v16m4-5 3-3-3-3',
  menu: 'M4 6h16M4 12h16M4 18h16',
  close: 'm6 6 12 12M6 18 18 6',
  next: 'm9 18 6-6-6-6',
  arrow: 'M4 12h15m-6-6 6 6-6 6',
  folder: 'M3 6h6l2 2h10v12H3z',
  file: 'M6 3h9l4 4v14H6z M14 3v5h5m-9 4h5m-5 4h5',
  list: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
}

const guestLinks = [
  ['Kana', 'practice', 'kana', 'languages'],
  ['Tra cứu', 'dictionary', 'search', 'search'],
  ['Giáo viên', 'classes', 'teachers', 'teachers'],
  ['Đăng nhập', 'account', 'login', 'login'],
]

const footerGroups = [
  ['Khám phá', [['Bảng chữ Kana', 'practice', 'kana', 'languages'], ['Tra cứu từ vựng', 'dictionary', 'search', 'search'], ['Thử luyện viết', 'practice', 'writing', 'write']]],
  ['Thông tin', [['Tìm giáo viên', 'classes', 'teachers', 'teachers'], ['Nguồn dữ liệu và giấy phép', 'dictionary', 'credits', 'info'], ['Tài nguyên', 'dictionary', 'resources', 'book']]],
  ['Tài khoản', [['Đăng nhập', 'account', 'login', 'login'], ['Tạo tài khoản', 'account', 'register', 'user']]],
]

const iconsForScreen = {
  kana: 'languages', writing: 'write', review: 'clock', progress: 'chart', search: 'search',
  notifications: 'bell', teachers: 'teachers', 'manage-teachers': 'teachers', profile: 'user',
  privacy: 'user', import: 'file',
  roster: 'teachers', resources: 'book', credits: 'info', assignments: 'list', history: 'clock',
  dashboard: 'chart', gradebook: 'chart', login: 'login', 'question-bank': 'folder', 'exam-editor': 'write',
}

const iconsForFlow = { practice: 'book', dictionary: 'folder', exams: 'file', classes: 'teachers', account: 'user' }

const shortcutScreens = {
  learner: ['review', 'search', 'catalog', 'notifications'],
  teacher: ['dashboard', 'assignments', 'gradebook', 'notifications'],
  'content-manager': ['editor', 'question-bank', 'reports', 'notifications'],
  admin: ['admin', 'teacher-requests', 'moderation', 'notifications'],
}

export function PortalIcon({ name, size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={iconPaths[name] ?? iconPaths.book} />
    </svg>
  )
}

function Brand({ role = 'guest' }) {
  return (
    <a className={styles.brand} href={portalHref(role)} aria-label="Komorebi, trang chủ">
      <span className={styles.brandMark} lang="ja" aria-hidden="true">木</span>
      <span>Komorebi<small>Tiếng Nhật N5–N4</small></span>
    </a>
  )
}

function GuestFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.footerInner}>
        <div className={styles.footerColumns}>
          <div>
            <Brand />
            <p>Học tiếng Nhật từ bảng chữ Kana đến JLPT N5–N4.</p>
          </div>
          {footerGroups.map(([title, links]) => (
            <nav key={title} aria-label={'Chân trang · ' + title}>
              <h2>{title}</h2>
              <ul>
                {links.map(([name, flow, screen, icon]) => (
                  <li key={screen}><a href={portalHref('guest', flow, screen)}><PortalIcon name={icon} size={16} />{name}</a></li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className={styles.footerBottom}>
          <span><PortalIcon name="book" size={15} /> Tài nguyên học tiếng Nhật N5–N4</span>
          <span>© {new Date().getFullYear()} Komorebi</span>
        </div>
      </div>
    </footer>
  )
}

function GuestLayout({ flow, screen, children }) {
  const authSplit = flow === 'account' && ['login', 'register'].includes(screen)
  const recover = flow === 'account' && screen === 'recover'
  return (
    <div className={styles.layout} data-theme="guest">
      <a className={styles.skip} href="#main-content">Đến nội dung chính</a>
      <header className={styles.topbar}>
        <Brand />
        {authSplit || recover ? (
          <a className={styles.homeLink} href="/">{recover ? 'Về trang chủ' : 'Trang chủ'}</a>
        ) : (
          <nav className={styles.publicNav} aria-label="Điều hướng công khai">
            {guestLinks.map(([name, itemFlow, itemScreen, icon]) => (
              <a key={itemScreen} href={portalHref('guest', itemFlow, itemScreen)}
                aria-current={flow === itemFlow && screen === itemScreen ? 'page' : undefined}>
                <PortalIcon name={icon} size={17} />{name}
              </a>
            ))}
            <ButtonLink href={portalHref('guest', 'account', 'register')}>Bắt đầu học</ButtonLink>
          </nav>
        )}
      </header>
      <div className={authSplit ? undefined : styles.guestCanvas}>
        <main id="main-content" tabIndex={-1}
          className={[styles.content, authSplit && styles.authSplit, recover && styles.authRecover].filter(Boolean).join(' ')}>
          {children}
        </main>
        {!authSplit && !recover && <GuestFooter />}
      </div>
    </div>
  )
}

function WorkspaceLayout({ role, flow, screen, children }) {
  const menu = usePortalMenu()
  const [account, setAccount] = useState(null)
  const [avatarFailed, setAvatarFailed] = useState(false)
  const [accountRev, setAccountRev] = useState(0)
  const [unreadCount, setUnreadCount] = useState(0)
  const [bellOpen, setBellOpen] = useState(false)
  const [bellItems, setBellItems] = useState(null)
  const [bellBusy, setBellBusy] = useState(false)
  const bellRef = useRef(null)
  const wasAuthenticatedRef = useRef(false)
  const roleId = role.theme
  const mustChangePassword = Boolean(account?.must_change_password)
  const onChangePassword = flow === 'account' && screen === 'change-password'
  const groups = mustChangePassword
    ? [{ label: 'Bắt buộc', items: [{ name: 'Đổi mật khẩu', flow: 'account', screen: 'change-password' }] }]
    : portalNavigation[roleId]
  const isCurrent = (item) => isPortalItemCurrent(item, flow, screen)
  const selectedGroup = groups.find(({ items }) => items.some(isCurrent))
  const selected = selectedGroup?.items.find(isCurrent)
  const shortcuts = mustChangePassword
    ? []
    : groups.flatMap(({ items }) => items).filter((item) => shortcutScreens[roleId].includes(item.screen))
  const pageLabel = selected?.name ?? (screen === 'onboarding' ? 'Thiết lập mục tiêu' : screen === 'attempt' ? 'Làm bài thi' : 'Nội dung')

  useEffect(() => {
    const controller = new AbortController()
    getAccount(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) {
          wasAuthenticatedRef.current = true
          setAccount(data)
          setAvatarFailed(false)
        }
      },
      () => { if (!controller.signal.aborted) setAccount(null) },
    )
    const reload = () => setAccountRev((value) => value + 1)
    const onPageShow = (event) => { if (event.persisted) reload() }
    const onUnauthorized = () => {
      if (wasAuthenticatedRef.current) {
        wasAuthenticatedRef.current = false
        globalThis.location.assign(portalHref('guest', 'account', 'login') + '?expired=1')
      }
    }
    globalThis.addEventListener?.('komorebi:account-updated', reload)
    globalThis.addEventListener?.('pageshow', onPageShow)
    globalThis.addEventListener?.('komorebi:unauthorized', onUnauthorized)
    return () => {
      controller.abort()
      globalThis.removeEventListener?.('komorebi:account-updated', reload)
      globalThis.removeEventListener?.('pageshow', onPageShow)
      globalThis.removeEventListener?.('komorebi:unauthorized', onUnauthorized)
    }
  }, [accountRev])

  useEffect(() => {
    if (mustChangePassword && !onChangePassword) {
      globalThis.location.replace(portalHref(roleId, 'account', 'change-password'))
    }
  }, [mustChangePassword, onChangePassword, roleId])

  useEffect(() => {
    if (!account || mustChangePassword) {
      setUnreadCount(0)
      return undefined
    }
    const controller = new AbortController()
    const fetchCount = () => {
      if (globalThis.document?.visibilityState === 'hidden') return
      getUnreadNotificationCount(controller.signal).then(
        (count) => { if (!controller.signal.aborted) setUnreadCount(Number(count) || 0) },
        () => {},
      )
    }
    fetchCount()
    // Tự động làm mới badge thông báo mỗi 60 giây khi tab đang mở
    const pollId = globalThis.setInterval(fetchCount, 60_000)
    return () => {
      controller.abort()
      globalThis.clearInterval(pollId)
    }
  }, [account, mustChangePassword, accountRev])

  useEffect(() => {
    if (!bellOpen) return undefined
    const controller = new AbortController()
    listNotifications({ unread_only: true, limit: 5 }, controller.signal).then(
      (items) => { if (!controller.signal.aborted) setBellItems(items) },
      () => { if (!controller.signal.aborted) setBellItems([]) },
    )
    const onDown = (event) => {
      if (bellRef.current && !bellRef.current.contains(event.target)) setBellOpen(false)
    }
    const onKey = (event) => { if (event.key === 'Escape') setBellOpen(false) }
    globalThis.addEventListener?.('mousedown', onDown)
    globalThis.addEventListener?.('keydown', onKey)
    return () => {
      controller.abort()
      globalThis.removeEventListener?.('mousedown', onDown)
      globalThis.removeEventListener?.('keydown', onKey)
    }
  }, [bellOpen])

  async function markAllBellRead() {
    setBellBusy(true)
    try {
      await readAllNotifications()
      setUnreadCount(0)
      setBellItems([])
      globalThis.dispatchEvent?.(new Event('komorebi:account-updated'))
    } finally {
      setBellBusy(false)
    }
  }

  return (
    <div className={styles.layout} data-theme={roleId} data-sidebar-hidden={menu.sidebarHidden} data-menu-open={menu.open}>
      <a className={styles.skip} href="#main-content">Đến nội dung chính</a>
      <div className={styles.workspace}>
        <header className={styles.topbar + ' ' + styles.workspaceBar}>
          <div className={styles.desktopWorkspace}>
            <Button type="button" variant="secondary" className={styles.sidebarToggle} onClick={menu.toggleSidebar}
              aria-controls="portal-navigation" aria-expanded={!menu.sidebarHidden}
              aria-label={menu.sidebarHidden ? 'Hiện thanh bên' : 'Ẩn thanh bên'}>
              <PortalIcon name="panels" size={19} />
            </Button>
            <span>{role.name}</span>
          </div>
          <div className={styles.mobileBrand}><Brand role={roleId} /></div>
          <Button type="button" variant="secondary" className={styles.menuButton} id="portal-menu-button" onClick={menu.toggle}
            aria-controls="portal-navigation" aria-expanded={menu.open}>
            <PortalIcon name={menu.open ? 'close' : 'menu'} />{menu.open ? 'Đóng menu' : 'Menu'}
          </Button>
          <nav className={styles.shortcuts} aria-label="Lối tắt nhanh">
            {shortcuts.map((item) => item.screen === 'notifications' ? (
              <div key={item.flow + item.screen} className={styles.bellWrap} ref={bellRef}>
                <button type="button" className={styles.bellButton} title={item.name}
                  aria-label={unreadCount > 0 ? `${item.name} (${unreadCount} chưa đọc)` : item.name}
                  aria-expanded={bellOpen} aria-current={isCurrent(item) ? 'page' : undefined}
                  onClick={() => setBellOpen((open) => !open)}>
                  <PortalIcon name="bell" />
                  {unreadCount > 0 && <span className={styles.bellBadge}>{unreadCount > 99 ? '99+' : unreadCount}</span>}
                </button>
                {bellOpen && (
                  <div className={styles.bellPopover} role="region" aria-label="Thông báo mới">
                    <div className={styles.bellHeader}>
                      <strong>Thông báo chưa đọc ({unreadCount})</strong>
                      {unreadCount > 0 && (
                        <Button type="button" variant="text" disabled={bellBusy} onClick={markAllBellRead}>Đọc tất cả</Button>
                      )}
                    </div>
                    {bellItems === null ? (
                      <p className={styles.bellEmpty}>Đang tải thông báo…</p>
                    ) : bellItems.length === 0 ? (
                      <p className={styles.bellEmpty}>Không có thông báo chưa đọc.</p>
                    ) : (
                      <ul className={styles.bellList}>
                        {bellItems.map((entry) => {
                          const safeLink = safeNotificationLink(entry.link_path, roleId, Boolean(account?.is_teacher))
                          const targetHref = safeLink?.href ?? portalHref(roleId, 'account', 'notifications')
                          return (
                            <li key={entry.notification_id}>
                              <a href={targetHref} onClick={(event) => {
                                event.preventDefault()
                                setBellOpen(false)
                                readNotification(entry.notification_id)
                                  .catch(() => {})
                                  .finally(() => globalThis.location.assign(targetHref))
                              }}>
                                {entry.message}
                              </a>
                            </li>
                          )
                        })}
                      </ul>
                    )}
                    <div className={styles.bellFooter}>
                      <a href={portalHref(roleId, 'account', 'notifications')} onClick={() => setBellOpen(false)}>Xem tất cả thông báo</a>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <a key={item.flow + item.screen} title={item.name} aria-label={item.name}
                aria-current={isCurrent(item) ? 'page' : undefined} href={portalHref(roleId, item.flow, item.screen)}>
                <PortalIcon name={iconsForScreen[item.screen] ?? iconsForFlow[item.flow]} />
              </a>
            ))}
          </nav>
          <a className={styles.account} href={portalHref(roleId, 'account', mustChangePassword ? 'change-password' : 'profile')}>
            <span><strong>{account?.full_name || role.name}</strong><small>{mustChangePassword ? 'Bắt buộc đổi mật khẩu' : 'Hồ sơ tài khoản'}</small></span>
            <span className={styles.avatar}>
              {account?.avatar_url && !avatarFailed ? (
                <img className={styles.avatarImage} src={account.avatar_url} alt="" onError={() => setAvatarFailed(true)} />
              ) : (
                <PortalIcon name="user" size={21} />
              )}
            </span>
          </a>
        </header>
        <nav className={styles.breadcrumb} aria-label="Đường dẫn">
          <ol>
            <li>
              {flow ? (
                <a href={portalHref(roleId)}><PortalIcon name="home" size={15} /> Trang chủ</a>
              ) : (
                <span aria-current="page"><PortalIcon name="home" size={15} /> Trang chủ</span>
              )}
            </li>
            {selectedGroup && <li><PortalIcon name="next" size={14} /><span>{selectedGroup.label}</span></li>}
            {flow && <li><PortalIcon name="next" size={14} /><span aria-current="page">{pageLabel}</span></li>}
          </ol>
        </nav>
        <aside className={styles.sidebar} id="portal-navigation" onKeyDown={menu.closeOnEscape}>
          <div className={styles.desktopBrand}><Brand role={roleId} /></div>
          <nav aria-label="Điều hướng Komorebi">
            {groups.map(({ label, items }) => (
              <section key={label} className={styles.group} aria-label={label}>
                <p className={styles.groupLabel}>{label}</p>
                <ul>
                  {items.map((item) => (
                    <li key={item.flow + item.screen}>
                      <a aria-current={isCurrent(item) ? 'page' : undefined} href={portalHref(roleId, item.flow, item.screen)}>
                        <PortalIcon name={iconsForScreen[item.screen] ?? iconsForFlow[item.flow]} />{item.name}
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </nav>
          {!mustChangePassword && (
            <div className={styles.rolePicker}>
              <label htmlFor="portal-role">Vai trò xem trước</label>
              <select id="portal-role" value={roleId} onChange={menu.switchRole}>
                {roles.map(({ name, theme }) => <option value={theme} key={theme}>{name}</option>)}
              </select>
            </div>
          )}
        </aside>
        <main className={styles.content} id="main-content" tabIndex={-1}>
          {mustChangePassword && !onChangePassword ? (
            <AsyncState state="forbidden" title="Bắt buộc đổi mật khẩu lần đầu"
              description="Tài khoản do quản trị viên tạo đang bị khóa mọi chức năng cho tới khi bạn đổi mật khẩu."
              action={<ButtonLink href={portalHref(roleId, 'account', 'change-password')}>Đổi mật khẩu ngay</ButtonLink>} />
          ) : children}
        </main>
      </div>
    </div>
  )
}

export function PortalLayout(props) {
  return props.role.theme === 'guest' ? <GuestLayout {...props} /> : <WorkspaceLayout {...props} />
}
