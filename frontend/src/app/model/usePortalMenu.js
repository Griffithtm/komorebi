import { useState } from 'react'
import { isRoleWorkspace, portalHref } from '../portalRoutes.js'

export function usePortalMenu() {
  const [open, setOpen] = useState(false)
  return {
    open,
    toggle: () => setOpen((value) => !value),
    switchRole(event) {
      const value = event.target.value
      if (isRoleWorkspace(value)) window.location.assign(portalHref(value))
    },
  }
}
