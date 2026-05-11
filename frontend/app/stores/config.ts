import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useApiStore } from './api'

export const useConfigStore = defineStore('config', () => {
  const api = useApiStore()
  
  const settings = ref({
    numberThousandSeparator: ',',
    numberDecimalSeparator: '.',
    currencyCode: 'LAK',
    currencyPosition: 'prefix', // prefix, suffix
    decimalPlaces: 2,
    dateFormat: 'DD/MM/YYYY',
    timeFormat: 'HH:mm'
  })

  const isLoaded = ref(false)

  async function fetchSettings() {
    try {
      const res = await api.get('/settings/system')
      const data = res.data || res
      
      if (data) {
        settings.value = {
          numberThousandSeparator: data.number_thousand_separator || ',',
          numberDecimalSeparator: data.number_decimal_separator || '.',
          currencyCode: data.currency_code || 'LAK',
          currencyPosition: data.currency_position || 'prefix',
          decimalPlaces: parseInt(data.decimal_places || '2'),
          dateFormat: data.date_format || 'DD/MM/YYYY',
          timeFormat: data.time_format || 'HH:mm'
        }
      }
      isLoaded.value = true
    } catch (err) {
      console.error('Failed to fetch system settings', err)
    }
  }

  async function updateSettings(newSettings: any) {
    try {
      // Map camelCase to snake_case for backend
      const payload = {
        number_thousand_separator: newSettings.numberThousandSeparator,
        number_decimal_separator: newSettings.numberDecimalSeparator,
        currency_code: newSettings.currencyCode,
        currency_position: newSettings.currencyPosition,
        decimal_places: newSettings.decimalPlaces,
        date_format: newSettings.dateFormat,
        time_format: newSettings.timeFormat
      }
      await api.post('/settings/system', payload)
      settings.value = { ...settings.value, ...newSettings }
    } catch (err) {
      console.error('Failed to update system settings', err)
      throw err
    }
  }

  return {
    settings,
    isLoaded,
    fetchSettings,
    updateSettings
  }
})
