import { shiftDate } from "../exportSales/numeric"
import { historyStats, priorAverage, SHORT_BACK } from "../exportSales/seasons"

export function indexNational(rows) {
  const dayTotal = new Map()
  const dayMy = new Map()
  const part = new Map()
  const lastWeek = new Map()
  let latest = null
  for (const [date, my, week, value] of rows) {
    dayTotal.set(date, (dayTotal.get(date) ?? 0) + value)
    dayMy.set(date, Math.max(dayMy.get(date) ?? 0, my))
    part.set(`${my}|${week}`, { date, value })
    lastWeek.set(my, Math.max(lastWeek.get(my) ?? 0, week))
    if (!latest || date > latest.date || (date === latest.date && my > latest.my)) latest = { date, my, week }
  }
  return { dayTotal, dayMy, part, lastWeek, latest }
}

export function yearToDate(idx, my, week) {
  let sum = 0
  for (let w = 1; w <= week; w++) {
    const p = idx.part.get(`${my}|${w}`)
    if (!p) return null
    sum += p.value
  }
  return sum
}

export function weekVolume(idx, my, week) {
  const p = idx.part.get(`${my}|${week}`)
  if (!p) return null
  return idx.dayMy.get(p.date) === my ? idx.dayTotal.get(p.date) : p.value
}

export const nationalReader = (idx, mode) =>
  mode === "cumulative" ? (my, week) => yearToDate(idx, my, week) : (my, week) => weekVolume(idx, my, week)

export function seasonWeek(idx, my) {
  const { latest } = idx
  return my === latest.my ? latest.week : Math.min(latest.week, idx.lastWeek.get(my) ?? latest.week)
}

export function nationalFigures(rows) {
  if (!rows?.length) return null
  const idx = indexNational(rows)
  const { date, my, week } = idx.latest
  const lastYear = idx.part.get(`${my - 1}|${week}`)
  const weekly = nationalReader(idx, "weekly")
  return {
    date,
    my,
    week,
    lastWeekDate: shiftDate(date, -7),
    lastYearDate: lastYear?.date ?? null,
    thisWeek: weekVolume(idx, my, week),
    lastWeek: idx.dayTotal.get(shiftDate(date, -7)) ?? null,
    lastYearWeek: lastYear ? idx.dayTotal.get(lastYear.date) : null,
    mytd: yearToDate(idx, my, week),
    prevMytd: yearToDate(idx, my - 1, week),
    avg5: priorAverage(weekly, my, week),
  }
}

export function nationalWeekly(rows, mode = "weekly", season) {
  if (!rows?.length) return []
  const idx = indexNational(rows)
  const my = season ?? idx.latest.my
  const last = my === idx.latest.my ? idx.latest.week : (idx.lastWeek.get(my) ?? 0)
  const read = nationalReader(idx, mode)
  return Array.from({ length: last }, (_, i) => {
    const w = last - i
    const date = idx.part.get(`${my}|${w}`)?.date ?? null
    return {
      week: w,
      date,
      value: read(my, w),
      lastWeek: mode === "weekly" && date ? (idx.dayTotal.get(shiftDate(date, -7)) ?? null) : null,
      lastYear: read(my - 1, w),
      avg3: priorAverage(read, my, w, SHORT_BACK),
      avg5: priorAverage(read, my, w),
      hist: historyStats(read, my, w),
    }
  })
}

export function nationalSeries(rows, mode) {
  if (!rows?.length) return []
  const idx = indexNational(rows)
  const { my } = idx.latest
  const read = nationalReader(idx, mode)
  let last = 1
  for (const [, rmy, week] of rows) if ((rmy === my || rmy === my - 1) && week > last) last = week
  return Array.from({ length: last }, (_, i) => ({
    week: i + 1,
    current: read(my, i + 1),
    lastYear: read(my - 1, i + 1),
    avg5: priorAverage(read, my, i + 1),
  }))
}

export const inspectionRows = (data, product) => (data?.national?.[product]?.length ? data.national[product] : null)
export const inspectionDest = (data, product) => data?.destinations?.[product] ?? null
