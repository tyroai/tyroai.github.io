
export const GROUPS = ["prod", "swap", "mm", "other"]
export const CHART_GROUPS = ["mm", "prod", "swap", "other"]
export const BASES = ["futures", "combined"]
export const DEFAULT_BASIS = "combined"
export const RANGES = ["6m", "1y", "2y", "5y", "all"]
export const DEFAULT_RANGE = "1y"

const RANGE_MONTHS = { "6m": 6, "1y": 12, "2y": 24, "5y": 60, all: null }
const DAY = 86400000
const ms = (iso) => Date.parse(`${iso}T00:00:00Z`)

export function diff(a, b) {
  return a === null || a === undefined || b === null || b === undefined ? null : a - b
}

export function shareOf(part, total) {
  return part === null || part === undefined || !(total > 0) ? null : (part / total) * 100
}

export function isoWeek(iso) {
  const d = new Date(ms(iso))
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7))
  const year = d.getUTCFullYear()
  return { year, week: Math.ceil(((d.getTime() - Date.UTC(year, 0, 1)) / DAY + 1) / 7) }
}

export function previousWeekIndex(dates, i) {
  return i > 0 && ms(dates[i]) - ms(dates[i - 1]) === 7 * DAY ? i - 1 : null
}

export function lastYearIndex(dates, i) {
  const now = isoWeek(dates[i])
  for (let j = i - 1; j >= 0; j--) {
    if (ms(dates[i]) - ms(dates[j]) > 400 * DAY) return null
    const then = isoWeek(dates[j])
    if (then.year === now.year - 1 && then.week === now.week) return j
  }
  return null
}

export function netAt(series, group, i) {
  const g = series?.[group]
  return g ? diff(g[0]?.[i], g[1]?.[i]) : null
}

const pick = (arr, i) => (i === null ? null : (arr[i] ?? null))

export function buildSnapshot(series, index = (series?.d?.length ?? 0) - 1) {
  if (!series?.d?.length || index < 0 || index >= series.d.length) return null
  const prev = previousWeekIndex(series.d, index)
  const ly = lastYearIndex(series.d, index)
  const oi = series.oi[index] ?? null
  const oiPrev = pick(series.oi, prev)
  return {
    period: series.d[index],
    prevPeriod: prev === null ? null : series.d[prev],
    lastYearPeriod: ly === null ? null : series.d[ly],
    oi: { value: oi, prev: oiPrev, lastYear: pick(series.oi, ly), change: diff(oi, oiPrev) },
    groups: GROUPS.map((id) => {
      const net = netAt(series, id, index)
      const netPrev = prev === null ? null : netAt(series, id, prev)
      return {
        id,
        long: series[id][0][index] ?? null,
        short: series[id][1][index] ?? null,
        net,
        netPrev,
        netLastYear: ly === null ? null : netAt(series, id, ly),
        change: diff(net, netPrev),
        shareOfOi: shareOf(net, oi),
      }
    }),
  }
}

export function shiftYears(iso, years) {
  const d = new Date(ms(iso))
  d.setUTCFullYear(d.getUTCFullYear() + years)
  return d.toISOString().slice(0, 10)
}

function shiftMonths(iso, months) {
  const d = new Date(ms(iso))
  d.setUTCMonth(d.getUTCMonth() + months)
  return d.toISOString().slice(0, 10)
}

export function chartRows(series, range = DEFAULT_RANGE) {
  if (!series?.d?.length) return []
  const months = RANGE_MONTHS[range] ?? null
  const from = months ? shiftMonths(series.d.at(-1), -months) : ""
  const rows = []
  series.d.forEach((date, i) => {
    if (date < from) return
    const row = { date }
    for (const id of GROUPS) row[id] = netAt(series, id, i)
    rows.push(row)
  })
  return rows
}

export const contractsFor = (data, product) => (data?.contracts ?? []).filter((c) => c.product === product)

export const seriesFor = (data, basis, code) => data?.bases?.[basis]?.series?.[code] ?? null

export function releasedFor(data, basis, series) {
  const b = data?.bases?.[basis]
  return b && series?.d?.at(-1) === b.period ? b.releasedAt : null
}
