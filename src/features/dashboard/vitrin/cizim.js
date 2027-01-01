// Vitrin çizimlerinin ortak aletleri: tohumlu rastgelelik, yumuşak eğri, düğüm önbelleği.
export const mix = (a, b, k) => a + (b - a) * k
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
/** 0 → 1, iki ucu yumuşak. */
export const smooth = (k) => k * k * (3 - 2 * k)
/** `t` saniyesinde `a`da başlayıp `b`de biten geçiş (0 → 1). */
export const span = (t, a, b) => smooth(clamp((t - a) / (b - a)))

export function rng(seed) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}
/** Ortası 0 olan çan eğrisi. */
export const bell = (r) => (r() + r() + r() + r() - 2) * 1.2

const f = (n) => Math.round(n * 10) / 10

/** Noktalardan geçen yumuşak eğri (Catmull-Rom). `close`: kapalı halka. */
export function curve(p, close = false) {
  const n = p.length
  const at = close ? (i) => p[(i + n) % n] : (i) => p[clamp(i, 0, n - 1)]
  let d = `M${f(p[0][0])} ${f(p[0][1])}`
  for (let i = 0; i < (close ? n : n - 1); i++) {
    const a = at(i - 1)
    const b = at(i)
    const c = at(i + 1)
    const e = at(i + 2)
    d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`
  }
  return close ? `${d}Z` : d
}

/** İplik: duraklar arasında yatay çıkıp yatay giren eğri. */
export function thread(p) {
  let d = `M${f(p[0][0])} ${f(p[0][1])}`
  for (let i = 1; i < p.length; i++) {
    const [x0, y0] = p[i - 1]
    const [x1, y1] = p[i]
    const h = (x1 - x0) * 0.5
    d += `C${f(x0 + h)} ${f(y0)} ${f(x1 - h)} ${f(y1)} ${f(x1)} ${f(y1)}`
  }
  return d
}

/** Aynı ipliğin `u` (0 → 1, duraklar eşit payla) noktası ve eğimi. */
export function onThread(p, u) {
  const s = clamp(u, 0, 0.9999) * (p.length - 1)
  const i = Math.floor(s)
  const q = s - i
  const [x0, y0] = p[i]
  const [x1, y1] = p[i + 1]
  const e = smooth(q)
  const slope = (6 * q * (1 - q) * (y1 - y0)) / (x1 - x0 || 1)
  return [mix(x0, x1, q), mix(y0, y1, e), (Math.atan(slope) * 180) / Math.PI]
}

/** Çizimin `data-p` düğümleri, bir kez toplanır. */
export function nodes(svg) {
  if (!svg.tyroNodes) {
    svg.tyroNodes = {}
    for (const el of svg.querySelectorAll("[data-p]")) svg.tyroNodes[el.dataset.p] = el
  }
  return svg.tyroNodes
}
export const set = (el, name, value) => el?.setAttribute(name, value)
