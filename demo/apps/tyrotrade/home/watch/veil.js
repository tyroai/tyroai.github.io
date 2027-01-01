// Yazının yeri: adın altından geçen çizgiler suya karışıp kesilir (harita yazısı gibi). Hale yok, kutu yok.
// Parça bir kez kesilir, yazı ya da su yerinden oynamadıkça olduğu gibi basılır: her karede yeniden kesmek pahalıydı.
import { stops } from "./ink.js"

const BLACK = "#000", NONE = "rgba(0,0,0,0)", kept = new Map()

function cut(piece, { x, y, w, h }, water, k, dpr, paper) {
  const el = piece?.el ?? document.createElement("canvas"), q = el.getContext("2d"), cw = Math.ceil(w * dpr), ch = Math.ceil(h * dpr)
  el.width = cw; el.height = ch
  q.fillStyle = paper; q.fillRect(0, 0, cw, ch); q.drawImage(water, x * k, y * k, w * k, h * k, 0, 0, cw, ch)
  q.globalCompositeOperation = "destination-in"
  q.fillStyle = stops(q.createLinearGradient(0, 0, cw, 0), [[0, NONE], [(9 * dpr) / cw, BLACK], [1 - (9 * dpr) / cw, BLACK], [1, NONE]]); q.fillRect(0, 0, cw, ch)
  q.fillStyle = stops(q.createLinearGradient(0, 0, 0, ch), [[0, NONE], [0.3, BLACK], [0.7, BLACK], [1, NONE]]); q.fillRect(0, 0, cw, ch)
  return { el, water }
}

/** boxes: [{ id, x, y, w, h, a }] · water: derinlik haritası (W geniş) */
export function veil(g, boxes, water, W, dpr, paper) {
  const k = water.width / W
  for (const box of boxes) {
    const { id, x, y, w, h, a = 1 } = box
    if (a < 0.02 || w < 2 || x < 0 || y < 0 || x + w > W) continue
    const at = `${Math.round(x * 4)},${Math.round(y * 4)},${Math.round(w * 4)},${Math.round(h * 4)},${dpr},${paper}`
    let piece = kept.get(id)
    if (piece?.at !== at || piece.water !== water) { piece = { ...cut(piece, box, water, k, dpr, paper), at }; kept.set(id, piece) }
    g.save(); g.globalAlpha *= a; g.drawImage(piece.el, 0, 0, piece.el.width, piece.el.height, x, y, w, h); g.restore()
  }
}
