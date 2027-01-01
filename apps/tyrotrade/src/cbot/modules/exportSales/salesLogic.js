import { daysBetween, isNum, mean } from "./numeric"
import { historyStats } from "./seasons"

const COL = { netSales: 3, exports: 4, outstanding: 5, accumulated: 6, nextOutstanding: 7, nextNetSales: 8 }

export const SALES_METRICS = [
  { id: "netSales", group: "current" },
  { id: "exports", group: "current" },
  { id: "outstanding", group: "current" },
  { id: "accumulated", group: "current" },
  { id: "commitments", group: "current" },
  { id: "nextNetSales", group: "next" },
  { id: "nextOutstanding", group: "next" },
]

export function metricValue(row, id) {
  if (!row) return null
  if (id === "commitments") {
    return isNum(row[COL.accumulated]) && isNum(row[COL.outstanding]) ? row[COL.accumulated] + row[COL.outstanding] : null
  }
  return isNum(row[COL[id]]) ? row[COL[id]] : null
}

function indexRows(rows) {
  const byKey = new Map()
  let latest = null
  for (const r of rows) {
    byKey.set(`${r[1]}|${r[2]}`, r)
    if (!latest || r[0] > latest[0] || (r[0] === latest[0] && r[1] > latest[1])) latest = r
  }
  return { byKey, latest }
}

export function yearAverage(byKey, my, week, id, n) {
  const values = []
  for (let k = 1; k <= n; k++) values.push(metricValue(byKey.get(`${my - k}|${week}`), id))
  return values.every(isNum) ? mean(values) : null
}

export function compareSales(rows) {
  if (!rows?.length) return null
  const { byKey, latest } = indexRows(rows)
  const [date, my, week] = latest
  const before = byKey.get(`${my}|${week - 1}`)
  const previous = before && daysBetween(date, before[0]) === 7 ? before : null
  const lastYear = byKey.get(`${my - 1}|${week}`) ?? null
  return {
    date,
    my,
    week,
    previousDate: previous?.[0] ?? null,
    lastYearDate: lastYear?.[0] ?? null,
    metrics: SALES_METRICS.map((m) => ({
      ...m,
      now: metricValue(latest, m.id),
      previous: metricValue(previous, m.id),
      lastYear: metricValue(lastYear, m.id),
      avg3: yearAverage(byKey, my, week, m.id, 3),
      avg5: yearAverage(byKey, my, week, m.id, 5),
      hist: historyStats((y, w) => metricValue(byKey.get(`${y}|${w}`), m.id), my, week),
    })),
  }
}

export function salesReader(rows, id) {
  const { byKey } = indexRows(rows ?? [])
  return (my, week) => metricValue(byKey.get(`${my}|${week}`), id)
}

export function salesWeekSeries(rows, id) {
  if (!rows?.length) return []
  const { byKey, latest } = indexRows(rows)
  const my = latest[1]
  const last = rows.reduce((m, r) => (r[1] === my || r[1] === my - 1 ? Math.max(m, r[2]) : m), 1)
  return Array.from({ length: last }, (_, i) => ({
    week: i + 1,
    current: metricValue(byKey.get(`${my}|${i + 1}`), id),
    lastYear: metricValue(byKey.get(`${my - 1}|${i + 1}`), id),
    avg5: yearAverage(byKey, my, i + 1, id, 5),
  }))
}

export const salesRows = (data, product) => (data?.products?.[product]?.length ? data.products[product] : null)
