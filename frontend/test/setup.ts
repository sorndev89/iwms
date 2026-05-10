import { vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

// Mock useRuntimeConfig
vi.mock('#app', async (importOriginal) => {
  const actual = await importOriginal<typeof import('#app')>()
  return {
    ...actual,
    useRuntimeConfig: () => ({
      public: {
        apiUrl: 'http://localhost:4000/api'
      }
    })
  }
})

// Setup Pinia
const pinia = createPinia()
setActivePinia(pinia)

// Mock composables if needed
vi.mock('~/composables/useDebounce', () => ({
  useDebounce: (val: any) => val
}))
