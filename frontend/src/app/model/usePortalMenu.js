import { useState } from 'react'

export function usePortalMenu() {
  const [open, setOpen] = useState(false)
  const [sidebarHidden, setSidebarHidden] = useState(false)
  return {
    open,
    sidebarHidden,
    toggle: () => setOpen((value) => !value),
    toggleSidebar: () => setSidebarHidden((value) => !value),
    closeOnEscape(event) {
      if (!open || event.key !== 'Escape') return
      setOpen(false)
      document.getElementById('portal-menu-button')?.focus()
    },
  }
}
