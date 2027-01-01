// Haritaya bakış: düzlemdeki yeri (boylam, izdüşüm, yükseklik) ekrana, ekrandakini düzleme çevirir.
// Kamera dört sayıdır: { x, y: bakılan yer · k: bir birimin ekrandaki boyu (px) · oy: yerin ekran ortasından kayması }. İki bakış, aynı arayüz:
// kuşbakışı (düz harita) ve masaya eğik bakan kamera (3B). { k, pt(x, y, z) → { x, y, s }, ground(sx, sy, z) → [x, y] }
export const FOV = (22 * Math.PI) / 180
const TILT = 0.68, S = Math.sin(TILT), C = Math.cos(TILT), T = Math.tan(FOV / 2)
/** Dünya bakışında ekrana oturan pay: [batı, kuzey, doğu, güney] */
export const WORLD = [-112, -88, 158, 52]

const over = ({ x: cx, y: cy, k, oy }, w, h) => ({ k, tilt: 0, cx, cy, oy, pt: (x, y) => ({ x: (x - cx) * k + w / 2, y: (y - cy) * k + h / 2 + oy, s: 1 }), ground: (sx, sy) => [(sx - w / 2) / k + cx, (sy - h / 2 - oy) / k + cy] })
function tilted({ x: cx, y: cy, k, oy }, w, h) {
  const dist = h / 2 / T / k
  return {
    k, tilt: TILT, cx, cy, dist, oy,
    pt(x, y, z = 0) { const X = x - cx, Y = y - cy, s = dist / (dist - z * C - Y * S); return { x: w / 2 + X * k * s, y: h / 2 + oy - (z * S - Y * C) * k * s, s } },
    ground(sx, sy, z = 0) { const a = (sx - w / 2) / (k * dist), b = -(sy - oy - h / 2) / (k * dist), Y = (b * (dist - z * C) - z * S) / (b * S - C); return [cx + a * (dist - z * C - Y * S), cy + Y] },
  }
}
export const look = (solid, cam, w, h) => (solid ? tilted : over)(cam, w, h)

/** Kutuyu ekrana oturtan kamera. foot: altta kartlara kalan pay (px) */
export function frame(solid, [x0, y0, x1, y1], w, h, { pad = 10, foot = 0 } = {}) {
  const x = (x0 + x1) / 2, y = (y0 + y1) / 2
  if (!solid) return { x, y, k: Math.min(w / (x1 - x0), (h - foot) / (y1 - y0)), oy: -foot / 2 }
  const edge = (k) => { const v = tilted({ x, y, k, oy: 0 }, w, h), q = [v.pt(x0, y0), v.pt(x1, y0), v.pt(x0, y1), v.pt(x1, y1)]; return [Math.max(...q.map((p) => p.x)) - Math.min(...q.map((p) => p.x)), Math.min(...q.map((p) => p.y)), Math.max(...q.map((p) => p.y))] }
  let lo = 0.1, hi = 200
  for (let i = 0; i < 26; i++) { const k = (lo + hi) / 2, [wide, top, low] = edge(k); if (wide <= w - pad * 2 && low - top <= h - pad * 2 - foot) lo = k; else hi = k }
  const [, top, low] = edge(lo)
  return { x, y, k: lo, oy: (h - foot - top - low) / 2 }
}
