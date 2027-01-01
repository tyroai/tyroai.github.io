import { localeToDateNameIntl } from "@/lib/numberLocale"
import { dayIndex } from "./windows"

const cache = new Map()

function formatters(appLocale) {
  const tag = localeToDateNameIntl(appLocale)
  let f = cache.get(tag)
  if (!f) {
    f = {
      month: new Intl.DateTimeFormat(tag, { month: "short" }),
      day: new Intl.DateTimeFormat(tag, { month: "short", day: "numeric" }),
    }
    cache.set(tag, f)
  }
  return f
}

const sample = (month, day = 1) => new Date(2001, month, day)

export function monthLabels(appLocale) {
  const { month } = formatters(appLocale)
  return Array.from({ length: 12 }, (_, m) => month.format(sample(m)))
}

export function monthDay(appLocale, mmdd) {
  if (dayIndex(mmdd) === null) return "—"
  const [m, d] = mmdd.split("-").map(Number)
  return formatters(appLocale).day.format(sample(m - 1, d))
}

export function monthDaySpan(appLocale, from, to) {
  if (dayIndex(from) === null && dayIndex(to) === null) return "—"
  return `${monthDay(appLocale, from)} – ${monthDay(appLocale, to)}`
}
