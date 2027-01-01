
const DAY = 86400000

const AUTUMN_SOWN = new Set(["winterWheat"])
const AUTUMN_MONTH = 9

const isoYear = (iso) => Number(String(iso).slice(0, 4))
const isoMonth = (iso) => Number(String(iso).slice(5, 7))

export function cropYearOf(crop, iso) {
  const y = isoYear(iso)
  return AUTUMN_SOWN.has(crop) && isoMonth(iso) >= AUTUMN_MONTH ? y + 1 : y
}

export function seasonStart(crop, cropYear) {
  return AUTUMN_SOWN.has(crop) ? `${cropYear - 1}-09-01` : `${cropYear}-01-01`
}

export function weekOfSeason(iso, start) {
  return Math.ceil((Math.round((Date.parse(iso) - Date.parse(start)) / DAY) + 1) / 7)
}

export function sundayOfSeason(start, week) {
  const d = new Date(Date.parse(start))
  const first = (7 - d.getUTCDay()) % 7
  return new Date(d.getTime() + (first + 7 * (week - 1)) * DAY).toISOString().slice(0, 10)
}

const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length

export function sameWeekStats(series, crop, period, span = 10) {
  const cy = cropYearOf(crop, period)
  const week = weekOfSeason(period, seasonStart(crop, cy))
  const byYear = new Map()
  series.period.forEach((p, i) => {
    const y = cropYearOf(crop, p)
    const v = series.value[i]
    if (y >= cy - span && y < cy && v != null && weekOfSeason(p, seasonStart(crop, y)) === week) byYear.set(y, v)
  })
  const seasons = [...byYear.entries()].sort((a, b) => a[0] - b[0]).map(([year, value]) => ({ year, value }))
  if (!seasons.length) return { cropYear: cy, n: 0, seasons }
  const last5 = seasons.filter((s) => s.year >= cy - 5)
  const lo = seasons.reduce((m, s) => (s.value < m.value ? s : m))
  const hi = seasons.reduce((m, s) => (s.value > m.value ? s : m))
  return {
    cropYear: cy,
    n: seasons.length,
    span,
    seasons,
    from: seasons[0].year,
    to: seasons.at(-1).year,
    avg5: last5.length === 5 ? mean(last5.map((s) => s.value)) : null,
    avg: mean(seasons.map((s) => s.value)),
    min: lo,
    max: hi,
  }
}

export function conditionAt(series, i = series.period.length - 1) {
  const pick = (col) => series[col]?.[i] ?? null
  return { now: pick("categories"), previous: pick("previousCategories"), lastYear: pick("lastYearCategories") }
}

export function categorySum(cats) {
  if (!cats || cats.length !== 5 || cats.some((v) => v == null)) return null
  return cats.reduce((a, b) => a + b, 0)
}
