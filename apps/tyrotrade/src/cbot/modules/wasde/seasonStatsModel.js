export const WINDOWS = { short: 5, long: 10 }

function windowOf(prior, size) {
  const list = prior.slice(-size)
  if (list.length === 0) return null
  const sum = list.reduce((s, p) => s + p.value, 0)
  return {
    value: sum / list.length,
    n: list.length,
    from: list[0].period,
    to: list.at(-1).period,
  }
}

export function seasonStats(points, current) {
  const valid = points.filter((p) => typeof p.value === "number" && Number.isFinite(p.value))
  const at = current ? valid.findIndex((p) => p.period === current) : valid.length - 1
  if (at < 0) return null
  const prior = valid.slice(0, at)
  if (prior.length === 0) return null
  const long = prior.slice(-WINDOWS.long)
  const min = long.reduce((a, b) => (b.value < a.value ? b : a))
  const max = long.reduce((a, b) => (b.value > a.value ? b : a))
  return {
    current: valid[at],
    avg5: windowOf(prior, WINDOWS.short),
    avg10: windowOf(prior, WINDOWS.long),
    min: { value: min.value, period: min.period, n: long.length },
    max: { value: max.value, period: max.period, n: long.length },
  }
}
