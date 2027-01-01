export interface LeaveSpan {
  start: Date | null
  end: Date | null
  days: number | null
  hours: number | null
}

const HALF_MIN = 3.5
const HALF_MAX = 5
const HALF_AS_PERCENT = 50

const sameDay = (a: Date, b: Date): boolean =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate()

const halfHours = (hours: number | null): number | null =>
  hours != null && hours >= HALF_MIN && hours <= HALF_MAX ? hours : null

export function halfDayFix<T extends LeaveSpan>(leave: T): T & { half?: true } {
  const { start, end, days, hours } = leave
  if (!start || (end && !sameDay(start, end))) return leave
  const asPercent = days === HALF_AS_PERCENT && (hours ?? 0) <= HALF_MAX
  const asHalf = days === 0.5
  const asHours = (days ?? 0) === 0 && halfHours(hours) != null
  if (!asPercent && !asHalf && !asHours) return leave
  return { ...leave, days: 0.5, hours: halfHours(hours), half: true }
}
