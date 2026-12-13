import styles from './Button.module.css'

const variants = {
  primary: styles.primary,
  secondary: styles.secondary,
  text: styles.text,
  danger: styles.danger,
}

export function Button({ variant = 'primary', type = 'button', className, children, ...props }) {
  const classes = [styles.button, variants[variant] ?? variants.primary, className].filter(Boolean).join(' ')

  return (
    <button {...props} type={type} className={classes}>
      {children}
    </button>
  )
}
