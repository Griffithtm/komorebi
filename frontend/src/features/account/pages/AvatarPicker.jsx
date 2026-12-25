import { useRef } from 'react'
import { Button } from '../../../shared/ui/index.js'
import styles from './AccountFlow.module.css'

export function AvatarPicker({
  fullName,
  avatarUrl,
  pending,
  error,
  optional = false,
  onSelect,
  onRemove,
}) {
  const fileRef = useRef(null)
  const initials = (fullName ?? 'K').trim().slice(0, 1).toUpperCase()

  return (
    <div className={styles.field}>
      <div className={styles.avatarPicker}>
        {avatarUrl
          ? <img className={styles.avatar} src={avatarUrl} alt="Ảnh đại diện" />
          : <div className={styles.avatarFallback} aria-hidden="true">{initials}</div>}
        <div className={styles.profileMeta}>
          <input ref={fileRef} type="file" accept=".png,.jpg,.jpeg" hidden onChange={onSelect} />
          <div className={styles.controls}>
            <Button type="button" variant="secondary" disabled={pending} onClick={() => fileRef.current?.click()}>
              {avatarUrl ? 'Đổi ảnh đại diện' : 'Chọn ảnh đại diện'}
            </Button>
            {avatarUrl && (
              <Button type="button" variant="text" disabled={pending} onClick={onRemove}>Xóa ảnh</Button>
            )}
          </div>
          <span className={styles.meta}>JPG hoặc PNG, tối đa 2 MB{optional ? ' (không bắt buộc)' : ''}.</span>
        </div>
      </div>
      {error && <p role="alert" className={styles.error}>{error}</p>}
    </div>
  )
}
