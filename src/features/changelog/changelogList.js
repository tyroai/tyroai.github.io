import { getDateTimeFormat, bcp47 } from "@/lib/intl-cache"
import { matchesAll } from "@/features/help/helpSearch"
import { KIND_ORDER, pick } from "./entryText"

export const PAGE_SIZE = 20

export function orderWithinDays(list) {
  const out = []
  let run = []
  const flush = () => {
    if (!run.length) return
    out.push(...run.sort((a, b) => (KIND_ORDER[a.kind] ?? 99) - (KIND_ORDER[b.kind] ?? 99)))
    run = []
  }
  for (const e of list) {
    if (run.length && run[0].date !== e.date) flush()
    run.push(e)
  }
  flush()
  return out
}

export function groupByDate(list, limit) {
  const out = []
  for (const e of list.slice(0, limit)) {
    const last = out[out.length - 1]
    if (last && last.date === e.date) last.items.push(e)
    else out.push({ date: e.date, items: [e] })
  }
  return out
}

export function entryText(entry, locale) {
  const points = (entry.points ?? []).map((pt) => pick(pt, locale)).join(" ")
  return `${pick(entry.title, locale)} ${pick(entry.body, locale)} ${points}`
}

export function searchEntries(list, terms, locale) {
  if (!terms.length) return list
  return list.filter((e) => matchesAll(entryText(e, locale), terms))
}

export function countByKind(list) {
  const out = { all: list.length, feature: 0, improvement: 0, fix: 0 }
  for (const e of list) if (e.kind in out) out[e.kind] += 1
  return out
}

export function lastUnreadIndex(list, unreadIds) {
  for (let i = list.length - 1; i >= 0; i -= 1) if (unreadIds.has(list[i].id)) return i
  return -1
}

function localDay(iso) {
  const [y, m, d] = String(iso).split("-").map(Number)
  return y && m && d ? new Date(y, m - 1, d) : null
}

const DAY_MS = 86_400_000

export function dayLabel(iso, locale, today) {
  const day = localDay(iso)
  if (!day) return { primary: String(iso), secondary: "" }
  const tag = bcp47(locale)
  const fmt = (options) =>
    getDateTimeFormat(locale, { calendar: "gregory", ...options }).format(day)
  const midnight = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const diff = Math.round((midnight - day) / DAY_MS)
  const shortDate = fmt({ day: "numeric", month: "long" })
  if (diff === 0 || diff === 1) {
    const word = new Intl.RelativeTimeFormat(tag, { numeric: "auto" }).format(-diff, "day")
    return { primary: word.charAt(0).toLocaleUpperCase(tag) + word.slice(1), secondary: shortDate }
  }
  const sameYear = day.getFullYear() === today.getFullYear()
  const primary = sameYear ? shortDate : fmt({ day: "numeric", month: "long", year: "numeric" })
  return { primary, secondary: fmt({ weekday: "long" }) }
}

export function monthsOf(list) {
  const out = []
  list.forEach((e, index) => {
    const key = String(e.date).slice(0, 7)
    const last = out[out.length - 1]
    if (last && last.key === key) last.count += 1
    else out.push({ key, date: e.date, index, count: 1 })
  })
  return out
}

export function monthLabel(iso, locale) {
  const day = localDay(iso)
  if (!day) return String(iso).slice(0, 7)
  return getDateTimeFormat(locale, { calendar: "gregory", month: "long", year: "numeric" }).format(
    day,
  )
}

export function longDate(iso, locale) {
  const day = localDay(iso)
  if (!day) return String(iso)
  return getDateTimeFormat(locale, {
    calendar: "gregory",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(day)
}
