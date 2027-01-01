import { defaultCalendarRange } from "@/lib/calendarRange"
import { addDays, startOfDay } from "@/lib/leaveDays"


export const VIEWS = ["day", "week", "month"]
export const GRID_DAYS = 42

export function weekStartOf(date, firstDay = 1) {
  const d = startOfDay(date)
  return addDays(d, -((d.getDay() - firstDay + 7) % 7))
}

export function isoWeek(date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7))
  const yearStart = Date.UTC(d.getUTCFullYear(), 0, 1)
  return Math.ceil(((d - yearStart) / 86_400_000 + 1) / 7)
}

export const weekNumber = (weekStart) => isoWeek(addDays(weekStart, 3))

export function monthGrid(anchor, firstDay = 1) {
  const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1)
  const start = weekStartOf(first, firstDay)
  return Array.from({ length: GRID_DAYS }, (_, i) => addDays(start, i))
}

export function visibleDays(view, anchor, firstDay = 1, cols = 7) {
  const day = startOfDay(anchor)
  if (view === "day") return [day]
  if (view === "month") return monthGrid(day, firstDay)
  if (cols < 7) return Array.from({ length: cols }, (_, i) => addDays(day, i))
  const start = weekStartOf(day, firstDay)
  return Array.from({ length: 7 }, (_, i) => addDays(start, i))
}

export function rangeOf(view, anchor, firstDay = 1, cols = 7) {
  const days = visibleDays(view, anchor, firstDay, cols)
  return { start: days[0], end: addDays(days.at(-1), 1), days }
}

export function periodOf(view, days) {
  if (view === "month") {
    const mid = days[15]
    const first = new Date(mid.getFullYear(), mid.getMonth(), 1)
    return { kind: "month", first, last: new Date(mid.getFullYear(), mid.getMonth() + 1, 0) }
  }
  const kind = days.length === 1 ? "day" : days.length === 7 ? "week" : "days"
  return { kind, first: days[0], last: days.at(-1) }
}

export function addMonths(date, n) {
  const target = new Date(date.getFullYear(), date.getMonth() + n, 1)
  const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate()
  return new Date(target.getFullYear(), target.getMonth(), Math.min(date.getDate(), last))
}

export function shiftAnchor(view, anchor, dir, cols = 7) {
  const day = startOfDay(anchor)
  if (view === "month") return addMonths(day, dir)
  if (view === "day") return addDays(day, dir)
  return addDays(day, dir * (cols < 7 ? cols : 7))
}

export function fetchWindow(anchor, today, firstDay = 1) {
  const now = startOfDay(today)
  if (anchor.getFullYear() === now.getFullYear() && anchor.getMonth() === now.getMonth()) {
    const { rangeStart, rangeEnd } = defaultCalendarRange(now)
    return { start: rangeStart, end: rangeEnd }
  }
  const grid = monthGrid(anchor, firstDay)
  return { start: grid[0], end: addDays(grid.at(-1), 1) }
}

export { ymd as dayKey } from "@/lib/leaveDays"

export { parseYmd as keyToDay } from "@/lib/leaveDays"

export const minuteOf = (date) => date.getHours() * 60 + date.getMinutes()
