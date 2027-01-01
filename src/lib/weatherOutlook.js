import { upcomingHours } from "@/lib/weather"


export const WET_MM = 0.3
const GOING_MM = 0.1
export const LOOKAHEAD_H = 12
export const DROP_C = 6
const HEADER_MS = 3 * 3_600_000

export function weatherOutlook(hourly, now = Date.now()) {
  const hours = upcomingHours(hourly, now)
  if (!hours.length) return null
  const wet = hours.findIndex((h, i) => i < LOOKAHEAD_H && h.precip >= WET_MM)
  if (wet >= 0) {
    let end = wet
    while (end + 1 < hours.length && hours[end + 1].precip >= GOING_MM) end += 1
    const what = hours[wet].kind === "snow" ? "snow" : "rain"
    const dry = hours[end + 1] ?? null
    if (wet === 0) return dry ? { type: "until", what, at: dry.at } : { type: "long", what }
    return { type: "soon", what, at: hours[wet].at, hours: end - wet + 1, long: !dry }
  }
  const window = hours.slice(0, LOOKAHEAD_H).filter((h) => Number.isFinite(h.temp))
  if (window.length < 2) return null
  const low = window.reduce((a, b) => (b.temp < a.temp ? b : a))
  const by = window[0].temp - low.temp
  return by >= DROP_C ? { type: "drop", by, at: low.at } : null
}

export function rainNear(outlook, now = Date.now()) {
  if (!outlook || outlook.type === "drop") return false
  return outlook.type !== "soon" || outlook.at.getTime() - now <= HEADER_MS
}

export function dropPart(at) {
  const h = at.getHours()
  if (h >= 17 && h <= 21) return "evening"
  if (h >= 22 || h <= 5) return "night"
  return "at"
}
