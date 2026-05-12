import { useAuthStore } from '~/stores/auth'

export const usePermission = () => {
  const auth = useAuthStore()

  /**
   * Check if user has a specific permission
   * Supports '*' for super admin and 'module.*' for wildcards
   */
  const can = (permission: string): boolean => {
    if (!auth.user || !auth.user.role) {
      return false
    }

    const rawPermissions = auth.user.role.permissions
    let permissions: string[] = []

    try {
      let p = rawPermissions
      // Double check and parse if it's still a string (handles potential double-stringification)
      while (typeof p === 'string' && (p.startsWith('[') || p.startsWith('"'))) {
        try {
          const parsed = JSON.parse(p)
          if (parsed === p) break // Prevent infinite loop if parsing returns same string
          p = parsed
        } catch {
          break
        }
      }
      permissions = Array.isArray(p) ? p : []
    } catch (e) {
      console.error('[Permission] Failed to parse permissions:', e)
      permissions = []
    }

    // Ensure permissions is an array
    if (!Array.isArray(permissions)) {
      permissions = []
    }

    const hasPermission = permissions.some(p => {
      // Super admin check
      if (p === '*') return true

      // Wildcard check (e.g., 'materials.*' matches 'materials.view')
      if (p.endsWith('.*')) {
        const prefix = p.split('.*')[0]
        return prefix ? permission.startsWith(prefix) : false
      }

      // Exact match
      return p === permission
    })

    if (!hasPermission) {
      console.warn(`[Permission Debug] User '${auth.user.username}' (Role: ${auth.user.role.name}) denied access to '${permission}'. Available permissions:`, permissions)
    }

    return hasPermission
  }

  /**
   * Check if user has ANY of the given permissions
   */
  const hasAny = (permissions: string[]): boolean => {
    return permissions.some(p => can(p))
  }

  /**
   * Check if user has ALL of the given permissions
   */
  const hasAll = (permissions: string[]): boolean => {
    return permissions.every(p => can(p))
  }

  return {
    can,
    hasAny,
    hasAll
  }
}
