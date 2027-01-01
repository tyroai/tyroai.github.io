import { addDays, startOfDay } from "@/lib/leaveDays"
import { localDayKey } from "@/lib/todo"
import { holidayOf, ownEvents, type PlanEvent, type PlanTask } from "./planDay"

export const isWeekend = (d: Date): boolean => d.getDay() === 0 || d.getDay() === 6

export function weekSpan(anchor: Date): Date[] {
  const d = startOfDay(anchor)
  const monday = addDays(d, d.getDay() === 0 ? -6 : 1 - d.getDay())
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i))
}

export function monthSpan(anchor: Date): Date[] {
  const out: Date[] = []
  const d = new Date(anchor.getFullYear(), anchor.getMonth(), 1)
  while (d.getMonth() === anchor.getMonth()) {
    out.push(new Date(d))
    d.setDate(d.getDate() + 1)
  }
  return out
}

type Marked = { kind: string; firstKey: string; lastKey: string }

export function weekendHasContent(
  day: Date,
  events: readonly PlanEvent[],
  tasks: readonly PlanTask[],
  people: readonly Marked[] = [],
): boolean {
  const key = localDayKey(day)
  if (holidayOf(day)) return true
  if (tasks.some((x) => !x.done && x.dueKey === key)) return true
  if (people.some((p) => p.kind === "celebration" && p.firstKey <= key && p.lastKey >= key))
    return true
  const from = startOfDay(day).getTime()
  const to = addDays(startOfDay(day), 1).getTime()
  return ownEvents(events).some((e) => {
    if (e.start.getTime() >= to || e.end.getTime() - (e.isAllDay ? 1 : 0) < from) return false
    return !e.isAllDay || e.end.getTime() - e.start.getTime() <= 86_400_000
  })
}

export function shownDays(
  span: readonly Date[],
  month: boolean,
  busy: (d: Date) => boolean,
): Date[] {
  const weekend = span.filter(isWeekend)
  if (month) return weekend.some(busy) ? [...span] : span.filter((d) => !isWeekend(d))
  return span.filter((d) => !isWeekend(d) || busy(d))
}
