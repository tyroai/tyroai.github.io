
const FIXED = [
  { id: "newYear", month: 1, day: 1 },
  { id: "sovereignty", month: 4, day: 23 },
  { id: "labour", month: 5, day: 1 },
  { id: "youth", month: 5, day: 19 },
  { id: "democracy", month: 7, day: 15 },
  { id: "victory", month: 8, day: 30 },
  { id: "republic", month: 10, day: 29 },
]

const RELIGIOUS = {
  2025: [
    { id: "ramadan", start: "2025-03-30", days: 3 },
    { id: "sacrifice", start: "2025-06-06", days: 4 },
  ],
  2026: [
    { id: "ramadan", start: "2026-03-20", days: 3 },
    { id: "sacrifice", start: "2026-05-27", days: 4 },
  ],
  2027: [
    { id: "ramadan", start: "2027-03-09", days: 3 },
    { id: "sacrifice", start: "2027-05-16", days: 4 },
  ],
}

const pad = (n) => String(n).padStart(2, "0")
export const isoOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

function addDays(iso, n) {
  const [y, m, d] = iso.split("-").map(Number)
  return isoOf(new Date(y, m - 1, d + n))
}

export function specialDaysOfYear(year) {
  const out = FIXED.map((f) => {
    const iso = `${year}-${pad(f.month)}-${pad(f.day)}`
    return { id: f.id, from: iso, to: iso, dates: [iso], religious: false }
  })
  for (const r of RELIGIOUS[year] ?? []) {
    const dates = Array.from({ length: r.days }, (_, i) => addDays(r.start, i))
    out.push({ id: r.id, from: dates[0], to: dates[dates.length - 1], dates, religious: true })
  }
  return out.sort((a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : 0))
}

export function hasReligiousData(year) {
  return Boolean(RELIGIOUS[year])
}

export function upcomingSpecialDays(fromIso, limit = 24) {
  const year = Number(fromIso.slice(0, 4))
  const pool = [...specialDaysOfYear(year), ...specialDaysOfYear(year + 1)]
  return pool.filter((s) => s.to >= fromIso).slice(0, limit)
}
