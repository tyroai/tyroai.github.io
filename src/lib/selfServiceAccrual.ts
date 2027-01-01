
const DAY = 86400000

export interface Accrual {
  date: Date
  from: Date
  daysLeft: number
  years: number
  days: number
  estimated: true
}

export interface AccrualProgress {
  from: Date
  to: Date
  total: number
  elapsed: number
  share: number
}

export function legalMinimum(years: number): number {
  if (years >= 15) return 26
  if (years >= 6) return 20
  if (years >= 1) return 14
  return 0
}

function anniversaryIn(hire: Date, year: number): Date {
  const last = new Date(year, hire.getMonth() + 1, 0).getDate()
  return new Date(year, hire.getMonth(), Math.min(hire.getDate(), last))
}

export function nextAccrual(
  hireDate: Date | null | undefined,
  now: Date = new Date(),
): Accrual | null {
  if (!(hireDate instanceof Date) || Number.isNaN(hireDate.getTime())) return null
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  let year = Math.max(today.getFullYear(), hireDate.getFullYear() + 1)
  let date = anniversaryIn(hireDate, year)
  if (date < today) date = anniversaryIn(hireDate, ++year)
  const years = year - hireDate.getFullYear()
  return {
    date,
    from: anniversaryIn(hireDate, year - 1),
    daysLeft: Math.round((date.getTime() - today.getTime()) / DAY),
    years,
    days: legalMinimum(years),
    estimated: true,
  }
}

export function accrualProgress(
  accrual: Partial<Pick<Accrual, "from" | "date" | "daysLeft">> | null | undefined,
): AccrualProgress | null {
  if (!(accrual?.from instanceof Date) || !(accrual?.date instanceof Date)) return null
  const total = Math.max(Math.round((accrual.date.getTime() - accrual.from.getTime()) / DAY), 1)
  const elapsed = Math.min(Math.max(total - (accrual.daysLeft ?? 0), 0), total)
  return { from: accrual.from, to: accrual.date, total, elapsed, share: elapsed / total }
}
