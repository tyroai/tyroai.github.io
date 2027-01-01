// Yazının yeri: adın altından geçen çizgiler suya karışıp kesilir (harita yazısı gibi). Hale yok, kutu yok.
import { stops } from "./ink.js"

const el = document.createElement("canvas"), q = el.getContext("2d"), BLACK = "#000", NONE = "rgba(0,0,0,0)"
/** boxes: [{ x, y, w, h, a }] · water: derinlik haritası (W geniş) */
export function veil(g, boxes, water, W, dpr, paper) {
  for (const { x, y, w, h, a = 1 } of boxes) {
    if (a < 0.02 || w < 2 || x < 0 || y < 0 || x + w > W) continue
    const cw = Math.ceil(w * dpr), ch = Math.ceil(h * dpr), k = water.width / W
    if (el.width < cw) el.width = cw
    if (el.height < ch) el.height = ch
    q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = "copy"; q.fillStyle = paper; q.fillRect(0, 0, el.width, el.height)
    q.globalCompositeOperation = "source-over"; q.drawImage(water, x * k, y * k, w * k, h * k, 0, 0, cw, ch)
    q.globalCompositeOperation = "destination-in"
    q.fillStyle = stops(q.createLinearGradient(0, 0, cw, 0), [[0, NONE], [(9 * dpr) / cw, BLACK], [1 - (9 * dpr) / cw, BLACK], [1, NONE]]); q.fillRect(0, 0, el.width, el.height)
    q.fillStyle = stops(q.createLinearGradient(0, 0, 0, ch), [[0, NONE], [0.3, BLACK], [0.7, BLACK], [1, NONE]]); q.fillRect(0, 0, el.width, el.height)
    g.save(); g.globalAlpha *= a; g.drawImage(el, 0, 0, cw, ch, x, y, w, h); g.restore()
  }
}
