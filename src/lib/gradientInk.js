
function channel(c) {
  const v = c / 255
  return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
}

export function luminance([r, g, b]) {
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

export function readBrandStops(tokens = ["--brand-from", "--brand-via"], el = null) {
  if (typeof document === "undefined") return null
  try {
    const root = getComputedStyle(el ?? document.documentElement)
    const canvas = document.createElement("canvas")
    canvas.width = 1
    canvas.height = 1
    const ctx = canvas.getContext("2d", { willReadFrequently: true })
    if (!ctx) return null
    const out = []
    for (const token of tokens) {
      const raw = root.getPropertyValue(token).trim()
      if (!raw) return null
      ctx.clearRect(0, 0, 1, 1)
      ctx.fillStyle = "#000"
      ctx.fillStyle = raw
      ctx.fillRect(0, 0, 1, 1)
      const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
      out.push([r, g, b])
    }
    return out
  } catch {
    return null
  }
}

export const DARK_INK = [15, 26, 42]

function mix(a, b, t) {
  return a.map((v, i) => Math.round(v + (b[i] - v) * t))
}

export function gradientInk(stops = readBrandStops()) {
  return inkReport(stops).ink
}

export function inkReport(stops = readBrandStops()) {
  if (!stops || stops.length < 2) return { ink: "light", worst: null }
  const [from, via] = stops
  const samples = [from, mix(from, via, 0.5), via]
  const white = [255, 255, 255]
  const worstWhite = Math.min(...samples.map((s) => contrast(white, s)))
  const worstDark = Math.min(...samples.map((s) => contrast(DARK_INK, s)))
  return worstDark > worstWhite
    ? { ink: "dark", worst: worstDark }
    : { ink: "light", worst: worstWhite }
}

export const SHADE_BELOW = 3.5

export const HERO_SHADE =
  "relative before:pointer-events-none before:absolute before:-inset-4 before:-z-10 before:rounded-[2rem] before:blur-[28px] group-data-[shade=light]/herocard:before:bg-[color-mix(in_oklch,var(--brand-from),black_45%)] group-data-[shade=light]/herocard:before:opacity-50 group-data-[shade=dark]/herocard:before:bg-white group-data-[shade=dark]/herocard:before:opacity-30"

export const HERO_INK = Object.freeze({ light: "#ffffff", dark: "rgb(15 26 42)" })
