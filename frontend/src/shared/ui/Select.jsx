import { useId } from 'react'
import styles from './Field.module.css'

export function Select({ id, label, children, className, ...selectProps }) {
  const fallbackId = useId()
  const selectId = id ?? fallbackId

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={selectId}>{label}</label>
      <select {...selectProps} id={selectId} className={[styles.control, className].filter(Boolean).join(' ')}>
        {children}
      </select>
    </div>
  )
}
