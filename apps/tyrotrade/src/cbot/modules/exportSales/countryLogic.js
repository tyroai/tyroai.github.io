import { REGIONS, UNKNOWN_CODE, countryLabel, regionOf } from "./countryNames"
import { isNum, mean, pctChange } from "./numeric"
import { SEASONS_BACK } from "./seasons"

export const COUNTRY_METRICS = ["commitments", "accumulated", "outstanding", "netSales"]
export const TOP_COUNTRIES = 15

export function mergeCountryDocs(live, archive) {
  if (!live || !archive) return live ?? null
  return { ...live, countries: { ...archive.countries, ...live.countries }, seasons: { ...archive.seasons, ...live.seasons } }
}

export function countryWeek(doc, my, week, metric) {
  const season = doc?.seasons?.[my]
  if (!season?.weeks.includes(week)) return null
  const out = new Map()
  for (const [code, first, accumulated, outstanding, net] of season.rows) {
    const i = week - first
    const at = (series) => series[i] ?? 0
    out.set(code, metric === "commitments" ? at(accumulated) + at(outstanding) : at({ accumulated, outstanding, netSales: net }[metric]))
  }
  return out
}

export const countryWeeks = (doc, my) => [...(doc?.seasons?.[my]?.weeks ?? [])].reverse()

const FIELDS = ["current", "lastYear", "avg5"]
const line = (r, total) => ({
  ...r,
  diff: isNum(r.current) && isNum(r.lastYear) ? r.current - r.lastYear : null,
  pct: pctChange(r.current, r.lastYear),
  share: isNum(r.current) && total > 0 ? (r.current / total) * 100 : null,
})
const add = (rows) => Object.fromEntries(FIELDS.map((f) => [f, rows.every((r) => isNum(r[f])) ? rows.reduce((s, r) => s + r[f], 0) : null]))

export function countrySnapshot(doc, { my, week, metric }) {
  const current = countryWeek(doc, my, week, metric)
  if (!current) return null
  const lastYear = countryWeek(doc, my - 1, week, metric)
  const back = Array.from({ length: SEASONS_BACK }, (_, i) => countryWeek(doc, my - 1 - i, week, metric))
  const full = back.every(Boolean)
  const codes = new Set([...current.keys(), ...[lastYear, ...(full ? back : [])].flatMap((m) => [...(m?.keys() ?? [])])])
  const all = [...codes].map((code) => {
    const [raw, fas] = doc.countries[code] ?? [String(code), 0]
    return {
      code,
      name: countryLabel(raw),
      region: regionOf(code, fas),
      current: current.get(code) ?? 0,
      lastYear: lastYear ? (lastYear.get(code) ?? 0) : null,
      avg5: full ? mean(back.map((m) => m.get(code) ?? 0)) : null,
    }
  })
  const total = add(all)
  const base = metric === "netSales" ? 0 : total.current
  const rows = all
    .filter((r) => r.code !== UNKNOWN_CODE && FIELDS.some((f) => r[f]))
    .sort((a, b) => b.current - a.current || (b.lastYear ?? 0) - (a.lastYear ?? 0) || (b.avg5 ?? 0) - (a.avg5 ?? 0))
    .map((r) => line(r, base))
  return {
    my,
    week,
    metric,
    rows,
    known: line(add(all.filter((r) => r.code !== UNKNOWN_CODE)), base),
    unknown: line(add(all.filter((r) => r.code === UNKNOWN_CODE)), base),
    total: line(total, base),
  }
}

export function pickCodes(snapshot, pick) {
  if (pick instanceof Set) return pick
  if (pick === "all") return new Set(snapshot.rows.map((r) => r.code))
  const size = (r) => Math.max(Math.abs(r.current), Math.abs(r.lastYear ?? 0))
  return new Set([...snapshot.rows].sort((a, b) => size(b) - size(a)).slice(0, TOP_COUNTRIES).map((r) => r.code))
}

export function countryLayout(snapshot, codes) {
  const base = snapshot.metric === "netSales" ? 0 : snapshot.total.current
  const regions = REGIONS.map((id) => {
    const members = snapshot.rows.filter((r) => r.region === id)
    const rows = members.filter((r) => codes.has(r.code))
    const hidden = members.filter((r) => !codes.has(r.code))
    const other = rows.length && hidden.length ? { ...line(add(hidden), base), count: hidden.length } : null
    return { id, size: members.length, total: line(add(members), base), rows, other }
  })
  return { regions: regions.filter((g) => g.size) }
}
