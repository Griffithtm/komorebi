import { ClassIcon } from './ClassIcon.jsx'
import styles from './ClassMetrics.module.css'

export function ClassMetrics({ label, metrics }) {
  return <dl className={styles.metrics} aria-label={label}>
    {metrics.map(({ icon, title, value, note, tone }) => (
      <div key={title}>
        <dt><span data-tone={tone}><ClassIcon name={icon} /></span>{title}</dt>
        <dd>{value ?? '—'}{note && <small>{note}</small>}</dd>
      </div>
    ))}
  </dl>
}
