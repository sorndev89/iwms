import { useAuthStore } from '../stores/auth'

export default defineNuxtPlugin(async (nuxtApp) => {
  const auth = useAuthStore()
  
  // Run init only on client side
  if (import.meta.client) {
    await auth.init()
  }
})
