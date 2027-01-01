// Küçük 3B taşıtlar: gemi, konteyner gemisi, tır, tren, uçak. Her parça dışbükey bir kutu ya da prizma; yük kendi renginde.
// Boy 10 birim, burun +x, yukarı +y. Aydınlık scene.js'teki gölgeleyicide; burada yalnız biçim ve renk.
import { BufferGeometry, Float32BufferAttribute } from "three"

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255)
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)

class Build {
  pos = []; nor = []; col = []
  /** Dışbükey parça: yüzler içeriden dışarıya bakar. tone(normal) → renk */
  part(faces, c, top = c) {
    const all = faces.flat(), mid = [0, 1, 2].map((i) => all.reduce((a, p) => a + p[i], 0) / all.length)
    for (const f of faces) {
      const u = f[1].map((v, i) => v - f[0][i]), w = f[2].map((v, i) => v - f[0][i])
      let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]
      const l = Math.hypot(...n) || 1, to = [0, 1, 2].map((i) => f.reduce((a, p) => a + p[i], 0) / f.length - mid[i]), back = n[0] * to[0] + n[1] * to[1] + n[2] * to[2] < 0
      n = n.map((v) => (back ? -v : v) / l)
      const tone = n[1] > 0.9 ? top : c, q = back ? [...f].reverse() : f
      for (let i = 1; i < q.length - 1; i++) for (const p of [q[0], q[i], q[i + 1]]) { this.pos.push(...p); this.nor.push(...n); this.col.push(...tone) }
    }
    return this
  }
  /** Taban çizgisi (x, z) boyunca yükselen prizma; `in`: tabanın tepeye oranı · to: eksenleri değiştirir (kuyruk gibi dik parçalar) */
  prism(line, y0, y1, c, top, low = 1, to = (p) => p) {
    const a = line.map(([x, z]) => to([x * (low === 1 ? 1 : 0.5 + low / 2), y0, z * low])), b = line.map(([x, z]) => to([x, y1, z]))
    return this.part([a, b, ...line.map((_, i) => { const j = (i + 1) % line.length; return [a[i], a[j], b[j], b[i]] })], c, top)
  }
  box(x, y, z, lx, ly, lz, c, top) { const a = lx / 2, b = lz / 2; return this.prism([[x - a, z - b], [x + a, z - b], [x + a, z + b], [x - a, z + b]], y, y + ly, c, top) }
  wheel(x, z, r, w) { const n = 8, line = Array.from({ length: n }, (_, i) => [x + Math.cos((i + 0.5) / n * 6.283) * r, r + Math.sin((i + 0.5) / n * 6.283) * r]); return this.prism(line, z - w / 2, z + w / 2, this.dark, this.dark, 1, ([u, h, v]) => [u, v, h]) }
  done() {
    const g = new BufferGeometry()
    g.setAttribute("position", new Float32BufferAttribute(this.pos, 3)); g.setAttribute("normal", new Float32BufferAttribute(this.nor, 3)); g.setAttribute("color", new Float32BufferAttribute(this.col, 3))
    return g
  }
}

const HULL = [[-4.9, -0.95], [3, -1.15], [4.3, -0.72], [5, 0], [4.3, 0.72], [3, 1.15], [-4.9, 0.95]]
const hull = (b, c, high) => b.prism(HULL, 0, 0.32, c.keel, c.keel, 0.9).prism(HULL, 0.32, high, c.body, c.deck)
const DRAW = {
  ship(b, c) {
    hull(b, c, 1.25)
    for (const x of [-2.15, -0.45, 1.25, 2.85]) b.box(x, 1.25, 0, 1.35, 0.5, 1.5, c.edge, c.load)
    for (const x of [-1.3, 0.4, 2.05]) b.box(x, 1.25, 0, 0.16, 1.5, 0.16, c.mast)
    b.box(-3.95, 1.25, 0, 1.15, 1.7, 1.8, c.white).box(-3.95, 2.3, 0, 1.2, 0.36, 1.86, c.glass).box(-4.35, 2.95, 0, 0.5, 0.65, 0.6, c.mark)
  },
  box(b, c) {
    hull(b, c, 1.1)
    const TALL = [[2, 3, 2], [3, 3, 2], [3, 2, 3], [2, 3, 3], [1, 2, 2]], tones = [c.load, c.edge, c.pale, c.load, c.mark]
    TALL.forEach((row, i) => row.forEach((n, j) => { for (let t = 0; t < n; t++) { const k = tones[(i * 2 + j * 3 + t) % tones.length]; b.box(-2.35 + i * 1.3, 1.1 + t * 0.62, (j - 1) * 0.7, 1.2, 0.58, 0.64, k) } }))
    b.box(-3.95, 1.1, 0, 0.95, 2.5, 1.9, c.white).box(-3.95, 2.9, 0, 1, 0.36, 1.96, c.glass).box(-4.55, 1.1, 0, 0.4, 2, 0.6, c.mark)
  },
  truck(b, c) {
    b.box(-0.4, 0.75, 0, 8.6, 0.35, 1.7, c.dark)
    b.box(-1.35, 1.1, 0, 7.1, 3, 2.5, c.load, c.load).box(-1.35, 1.1, 0, 7.16, 0.4, 2.56, c.edge)
    b.box(3.35, 0.7, 0, 1.5, 2.9, 2.3, c.mark).prism([[4.1, -1.15], [4.95, -1.05], [4.95, 1.05], [4.1, 1.15]], 0.7, 2.1, c.mark).prism([[4.1, -1.1], [4.55, -1], [4.55, 1], [4.1, 1.1]], 2.1, 3.2, c.glass)
    for (const x of [-4.2, -3, 0.9, 3.7]) for (const z of [-1, 1]) b.wheel(x, z, 0.62, 0.5)
  },
  rail(b, c) {
    for (const x of [-3.55, -0.35]) { b.box(x, 0.6, 0, 2.95, 0.35, 1.8, c.dark).box(x, 0.95, 0, 2.8, 1.5, 1.9, c.edge, c.load); for (const q of [-0.9, 0.9]) for (const z of [-0.8, 0.8]) b.wheel(x + q, z, 0.42, 0.3) }
    b.box(2.55, 0.6, 0, 2.5, 0.3, 1.8, c.dark).box(2.3, 0.9, 0, 2.3, 2.1, 1.95, c.mark).prism([[3.45, -0.97], [4.95, -0.6], [4.95, 0.6], [3.45, 0.97]], 0.75, 2, c.mark).prism([[3.45, -0.95], [4.3, -0.7], [4.3, 0.7], [3.45, 0.95]], 2, 2.9, c.glass).box(2.3, 1.55, 0, 2.34, 0.3, 2, c.white)
    for (const x of [1.7, 3.3]) for (const z of [-0.8, 0.8]) b.wheel(x, z, 0.42, 0.3)
  },
  air(b, c) {
    const R = [[-5, 0.1, 0.45], [-3.4, 0.46, 0.2], [-1.6, 0.66, 0], [2.8, 0.66, 0], [4.2, 0.46, -0.06], [5, 0.12, -0.14]], N = 8, ring = ([x, r, y]) => Array.from({ length: N }, (_, i) => [x, 1.1 + y + Math.sin((i + 0.5) / N * 6.283) * r, Math.cos((i + 0.5) / N * 6.283) * r])
    for (let i = 0; i < R.length - 1; i++) { const p = ring(R[i]), q = ring(R[i + 1]); b.part([p, q, ...p.map((_, j) => { const n = (j + 1) % N; return [p[j], p[n], q[n], q[j]] })], i === 4 ? c.glass : c.white) }
    for (const s of [-1, 1]) {
      b.prism([[1.5, 0.4 * s], [-0.9, 4.6 * s], [-1.9, 4.6 * s], [-1, 0.4 * s]], 0.92, 1.1, c.edge, c.pale)
      b.prism([[-3.5, 0.2 * s], [-4.5, 1.7 * s], [-5, 1.7 * s], [-4.6, 0.2 * s]], 1.35, 1.47, c.edge, c.pale)
      b.box(0.55, 0.45, 1.75 * s, 1.2, 0.5, 0.55, c.load)
    }
    b.prism([[-3.1, 1.5], [-4.5, 3.3], [-5.2, 3.3], [-4.8, 1.5]], -0.09, 0.09, c.load, c.load, 1, ([u, h, v]) => [u, v, h])
  },
}

const made = new Map()
/** tones: { body, deck, mark, paper, keel } (#rrggbb) · load: yükün rengi · ghost: aracı henüz belli değil, soluk durur */
export function modelOf(mode, load, tones, ghost) {
  const key = [mode, load, ghost, Object.values(tones).join()].join("|")
  if (made.has(key)) return made.get(key)
  const t = Object.fromEntries(Object.entries(tones).map(([k, v]) => [k, hex(v)])), l = hex(load), black = [0.05, 0.07, 0.1], white = [1, 1, 1]
  let c = { ...t, load: mix(l, white, 0.06), edge: mix(l, black, 0.2), pale: mix(l, white, 0.55), dark: [0.16, 0.19, 0.23], white: [0.97, 0.98, 0.99], glass: [0.17, 0.25, 0.34], mast: [0.91, 0.7, 0.28] }
  if (ghost) c = Object.fromEntries(Object.entries(c).map(([k, v]) => [k, mix(v, t.paper, 0.68)]))
  const b = new Build()
  b.dark = c.dark
  DRAW[mode](b, c)
  const g = b.done()
  made.set(key, g)
  return g
}
/** Taşıtın boyu (gemi 1): tır gemiden küçük durur ama seçilir */
export const LONG = { ship: 1, box: 1.04, truck: 0.74, rail: 0.92, air: 0.9 }
