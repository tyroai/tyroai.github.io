import { COT_CALENDAR, WASDE_CALENDAR } from "@/cbot/data/releaseCalendar"
import { ET, addDays, isHoliday, nextBusinessDay, weekday, zonedTime } from "./time"

export const RELEASE_TIME = {
  wasde: "12:00",
  cropProgress: "16:00",
  exportSales: "08:30",
  exportInspections: "11:00",
  cot: "15:30",
}

export const STATIC_SOURCES = new Set(["calendar"])

const event = (period, day, time, estimated, extra) => ({
  period,
  day,
  time,
  at: zonedTime(day, time, ET),
  estimated,
  ...extra,
})

export function cotPeriod(day) {
  let d = addDays(day, -3)
  while (weekday(d) !== 2) d = addDays(d, -1)
  return d
}

const anyHoliday = (from, to) => {
  for (let d = from; d <= to; d = addDays(d, 1)) if (isHoliday(d)) return true
  return false
}

export function cotRule(period) {
  const shifted = anyHoliday(period, addDays(period, 3))
  const day = shifted ? nextBusinessDay(addDays(period, 6)).day : addDays(period, 3)
  return event(period, day, RELEASE_TIME.cot, true)
}

export function exportSalesRule(period) {
  const thursday = addDays(period, 7)
  const shifted = anyHoliday(addDays(thursday, -3), thursday)
  return event(period, shifted ? addDays(thursday, 1) : thursday, RELEASE_TIME.exportSales, true)
}

function checkFas(e) {
  if (isHoliday(e.day)) return exportSalesRule(e.period)
  const unshifted = weekday(e.day) === 4 && anyHoliday(addDays(e.day, -3), e.day)
  return unshifted ? { ...e, estimated: true } : e
}

function inspectionsRule(period) {
  const { day, shifted } = nextBusinessDay(addDays(period, 4))
  return event(period, day, RELEASE_TIME.exportInspections, shifted)
}

export function cropSeason(year) {
  let first = `${year}-03-31`
  while (weekday(first) !== 0) first = addDays(first, 1)
  let last = `${year}-11-30`
  while (weekday(last) !== 0) last = addDays(last, -1)
  return { first, last }
}

function cropEvents(from, to) {
  const out = []
  for (let y = Number(from.slice(0, 4)); y <= Number(to.slice(0, 4)); y++) {
    const { first, last } = cropSeason(y)
    for (let p = first; p <= last; p = addDays(p, 7)) {
      if (p < from || p > to) continue
      const { day, shifted } = nextBusinessDay(addDays(p, 1))
      const seasonStart = p === first
      out.push(event(p, day, RELEASE_TIME.cropProgress, shifted || seasonStart, { seasonStart }))
    }
  }
  return out
}

function weekly(from, to, dow, rule) {
  let p = addDays(from, (dow - weekday(from) + 7) % 7)
  const out = []
  for (; p <= to; p = addDays(p, 7)) out.push(rule(p))
  return out
}

function fromSeed(seed, periodOf) {
  return seed.days.map((day) => event(periodOf(day), day, seed.time, false))
}

const DAY = /^\d{4}-\d{2}-\d{2}$/

function fromManifest(entry, periodOf) {
  const rows = Array.isArray(entry?.events) ? entry.events : []
  return rows
    .filter((r) => Array.isArray(r) && (DAY.test(r[0]) || (r[0] == null && periodOf)) && DAY.test(r[1]) && /^\d{2}:\d{2}$/.test(r[2]))
    .map(([period, day, time]) => event(period ?? periodOf(day), day, time, false))
}

function merge(...lists) {
  const byPeriod = new Map()
  for (const list of lists) for (const e of list) byPeriod.set(e.period, e)
  return [...byPeriod.values()].sort((a, b) => a.at - b.at)
}

function extend(official, from, to, dow, rule) {
  const lastPeriod = official.at(-1)?.period
  const start = lastPeriod && lastPeriod >= from ? addDays(lastPeriod, 1) : from
  return [...official, ...weekly(start, to, dow, rule)]
}

export function sourceEvents(id, { from, to, schedule } = {}) {
  const inRange = (e) => e.period >= from && e.period <= to
  switch (id) {
    case "wasde":
      return merge(fromSeed(WASDE_CALENDAR, (d) => d), fromManifest(schedule?.wasde)).filter(inRange)
    case "cot": {
      const official = merge(fromSeed(COT_CALENDAR, cotPeriod), fromManifest(schedule?.cot, cotPeriod)).filter(inRange)
      return extend(official, from, to, 2, cotRule)
    }
    case "exportSales":
      return extend(fromManifest(schedule?.exportSales).filter(inRange).map(checkFas), from, to, 4, exportSalesRule)
    case "exportInspections":
      return weekly(from, to, 4, inspectionsRule)
    case "cropProgress":
      return cropEvents(from, to)
    default:
      return []
  }
}

export function locate(events, now) {
  let last = null
  let next = null
  for (const e of events) {
    if (e.at <= now) last = e
    else if (!next) next = e
  }
  return { last, next }
}

