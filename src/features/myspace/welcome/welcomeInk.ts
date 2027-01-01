import { contrast, luminance } from "@/lib/gradientInk"

export type Rgb = [number, number, number]

export const LARGE_AA = 3

export const STOPS = [0, 12, 24, 48, 72, 88, 100]
const TARGET_Y = [0.56, 0.4, 0.285, 0.255, 0.222, 0.2, 0.18]
const BAND = [2, 3, 4]
const BASE_ALPHA = 0.84
const MIN_BASE = 3.05

export interface WelcomeInk {
  scheme: "duo" | "light"
  base: string
  mark: string
  stops: string[]
  band: Rgb[]
}

const WHITE: Rgb = [255, 255, 255]
const BLACK: Rgb = [0, 0, 0]

export const mixRgb = (a: Rgb, b: Rgb, t: number): Rgb =>
  [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t)) as Rgb

const css = ([r, g, b]: Rgb, alpha = 1): string =>
  alpha >= 1 ? `rgb(${r} ${g} ${b})` : `rgb(${r} ${g} ${b} / ${alpha})`

export const over = (fg: Rgb, alpha: number, bg: Rgb): Rgb => mixRgb(bg, fg, alpha)

function along(path: Rgb[], target: number): Rgb {
  for (let i = 0; i < path.length - 1; i++) {
    const [a, b] = [path[i], path[i + 1]]
    const ya = luminance(a) - target
    if (ya === 0) return a
    if (ya * (luminance(b) - target) > 0) continue
    let [lo, hi] = [0, 1]
    for (let k = 0; k < 20; k++) {
      const mid = (lo + hi) / 2
      if ((luminance(mixRgb(a, b, mid)) - target) * ya > 0) lo = mid
      else hi = mid
    }
    return mixRgb(a, b, hi)
  }
  return path[path.length - 1]
}

function tonalBase(band: Rgb[]): Rgb {
  const worst = (c: Rgb) => Math.min(...band.map((bg) => contrast(over(c, BASE_ALPHA, bg), bg)))
  const mid = band[1]
  let [lo, hi] = [0, 1]
  for (let k = 0; k < 20; k++) {
    const t = (lo + hi) / 2
    if (worst(mixRgb(mid, BLACK, t)) >= MIN_BASE) hi = t
    else lo = t
  }
  return mixRgb(mid, BLACK, hi)
}

export function welcomeInk(from: Rgb, via: Rgb, to: Rgb, deep: Rgb): WelcomeInk {
  if (luminance(to) < 0.02 && luminance(via) < 0.02) {
    const band = [via, via, from]
    const dim = [0.78, 0.86].find(
      (a) => Math.min(...band.map((bg) => contrast(over(WHITE, a, bg), bg))) >= LARGE_AA,
    )
    return {
      scheme: "light",
      base: css(WHITE, dim ?? 0.86),
      mark: css(WHITE),
      stops: [to, to, via, via, via, from, from].map((c) => css(c)),
      band,
    }
  }
  const path = [WHITE, to, via, from, deep, BLACK]
  const stops = TARGET_Y.map((y) => along(path, y))
  const band = BAND.map((i) => stops[i])
  return {
    scheme: "duo",
    base: css(tonalBase(band), BASE_ALPHA),
    mark: css(WHITE),
    stops: stops.map((c) => css(c)),
    band,
  }
}
