import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useUiStore = defineStore('ui', () => {
  const isSidebarCollapsed = ref(false)
  
  // Template Settings
  const themeSettings = ref({
    borderRadius: 'xl', // md, lg, xl, 2xl, full
    sidebarTheme: 'dark', // dark, light, primary
    sidebarMode: 'full', // full, icon, top
    themeColor: 'cyan', // blue, emerald, cyan, indigo, rose
    isDarkMode: false,
    fontWeight: 'normal', // light, normal, medium, semibold, bold
    borderIntensity: 'medium' // low, medium, high
  })

  // Initialize from localStorage
  if (process.client) {
    const saved = localStorage.getItem('wms_ui_settings')
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        themeSettings.value = { 
          ...themeSettings.value, 
          ...parsed,
          // Ensure defaults for new properties if they don't exist in saved settings
          fontWeight: parsed.fontWeight || 'normal',
          borderIntensity: parsed.borderIntensity || 'medium'
        }
        isSidebarCollapsed.value = themeSettings.value.sidebarMode === 'icon'
      } catch (e) {
        console.error('Failed to parse UI settings', e)
      }
    }
    applyTheme()
  }

  function applyTheme() {
    if (!process.client) return
    const root = document.documentElement
    
    // Apply Dark Mode
    if (themeSettings.value.isDarkMode) {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }

    // Apply Border Radius
    root.setAttribute('data-radius', themeSettings.value.borderRadius)
    
    // Apply Theme Color
    root.setAttribute('data-theme', themeSettings.value.themeColor)

    // Apply Mode Attribute
    root.setAttribute('data-mode', themeSettings.value.sidebarMode)
    
    // Apply Font Weight
    root.setAttribute('data-font-weight', themeSettings.value.fontWeight)

    // Apply Border Intensity
    root.setAttribute('data-border-intensity', themeSettings.value.borderIntensity)

    // Save to localStorage
    localStorage.setItem('wms_ui_settings', JSON.stringify(themeSettings.value))
  }

  const toggleSidebar = () => {
    isSidebarCollapsed.value = !isSidebarCollapsed.value
    themeSettings.value.sidebarMode = isSidebarCollapsed.value ? 'icon' : 'full'
    applyTheme()
  }

  const setSidebarCollapsed = (value: boolean) => {
    isSidebarCollapsed.value = value
    themeSettings.value.sidebarMode = value ? 'icon' : 'full'
    applyTheme()
  }

  const updateThemeSettings = (settings: Partial<typeof themeSettings.value>) => {
    themeSettings.value = { ...themeSettings.value, ...settings }
    if (settings.sidebarMode) {
      isSidebarCollapsed.value = settings.sidebarMode === 'icon'
    }
    applyTheme()
  }

  return {
    isSidebarCollapsed,
    themeSettings,
    toggleSidebar,
    setSidebarCollapsed,
    updateThemeSettings
  }
})
