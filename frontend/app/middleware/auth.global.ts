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
  const requiredPermission = to.meta.permission as string | undefined
  const { can } = usePermission()
  
  if (requiredPermission) {
    const hasAccess = can(requiredPermission)
    console.log(`[Middleware Debug] Path: ${to.path}, Required: ${requiredPermission}, User: ${auth.user?.username}, Role: ${auth.user?.role?.name}, Can access: ${hasAccess}`)
    
    if (!hasAccess) {
      console.warn(`[Auth] Access denied to ${to.path}. Missing permission: ${requiredPermission}`)
      return navigateTo('/dashboard')
    }
  }
})
