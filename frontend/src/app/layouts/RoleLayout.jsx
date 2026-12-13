import { useState } from 'react'
import styles from './RoleLayout.module.css'

export function RoleLayout({ roles, selected, children }) {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className={styles.layout} data-theme={selected?.theme ?? 'guest'}>
      <a className={styles.skipLink} href="#main-content">Đến nội dung chính</a>
      <header className={styles.sidebar}>
        <div className={styles.brandBar}>
          <a className={styles.brand} href="/">
            <span lang="ja" className={styles.brandMark} aria-hidden="true">木</span>
            Komorebi
          </a>
          <button
            className={styles.menuButton}
            type="button"
            aria-expanded={menuOpen}
            aria-controls="role-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? 'Đóng menu' : 'Vai trò'}
          </button>
        </div>
        <nav
          id="role-navigation"
          className={styles.navigation}
          data-open={menuOpen}
          aria-label="Xem trước bố cục theo vai trò"
        >
          <p className={styles.navHeading}>Xem theo vai trò</p>
          <ul className={styles.links}>
            {roles.map(({ path, name }) => (
              <li key={path}>
                <a href={path} aria-current={selected?.path === path ? 'page' : undefined}>
                  {name}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <main id="main-content" tabIndex={-1} className={styles.content}>{children}</main>
    </div>
  )
}
