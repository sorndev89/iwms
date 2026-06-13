export const formatDate = (date: string | Date | null, format: 'DD/MM/YYYY' | 'HH:mm' | 'YYYY-MM-DD' = 'DD/MM/YYYY') => {
  if (!date) return '-'
  const d = new Date(date)
  if (isNaN(d.getTime())) return '-'

  const pad = (num: number) => num.toString().padStart(2, '0')
  
  const day = pad(d.getDate())
  const month = pad(d.getMonth() + 1)
  const year = d.getFullYear()
  const hours = pad(d.getHours())
  const minutes = pad(d.getMinutes())

  if (format === 'HH:mm') return `${hours}:${minutes}`
  if (format === 'YYYY-MM-DD') return `${year}-${month}-${day}`
  return `${day}/${month}/${year}`
}

export const formatCurrency = (amount: number | string | null) => {
  if (amount === null || amount === undefined) return '0'
  return `${Number(amount).toLocaleString(undefined, { maximumFractionDigits: 0 })} LAK`
}
