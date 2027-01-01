import { priorPeriod } from "./model"


export function diff(value, previous, decimals) {
  if (value === null || previous === null) return null
  return Number((value - previous).toFixed(decimals))
}

export function balanceRows(entries, { period, i }) {
  const last = priorPeriod(period)
  return entries
    .map((e) => {
      const value = e.get(period, i)
      const previous = i > 0 ? e.get(period, i - 1) : null
      return {
        key: e.key,
        id: e.id,
        label: e.label,
        name: e.name,
        unit: e.unit,
        sub: e.sub,
        decimals: e.decimals,
        value,
        previous,
        change: diff(value, previous, e.decimals),
        lastYear: last ? e.get(last, i) : null,
      }
    })
    .filter((r) => r.value !== null || r.previous !== null || r.lastYear !== null)
}

export const flagAt = (releases, i, period) => releases[i]?.flags?.[period] ?? ""

export function yearSeries(entry, releases) {
  const out = []
  for (const period of [...entry.periods].sort()) {
    for (let i = releases.length - 1; i >= 0; i--) {
      const value = entry.get(period, i)
      if (value === null) continue
      out.push({ period, value, flag: flagAt(releases, i, period), date: releases[i].date })
      break
    }
  }
  return out
}

export function revisionSeries(entry, releases, period, limit = 12) {
  const out = []
  for (let i = 0; i < releases.length; i++) {
    const value = entry.get(period, i)
    if (value !== null) out.push({ date: releases[i].date, value, flag: flagAt(releases, i, period) })
  }
  return out.slice(-limit)
}
