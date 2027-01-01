import { useLocale } from "@/hooks/useLocale"
import { getNumberFormat } from "@/lib/intl-cache"
import { cardSkyOf } from "@/lib/weatherSky"

export const SOURCE_URL = "https://www.met.no/en/free-meteorological-data"

export const OPTS_HOUR = { hour: "numeric" }

export const OPTS_TIME = { hour: "2-digit", minute: "2-digit" }

export const OPTS_WEEKDAY = { weekday: "short" }

export const OPTS_DAY = { day: "numeric", month: "short" }

export const OPTS_DAY_LONG = { weekday: "long", day: "numeric", month: "long" }

const OPTS_INT = { maximumFractionDigits: 0 }

const OPTS_MM = { maximumFractionDigits: 1 }

const OPTS_MM_UNIT = {
  style: "unit",
  unit: "millimeter",
  unitDisplay: "short",
  maximumFractionDigits: 1,
}

const OPTS_PCT = { style: "percent", maximumFractionDigits: 0 }

export const RAIN_ON_SKY = "text-[#7CC2FF]"

export const RAIN_ON_CARD = "text-sky-700 dark:text-sky-400"

export function useWeatherFormat() {
  const { locale } = useLocale()
  const int = getNumberFormat(locale, OPTS_INT)
  const mm = getNumberFormat(locale, OPTS_MM)
  const mmUnit = getNumberFormat(locale, OPTS_MM_UNIT)
  const pct = getNumberFormat(locale, OPTS_PCT)
  return {
    temp: (n) => (Number.isFinite(n) ? `${int.format(n)}°` : "—"),
    num: (n) => int.format(n),
    dec: (n) => mm.format(n),
    mm: (n) => mmUnit.format(n).replace(/ /g, "\u00a0"),
    pct: (n) => pct.format(n / 100),
  }
}

export const condKey = (kind, night) =>
  kind === "clear" && night ? "myspace.weather.c.clearNight" : `myspace.weather.c.${kind}`

export const skyAttrs = (kind, night) => ({
  "data-weather": cardSkyOf(kind),
  "data-time": night ? "night" : "day",
})

export const OPTS_CARD_TIME_12 = { hour: "numeric", minute: "2-digit" }
