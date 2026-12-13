import { roles } from '../roles.js'
import { usePortalMenu } from '../model/usePortalMenu.js'
import { portalHref, portalNavigation } from '../portalRoutes.js'
import styles from './PortalLayout.module.css'

export function PortalLayout({ role, flow, screen, children }) {
  const menu = usePortalMenu()
  const roleId = role.theme
  return (
    <div className={styles.layout} data-theme={roleId}>
      <a className={styles.skip} href="#main-content">Đến nội dung chính</a>
      <aside className={styles.sidebar}>
        <header className={styles.brandRow}>
          <a className={styles.brand} href={portalHref(roleId)} aria-label="Komorebi, trang chủ vai trò hiện tại">
            <span lang="ja" className={styles.brandMark} aria-hidden="true">木</span>Komorebi
          </a>
          <button type="button" onClick={menu.toggle} className={styles.menu} aria-controls="portal-navigation" aria-expanded={menu.open}>
            {menu.open ? 'Đóng menu' : 'Menu'}
          </button>
        </header>
        <div className={styles.navigation} id="portal-navigation" data-open={menu.open}>
          <div className={styles.rolePicker}>
            <label htmlFor="portal-role">Vai trò xem trước</label>
            <select id="portal-role" value={roleId} onChange={menu.switchRole}>
              {roles.map(({ name, theme }) => <option value={theme} key={theme}>{name}</option>)}
            </select>
          </div>
          <nav aria-label="Điều hướng Komorebi">
            {portalNavigation[roleId].map(({ label, items }) => (
              <section key={label} className={styles.group} aria-label={label}>
                <p className={styles.groupLabel}>{label}</p>
                <ul>
                  {items.map((item) => {
                    const current = flow === item.flow && screen === item.screen
                    return <li key={item.screen + item.flow}>
                      <a aria-current={current ? 'page' : undefined} href={portalHref(roleId, item.flow, item.screen)}>
                        {item.name}
                      </a>
                    </li>
                  })}
                </ul>
              </section>
            ))}
          </nav>
        </div>
      </aside>
      <div className={styles.workspace}>
        <header className={styles.topbar}>
          <span>{role.name}</span>
          <span className={styles.preview}>Komorebi · JLPT N5–N4</span>
        </header>
        <main className={styles.content} id="main-content" tabIndex={-1}>{children}</main>
      </div>
    </div>
  )
}
