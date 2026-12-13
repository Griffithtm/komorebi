import { useId } from 'react'
import styles from './Field.module.css'

export function TextField({
  id,
  label,
  hint,
  error,
  className,
  'aria-describedby': describedBy,
  'aria-invalid': invalid,
  ...inputProps
}) {
  const fallbackId = useId()
  const inputId = id ?? fallbackId
  const hintId = hint ? inputId + '-hint' : undefined
  const errorId = error ? inputId + '-error' : undefined
  const description = [describedBy, hintId, errorId].filter(Boolean).join(' ')

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={inputId}>{label}</label>
      <input
        {...inputProps}
        id={inputId}
        className={[styles.control, className].filter(Boolean).join(' ')}
        aria-invalid={error ? true : invalid}
        aria-describedby={description || undefined}
      />
      {hint && <p id={hintId} className={styles.hint}>{hint}</p>}
      {error && <p id={errorId} className={styles.error}>{error}</p>}
    </div>
  )
}
