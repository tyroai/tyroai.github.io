// Ölçek, eğri ve tik yardımcıları (d3 biçimi, küçük).
export function linear([a, b], [x, y]) {
  const k = (y - x) / (b - a || 1)
  const f = (v) => x + (v - a) * k
  f.invert = (p) => a + (p - x) / (k || 1)
  f.domain = [a, b]; f.range = [x, y]
  return f
}
/** Tarih ekseni: Date alır */
export const time = ([a, b], range) => { const l = linear([+a, +b], range); const f = (d) => l(+d); f.invert = (p) => new Date(l.invert(p)); f.domain = [a, b]; f.range = range; return f }
export function band(keys, [x, y], pad = 0.2) {
  const step = (y - x) / Math.max(1, keys.length - pad + pad * 2)
  const at = new Map(keys.map((k, i) => [k, x + step * (pad + i) - (step * pad) / 2 + (step * pad) / 2]))
  const f = (k) => at.get(k)
  f.width = step * (1 - pad); f.step = step
  return f
}
/** Yuvarlak tikler: ticks(0, 137, 4) → [0, 50, 100] */
export function ticks(a, b, n = 5) {
  const raw = (b - a) / Math.max(1, n), p = 10 ** Math.floor(Math.log10(raw || 1)), e = raw / p, step = (e >= 7.1 ? 10 : e >= 3.5 ? 5 : e >= 1.5 ? 2 : 1) * p
  const out = []
  for (let v = Math.ceil(a / step) * step; v <= b + step * 1e-6; v += step) out.push(Number(v.toPrecision(12)))
  return out
}
export const nice = (a, b, n = 5) => { const t = ticks(a, b, n), s = (t[1] ?? 1) - (t[0] ?? 0) || 1; return [Math.floor(a / s) * s, Math.ceil(b / s) * s] }
/** Tek yönlü (taşmayan) yumuşak eğri: [[x, y], …] → "M…C…" */
export function curve(pts) {
  const n = pts.length
  if (!n) return ""
  if (n < 3) return "M" + pts.map((p) => p.join(" ")).join("L")
  const dx = [], m = [], t = []
  for (let i = 0; i < n - 1; i++) { dx[i] = pts[i + 1][0] - pts[i][0]; m[i] = (pts[i + 1][1] - pts[i][1]) / (dx[i] || 1e-9) }
  t[0] = m[0]; t[n - 1] = m[n - 2]
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i])
  let d = `M${pts[0][0]} ${pts[0][1]}`
  for (let i = 0; i < n - 1; i++) d += `C${pts[i][0] + dx[i] / 3} ${pts[i][1] + (t[i] * dx[i]) / 3} ${pts[i + 1][0] - dx[i] / 3} ${pts[i + 1][1] - (t[i + 1] * dx[i]) / 3} ${pts[i + 1][0]} ${pts[i + 1][1]}`
  return d
}
export const polyline = (pts) => (pts.length ? "M" + pts.map((p) => `${p[0]} ${p[1]}`).join("L") : "")
/** Üst ve alt kenar arasındaki alan */
export const area = (top, bottom) => (top.length ? `${curve(top)}L${curve([...bottom].reverse()).slice(1)}Z` : "")
/** En yakın öğe: nearest(xs, x) → sıra */
export function nearest(xs, x) { let lo = 0, hi = xs.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (xs[m] < x) lo = m; else hi = m } return Math.abs(xs[lo] - x) <= Math.abs(xs[hi] - x) ? lo : hi }
/** Yay yolu: arc(cx, cy, r, 0..1 başlangıç, 0..1 bitiş) */
export function arc(cx, cy, r, a, b) {
  const p = (t) => [cx + r * Math.sin(2 * Math.PI * t), cy - r * Math.cos(2 * Math.PI * t)]
  if (b - a >= 0.9999) return `M${cx} ${cy - r}A${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r}`
  return `M${p(a).join(" ")}A${r} ${r} 0 ${b - a > 0.5 ? 1 : 0} 1 ${p(b).join(" ")}`
}
