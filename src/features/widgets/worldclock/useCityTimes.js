import { useMemo } from "react"
import { useLocale } from "@/hooks/useLocale"
import { browserTimeZone } from "@/lib/graph"
import { getDateTimeFormat } from "@/lib/intl-cache"
import {
  cityName,
  cityPeriod,
  dayDiff,
  offsetLabel,
  offsetMinutes,
  orderCities,
  wallClock,
} from "@/lib/worldClock"

const TIME = (timeZone) => ({
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone,
  numberingSystem: "latn",
})
const DATE = (timeZone) => ({
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone,
  calendar: "gregory",
  numberingSystem: "latn",
})
const DATE_SHORT = (timeZone) => ({
  day: "numeric",
  month: "short",
  timeZone,
  calendar: "gregory",
  numberingSystem: "latn",
})

export function pickSpread(list, n) {
  if (list.length <= n) return list
  const distinct = list.filter(
    (c, i) => c.offset !== "±0" && list.findIndex((x) => x.offset === c.offset) === i,
  )
  const pool = distinct.length >= n ? distinct : list
  if (n === 1) return [pool[0]]
  return Array.from({ length: n }, (_, i) => pool[Math.round((i * (pool.length - 1)) / (n - 1))])
}

export function pickShown(list, shown, n) {
  if (!shown?.length) return pickSpread(list, n)
  return list.filter((c) => shown.includes(c.id)).slice(0, n)
}

export const utcLabel = (minutes) => (minutes ? `UTC${offsetLabel(minutes)}` : "UTC")

export function useCityTimes({ home, cities, now }) {
  const { locale } = useLocale()
  return useMemo(() => {
    const date = new Date(now)
    const ordered = orderCities(cities, home, date)
    const homeCity = ordered.find((c) => c.id === home) ?? ordered[0]
    if (!homeCity) return []
    const homeOff = offsetMinutes(homeCity.tz, date)
    const local = browserTimeZone()
    return ordered.map((city) => {
      const w = wallClock(city.tz, date)
      const off = offsetMinutes(city.tz, date)
      return {
        id: city.id,
        name: cityName(city, locale),
        isHome: city.id === homeCity.id,
        isLocal: city.tz === local,
        time: getDateTimeFormat(locale, TIME(city.tz)).format(date),
        date: getDateTimeFormat(locale, DATE(city.tz)).format(date),
        dateShort: getDateTimeFormat(locale, DATE_SHORT(city.tz)).format(date),
        h: w.h,
        mi: w.mi,
        period: cityPeriod(city.cc, w),
        night: w.h < 6 || w.h >= 18,
        offset: offsetLabel(off - homeOff),
        utc: utcLabel(off),
        dayShift: dayDiff(city.tz, homeCity.tz, date),
      }
    })
  }, [home, cities, now, locale])
}
