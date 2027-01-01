import { isNum, mean, shiftDate } from "../exportSales/numeric"
import { SEASONS_BACK } from "../exportSales/seasons"
import { indexNational, seasonWeek, yearToDate } from "./inspectionsLogic"

const firstDate = (rows) => rows.reduce((m, r) => (r[0] < m ? r[0] : m), rows[0][0])

export function destSeasons(dest, idx) {
  if (!dest?.rows?.length) return []
  const from = firstDate(dest.rows)
  const all = [...new Set(dest.rows.map((r) => r[1]))]
  return all.filter((s) => (idx.part.get(`${s}|1`)?.date ?? "") >= from).sort((a, b) => b - a)
}

const sumOf = (rows, key) => (rows.every((r) => isNum(r[key])) ? rows.reduce((s, r) => s + r[key], 0) : null)
const minus = (a, b) => (isNum(a) && isNum(b) ? Math.round(a - b) || 0 : null)

export function destinationRanking(dest, nationalRows, basis, season) {
  if (!dest?.rows?.length || !nationalRows?.length) return null
  const idx = indexNational(nationalRows)
  const covered = new Set(destSeasons(dest, idx))
  const my = season ?? idx.latest.my
  const week = seasonWeek(idx, my)
  const dateOf = (s) => idx.part.get(`${s}|${week}`)?.date ?? null
  const date = dateOf(my)
  if (!date || !covered.has(my)) return null
  const lastWeekDate = shiftDate(date, -7)
  const seasons = [my, ...Array.from({ length: SEASONS_BACK }, (_, i) => my - i - 1)]
  const n = dest.names.length
  const weekly = new Map(seasons.map((s) => [s, new Array(n).fill(0)]))
  const ytd = new Map(seasons.map((s) => [s, new Array(n).fill(0)]))
  const lastWeek = new Array(n).fill(0)
  const seasonOfDate = new Map(seasons.map((s) => [dateOf(s), s]))
  for (const [d, rmy, rweek, di, value] of dest.rows) {
    const s = seasonOfDate.get(d)
    if (s !== undefined) weekly.get(s)[di] += value
    if (d === lastWeekDate) lastWeek[di] += value
    if (ytd.has(rmy) && rweek <= week) ytd.get(rmy)[di] += value
  }

  const national = (s) => (basis === "week" ? (dateOf(s) ? idx.dayTotal.get(dateOf(s)) : null) : yearToDate(idx, s, week))
  const has = (s) => covered.has(s) && isNum(national(s))
  const table = basis === "week" ? weekly : ytd
  const at = (s, i) => (has(s) ? table.get(s)[i] : null)
  const back = seasons.slice(1)
  const avgAt = (i) => (back.every(has) ? mean(back.map((s) => table.get(s)[i])) : null)
  const hasLastWeek = basis === "week" && idx.dayTotal.has(lastWeekDate) && lastWeekDate >= firstDate(dest.rows)

  const rows = dest.names
    .map((name, i) => ({
      name,
      current: at(my, i),
      lastWeek: hasLastWeek ? lastWeek[i] : null,
      lastYear: at(my - 1, i),
      avg5: avgAt(i),
    }))
    .filter((r) => r.current || r.lastWeek || r.lastYear || r.avg5)
    .sort((a, b) => b.current - a.current || (b.lastYear ?? 0) - (a.lastYear ?? 0) || (b.avg5 ?? 0) - (a.avg5 ?? 0))

  const total = {
    current: national(my),
    lastWeek: hasLastWeek ? (idx.dayTotal.get(lastWeekDate) ?? null) : null,
    lastYear: has(my - 1) ? national(my - 1) : null,
    avg5: back.every(has) ? mean(back.map(national)) : null,
  }
  const known = { current: sumOf(rows, "current"), lastWeek: sumOf(rows, "lastWeek"), lastYear: sumOf(rows, "lastYear"), avg5: sumOf(rows, "avg5") }
  const unknown = Object.fromEntries(Object.keys(total).map((k) => [k, minus(total[k], known[k])]))
  const share = (v) => (isNum(v) && isNum(total.current) && total.current > 0 ? (v / total.current) * 100 : null)
  return {
    my,
    week,
    date,
    basis,
    lastWeekDate: hasLastWeek ? lastWeekDate : null,
    lastYearDate: dateOf(my - 1),
    seasons: [...covered].sort((a, b) => b - a),
    rows: rows.map((r) => ({ ...r, share: share(r.current) })),
    unknown: { ...unknown, share: share(unknown.current) },
    total: { ...total, share: share(total.current) },
  }
}
