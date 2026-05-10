import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<any>(null)
  const token = ref<string | null>(null)
  const refreshToken = ref<string | null>(null)
  const isAuthenticated = ref(false)
  const isInitialized = ref(false)

  const config = useRuntimeConfig()
  const apiUrl = '/api'

  async function login(email: string, password: string, remember: boolean = false): Promise<any> {
    try {
      const response: any = await $fetch(`${apiUrl}/auth/login`, {
        method: 'POST',
        body: { email, password, remember }
      })

      if (response && response.success) {
        user.value = response.data.user
        token.value = response.data.token
        refreshToken.value = response.data.refreshToken
        isAuthenticated.value = true

        if (import.meta.client) {
          localStorage.setItem('auth_token', response.data.token)
          localStorage.setItem('refresh_token', response.data.refreshToken)
          localStorage.setItem('auth_user', JSON.stringify(response.data.user))
        }
        return { success: true }
      }
      return response
    } catch (error: any) {
      return error.data || { success: false, message: 'ເຂົ້າສູ່ລະບົບລົ້ມເຫຼວ' }
    }
  }

  /**
   * redirect=false: ໃຊ້ໃນ init() ເພື່ອ ບໍ່ໃຫ້ navigateTo ຊ້ອນກັນ
   * middleware ຈະ redirect ເອງ ຫຼັງຈາກ init() ສຳເລັດ
   */
  function logout(redirect: boolean = true) {
    user.value = null
    token.value = null
    refreshToken.value = null
    isAuthenticated.value = false
    if (import.meta.client) {
      localStorage.removeItem('auth_token')
      localStorage.removeItem('refresh_token')
      localStorage.removeItem('auth_user')
    }
    if (redirect) {
      navigateTo('/login')
    }
  }

  async function init() {
    if (isInitialized.value) return

    if (import.meta.client) {
      const savedToken = localStorage.getItem('auth_token')

      if (savedToken) {
        // ① Hydrate synchronously ທັນທີ → middleware ຈະເຫັນ isAuthenticated = true
        token.value = savedToken
        refreshToken.value = localStorage.getItem('refresh_token')
        const savedUser = localStorage.getItem('auth_user')
        user.value = savedUser ? JSON.parse(savedUser) : null
        isAuthenticated.value = true

        // ② ກວດສອບ token ກັບ server
        try {
          const response: any = await $fetch(`${apiUrl}/auth/me`, {
            headers: { Authorization: `Bearer ${savedToken}` }
          })
          if (response && response.success) {
            user.value = response.data
          } else {
            // Token ໝົດ/ບໍ່ຖືກຕ້ອງ → ລ້າງ state, middleware ຈະ redirect
            logout(false)
          }
        } catch {
          console.warn('[Auth] Token verification failed, clearing session.')
          logout(false)
        }
      }
    }

    isInitialized.value = true
  }

  return {
    user,
    token,
    refreshToken,
    isAuthenticated,
    isInitialized,
    login,
    logout,
    init,
  }
})
