import { EXTRA_CITIES, HOME_CITY, OFFICE_CITIES } from "@/data/worldCities"

const TRAVEL = /(^|[^\p{L}])(seyahat|yolculu|uçuş|ucus|iş gezi|travel|trip|flight)/iu
const VENUE = /(^|[^\p{L}])(ziyaret|fuar|otel|visit|fair|hotel)/iu
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

const CITIES = [...OFFICE_CITIES, ...EXTRA_CITIES].map((c) => {
  const names = [
    ...new Set(
      Object.values(c.names ?? {})
        .filter(Boolean)
        .map((n) => escape(String(n).toLocaleLowerCase("tr"))),
    ),
  ]
  return { c, re: new RegExp(`(^|[^\\p{L}])(${names.join("|")})(?=$|[^\\p{L}])`, "u") }
})

export function cityIn(text, skip = null) {
  const s = String(text ?? "").toLocaleLowerCase("tr")
  if (!s) return null
  return CITIES.find(({ c, re }) => c.id !== skip && re.test(s))?.c ?? null
}

export function isTripEvent(e, home = HOME_CITY) {
  const text = `${e.subject ?? ""} ${e.location ?? ""}`
  const has = (re) => re.test(text) || re.test(text.toLocaleLowerCase("tr"))
  if (has(TRAVEL)) return true
  const away = cityIn(text, home)
  if (has(VENUE)) return Boolean(away)
  const multiDay = e.isAllDay && e.end - e.start > 86_400_000 && e.location
  return Boolean(multiDay && (away || !cityIn(text)))
}

export function upcomingTrips(events, now, days = 21) {
  const from = new Date(now)
  const to = new Date(from.getTime() + days * 86_400_000)
  const seen = new Set()
  return (events ?? [])
    .filter((e) => !e.owner && e.myResponse !== "declined" && e.end > from && e.start < to)
    .filter(isTripEvent)
    .filter((e) => {
      const key = e.seriesMasterId ?? e.id
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    .sort((a, b) => a.start - b.start)
    .map((e) => {
      const text = `${e.location} ${e.subject}`
      return { ...e, city: cityIn(text, HOME_CITY) ?? cityIn(text) }
    })
}
