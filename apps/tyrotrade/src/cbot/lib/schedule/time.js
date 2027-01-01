
export const ET = "America/New_York"
export const TR = "Europe/Istanbul"

const DAY_MS = 86_400_000

const toUtcDay = (day) => {
  const [y, m, d] = day.split("-").map(Number)
  return Date.UTC(y, m - 1, d)
}
const fromUtcDay = (ms) => new Date(ms).toISOString().slice(0, 10)

export const addDays = (day, n) => fromUtcDay(toUtcDay(day) + n * DAY_MS)
export const weekday = (day) => new Date(toUtcDay(day)).getUTCDay()
export const dayDiff = (a, b) => Math.round((toUtcDay(a) - toUtcDay(b)) / DAY_MS)

const partsCache = new Map()
function formatter(zone) {
  if (!partsCache.has(zone)) {
    partsCache.set(
      zone,
      new Intl.DateTimeFormat("en-US", {
        timeZone: zone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23",
      }),
    )
  }
  return partsCache.get(zone)
}

export function zoneParts(date, zone) {
  const out = {}
  for (const p of formatter(zone).formatToParts(date)) if (p.type !== "literal") out[p.type] = Number(p.value)
  return out
}

export function zoneDay(date, zone) {
  const p = zoneParts(date, zone)
  return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`
}

function offsetMs(date, zone) {
  const p = zoneParts(date, zone)
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(date.getTime() / 1000) * 1000
}

export function zonedTime(day, time, zone) {
  const [h, m] = time.split(":").map(Number)
  const guess = toUtcDay(day) + (h * 60 + m) * 60_000
  let ts = guess - offsetMs(new Date(guess), zone)
  const second = guess - offsetMs(new Date(ts), zone)
  if (second !== ts) ts = second
  return new Date(ts)
}


const iso = (y, m, d) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`

function nthWeekday(y, month, dow, n) {
  if (n > 0) {
    const first = iso(y, month, 1)
    return addDays(first, ((dow - weekday(first) + 7) % 7) + (n - 1) * 7)
  }
  const last = addDays(iso(month === 12 ? y + 1 : y, month === 12 ? 1 : month + 1, 1), -1)
  return addDays(last, -((weekday(last) - dow + 7) % 7))
}

function observed(day) {
  const w = weekday(day)
  if (w === 6) return addDays(day, -1)
  if (w === 0) return addDays(day, 1)
  return day
}

const holidayCache = new Map()
export function usHolidays(year) {
  if (!holidayCache.has(year)) {
    const days = [
      observed(iso(year, 1, 1)),
      nthWeekday(year, 1, 1, 3),
      nthWeekday(year, 2, 1, 3),
      nthWeekday(year, 5, 1, -1),
      observed(iso(year, 6, 19)),
      observed(iso(year, 7, 4)),
      nthWeekday(year, 9, 1, 1),
      nthWeekday(year, 10, 1, 2),
      observed(iso(year, 11, 11)),
      nthWeekday(year, 11, 4, 4),
      observed(iso(year, 12, 25)),
      observed(iso(year + 1, 1, 1)),
    ]
    holidayCache.set(year, new Set(days.filter((d) => d.startsWith(`${year}-`))))
  }
  return holidayCache.get(year)
}

export const isHoliday = (day) => usHolidays(Number(day.slice(0, 4))).has(day)

export function nextBusinessDay(day) {
  let d = day
  while (isHoliday(d) || weekday(d) === 0 || weekday(d) === 6) d = addDays(d, 1)
  return { day: d, shifted: d !== day }
}
