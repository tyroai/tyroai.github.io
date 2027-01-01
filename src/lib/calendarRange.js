import { startOfDay } from "@/lib/leaveDays"


export const AGENDA_DAYS = 14

export { startOfDay }

export function calendarRange({ visibleMonth, selectedDay, today }) {
  const base = startOfDay(today ?? new Date())
  const month = visibleMonth ?? new Date(base.getFullYear(), base.getMonth(), 1)
  const gridStart = new Date(month.getFullYear(), month.getMonth(), 1)
  gridStart.setDate(gridStart.getDate() - 7)
  const gridEnd = new Date(month.getFullYear(), month.getMonth() + 1, 1)
  gridEnd.setDate(gridEnd.getDate() + Math.max(14, AGENDA_DAYS))
  const agendaStart = startOfDay(selectedDay ?? base)
  const agendaEnd = new Date(agendaStart)
  agendaEnd.setDate(agendaEnd.getDate() + AGENDA_DAYS)
  const back = new Date(base)
  back.setDate(back.getDate() - 14)
  const start = new Date(
    Math.min(gridStart.getTime(), base.getTime(), agendaStart.getTime(), back.getTime()),
  )
  const end = new Date(Math.max(gridEnd.getTime(), agendaEnd.getTime()))
  return { rangeStart: startOfDay(start), rangeEnd: end }
}

export function defaultCalendarRange(now = new Date()) {
  const today = startOfDay(now)
  return calendarRange({
    visibleMonth: new Date(today.getFullYear(), today.getMonth(), 1),
    selectedDay: null,
    today,
  })
}
