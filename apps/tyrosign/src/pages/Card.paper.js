// Kâğıt: lif, kabartma ve yaldız gerçek yüzey eğiminden gelir. Her yüz için renk + eğim (normal) + metal haritası üretilir.
import { rng } from "@tyro/ui"
import { mix, pal } from "../brand/index.js"
import { toCanvas } from "../export/raster.js"
import { plateName, split } from "./Card.plate.js"

const N = 512, GRAIN = {}
/** Döşenebilen lif yüksekliği: octaves [ızgara, ağırlık] */
const KIND = { mat: { o: [[40, 0.5], [110, 0.7], [240, 0.5]], fibre: 900, k: 1.5 }, kabartma: { o: [[34, 0.7], [70, 1], [150, 0.8], [250, 0.3]], fibre: 700, k: 1.55 }, yaldiz: { o: [[60, 0.4], [180, 0.4]], fibre: 200, k: 0.75 } }
function grain(kind) {
  if (GRAIN[kind]) return GRAIN[kind]
  const { o, fibre } = KIND[kind], r = rng(`kagit:${kind}`), h = new Float32Array(N * N)
  for (const [f, a] of o) {
    const g = Float32Array.from({ length: f * f }, () => r() * 2 - 1), s = (t) => t * t * (3 - 2 * t)
    for (let y = 0; y < N; y++) { const v = (y / N) * f, y0 = v | 0, ty = s(v - y0), y1 = (y0 + 1) % f; for (let x = 0; x < N; x++) { const u = (x / N) * f, x0 = u | 0, tx = s(u - x0), x1 = (x0 + 1) % f, p = g[y0 * f + x0], q = g[y1 * f + x0]; h[y * N + x] += a * (p + (g[y0 * f + x1] - p) * tx + (q + (g[y1 * f + x1] - q) * tx - p - (g[y0 * f + x1] - p) * tx) * ty) } }
  }
  for (let k = 0; k < fibre; k++) { let x = r() * N, y = r() * N, a = r() * 7; const z = r.between(0.2, 0.7), len = r.int(14, 60), c = r.between(-0.05, 0.05); for (let i = 0; i < len; i++) { h[((y | 0) & (N - 1)) * N + ((x | 0) & (N - 1))] += z * Math.sin((i / len) * Math.PI); x += Math.cos(a); y += Math.sin(a); a += c } }
  return (GRAIN[kind] = h)
}
/** Kutu bulanıklığı (iki yön, iki tur): kalıbın kâğıda gömülen kenarı */
function soften(src, w, h, r) {
  let a = src, b = new Float32Array(src.length); const k = 1 / (2 * r + 1)
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < h; y++) { let s = 0; const o = y * w; for (let x = -r; x <= r; x++) s += a[o + Math.min(w - 1, Math.max(0, x))]; for (let x = 0; x < w; x++) { b[o + x] = s * k; s += a[o + Math.min(w - 1, x + r + 1)] - a[o + Math.max(0, x - r)] } }
    const c = pass ? a : new Float32Array(src.length)
    for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += b[Math.min(h - 1, Math.max(0, y)) * w + x]; for (let y = 0; y < h; y++) { c[y * w + x] = s * k; s += b[Math.min(h - 1, y + r + 1) * w + x] - b[Math.max(0, y - r) * w + x] } }
    a = c
  }
  return a
}
const make = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c }
/** Yaldızın metali: işaretin kendi rengi (yoksa paletin vurgusu), ışıkta açılan */
export const foilOf = (palette, tone) => mix(tone ?? pal(palette).accent, "#ffdcb8", 0.14)

/** Yüz → { color, normal, metal|null (yaldızın basıldığı yer), relief } tuvaller. relief: arka yüze ters geçen kabartma */
export async function faceMaps(svg, i, { w = 2040, relief = null } = {}) {
  const h = Math.round((w * 55) / 85), paper = i.paper, foil = paper === "yaldiz", press = paper === "kabartma", cut = foil || press ? split(svg, { name: plateName(i), over: foil }) : null
  const color = await toCanvas(cut ? cut.ink : svg, w, h), k = w / 2040, g = grain(paper), hill = new Float32Array(w * h), out = { color, metal: null, relief: null }
  if (cut) {
    const px = (await toCanvas(cut.plate, w, h)).getContext("2d").getImageData(0, 0, w, h).data, m = new Float32Array(w * h)
    let any = 0; for (let q = 0; q < m.length; q++) { m[q] = px[q * 4] / 255; any += m[q] }
    if (any > 40) {
      const soft = soften(m, w, h, Math.max(1, Math.round((press ? 5 : 2) * k)))
      for (let q = 0; q < m.length; q++) hill[q] = soft[q] * (press ? 34 : -4)
      if (press) out.relief = soft
      if (foil) { const metal = make(w, h), y = metal.getContext("2d"), o = y.createImageData(w, h); for (let q = 0; q < m.length; q++) { const p = q * 4; o.data[p] = o.data[p + 1] = o.data[p + 2] = m[q] * 255; o.data[p + 3] = 255 } y.putImageData(o, 0, 0); out.metal = metal; out.foil = foilOf(i.palette, cut.tone) }
    }
  }
  if (relief) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) hill[y * w + x] -= relief[y * w + (w - 1 - x)] * 12
  const amp = KIND[paper].k, normal = make(w, h), y2 = normal.getContext("2d"), o = y2.createImageData(w, h), M = N - 1
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const q = y * w + x, gx = x & M, gy = (y & M) * N, dx = (g[gy + ((gx + 1) & M)] - g[gy + ((gx - 1) & M)]) * amp + (hill[x < w - 1 ? q + 1 : q] - hill[x ? q - 1 : q]) * k, dy = (g[((y + 1) & M) * N + gx] - g[((y - 1) & M) * N + gx]) * amp + (hill[y < h - 1 ? q + w : q] - hill[y ? q - w : q]) * k
    const nx = -dx * 0.16, ny = dy * 0.16, l = 1 / Math.sqrt(nx * nx + ny * ny + 1), p = q * 4
    o.data[p] = (nx * l * 0.5 + 0.5) * 255; o.data[p + 1] = (ny * l * 0.5 + 0.5) * 255; o.data[p + 2] = (l * 0.5 + 0.5) * 255; o.data[p + 3] = 255
  }
  y2.putImageData(o, 0, 0); out.normal = normal
  return out
}
/** Kenar: mat kartta boyalı, kabartmada içi renkli üç kat pamuk, yaldızda metal */
export function edgeOf(i) {
  const p = pal(i.palette), c = make(4, 32), x = c.getContext("2d"), base = mix(p.ground, "#ffffff", 0.2)
  x.fillStyle = i.paper === "yaldiz" ? foilOf(i.palette) : i.paper === "mat" ? p.accent : base; x.fillRect(0, 0, 4, 32)
  if (i.paper === "kabartma") { x.fillStyle = p.accent; x.fillRect(0, 11, 4, 10) }
  return { canvas: c, foil: foilOf(i.palette), metal: i.paper === "yaldiz", thick: { mat: 0.085, kabartma: 0.14, yaldiz: 0.1 }[i.paper] ?? 0.085 }
}
