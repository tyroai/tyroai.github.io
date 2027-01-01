import { getDateTimeFormat } from "@/lib/intl-cache"
import { OPTS_DAY_FULL, dayDiff, minutesText } from "./eventFormat"

const OPTS_DAY = { weekday: "long", day: "numeric", month: "long" }
const OPTS_RANGE = { day: "numeric", month: "long" }
const OPTS_RANGE_FULL = { day: "numeric", month: "long", year: "numeric" }

export function stateText(state, event, now, days, t) {
  if (state.phase === "ended") return t("calendar.detail.ended")
  if (event.isAllDay) {
    if (days < 2 || state.phase !== "live") return null
    const left = t("calendar.durationDays", { days: dayDiff(now, event.end) })
    return `${t("calendar.detail.live")} · ${t("calendar.detail.left", { time: left })}`
  }
  if (state.phase === "live") {
    const left = t("calendar.detail.left", { time: minutesText(state.minutesLeft, t) })
    return `${t("calendar.detail.live")} · ${left}`
  }
  if (dayDiff(now, event.start) !== 0) return null
  return t("calendar.detail.startsIn", { time: minutesText(state.minutesToStart, t) })
}

export function dayTitle(event, days, now, locale) {
  const thisYear = event.start.getFullYear() === now.getFullYear()
  if (days < 2) {
    return getDateTimeFormat(locale, thisYear ? OPTS_DAY : OPTS_DAY_FULL).format(event.start)
  }
  const last = new Date(event.end.getTime() - 1)
  const sameYear = thisYear && last.getFullYear() === now.getFullYear()
  return getDateTimeFormat(locale, sameYear ? OPTS_RANGE : OPTS_RANGE_FULL).formatRange(
    event.start,
    last,
  )
}
