import { TR_HOLIDAYS } from "@/lib/holidays"
import type { Holiday, HolidayKey } from "@/lib/holidays"


const DAY = 86_400_000
const MAX_SPAN = 400
const pad = (n: number) => String(n).padStart(2, "0")

export type DayKey = string

export type DayKind = "work" | "weekend" | "holiday" | "eve"

export type DayWeight = 0 | 0.5 | 1

export interface HolidayDay {
  holiday: HolidayKey
  eve: boolean
}

export interface HolidayIndex {
  days: Map<DayKey, HolidayDay>
  from: number
  to: number
}

export interface DayInfo {
  kind: DayKind
  weekend: boolean
  holiday: HolidayKey | null
  eve: boolean
  weight: DayWeight
}

export interface DayEntry extends DayInfo {
  date: Date
}

export interface BreakdownLine {
  from: Date
  to: Date
  kind: DayKind
  holiday: HolidayKey | null
  weight: number
  count: number
}

export interface UpcomingHoliday extends Holiday {
  from: Date
  to: Date
  inDays: number
}

export type EdgeHint =
  | { edge: "none" }
  | {
      edge: "start" | "end"
      reason: "holiday" | "weekend"
      holiday: HolidayKey | null
      day: Date
    }

export const ymd = (d: Date): DayKey =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export function parseYmd(key: DayKey): Date {
  const [y, m, d] = String(key).split("-").map(Number)
  return new Date(y, m - 1, d)
}
export const startOfDay = (d: Date | number | string): Date => {
  const x = new Date(d)
  return new Date(x.getFullYear(), x.getMonth(), x.getDate())
}
export const addDays = (d: Date, n: number): Date =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
export const sameDay = (a: Date | null | undefined, b: Date | null | undefined): boolean =>
  !!a && !!b && ymd(a) === ymd(b)
export const isWeekend = (d: Date): boolean => d.getDay() === 0 || d.getDay() === 6

export function dayDiff(a: Date, b: Date): number {
  const ua = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())
  const ub = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate())
  return Math.round((ub - ua) / DAY)
}

export function holidayIndex(list: readonly Holiday[] = TR_HOLIDAYS): HolidayIndex {
  const days = new Map<DayKey, HolidayDay>()
  for (const h of list) {
    const first = parseYmd(h.start)
    for (let i = 0; i < h.days; i++)
      days.set(ymd(addDays(first, i)), { holiday: h.key, eve: false })
    if (h.eve && !days.has(h.eve)) days.set(h.eve, { holiday: h.key, eve: true })
  }
  const years = list.map((h) => Number(h.start.slice(0, 4)))
  return { days, from: Math.min(...years), to: Math.max(...years) }
}

export const HOLIDAY_INDEX = holidayIndex()

export function dayInfo(date: Date, index: HolidayIndex = HOLIDAY_INDEX): DayInfo {
  const hit = index.days.get(ymd(date))
  const weekend = isWeekend(date)
  const holiday = hit?.holiday ?? null
  const eve = Boolean(hit?.eve)
  const weight: DayWeight = weekend || (holiday && !eve) ? 0 : eve ? 0.5 : 1
  const kind: DayKind = holiday && !eve ? "holiday" : weekend ? "weekend" : eve ? "eve" : "work"
  return { kind, weekend, holiday, eve, weight }
}

export function isCovered(start: Date, end: Date, index: HolidayIndex = HOLIDAY_INDEX): boolean {
  return start.getFullYear() >= index.from && end.getFullYear() <= index.to
}

export function leaveWorkdays(
  start: Date | null | undefined,
  end: Date | null | undefined,
  index: HolidayIndex = HOLIDAY_INDEX,
): number | null {
  if (!start || !end || end < start) return null
  let days = 0
  for (let i = 0, n = dayDiff(start, end); i <= n; i++)
    days += dayInfo(addDays(start, i), index).weight
  return days
}

export const withHalf = (days: number | null, half: unknown): number | null =>
  days != null && (half === "am" || half === "pm") ? Math.min(days, 0.5) : days

export function upcomingHolidays(
  today: Date | number,
  list: readonly Holiday[] = TR_HOLIDAYS,
): UpcomingHoliday[] {
  const base = startOfDay(today)
  return list
    .map((h) => {
      const from = parseYmd(h.start)
      const to = addDays(from, h.days - 1)
      return { ...h, from, to, inDays: dayDiff(base, from) }
    })
    .filter((h) => h.to >= base)
}

export function dayBreakdown(
  start: Date | null | undefined,
  end: Date | null | undefined,
  index: HolidayIndex = HOLIDAY_INDEX,
): DayEntry[] {
  if (!start || !end || end < start) return []
  const out: DayEntry[] = []
  const span = Math.min(dayDiff(start, end), MAX_SPAN)
  for (let i = 0; i <= span; i++) {
    const date = addDays(start, i)
    out.push({ date, ...dayInfo(date, index) })
  }
  return out
}

export function breakdownLines(
  days: readonly Pick<DayEntry, "date" | "kind" | "holiday" | "weight">[],
  max = 14,
): BreakdownLine[] {
  const lines: BreakdownLine[] = []
  for (const d of days) {
    const last = lines[lines.length - 1]
    const joins = days.length > max && last && last.kind === d.kind && last.holiday === d.holiday
    if (joins) {
      last.to = d.date
      last.weight += d.weight
      last.count += 1
    } else
      lines.push({
        from: d.date,
        to: d.date,
        kind: d.kind,
        holiday: d.holiday,
        weight: d.weight,
        count: 1,
      })
  }
  return lines
}

const reasonOf = (d: DayInfo): "holiday" | "weekend" =>
  d.kind === "holiday" ? "holiday" : "weekend"

export function nonWorkingEdgeHint(
  start: Date | null | undefined,
  end: Date | null | undefined,
  index: HolidayIndex = HOLIDAY_INDEX,
): EdgeHint | null {
  const days = dayBreakdown(start, end, index)
  if (!days.length) return null
  const work = days.filter((d) => d.weight > 0)
  if (!work.length) return { edge: "none" }
  const first = days[0]
  const last = days[days.length - 1]
  if (first.weight === 0)
    return { edge: "start", reason: reasonOf(first), holiday: first.holiday, day: work[0].date }
  if (last.weight === 0)
    return { edge: "end", reason: reasonOf(last), holiday: last.holiday, day: work.at(-1)!.date }
  return null
}
