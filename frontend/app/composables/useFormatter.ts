import { useConfigStore } from '~/stores/config'

export const useFormatter = () => {
  const configStore = useConfigStore()

  /**
   * Format a number based on system settings
   */
  const formatNumber = (value: number | string | null | undefined, options?: { 
    decimals?: number,
    showCurrency?: boolean 
  }) => {
    if (value === null || value === undefined || value === '') return '0'
    
    const num = typeof value === 'string' ? parseFloat(value) : value
    if (isNaN(num)) return '0'

    const { 
      numberThousandSeparator, 
      numberDecimalSeparator, 
      currencyCode, 
      currencyPosition, 
      decimalPlaces 
    } = configStore.settings

    const decimals = options?.decimals !== undefined ? options.decimals : decimalPlaces
    
    // Format number
    let formatted = num.toFixed(decimals)
    
    // Split into parts
    const parts = formatted.split('.')
    if (parts[0]) {
      parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, numberThousandSeparator)
    }
    
    formatted = parts.join(numberDecimalSeparator)

    if (options?.showCurrency) {
      if (currencyPosition === 'prefix') {
        return `${currencyCode} ${formatted}`
      } else {
        return `${formatted} ${currencyCode}`
      }
    }

    return formatted
  }

  /**
   * Format currency (shorthand)
   */
  const formatCurrency = (value: number | string | null | undefined) => {
    return `${formatNumber(value, { decimals: 0 })} LAK`
  }

  /**
   * Format date (DD/MM/YYYY or MM/DD/YYYY)
   */
  const formatDate = (date: string | Date | null | undefined) => {
    if (!date) return '---'
    const d = typeof date === 'string' ? new Date(date) : date
    if (isNaN(d.getTime())) return '---'
    
    const { dateFormat } = configStore.settings
    const day = String(d.getDate()).padStart(2, '0')
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const year = d.getFullYear()
    
    if (dateFormat === 'MM/DD/YYYY') {
      return `${month}/${day}/${year}`
    }
    // Default to DD/MM/YYYY
    return `${day}/${month}/${year}`
  }

  /**
   * Format date time (DD/MM/YYYY HH:mm or MM/DD/YYYY HH:mm)
   */
  const formatDateTime = (date: string | Date | null | undefined) => {
    if (!date) return '---'
    const d = typeof date === 'string' ? new Date(date) : date
    if (isNaN(d.getTime())) return '---'
    
    const { dateFormat, timeFormat } = configStore.settings
    const day = String(d.getDate()).padStart(2, '0')
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const year = d.getFullYear()
    
    let timeStr = ''
    if (timeFormat === 'hh:mm A') {
      let hours = d.getHours()
      const ampm = hours >= 12 ? 'PM' : 'AM'
      hours = hours % 12
      hours = hours ? hours : 12 // the hour '0' should be '12'
      const minutes = String(d.getMinutes()).padStart(2, '0')
      timeStr = `${String(hours).padStart(2, '0')}:${minutes} ${ampm}`
    } else {
      // Default to 24h
      const hours = String(d.getHours()).padStart(2, '0')
      const minutes = String(d.getMinutes()).padStart(2, '0')
      timeStr = `${hours}:${minutes}`
    }
    
    const dateStr = dateFormat === 'MM/DD/YYYY' 
      ? `${month}/${day}/${year}` 
      : `${day}/${month}/${year}`
      
    return `${dateStr} ${timeStr}`
  }

  return {
    formatNumber,
    formatCurrency,
    formatDate,
    formatDateTime
  }
}
