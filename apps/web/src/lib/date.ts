const DAYS = ['日', '月', '火', '水', '木', '金', '土'] as const

export function toDateString(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function formatDateJp(dateStr: string): string {
  const date = new Date(dateStr + 'T00:00:00+09:00')
  const month = date.getMonth() + 1
  const day = date.getDate()
  const dayOfWeek = DAYS[date.getDay()]
  return `${month}/${day} (${dayOfWeek})`
}

export function getToday(): Date {
  return new Date()
}

export function addDays(date: Date, days: number): Date {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}
