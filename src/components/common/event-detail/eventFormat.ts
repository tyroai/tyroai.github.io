type Translate = (key: string, vars?: Record<string, string | number>) => string

interface TimedEvent {
  start: Date
  end: Date
  isAllDay?: boolean
}

export const OPTS_TIME: Intl.DateTimeFormatOptions = {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
}
export const OPTS_DAY_FULL: Intl.DateTimeFormatOptions = {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
}

export const ATTENTION = "var(--chart-4)"

const DAY_MS = 86_400_000
const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()

export const dayDiff = (from: Date, to: Date) =>
  Math.round((dayStart(to) - dayStart(from)) / DAY_MS)

export function duration(event: TimedEvent, t: Translate) {
  if (event.isAllDay) return t("calendar.allDay")
  return minutesText(Math.round((Number(event.end) - Number(event.start)) / 60000), t)
}

export function minutesText(minutes: number, t: Translate) {
  if (minutes < 60) return t("calendar.durationMinutes", { minutes })
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (!rest) return t("calendar.durationHours", { hours })
  return t("calendar.durationHoursMinutes", { hours, minutes: rest })
}

export function allDaySpan(event: TimedEvent) {
  return Math.max(1, dayDiff(event.start, event.end))
}

export function responseTone(response: string | null | undefined, cancelled?: boolean) {
  if (cancelled || response === "declined") return "neutral"
  if (response === "organizer" || response === "accepted") return "brand"
  return "warning"
}

const RESPONSE_TEXT: Record<string, string> = {
  accepted: "calendar.respAccepted",
  tentativelyAccepted: "calendar.respTentative",
  declined: "calendar.respDeclined",
}

export const responseKey = (response: string | null | undefined) =>
  RESPONSE_TEXT[response ?? ""] ?? "calendar.respNone"

const TEAMS_PLACE = /^microsoft teams\b/i

export function meetingPlace(location: string | null | undefined, online?: boolean) {
  const text = String(location ?? "").trim()
  if (!online) return text
  return text
    .split(/\s*;\s*/)
    .filter((part) => part && !TEAMS_PLACE.test(part))
    .join("; ")
}

const JOIN_BLOCK = /^\s*_{10,}\s*$/m

export function agendaText(body: unknown) {
  const text = String(body ?? "")
  const cut = text.search(JOIN_BLOCK)
  return (cut >= 0 ? text.slice(0, cut) : text).trim()
}
