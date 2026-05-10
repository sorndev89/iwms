import { useAuthStore } from '~/stores/auth'

export const usePermission = () => {
  const auth = useAuthStore()

  /**
   * Check if user has a specific permission
   * Supports '*' for super admin and 'module.*' for wildcards
   */
  const can = (permission: string): boolean => {
    if (!auth.user || !auth.user.role || !auth.user.role.permissions) {
      return false
    }

    const permissions: string[] = typeof auth.user.role.permissions === 'string' 
      ? JSON.parse(auth.user.role.permissions) 
      : (auth.user.role.permissions || [])

    return permissions.some(p => {
      // Super admin check
      if (p === '*') return true

      // Wildcard check (e.g., 'materials.*' matches 'materials.view')
      if (p.endsWith('.*')) {
        const prefix = p.split('.*')[0]
        return permission.startsWith(prefix)
      }

      // Exact match
      return p === permission
    })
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
