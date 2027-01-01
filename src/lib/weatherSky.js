
export const TEMP_STOPS = [
  [-20, "#5E4FD8"],
  [-10, "#3D63E0"],
  [0, "#2E8FEA"],
  [6, "#1FB6D6"],
  [12, "#2DC59A"],
  [17, "#8CCF4D"],
  [21, "#F2CD3C"],
  [26, "#F7A13A"],
  [31, "#F06A35"],
  [36, "#DD3B3B"],
  [42, "#B0244E"],
]

const toRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))

export function tempColor(t) {
  const first = TEMP_STOPS[0]
  const last = TEMP_STOPS[TEMP_STOPS.length - 1]
  if (!(t > first[0])) return first[1]
  if (t >= last[0]) return last[1]
  for (let i = 1; i < TEMP_STOPS.length; i++) {
    const [t1, h1] = TEMP_STOPS[i]
    if (t <= t1) {
      const [t0, h0] = TEMP_STOPS[i - 1]
      const p = (t - t0) / (t1 - t0)
      const a = toRgb(h0)
      const b = toRgb(h1)
      return `rgb(${a.map((v, j) => Math.round(v + (b[j] - v) * p)).join(" ")})`
    }
  }
  return last[1]
}

export function tempTrack(lo, hi) {
  const span = Math.max(1, hi - lo)
  const pct = (t) => `${(((t - lo) / span) * 100).toFixed(2)}%`
  const stops = [`${tempColor(lo)} 0%`]
  for (const [t, h] of TEMP_STOPS) if (t > lo && t < hi) stops.push(`${h} ${pct(t)}`)
  stops.push(`${tempColor(hi)} 100%`)
  return `linear-gradient(90deg, ${stops.join(", ")})`
}

export function cardSkyOf(kind) {
  if (kind === "clear") return "sunny"
  if (kind === "partly" || kind === "cloudy") return "cloudy"
  if (kind === "fog") return "fog"
  if (kind === "snow") return "snow"
  if (kind === "thunder") return "storm"
  return "rain"
}

export const cardSunlit = (kind) => kind === "clear" || kind === "partly"
