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
    return formatNumber(value, { showCurrency: true })
  }

  return {
    formatNumber,
    formatCurrency
  }
}
