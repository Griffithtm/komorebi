import styles from './AsyncState.module.css'

const defaults = {
  loading: 'Đang tải…',
  empty: 'Chưa có dữ liệu',
  error: 'Không thể tải dữ liệu',
  forbidden: 'Bạn không có quyền truy cập',
}

export function AsyncState({ state, title = defaults[state], description, action }) {
  return (
    <div className={styles.state}>
      <div role="status" aria-atomic="true">
        <p className={styles.title}>{title}</p>
        {description && <p className={styles.description}>{description}</p>}
      </div>
      {action}
    </div>
  )
}
