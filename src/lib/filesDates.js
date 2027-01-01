
export const DATE_PRESETS = ["today", "7d", "30d", "90d", "year", "older"]
const PRESET_DAYS = { today: 0, "7d": 6, "30d": 29, "90d": 89, year: 364, older: 365 }

export function dateFloor(preset, now = Date.now()) {
  if (!(preset in PRESET_DAYS)) return null
  const d = new Date(now)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - PRESET_DAYS[preset])
  return d.getTime()
}

export function matchesDate(iso, preset, now = Date.now()) {
  if (!preset) return true
  const floor = dateFloor(preset, now)
  if (floor == null) return true
  const t = iso ? Date.parse(iso) : NaN
  if (Number.isNaN(t)) return false
  return preset === "older" ? t < floor : t >= floor
}

function localDay(t) {
  const d = new Date(t)
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
}

export function dayBucket(iso, now = Date.now(), firstDay = 1) {
  const t = iso ? Date.parse(iso) : NaN
  if (Number.isNaN(t)) return "older"
  if (localDay(t) === localDay(now)) return "today"
  const y = new Date(now)
  y.setDate(y.getDate() - 1)
  if (localDay(t) === localDay(y.getTime())) return "yesterday"
  const start = new Date(now)
  start.setHours(0, 0, 0, 0)
  start.setDate(start.getDate() - ((start.getDay() - firstDay + 7) % 7))
  if (t >= start.getTime()) return "week"
  const month = new Date(now)
  if (
    new Date(t).getFullYear() === month.getFullYear() &&
    new Date(t).getMonth() === month.getMonth()
  )
    return "month"
  return "older"
}

export const DAY_BUCKETS = ["today", "yesterday", "week", "month", "older"]

export function groupByDay(items, now = Date.now(), firstDay = 1) {
  const groups = []
  for (const it of items) {
    const id = dayBucket(it.modified, now, firstDay)
    const g = groups[groups.length - 1]
    if (g && g.id === id) g.items.push(it)
    else groups.push({ id, items: [it] })
  }
  return groups
}
