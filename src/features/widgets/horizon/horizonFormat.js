import { bcp47, getDateTimeFormat, getNumberFormat } from "@/lib/intl-cache"
import { keyToDate } from "@/lib/todoInsights"

const OPTS_DAY = { calendar: "gregory", day: "2-digit" }
const OPTS_MONTH = { calendar: "gregory", month: "short" }
const OPTS_YEAR = { calendar: "gregory", year: "numeric" }
const OPTS_LONG = {
  calendar: "gregory",
  day: "numeric",
  month: "long",
  year: "numeric",
  weekday: "long",
}

export function dateParts(dueKey, locale) {
  const d = keyToDate(dueKey)
  return {
    day: getDateTimeFormat(locale, OPTS_DAY).format(d),
    month: getDateTimeFormat(locale, OPTS_MONTH)
      .format(d)
      .replace(/\.$/, "")
      .toLocaleUpperCase(bcp47(locale)),
    year: getDateTimeFormat(locale, OPTS_YEAR).format(d),
  }
}

export const longDate = (dueKey, locale) =>
  getDateTimeFormat(locale, OPTS_LONG).format(keyToDate(dueKey))

const amountOf = (cd, locale) =>
  getNumberFormat(locale, { style: "unit", unit: cd.unit, unitDisplay: "short" }).format(cd.n)

export function countdownText(cd, t, locale) {
  if (cd.kind === "today") return t("todo.due.today")
  if (cd.kind === "tomorrow") return t("todo.due.tomorrow")
  return amountOf(cd, locale)
}

export function countdownShort(cd, t) {
  if (cd.kind === "today") return t("todo.due.today")
  const text = t(`widgets.horizon.short.${cd.unit}`, { n: cd.n })
  return cd.late ? `−${text}` : text
}

export function countdownPhrase(cd, t, locale) {
  if (cd.kind) return countdownText(cd, t, locale)
  const amount = amountOf(cd, locale)
  return t(cd.late ? "widgets.horizon.late" : "widgets.horizon.left", { amount })
}

export function toneOf(item, cd, next) {
  if (item.done) return "done"
  if (cd.late) return "late"
  return item.id === next?.id ? "next" : "base"
}
