import styles from './Badge.module.css'

const tones = {
  neutral: styles.neutral,
  success: styles.success,
  warning: styles.warning,
  danger: styles.danger,
}

export function Badge({ tone = 'neutral', children }) {
  return <span className={styles.badge + ' ' + (tones[tone] ?? tones.neutral)}>{children}</span>
}
