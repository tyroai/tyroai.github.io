import { averageLine, MISSING, seriesLine } from "./format"
import { isNum, mean, myLabel } from "./numeric"

export const SEASONS_BACK = 5
export const SHORT_BACK = 3
export const HISTORY_YEARS = 10

export const seasonsOf = (rows, myAt = 1, weekAt = 2) =>
  [...new Set((rows ?? []).filter((r) => r[weekAt] === 1).map((r) => r[myAt]))].sort((a, b) => b - a)

export function priorAverage(read, my, week, n = SEASONS_BACK) {
  const values = []
  for (let k = 1; k <= n; k++) values.push(read(my - k, week))
  return values.every(isNum) ? mean(values) : null
}

export function historyStats(read, my, week, years = HISTORY_YEARS) {
  const found = []
  for (let k = 1; k <= years; k++) {
    const value = read(my - k, week)
    if (isNum(value)) found.push({ my: my - k, value })
  }
  if (!found.length) return { n: 0, avg: null, min: null, max: null, minMy: null, maxMy: null }
  const low = found.reduce((a, b) => (b.value < a.value ? b : a))
  const high = found.reduce((a, b) => (b.value > a.value ? b : a))
  return { n: found.length, avg: mean(found.map((f) => f.value)), min: low.value, max: high.value, minMy: low.my, maxMy: high.my }
}

const OLDER_OPACITY = [0.7, 0.55, 0.42, 0.32]
const tone = (k) => (k === 1 ? seriesLine(1) : { token: "var(--l-2)", cssVar: "--l-3", opacity: OLDER_OPACITY[k - 2] ?? 0.3 })

export function seasonLines(my, { avgLabel, avg3Label, lastYearLabel }) {
  const back = Array.from({ length: SEASONS_BACK }, (_, i) => {
    const k = i + 1
    return {
      key: `y${k}`,
      label: k === 1 ? `${myLabel(my - 1)} · ${lastYearLabel}` : myLabel(my - k),
      ...tone(k),
      width: k === 1 ? 1.75 : 1.25,
      kind: "line",
    }
  })
  return [
    { key: "current", label: myLabel(my), ...seriesLine(0), width: 3, dots: true, kind: "line", fixed: true },
    ...back,
    avg3Label ? { key: "avg3", label: avg3Label, ...averageLine, dashed: "long", kind: "dash3" } : null,
    { key: "avg5", label: avgLabel, ...averageLine, dashed: true, kind: "dash" },
  ].filter(Boolean)
}

export function lastWeekOf(rows, my, myAt = 1, weekAt = 2) {
  let last = 1
  for (const r of rows ?? []) if (r[myAt] <= my && r[myAt] >= my - SEASONS_BACK && r[weekAt] > last) last = r[weekAt]
  return last
}

export function seasonSeries(read, my, weeks) {
  return Array.from({ length: weeks }, (_, i) => {
    const week = i + 1
    const row = { week, current: read(my, week) }
    for (let k = 1; k <= SEASONS_BACK; k++) row[`y${k}`] = read(my - k, week)
    row.avg3 = priorAverage(read, my, week, SHORT_BACK)
    row.avg5 = priorAverage(read, my, week)
    return row
  })
}

export function seasonSheet(data, lines, { weekLabel, unit, format }) {
  return {
    columns: [{ label: weekLabel }, ...lines.map((l) => ({ label: `${l.label} (${unit})`, align: "right" }))],
    rows: data.map((d) => [String(d.week), ...lines.map((l) => (isNum(d[l.key]) ? format(d[l.key]) : MISSING))]),
  }
}
