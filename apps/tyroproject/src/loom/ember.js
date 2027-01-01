// Taşan haftanın işareti ve açılışta yürüyen cephe. Düz ton: parıltı ve renk geçişi yok.
import { FIRST, WEEKS, at } from "../state/index.js"
import { fade } from "./tones.js"

/** Taşan her an için: x, satırın ortası ve taşma (komşu haftalara yumuşakça dağılır). Adım iki cihaz pikseli: dikiş izi olmaz */
function hot(e, a, b, each) {
  const { body, px, dpr } = e, at2 = (r, i) => (i < 0 || i >= WEEKS ? 0 : body.H[r * WEEKS + i]), H = (r, i) => at2(r, i) * 0.64 + (at2(r, i - 1) + at2(r, i + 1)) * 0.18
  for (const r of body.order) for (let i = Math.max(0, at(a) - 1); i < Math.min(WEEKS - 1, at(b)); i++) {
    const v0 = H(r, i), v1 = H(r, i + 1)
    if (v0 < 0.6 && v1 < 0.6) continue
    const x0 = e.x(i + FIRST + 0.5), y0 = e.yc(r, i), y1 = e.yc(r, i + 1), dim = (i + FIRST < -1 ? 0.3 : 1) * (e.mark.pr ? 0.45 : 1) * (e.mark.preview ? 0.7 : 1) * (e.A.get(r) ?? 1)
    for (let X = Math.ceil((x0 * dpr) / 2) * 2, end = (x0 + px) * dpr; X < end; X += 2) { const x = X / dpr, t = Math.max(0, (x - x0) / px), s = t * t * (3 - 2 * t), v = v0 + (v1 - v0) * s; if (v > 0.4) each(x, y0 + (y1 - y0) * s, 1 - Math.exp(-v / 24), dim, v) }
  }
}
/** Taşma, tellerin altında: kabaran kısmın arkasında tek düz ton. Boyu taşma kadar (m: 0..1) */
export function heat(e, a, b) {
  const { g, pal, k, dpr } = e
  g.save(); g.fillStyle = fade(pal.heat, pal.dark ? 0.3 : 0.2)
  hot(e, a, b, (x, y, m, dim, v) => { const near = 3 + 15 * m + v * k * 0.8; g.globalAlpha = dim * Math.min(1, m * 3); g.fillRect(x, y - near, 2 / dpr, near * 2) })
  g.restore()
}
/** Açılış: küre yanar, ışığın cephesi geleceğe yürür ve değdiği iplik belirir; geçmiş ardından aydınlanır */
export function dawn(e, nx, top, low, open) {
  if (open >= 1) return
  const { g, pal, w, box } = e, soft = 190, xr = nx + (w - nx + soft) * open, xl = nx - (nx - box.left + 14 + 120) * open, y = top - 70, h = low - top + 130
  g.save(); g.globalCompositeOperation = "destination-out"
  const r = g.createLinearGradient(xr - soft, 0, xr, 0); r.addColorStop(0, "rgb(0 0 0 / 0)"); r.addColorStop(1, "rgb(0 0 0 / 1)"); g.fillStyle = r; g.fillRect(xr - soft, y, w - xr + soft + 2, h)
  const l = g.createLinearGradient(xl + 120, 0, xl, 0); l.addColorStop(0, "rgb(0 0 0 / 0)"); l.addColorStop(1, "rgb(0 0 0 / 1)"); g.fillStyle = l; g.fillRect(0, y, Math.max(0, xl + 120), h)
  g.restore()
}
