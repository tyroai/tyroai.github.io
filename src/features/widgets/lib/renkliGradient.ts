
type Rgb = [number, number, number]
type Lch = { l: number; c: number; h: number }

export const WHITE_MIN = 5.4

const toLinear = (v: number) => {
  const c = v / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}
const fromLinear = (v: number) => {
  const c = v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055
  return Math.round(Math.min(1, Math.max(0, c)) * 255)
}

export function hexToRgb(hex: string): Rgb | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return null
  const n = parseInt(m[1], 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

const rgbToHex = ([r, g, b]: Rgb) =>
  `#${[r, g, b].map((x) => x.toString(16).padStart(2, "0")).join("")}`

function toLch([r, g, b]: Rgb): Lch {
  const [lr, lg, lb] = [toLinear(r), toLinear(g), toLinear(b)]
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb)
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb)
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb)
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  return { l: L, c: Math.hypot(A, B), h: ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360 }
}

function linearOf({ l, c, h }: Lch): [number, number, number] {
  const a = c * Math.cos((h * Math.PI) / 180)
  const b = c * Math.sin((h * Math.PI) / 180)
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ]
}

const inGamut = (lch: Lch) => linearOf(lch).every((v) => v >= -1e-4 && v <= 1 + 1e-4)
const toRgb = (lch: Lch): Rgb => linearOf(lch).map(fromLinear) as Rgb

function clampChroma(l: number, h: number, want: number): number {
  if (inGamut({ l, c: want, h })) return want
  let [lo, hi] = [0, want]
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2
    if (inGamut({ l, c: mid, h })) lo = mid
    else hi = mid
  }
  return lo
}

const lum = ([r, g, b]: Rgb) => 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b)
export const whiteContrast = (rgb: Rgb) => 1.05 / (lum(rgb) + 0.05)

export function mutedContrast(bg: Rgb): number {
  const fg = bg.map((c) => Math.round(255 * 0.88 + c * 0.12)) as Rgb
  return (lum(fg) + 0.05) / (lum(bg) + 0.05)
}

const readable = (rgb: Rgb) => whiteContrast(rgb) >= WHITE_MIN && mutedContrast(rgb) >= 4.5

export function warmShift(h: number): number {
  if (h < 40 || h > 112) return h
  return h >= 78 ? 46 : 36 + (h - 36) * 0.4
}

const MIN_CHROMA = 0.12

export function fitStop(hex: string): string {
  const rgb = hexToRgb(hex)
  if (!rgb) return hex
  if (readable(rgb)) return rgbToHex(rgb)
  const src = toLch(rgb)
  const chromatic = src.c > 0.035
  const h = chromatic ? warmShift(src.h) : src.h
  const want = chromatic ? Math.max(src.c * 1.1, Math.min(MIN_CHROMA, src.c * 2.2)) : src.c
  const at = (l: number): Rgb => toRgb({ l, c: clampChroma(l, h, want), h })
  let [lo, hi] = [0, src.l]
  for (let i = 0; i < 22; i++) {
    const mid = (lo + hi) / 2
    if (readable(at(mid))) lo = mid
    else hi = mid
  }
  return rgbToHex(at(lo))
}

function readableOf(lch: Lch): Rgb {
  const at = (l: number): Rgb => toRgb({ l, c: clampChroma(l, lch.h, lch.c), h: lch.h })
  if (readable(at(lch.l))) return at(lch.l)
  let [lo, hi] = [0, lch.l]
  for (let i = 0; i < 22; i++) {
    const mid = (lo + hi) / 2
    if (readable(at(mid))) lo = mid
    else hi = mid
  }
  return at(lo)
}

export const SCALE = 5

const MIN_SPAN = 0.1

function mixLch(x: Lch, y: Lch, t: number): Lch {
  let dh = y.h - x.h
  if (dh > 180) dh -= 360
  if (dh < -180) dh += 360
  return { l: x.l + (y.l - x.l) * t, c: x.c + (y.c - x.c) * t, h: (x.h + dh * t + 360) % 360 }
}

const cache = new Map<string, string[]>()

export function renkliStops(swatch: readonly string[]): string[] {
  const key = swatch.join("|")
  let stops = cache.get(key)
  if (!stops) {
    let seq = swatch.slice(0, 3).map((hex) => toLch(hexToRgb(fitStop(hex)) ?? [0, 0, 0]))
    if (seq[0].l > seq[2].l) seq = [...seq].reverse()
    const raw = [seq[0], mixLch(seq[0], seq[1], 0.5), seq[1], mixLch(seq[1], seq[2], 0.5), seq[2]]
    const top = raw[4].l
    const span = Math.max(MIN_SPAN, top - raw[0].l)
    stops = raw.map((lch, k) => {
      const ramp = top - ((raw.length - 1 - k) / (raw.length - 1)) * span
      return rgbToHex(readableOf({ ...lch, l: Math.min(lch.l, ramp) }))
    })
    cache.set(key, stops)
  }
  return stops
}

export const renkliGradient = (stops: readonly string[]) =>
  `linear-gradient(150deg, ${stops.join(", ")})`
