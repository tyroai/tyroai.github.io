import { cropYearOf, seasonStart, sundayOfSeason, weekOfSeason } from "./season"

export const SOURCE_NAME = "USDA NASS · Crop Progress"

export const PRODUCT_CROPS = {
  corn: ["corn"],
  wheat: ["winterWheat", "springWheat"],
  soybean: ["soybean"],
}

const STAGE_ORDER = [
  "planted",
  "emerged",
  "silking",
  "blooming",
  "headed",
  "settingPods",
  "dough",
  "dented",
  "droppingLeaves",
  "mature",
  "harvested",
  "condition",
]

const stageRank = (stage) => {
  const i = STAGE_ORDER.indexOf(stage)
  return i < 0 ? STAGE_ORDER.length : i
}

export const splitKey = (key) => {
  const [crop, stage] = key.split(":")
  return { crop, stage }
}

export const yearOf = (iso) => Number(String(iso).slice(0, 4))

const DAY = 86400000

export const seasonWeek = (iso) => weekOfSeason(iso, `${yearOf(iso)}-01-01`)

export const weekEndingDate = (year, week) => sundayOfSeason(`${year}-01-01`, week)

export const addDays = (iso, days) => new Date(Date.parse(iso) + days * DAY).toISOString().slice(0, 10)

export const diff = (a, b) => (a == null || b == null ? null : a - b)

export function latestRow(series) {
  const i = series.period.length - 1
  if (i < 0) return null
  return {
    period: series.period[i],
    value: series.value[i],
    previous: series.previous[i],
    lastYear: series.lastYear[i],
    average: series.average[i],
    released: series.released?.[i] ?? null,
  }
}

export function listSeries(data, product) {
  const crops = PRODUCT_CROPS[product] ?? []
  const inReport = new Set((data?.report?.tables ?? []).map((t) => t.key))
  return Object.entries(data?.national ?? {})
    .map(([key, series]) => ({ key, ...splitKey(key), series, last: latestRow(series), inLatest: inReport.has(key) }))
    .filter((s) => crops.includes(s.crop) && s.last)
    .sort((a, b) => crops.indexOf(a.crop) - crops.indexOf(b.crop) || stageRank(a.stage) - stageRank(b.stage))
}

export function pickDefault(list) {
  const live = list.filter((s) => s.inLatest)
  const pool = live.length ? live : list
  const staged = pool.filter((s) => s.stage !== "condition")
  const pick = (staged.length ? staged : pool).reduce(
    (best, s) =>
      !best || s.last.period > best.last.period || (s.last.period === best.last.period && stageRank(s.stage) > stageRank(best.stage))
        ? s
        : best,
    null,
  )
  return pick?.key ?? null
}

export const progressSeries = (list) => list.filter((s) => s.stage !== "condition")
export const conditionSeries = (list) => list.filter((s) => s.stage === "condition")

export const cropYearOfSeries = (s) => cropYearOf(s.crop, s.last.period)

export function buildSeason(series, year, crop) {
  const cur = new Map()
  const prev = new Map()
  const start = seasonStart(crop, year)
  const prevStart = seasonStart(crop, year - 1)
  series.period.forEach((period, i) => {
    const row = { period, value: series.value[i], lastYear: series.lastYear[i], average: series.average[i] }
    const y = cropYearOf(crop, period)
    if (y === year) cur.set(weekOfSeason(period, start), row)
    else if (y === year - 1) prev.set(weekOfSeason(period, prevStart), row)
  })
  const weeks = [...cur.keys(), ...prev.keys()]
  if (!weeks.length) return []
  const rows = []
  for (let w = Math.min(...weeks); w <= Math.max(...weeks); w++) {
    const c = cur.get(w)
    const p = prev.get(w)
    rows.push({
      week: w,
      period: c?.period ?? sundayOfSeason(start, w),
      prevPeriod: p?.period ?? sundayOfSeason(prevStart, w),
      thisYear: c?.value ?? null,
      lastYear: c ? (c.lastYear ?? p?.value ?? null) : (p?.value ?? null),
      average: c?.average ?? null,
    })
  }
  return rows
}

export function lastYearGaps(rows, year) {
  let first = -1
  let last = -1
  rows.forEach((r, i) => {
    if (r.lastYear == null) return
    if (first < 0) first = i
    last = i
  })
  const gaps = []
  let open = null
  const prevDate = (r) => r.prevPeriod ?? weekEndingDate(year - 1, r.week)
  for (let i = first; first >= 0 && i <= last; i++) {
    if (rows[i].lastYear == null) {
      open = open ?? { from: prevDate(rows[i]), to: null, n: 0 }
      open.to = prevDate(rows[i])
      open.n += 1
    } else if (open) {
      gaps.push(open)
      open = null
    }
  }
  return gaps
}

export function snapshotOf(last) {
  if (!last) return null
  return {
    period: last.period,
    value: last.value,
    previous: last.previous,
    lastYear: last.lastYear,
    average: last.average,
    vsPrevious: diff(last.value, last.previous),
    vsLastYear: diff(last.value, last.lastYear),
    vsAverage: diff(last.value, last.average),
  }
}

export function tableHasMissing(table) {
  if (!table || table.stage === "condition") return false
  const n = table.national
  if (n && [n.value, n.previous, n.lastYear, n.average].some((v) => v == null)) return true
  return table.states.some((r) => r.slice(1, 5).some((v) => v == null))
}

export const reportTable = (data, key) => (data?.report?.tables ?? []).find((t) => t.key === key) ?? null

export const stateRow = (r) => ({
  name: r[0],
  value: r[1],
  previous: r[2],
  lastYear: r[3],
  average: r[4],
  categories: r[5] ?? null,
})

export function ageInDays(period, now = new Date()) {
  if (!period) return null
  return Math.floor((now.getTime() - Date.parse(period)) / DAY)
}
