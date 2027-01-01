
export function nextSun(coords, now, sunTimes) {
  if (!coords) return null
  const today = sunTimes(coords.lat, coords.lon, now)
  if (!today) return null
  if (today.rise && now < today.rise) return { kind: "rise", at: today.rise }
  if (today.set && now < today.set) return { kind: "set", at: today.set }
  const tomorrow = new Date(now)
  tomorrow.setDate(tomorrow.getDate() + 1)
  const next = sunTimes(coords.lat, coords.lon, tomorrow)
  return next?.rise ? { kind: "rise", at: next.rise } : null
}

const ACTIONABLE = new Set(["thunder", "rain", "snow", "wind", "freeze", "cold", "heat", "fog"])

export const greetTip = (tip) => (tip && ACTIONABLE.has(tip) ? tip : null)
