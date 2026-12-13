import { useEffect, useId, useRef } from 'react'
import styles from './Dialog.module.css'

export function Dialog({ open, onClose, title, description, children }) {
  const dialogRef = useRef(null)
  const titleId = useId()
  const descriptionId = useId()

  useEffect(() => {
    const dialog = dialogRef.current

    if (open && !dialog.open) {
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onClose={(event) => {
        if (open && !event.currentTarget.open) onClose?.()
      }}
    >
      <h2 className={styles.title} id={titleId}>{title}</h2>
      {description && <p id={descriptionId} className={styles.description}>{description}</p>}
      {children}
    </dialog>
  )
}
