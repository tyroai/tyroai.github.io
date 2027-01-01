// Haritaya bakış: düzlemdeki yeri (boylam, izdüşüm, yükseklik) ekrana, ekrandakini düzleme çevirir. İki bakış, aynı arayüz:
// `over` kuşbakışı (düz harita), `tilted` masaya eğik bakan kamera (3B); foot: altta kartlara kalan pay (px). { k, pt(x, y, z) → { x, y, s }, ground(sx, sy, z) → [x, y] }
import { fit } from "./geo.js"

export const FOV = (22 * Math.PI) / 180
/** Dünya bakışında ekrana oturan pay: [batı, kuzey, doğu, güney] */
export const WORLD = [-112, -88, 158, 52]

export function over(box, w, h, { foot = 0 } = {}) {
  const v = fit(box, w, h - foot)
  return { k: v.k, tilt: 0, pt: (x, y) => ({ x: x * v.k + v.x, y: y * v.k + v.y, s: 1 }), ground: (sx, sy) => [(sx - v.x) / v.k, (sy - v.y) / v.k] }
}

/** pad: çevrede boş kalan pay (px) · tilt: 0 tepeden, büyüdükçe yatar */
export function tilted([x0, y0, x1, y1], w, h, { tilt = 0.68, pad = 10, foot = 0 } = {}) {
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, S = Math.sin(tilt), C = Math.cos(tilt), T = Math.tan(FOV / 2)
  const at = (k, oy) => {
    const dist = h / 2 / T / k
    return {
      k, tilt, cx, cy, dist, oy,
      pt(x, y, z = 0) { const X = x - cx, Y = y - cy, s = dist / (dist - z * C - Y * S); return { x: w / 2 + X * k * s, y: h / 2 + oy - (z * S - Y * C) * k * s, s } },
      ground(sx, sy, z = 0) { const a = (sx - w / 2) / (k * dist), b = -(sy - oy - h / 2) / (k * dist), Y = (b * (dist - z * C) - z * S) / (b * S - C); return [cx + a * (dist - z * C - Y * S), cy + Y] },
    }
  }
  const edge = (v) => { const q = [v.pt(x0, y0), v.pt(x1, y0), v.pt(x0, y1), v.pt(x1, y1)]; return [Math.max(...q.map((p) => p.x)) - Math.min(...q.map((p) => p.x)), Math.min(...q.map((p) => p.y)), Math.max(...q.map((p) => p.y))] }
  let lo = 0.1, hi = 200
  for (let i = 0; i < 26; i++) { const k = (lo + hi) / 2, [wide, top, low] = edge(at(k, 0)); if (wide <= w - pad * 2 && low - top <= h - pad * 2 - foot) lo = k; else hi = k }
  const [, top, low] = edge(at(lo, 0))
  return at(lo, (h - foot - top - low) / 2)
}
