import { listText } from "@/features/selfservice/lib/expenseLine"
import { getDateTimeFormat } from "@/lib/intl-cache"
import { countText } from "../../kinds"


const LONG = { weekday: "long", day: "numeric", month: "long" }
const SHORT = { weekday: "short", day: "numeric", month: "short" }
const TIME = { hour: "2-digit", minute: "2-digit" }

export const longDay = (day, locale) => getDateTimeFormat(locale, LONG).format(day)

export const shortDay = (day, locale) => getDateTimeFormat(locale, SHORT).format(day)

export const clock = (date, locale) => getDateTimeFormat(locale, TIME).format(date)

export function reasonText(t, kind, holiday) {
  if (kind === "holiday" && holiday) return t(`special.day.${holiday}`)
  return t(`selfService.leave.reason.${kind}`)
}

export function dayLine(t, locale, line) {
  const fmt = getDateTimeFormat(locale, SHORT)
  const when =
    line.count > 1 && typeof fmt.formatRange === "function"
      ? fmt.formatRange(line.from, line.to)
      : fmt.format(line.from)
  return `${when} · ${reasonText(t, line.kind, line.holiday)}`
}

export function teamDayText(t, locale, people) {
  const pending = t("selfService.leave.pendingStatus")
  const names = people.map((p) => (p.pending ? `${p.name} (${pending})` : p.name))
  return countText(t, locale, "selfService.leave.teamDay", people.length, {
    names: listText(locale, names),
  })
}
