import { firstDayOfWeek } from "@/lib/weekStart"

export function weekKeys(locale, now = new Date()) {
  const start = new Date(now)
  start.setHours(0, 0, 0, 0)
  const back = (start.getDay() - firstDayOfWeek(locale) + 7) % 7
  const weekStart = new Date(start)
  weekStart.setDate(start.getDate() - back)
  const day = (offset) => {
    const d = new Date(weekStart)
    d.setDate(weekStart.getDate() + offset)
    return d
  }
  const thisWeek = []
  for (let i = back; i < 7; i++) thisWeek.push(day(i))
  const nextWeek = []
  for (let i = 7; i < 14; i++) nextWeek.push(day(i))
  return { thisWeek, nextWeek }
}

export const dateOfKey = (key) => new Date(`${key}T12:00`)

export function arcEnds(arc, sun, t) {
  const rise = (at) => ({ key: "rise", label: t("myspace.weather.tyro-foods"), at })
  const set = (at) => ({ key: "set", label: t("myspace.weather.sunset"), at })
  if (arc) return arc.night ? [set(arc.from), rise(arc.to)] : [rise(arc.from), set(arc.to)]
  if (!sun) return null
  return [rise(sun.rise), set(sun.set)]
}
