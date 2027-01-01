// 3B karalar, üç biçimde. `sade`: kıyıdan yükselen gövde ve dağlar. `tas`: altıgen taşlar. `igne`: ince çubuklardan kalın bir levha (Franchise'ın Ağ haritası gibi);
// veri olan yer kabarır ve renklenir. Köşe rengi yerine [ton sırası, duvar payı] taşınır; rengi gölgelendirici koyar.
import { BufferAttribute, BufferGeometry, DataTexture, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, RedFormat, ShapeUtils, UnsignedByteType, Vector2 } from "three"
import { BOARD } from "./look.js"
import { border, glow, mask, onLand, RANGES, ridge, RINGS, rnd, tall } from "./relief.js"

/** Üçgen biriktirici: t = ton sırası, wall = duvar payı (0–1). Diziler dolunca ikiye katlanır */
class Bag {
  n = 0; pos = new Float32Array(9000); nor = new Float32Array(9000); tint = new Float32Array(9000)
  put(p, n, t, wall = 0) {
    const i = this.n * 3
    if (i + 3 > this.pos.length) for (const k of ["pos", "nor", "tint"]) { const big = new Float32Array(this[k].length * 2); big.set(this[k]); this[k] = big }
    const { pos, nor, tint } = this; pos[i] = p[0]; pos[i + 1] = p[1]; pos[i + 2] = p[2]; nor[i] = n[0]; nor[i + 1] = n[1]; nor[i + 2] = n[2]; tint[i] = t; tint[i + 1] = wall; this.n++
  }
  tri(a, b, c, t, wall = 0) { const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]), m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], s = m[1] < 0 ? -1 : 1, l = (Math.hypot(...m) || 1) * s, n = m.map((v) => v / l); for (const p of s < 0 ? [a, c, b] : [a, b, c]) this.put(p, n, t, wall) }
  /** Yere paralel dışbükey çokgen */
  top(q, y, t) { for (let i = 1; i < q.length - 1; i++) for (const p of [q[0], q[i], q[i + 1]]) this.put([p[0], y, p[1]], [0, 1, 0], t) }
  side([a, b], n, y0, y1, t, wall = 1) { for (const [p, y] of [[a, y1], [b, y1], [b, y0], [a, y1], [b, y0], [a, y0]]) this.put([p[0], y, p[1]], n, t, wall) }
  done() { const g = new BufferGeometry(); for (const [k, name] of [["pos", "position"], ["nor", "normal"], ["tint", "color"]]) g.setAttribute(name, new BufferAttribute(this[k].slice(0, this.n * 3), 3)); return g }
}
let BODY = null
/** Kıyıdan kesilen gövde: { top, wall } ayrı; yükseklik 1, sahne ölçekler */
export function landBody() {
  if (BODY) return BODY
  const top = new Bag(), wall = new Bag()
  for (const q of RINGS) {
    for (const [a, b, c] of ShapeUtils.triangulateShape(q.map((p) => new Vector2(p[0], p[1])), [])) for (const i of [a, c, b]) top.put([q[i][0], 1, q[i][1]], [0, 1, 0], 0)
    q.forEach((p, i) => { const n = q[(i + 1) % q.length], dx = n[0] - p[0], dy = n[1] - p[1], l = Math.hypot(dx, dy) || 1; wall.side([p, n], [dy / l, 0, -dx / l], 0, 1, 0) })
  }
  return (BODY = { top: top.done(), wall: wall.done() })
}
/** Kıyı çizgisi parçaları [x, y, z, x, y, z…]: levhanın kesik kenarı kıyı değildir */
export const coastLines = (h) => RINGS.flatMap((q) => q.flatMap((p, i) => { const n = q[(i + 1) % q.length]; return border(p) && border(n) ? [] : [p[0], h, p[1], n[0], h, n[1]] }))

/** Tepeler. fine: bölgeye yaklaşılınca küçülür ve çoğalır, iri taşlar gibi durmaz */
export function peaks(fine = false) {
  const bag = new Bag(), K = 6; let n = 0
  for (const { way, count: few, size: big } of RANGES) {
    const count = fine ? few * 9 : Math.round(few * 1.7), size = fine ? big * 0.34 : big * 0.8, spread = fine ? big * 3.2 : big * 2.4
    const len = way.slice(1).map((p, i) => Math.hypot(p[0] - way[i][0], p[1] - way[i][1])), all = len.reduce((a, b) => a + b, 0)
    for (let i = 0; i < count; i++) {
      let d = ((i + 0.5) / count) * all, j = 0; while (j < len.length - 1 && d > len[j]) d -= len[j++]
      const t = d / len[j], x = way[j][0] + (way[j + 1][0] - way[j][0]) * t + (rnd(++n) - 0.5) * spread, y = way[j][1] + (way[j + 1][1] - way[j][1]) * t + (rnd(++n) - 0.5) * spread
      if (!onLand(x, y)) continue
      const r = (1.15 + rnd(++n) * 0.75) * size, h = (1.3 + rnd(++n) * 1.1) * size, foot = Array.from({ length: K }, (_, q) => { const a = ((q + rnd(n + q) * 0.5) / K) * 6.283, e = r * (0.8 + rnd(n + q + 9) * 0.4); return [x + Math.cos(a) * e, 0, y + Math.sin(a) * e] }), top = [x + (rnd(n + 3) - 0.5) * r * 0.4, h, y + (rnd(n + 4) - 0.5) * r * 0.4], snow = big > 0.7 && h > (fine ? 0.5 : 1.3), at = (p) => p.map((v, q) => v + (top[q] - v) * 0.55)
      foot.forEach((p, q) => { const o = foot[(q + 1) % K]; if (!snow) return bag.tri(p, o, top, 4); bag.tri(p, o, at(o), 4); bag.tri(p, at(o), at(p), 4); bag.tri(at(p), at(o), top, 3) })
      n += K
    }
  }
  return bag.done()
}

/** Altıgen taşlar: merkezi karada olan her hücreye bir taş; dağda yükselir, tonu açılır. Yalnız bakana dönük üç yüzü vardır */
export function stones([x0, y0, x1, y1], p) {
  const bag = new Bag(), dy = p * 0.866, r = (p / Math.sqrt(3)) * 0.9, six = Array.from({ length: 6 }, (_, i) => [Math.sin((i / 6) * 6.2832) * r, Math.cos((i / 6) * 6.2832) * r]), land = mask([x0, y0, x1, y1], p / 4)
  let row = 0
  for (let y = y0; y < y1; y += dy, row++) for (let x = x0 + (row % 2) * p * 0.5; x < x1; x += p) {
    if (!land.at(x, y)) continue
    const m = ridge(x, y, 3.2), k = rnd(x * 3.1 + y * 7.7), h = 0.8 + m * 2.3 + k * 0.35, tone = m > 0.85 ? 4 : m > 0.55 ? 3 : m > 0.25 ? 2 : k > 0.72 ? 1 : 0, q = six.map(([a, b]) => [x + a, y + b])
    bag.top(q, h, tone)
    for (const i of [5, 0, 1]) { const a = q[i % 6], b = q[(i + 1) % 6]; if (b[1] + a[1] < y * 2) continue; const nx = a[1] - b[1], ny = b[0] - a[0], l = Math.hypot(nx, ny) || 1; bag.side([a, b], [Math.abs(nx / l) * Math.sign(a[0] + b[0] - 2 * x), 0, Math.abs(ny / l)], 0, h, tone, 0.6) }
  }
  return bag.done()
}

// ── İğneler ──
const SUN = [-0.82, -0.57], STEPS = [1, 2, 3, 4, 6], SIX = [[1, 0], [-1, 0], [0.5, 0.866], [-0.5, 0.866], [0.5, -0.866], [-0.5, -0.866]]
/** Tek iğne: gövde ve kubbe. y: 0 dip, 1 tepe; cap: kubbenin tepeden taşan payı (yarıçap cinsinden) */
function needle(K = 8) {
  const pos = [], nor = [], cap = [], RG = [[1, 0, 0, 0], [1, 1, 0, 0], [0.74, 1, 0.36, 0.7], [0, 1, 0.52, 1]]
  const put = (i, [r, y, c, up]) => { const a = (i / K) * 6.28319, l = Math.sqrt(1 - up * up); pos.push(Math.cos(a) * r, y, Math.sin(a) * r); nor.push(Math.cos(a) * l, up, Math.sin(a) * l); cap.push(c) }
  for (let j = 0; j < 3; j++) for (let i = 0; i < K; i++) { put(i, RG[j]); put(i, RG[j + 1]); put(i + 1, RG[j + 1]); if (j < 2 || true) { put(i, RG[j]); put(i + 1, RG[j + 1]); put(i + 1, RG[j]) } }
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), cap: new Float32Array(cap) }
}
/** box: kaplanan yer · p: aralık (harita birimi) · k: birim başına px. `set(spots)` veriyi işler */
export class Pins {
  constructor(box, p, k) {
    const dy = p * 0.866, land = mask(box, p / 3), cols = Math.ceil((box[2] - box[0]) / p) + 1, rows = Math.ceil((box[3] - box[1]) / dy) + 1, map = new Int32Array(cols * rows).fill(-1), xs = [], ys = []
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const x = box[0] + (c + (r % 2) * 0.5) * p, y = box[1] + r * dy; if (land.at(x, y)) { map[r * cols + c] = xs.length; xs.push(x); ys.push(y) } }
    const at = (x, y) => { const r = Math.round((y - box[1]) / dy); if (r < 0 || r >= rows) return -1; const c = Math.round((x - box[0]) / p - (r & 1) * 0.5); return c < 0 || c >= cols ? -1 : map[r * cols + c] }
    const n = xs.length, mid = [12, -10]
    Object.assign(this, { n, xs, ys, k, a: new Float32Array(n * 4), b: new Float32Array(n * 4) })
    this.sun = new Int32Array(n * STEPS.length); this.by = new Int32Array(n * 6)
    for (let i = 0; i < n; i++) { STEPS.forEach((s, j) => { this.sun[i * 5 + j] = at(xs[i] + SUN[0] * s * p, ys[i] + SUN[1] * s * p) }); SIX.forEach(([u, v], j) => { this.by[i * 6 + j] = at(xs[i] + u * p * 2, ys[i] + v * p * 2) }) }
    this.rim = Uint8Array.from({ length: n }, (_, i) => SIX.some(([u, v]) => at(xs[i] + u * p, ys[i] + v * p) < 0)); this.step = p * k
    const g = (this.geo = new InstancedBufferGeometry()), one = needle(); g.setAttribute("position", new BufferAttribute(one.pos, 3)); g.setAttribute("normal", new BufferAttribute(one.nor, 3)); g.setAttribute("cap", new BufferAttribute(one.cap, 1)); g.instanceCount = n
    g.setAttribute("iP", new InstancedBufferAttribute(this.a, 4)); g.setAttribute("iL", new InstancedBufferAttribute(this.b, 4)); g.setAttribute("iW", new InstancedBufferAttribute(Float32Array.from({ length: n }, (_, i) => Math.hypot(xs[i] - mid[0], ys[i] - mid[1]) / 190 + rnd(i) * 0.05), 1))
  }
  set(spots) {
    if (this.spots === spots) return
    this.spots = spots
    const { n, xs, ys, a, b, k, step } = this, h = new Float32Array(n)
    for (let i = 0; i < n; i++) { h[i] = tall(xs[i], ys[i], spots, k); const o = i * 4, [blue, red] = glow(xs[i], ys[i], spots, k); a[o] = xs[i]; a[o + 1] = ys[i]; a[o + 2] = h[i]; a[o + 3] = this.rim[i] + rnd(i * 1.7) * 0.5; b[o] = blue; b[o + 1] = red }
    for (let i = 0; i < n; i++) {
      let shade = 0, sum = 0, m = 0
      for (let j = 0; j < 5; j++) { const q = this.sun[i * 5 + j]; if (q >= 0) shade = Math.max(shade, Math.min(1, (h[q] - h[i] - STEPS[j] * step * 0.16) * 0.42)) }
      for (let j = 0; j < 6; j++) { const q = this.by[i * 6 + j]; if (q >= 0) { sum += h[q]; m++ } }
      b[i * 4 + 2] = shade; b[i * 4 + 3] = m ? Math.min(1, Math.max(-0.5, (sum / m - h[i]) * 0.16)) : 0
    }
    this.geo.attributes.iP.needsUpdate = this.geo.attributes.iL.needsUpdate = true
  }
}
/** Karanın zemine düşen yumuşak gölgesi: bulanık maske */
export function softMask(s = 0.9, spread = 5) {
  let { m, nx, ny } = mask(BOARD, s)
  const R = Math.max(1, Math.round(spread / s / 1.7)), blur = (a, w, h, dx, dy) => { const o = new Float32Array(a.length); for (let j = 0; j < h; j++) { let sum = 0; const at = (i) => a[j * dy + Math.min(w - 1, Math.max(0, i)) * dx]; for (let i = -R; i <= R; i++) sum += at(i); for (let i = 0; i < w; i++) { o[j * dy + i * dx] = sum / (R * 2 + 1); sum += at(i + R + 1) - at(i - R) } } return o }
  for (let k = 0; k < 3; k++) { m = blur(m, nx, ny, 1, nx); m = blur(m, ny, nx, nx, 1) }
  const t = new DataTexture(Uint8Array.from(m, (v) => Math.round(v * 255)), nx, ny, RedFormat, UnsignedByteType); t.unpackAlignment = 1; t.minFilter = t.magFilter = LinearFilter; t.needsUpdate = true
  return { map: t, w: nx * s, h: ny * s }
}
