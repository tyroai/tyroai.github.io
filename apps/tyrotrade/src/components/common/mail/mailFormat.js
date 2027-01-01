import { startOfDay } from "@/lib/calendarRange"
import { getDateTimeFormat } from "@/lib/intl-cache"

const OPTS_TIME = { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }
const OPTS_DATE_SHORT = { day: "numeric", month: "short" }
export const OPTS_DAY_LONG = { weekday: "long", day: "numeric", month: "long" }
export const OPTS_FULL_STAMP = {
  weekday: "long",
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
}

export { startOfDay }

export function groupByDay(messages) {
  const out = []
  for (const m of messages) {
    const key = m.received ? startOfDay(m.received).getTime() : 0
    const last = out[out.length - 1]
    if (last && last.key === key) last.items.push(m)
    else out.push({ key, day: m.received ? startOfDay(m.received) : null, items: [m] })
  }
  return out
}

export function stamp(date, locale) {
  if (!date) return ""
  const now = new Date()
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  return getDateTimeFormat(locale, sameDay ? OPTS_TIME : OPTS_DATE_SHORT).format(date)
}
