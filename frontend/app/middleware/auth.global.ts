import { useAuthStore } from '../stores/auth'

export default defineNuxtRouteMiddleware(async (to) => {
  const auth = useAuthStore()

  // ① Wait for auth initialization
  if (!auth.isInitialized) {
    await auth.init()
  }

  // ② Handle Login page access
  if (to.path === '/login') {
    if (auth.isAuthenticated) {
      return navigateTo('/dashboard')
    }
    return
  }

  // ③ Ensure user is authenticated
  if (!auth.isAuthenticated) {
    return navigateTo('/login')
  }

  // ④ Permission Check
  // Use page meta to check for required permissions
  const requiredPermission = to.meta.permission as string | undefined
  if (requiredPermission) {
    const { can } = usePermission()
    if (!can(requiredPermission)) {
      console.warn(`[Auth] Access denied to ${to.path}. Missing permission: ${requiredPermission}`)
      return navigateTo('/dashboard') // Or a 403 page
    }
  }
})
