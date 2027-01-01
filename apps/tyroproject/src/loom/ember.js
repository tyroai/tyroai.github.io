// Kor ve şafak: taşan haftanın ısısı, bugünün iplikler üzerindeki ışığı ve açılışta yürüyen cephe. Hepsi şerit karolarla: bulanık gölge yok, kare ucuz.
import { FIRST, WEEKS, at } from "../state/index.js"
import { fade } from "./tones.js"

const tiles = new Map(), TALL = 128
/** Dikey ışık şeridi: ortada yoğun, uçlarda dağılan */
function strip(rgb, sharp) {
  const key = `${rgb}|${sharp}`
  if (tiles.has(key)) return tiles.get(key)
  const c = document.createElement("canvas"), g = c.getContext("2d"), l = g.createLinearGradient(0, 0, 0, TALL)
  c.width = 1; c.height = TALL
  for (let i = 0; i <= 24; i++) { const t = (i / 24) * 2 - 1, edge = Math.min(1, (1 - Math.abs(t)) * 5); l.addColorStop(i / 24, fade(rgb, Math.exp(-((t / sharp) ** 2)) * edge)) }
  g.fillStyle = l; g.fillRect(0, 0, 1, TALL); tiles.set(key, c)
  return c
}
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
/** Kabarmanın ısısı, tellerin altında: geniş hale ve aradan sızan kor. Boyu ve parlaklığı taşma kadar (m: 0..1) */
export function heat(e, a, b) {
  const { g, pal, k, dpr } = e, haze = strip(pal.heat, 0.5), core = strip(pal.dark ? [255, 128, 66] : [255, 78, 36], 0.46)
  g.save(); if (pal.dark) g.globalCompositeOperation = "lighter"
  hot(e, a, b, (x, y, m, dim, v) => {
    const far = 8 + 44 * m + v * k * 0.9, near = 3 + 15 * m + v * k * 0.8
    g.globalAlpha = dim * m * (pal.dark ? 0.66 : 0.5); g.drawImage(haze, x, y - far, 2 / dpr, far * 2)
    g.globalAlpha = dim * m * (pal.dark ? 0.62 : 0.66); g.drawImage(core, x, y - near, 2 / dpr, near * 2)
  })
  g.restore()
}
/** Tellerin üstünde: kor onları da ısıtır; bugüne yakın iplik kürenin ışığını alır, uzaklaştıkça kendi renginde kalır */
export function bloom(e, { a, b, nx, top, low }) {
  const { g, pal, w, k, dpr } = e, warm = strip(pal.heat, 0.42), x0 = Math.max(nx, e.box.left), len = Math.min(420, w - x0)
  if (len > 20) {
    const l = g.createLinearGradient(x0, 0, x0 + len, 0), c = pal.dark ? [226, 218, 255] : pal.hi
    for (const [t, v] of pal.dark ? [[0, 0.62], [0.12, 0.34], [0.4, 0.12], [1, 0]] : [[0, 0.42], [0.14, 0.2], [0.45, 0.06], [1, 0]]) l.addColorStop(t, fade(c, v))
    g.save(); g.globalCompositeOperation = "source-atop"; g.fillStyle = l; g.fillRect(x0, top - 20, len, low - top + 40); g.restore()
  }
  // Geçmişe de biraz düşer: kumaşın ağzı aydınlık
  if (pal.dark && nx > e.box.left) { const l = g.createLinearGradient(nx - 210, 0, nx, 0); l.addColorStop(0, fade(pal.hi, 0)); l.addColorStop(0.7, fade(pal.hi, 0.07)); l.addColorStop(1, fade(pal.hi, 0.24)); g.save(); g.globalCompositeOperation = "source-atop"; g.fillStyle = l; g.fillRect(Math.max(e.box.left - 14, nx - 210), top, 210, low - top); g.restore() }
  g.save(); if (pal.dark) g.globalCompositeOperation = "lighter"
  hot(e, a, b, (x, y, m, dim, v) => { const h = 6 + 22 * m + v * k * 0.8; g.globalAlpha = dim * m * m * (pal.dark ? 0.3 : 0.2); g.drawImage(warm, x, y - h, 2 / dpr, h * 2) })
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
  const v = (1 - open) * Math.min(1, open * 5), f = g.createLinearGradient(xr - soft * 1.5, 0, xr, 0)
  for (const [t, q] of [[0, 0], [0.55, 0.5], [0.8, 0.2], [1, 0]]) f.addColorStop(t, fade(pal.hi, q * v * (pal.dark ? 0.7 : 1.5)))
  g.save(); if (pal.dark) g.globalCompositeOperation = "lighter"
  for (const [yy, hh, al] of [[top - 4, 16, 0.4], [top + 12, low - top - 36, 1], [low - 24, 16, 0.4]]) { g.globalAlpha = al; g.fillStyle = f; g.fillRect(xr - soft * 1.5, yy, soft * 1.5, hh) }
  g.restore()
}
