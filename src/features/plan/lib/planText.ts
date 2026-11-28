type T = (key: string, vars?: Record<string, string | number>) => string

/** "2 sa 30 dk" — sıfır olan parça yazılmaz. */
export function loadText(t: T, minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h && m) return t("plan.load.hm", { h, m })
  return h ? t("plan.load.h", { h }) : t("plan.load.m", { m })
}

const cache = new Map<string, Intl.DateTimeFormat>()
function fmt(locale: string, key: string, opts: Intl.DateTimeFormatOptions) {
  const id = `${locale}|${key}`
  let f = cache.get(id)
  if (!f) cache.set(id, (f = new Intl.DateTimeFormat(locale, opts)))
  return f
}

export const clock = (d: Date, locale: string) =>
  fmt(locale, "clock", { hour: "2-digit", minute: "2-digit" }).format(d)
export const weekdayShort = (d: Date, locale: string) =>
  fmt(locale, "wd", { weekday: "short" }).format(d)
export const weekdayLong = (d: Date, locale: string) =>
  fmt(locale, "wdl", { weekday: "long" }).format(d)
export const dayLong = (d: Date, locale: string) =>
  fmt(locale, "day", { weekday: "long", day: "numeric", month: "long" }).format(d)
export const monthLong = (d: Date, locale: string) =>
  fmt(locale, "month", { month: "long", year: "numeric" }).format(d)
export const monthShort = (d: Date, locale: string) =>
  fmt(locale, "ms", { month: "short" }).format(d)
export const dayShort = (d: Date, locale: string) =>
  fmt(locale, "ds", { day: "numeric", month: "short" }).format(d)
