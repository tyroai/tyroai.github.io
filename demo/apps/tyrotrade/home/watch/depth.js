// Su: kâğıttan kesilmiş derinlik haritası. Derinlik uydurma değil: gemi ne kadar çok ve ne kadar uzun duruyorsa deniz orada o kadar derin.
import { HOUR } from "../state/time.js"
import { nodesOf, yAt } from "./geo.js"
import { alpha, blendHex, smooth } from "./ink.js"

const CELL = 9, PAD = 9
/** Yoğunluk alanı: her gemi 8 saatte bir iz bırakır, izler yumuşatılır */
function fieldOf({ w, h, shapes, x, base, heavy, clear }) {
  const nx = Math.ceil(w / CELL) + 2 * PAD, ny = Math.ceil(h / CELL) + 2 * PAD
  let F = new Float32Array(nx * ny)
  const a = x.invert(-PAD * CELL), b = x.invert(w + PAD * CELL)
  for (const v of shapes) {
    if (v[45] < 0.5) continue
    const n = nodesOf(v), from = Math.max(a, n[0][0]), to = Math.min(b, n[n.length - 1][0])
    for (let t = from; t < to; t += 8 * HOUR) {
      const fx = x(t) / CELL + PAD, fy = yAt(n, t) / CELL + PAD, i = Math.floor(fx), j = Math.floor(fy)
      if (i < 1 || j < 1 || i > nx - 3 || j > ny - 3) continue
      const u = fx - i, q = fy - j, k = j * nx + i
      F[k] += (1 - u) * (1 - q); F[k + 1] += u * (1 - q); F[k + nx] += (1 - u) * q; F[k + nx + 1] += u * q
    }
  }
  for (let p = 0; p < 3; p++) F = blur(blur(F, nx, ny, 1, 4), nx, ny, nx, 2)
  let top = 0
  for (const q of F) if (q > top) top = q
  const scale = heavy / (top || 1)
  for (let j = 0; j < ny; j++) { const cy = (j - PAD) * CELL, b0 = base(cy); for (let i = 0; i < nx; i++) { const k = j * nx + i, cut = clear ? 0.9 * smooth((clear.w - (i - PAD) * CELL) / 90) * smooth((clear.h - cy) / 46) : 0; F[k] = i && j && i < nx - 1 && j < ny - 1 ? F[k] * scale + b0 - cut : -1 } }
  return { F, nx, ny }
}
function blur(F, nx, ny, step, r) {
  const out = new Float32Array(F.length), line = step === 1 ? ny : nx, len = step === 1 ? nx : ny, jump = step === 1 ? nx : 1
  for (let l = 0; l < line; l++) {
    const o = l * jump; let s = 0
    for (let i = -r; i < len; i++) { if (i + r < len) s += F[o + (i + r) * step]; if (i - r - 1 >= 0) s -= F[o + (i - r - 1) * step]; if (i >= 0) out[o + i * step] = s / (2 * r + 1) }
  }
  return out
}
// Köşe durumuna göre kenar çiftleri (T0 R1 B2 L3), içerisi hep aynı yanda
const TURN = [[], [3, 2], [2, 1], [3, 1], [1, 0], [3, 2, 1, 0], [2, 0], [3, 0], [0, 3], [0, 2], [0, 3, 2, 1], [0, 1], [1, 3], [1, 2], [2, 3], []]
/** Eş derinlik eğrileri: kapalı halkalar, yumuşak tek yol */
function contour({ F, nx, ny }, v) {
  const next = new Map(), at = new Map()
  const edge = (i, j, e) => (e === 0 ? 2 * (j * nx + i) : e === 2 ? 2 * ((j + 1) * nx + i) : e === 3 ? 2 * (j * nx + i) + 1 : 2 * (j * nx + i + 1) + 1)
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const k = j * nx + i, tl = F[k], tr = F[k + 1], br = F[k + nx + 1], bl = F[k + nx], turn = TURN[(tl > v ? 8 : 0) | (tr > v ? 4 : 0) | (br > v ? 2 : 0) | (bl > v ? 1 : 0)]
    for (let q = 0; q < turn.length; q += 2) {
      const ids = [edge(i, j, turn[q]), edge(i, j, turn[q + 1])]
      ids.forEach((id, z) => { if (at.has(id)) return; const e = turn[q + z], f = (a, b) => (v - a) / (b - a || 1e-6); at.set(id, [(i + (e === 0 ? f(tl, tr) : e === 2 ? f(bl, br) : e === 1 ? 1 : 0) - PAD) * CELL, (j + (e === 3 ? f(tl, bl) : e === 1 ? f(tr, br) : e === 2 ? 1 : 0) - PAD) * CELL]) })
      next.set(ids[0], ids[1])
    }
  }
  const path = new Path2D()
  while (next.size) {
    const first = next.keys().next().value, ring = []
    for (let id = first; next.has(id);) { ring.push(at.get(id)); const n = next.get(id); next.delete(id); id = n }
    if (ring.length < 7) continue
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
    path.moveTo(...mid(ring[ring.length - 1], ring[0]))
    ring.forEach((p, i) => path.quadraticCurveTo(p[0], p[1], ...mid(p, ring[(i + 1) % ring.length])))
    path.closePath()
  }
  return path
}

const LEVELS = [0.1, 0.2, 0.32, 0.46, 0.62, 0.8, 1]
/** Haritayı kendi tuvaline keser. Işık sol üstten: her katın üst kenarı gölge bırakır, alt kenarı parlar. Kürenin sağı ışıkta. */
export function cutWater({ w, h, dpr, shapes, x, orb, base, heavy = 0.95, dark, c, clear }) {
  const el = document.createElement("canvas"), k = Math.min(1.5, dpr)
  el.width = Math.round(w * k); el.height = Math.round(h * k)
  const g = el.getContext("2d"), field = fieldOf({ w, h, shapes, x, base, heavy, clear })
  g.setTransform(k, 0, 0, k, 0, 0)
  const past = dark ? [c.paper, "#0a0b10"] : [c.paper, "#dde1e9"], lit = dark ? ["#10171f", "#083f60"] : ["#f8fcff", "#bfe3f6"], n = LEVELS.length
  LEVELS.forEach((v, i) => {
    const path = contour(field, v), t = (i + 1) / n, p = blendHex(past[0], past[1], t), q = blendHex(lit[0], lit[1], t ** 0.9)
    const fill = g.createLinearGradient(orb.x - 1, 0, orb.x + 1, 0); fill.addColorStop(0, p); fill.addColorStop(1, q)
    g.save(); g.clip(path); g.fillStyle = fill; g.fillRect(0, 0, w, h)
    // Oyuğun gölgesi: dışarıdaki kâğıt içeri düşer
    const hole = new Path2D(); hole.rect(-60, -60, w + 120, h + 120); hole.addPath(path)
    g.shadowColor = dark ? "rgba(0,0,0,.75)" : "rgba(28,52,86,.3)"; g.shadowBlur = 11 * k; g.shadowOffsetX = 2.5 * k; g.shadowOffsetY = 5 * k; g.fillStyle = "#000"; g.fill(hole, "evenodd")
    g.restore()
    const rim = g.createLinearGradient(orb.x - 1, 0, orb.x + 1, 0); rim.addColorStop(0, dark ? "rgba(255,255,255,.05)" : "rgba(255,255,255,.95)"); rim.addColorStop(1, dark ? alpha(c.hi, 0.16) : "rgba(255,255,255,.95)")
    g.strokeStyle = rim; g.lineWidth = 1; g.stroke(path)
  })
  // Kürenin ışığı suya düşer: kürenin üstüne doğru söner
  const R = Math.max(w - orb.x, 300) * 1.05, glow = document.createElement("canvas"); glow.width = el.width >> 1; glow.height = el.height >> 1
  const q = glow.getContext("2d"), turn = q.createConicGradient(0, orb.x, orb.y), pool = q.createRadialGradient(orb.x, orb.y, 4, orb.x, orb.y, R)
  q.setTransform(k / 2, 0, 0, k / 2, 0, 0)
  for (const [t, a] of dark ? [[0, 0.5], [0.2, 0.2], [1, 0]] : [[0, 0.72], [0.22, 0.24], [1, 0]]) pool.addColorStop(t, alpha(c.hi, a))
  for (const [t, a] of [[0, 0.5], [0.12, 1], [0.25, 1], [0.2502, 0], [0.84, 0], [1, 0.5]]) turn.addColorStop(t, `rgba(0,0,0,${a})`)
  q.fillStyle = pool; q.fillRect(0, 0, w, h); q.globalCompositeOperation = "destination-in"; q.fillStyle = turn; q.fillRect(0, 0, w, h)
  g.drawImage(glow, 0, 0, w, h)
  return el
}
