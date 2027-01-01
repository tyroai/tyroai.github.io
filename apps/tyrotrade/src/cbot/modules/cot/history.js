import { CHART_GROUPS, netAt, shiftYears } from "./logic"

const DAY = 86400000
const ms = (iso) => Date.parse(`${iso}T00:00:00Z`)
export const WINDOWS = [5, 10]

export function spanYears(dates) {
  if (!dates?.length) return null
  return (ms(dates.at(-1)) - ms(dates[0])) / (365.25 * DAY)
}

export function windowStats(series, group, years) {
  const end = series.d.at(-1)
  const from = shiftYears(end, -years)
  let sum = 0
  let weeks = 0
  let min = null
  let max = null
  series.d.forEach((date, i) => {
    if (date < from) return
    const v = netAt(series, group, i)
    if (v === null) return
    sum += v
    weeks += 1
    if (!min || v < min.value) min = { value: v, date }
    if (!max || v > max.value) max = { value: v, date }
  })
  return {
    years,
    complete: ms(series.d[0]) - ms(from) < 7 * DAY,
    weeks,
    avg: weeks ? sum / weeks : null,
    min,
    max,
  }
}

export function historyStats(series) {
  if (!series?.d?.length) return null
  const last = series.d.length - 1
  return {
    period: series.d[last],
    from: series.d[0],
    years: spanYears(series.d),
    groups: CHART_GROUPS.map((id) => {
      const [y5, y10] = WINDOWS.map((n) => windowStats(series, id, n))
      return { id, net: netAt(series, id, last), y5, y10 }
    }),
  }
}
