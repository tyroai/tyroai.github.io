import { useCityTimes } from "@/features/widgets/worldclock/useCityTimes"
import { useMinuteNow } from "@/hooks/useMinuteNow"
import { useWorldClock } from "@/hooks/useWorldClock"

export function pickAwayCity(rows, shown = []) {
  return (
    rows.find((c) => shown.includes(c.id) && !c.isHome) ??
    rows.find((c) => !c.isLocal && !c.isHome) ??
    rows.find((c) => !c.isHome) ??
    null
  )
}

export function useAwayCity(now, cityId = null) {
  const clock = useWorldClock()
  const rows = useCityTimes({ home: clock.home, cities: clock.cities, now })
  return (cityId && rows.find((c) => c.id === cityId)) || pickAwayCity(rows, clock.shown)
}

export function useClockIndicator(cityId = null) {
  const now = useMinuteNow().getTime()
  const city = useAwayCity(now, cityId)
  if (!city) return null
  return { text: city.time, sr: `${city.name} ${city.time}`, name: city.name }
}
