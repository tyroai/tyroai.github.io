import { useEffect, useState } from "react"
import { useLocale } from "@/hooks/useLocale"

const ZONES = [
  { id: "ist", zone: "Europe/Istanbul" },
  { id: "chi", zone: "America/Chicago" },
]

function useMinuteTick() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    let timer
    const schedule = () => {
      timer = setTimeout(() => {
        setNow(new Date())
        schedule()
      }, 60_000 - (Date.now() % 60_000) + 50)
    }
    schedule()
    return () => clearTimeout(timer)
  }, [])
  return now
}

export function MarketClocks() {
  const { t, locale } = useLocale()
  const now = useMinuteTick()
  return ZONES.map(({ id, zone }) => {
    const time = new Intl.DateTimeFormat(locale, { timeZone: zone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(now)
    const full = new Intl.DateTimeFormat(locale, {
      timeZone: zone, day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZoneName: "short",
    }).format(now)
    return (
      <span key={id} className="cbot-ds-clock" title={`${t(`cbot.clock.${id}`)} · ${full}`}>
        <span className="cbot-ds-clock-city">{t(`cbot.clock.${id}.short`)}</span>
        <span className="num">{time}</span>
      </span>
    )
  })
}
