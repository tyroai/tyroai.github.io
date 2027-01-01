import { OPTS_TIME } from "@/components/common/event-detail/eventFormat"
import { dayKey } from "@/features/calendar/lib/range"
import { getDateTimeFormat } from "@/lib/intl-cache"


const WEEKDAY = { weekday: "long" }
const WEEKDAY_SHORT = { weekday: "short" }
const DAY_MONTH = { day: "numeric", month: "short" }
const DAY_MONTH_LONG = { day: "numeric", month: "long" }
const DAY_FULL = { weekday: "long", day: "numeric", month: "long" }
const MONTH_YEAR = { month: "long", year: "numeric" }
const DATE_FULL = { day: "numeric", month: "long", year: "numeric" }
const DATE_SHORT = { day: "numeric", month: "short", year: "numeric" }

export const weekday = (d, locale) => getDateTimeFormat(locale, WEEKDAY).format(d)
export const weekdayShort = (d, locale) => getDateTimeFormat(locale, WEEKDAY_SHORT).format(d)
export const dayFull = (d, locale) => getDateTimeFormat(locale, DAY_FULL).format(d)
export const dayMonth = (d, locale) => getDateTimeFormat(locale, DAY_MONTH_LONG).format(d)
export const dateFull = (d, locale) => getDateTimeFormat(locale, DATE_FULL).format(d)
export const dateShort = (d, locale) => getDateTimeFormat(locale, DATE_SHORT).format(d)
export const monthYear = (d, locale) => getDateTimeFormat(locale, MONTH_YEAR).format(d)
export const clock = (d, locale) => getDateTimeFormat(locale, OPTS_TIME).format(d)

export function rangeText(a, b, locale) {
  const fmt = getDateTimeFormat(locale, DAY_MONTH)
  return typeof fmt.formatRange === "function" && a.getTime() !== b.getTime()
    ? fmt.formatRange(a, b)
    : fmt.format(a)
}

export const unbreakable = (s) => s.replace(/\u2009/g, "\u202F").replace(/ /g, "\u00A0")

export const dayLabel = (d, locale) =>
  unbreakable(`${weekdayShort(d, locale)} ${getDateTimeFormat(locale, DAY_MONTH).format(d)}`)

export const spanLabel = (a, b, locale) =>
  dayKey(a) === dayKey(b) ? dayLabel(a, locale) : unbreakable(rangeText(a, b, locale))

export const timeRange = (item, locale) =>
  item.allDay ? "" : `${clock(item.start, locale)} – ${clock(item.end, locale)}`

export function whenText(item, locale, t) {
  if (!item.allDay) {
    return `${weekday(item.start, locale)} ${clock(item.start, locale)}–${clock(item.end, locale)}`
  }
  const last = new Date(item.end.getTime() - 1)
  const span =
    item.firstKey === item.lastKey
      ? weekday(item.start, locale)
      : rangeText(item.start, last, locale)
  return `${span}, ${t("calendar.allDay")}`
}

export const srKind = (item, t) => `${t(`calendar.page.kind.${item.kind}`)}: `
