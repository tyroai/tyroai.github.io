// Tezgâhın malzemesi: keten, gölge, ışık renkleri ve dokuma karosu.
import { rng } from "@tyro/ui"
import { rgbOf } from "../state/index.js"

const tone = (c, a = 1) => (a >= 1 ? `rgb(${c.join(" ")})` : `rgb(${c.join(" ")} / ${a})`)
export const fade = (rgb, a) => tone(rgb, a)

/** Temanın renkleri; tuvalde kullanılacak hâliyle */
export function palette(el, theme) {
  const v = (n) => rgbOf(getComputedStyle(el).getPropertyValue(n).trim() || "#000"), dark = theme === "dark"
  return {
    dark, ink: v("--ty-ink"), ink2: v("--ty-ink-2"), ink3: v("--ty-ink-3"), ink4: v("--ty-ink-4"), paper: v("--ty-paper"), light: v("--ty-light"), hi: v("--ty-light-hi"), core: v("--ty-light-ink"), bad: v("--ty-bad"), warn: v("--ty-warn"),
    linen: dark ? [31, 30, 38] : [233, 228, 219], linenHi: dark ? [50, 48, 60] : [250, 247, 241], linenLo: dark ? [13, 13, 18] : [190, 182, 170], warp: dark ? [74, 73, 88] : [196, 189, 180],
    shade: dark ? [0, 0, 0] : [34, 24, 58], heat: dark ? [255, 92, 66] : [255, 92, 56],
  }
}
/**
 * Dokuma karosu: bezayağı örgü. Bir göz çözgü (rengi alttan gelir), bir göz atkı (keten); her biri ışıklı küçük bir tümsek.
 * Teller eş değil: her atkının ve çözgünün kalınlığı ve parlaklığı biraz oynar. Karo cihaz pikselinde çizilir.
 */
const tiles = new Map()
export function weaveTile(g, pal, dpr) {
  const key = `${pal.dark}|${dpr}`
  if (tiles.has(key)) return tiles.get(key)
  const r = rng("keten"), a = Math.max(3, Math.round(2.1 * dpr)), b = Math.max(3, Math.round(1.75 * dpr)), nx = 58, ny = 46, c = document.createElement("canvas"), q = c.getContext("2d")
  c.width = a * nx; c.height = b * ny
  const col = Array.from({ length: nx }, () => r.between(-1, 1)), row = Array.from({ length: ny }, () => r.between(-1.3, 1.3))
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const x = i * a, y = j * b, weft = (i + j) % 2, t = weft ? col[i] : row[j]
    if (weft) { q.fillStyle = tone(pal.linen, (pal.dark ? 0.4 : 0.34) + t * 0.05); q.fillRect(x, y, a, b) }
    const l = weft ? q.createLinearGradient(x, 0, x + a, 0) : q.createLinearGradient(0, y, 0, y + b)
    l.addColorStop(0, `rgb(255 255 255 / ${pal.dark ? 0.085 : 0.3})`); l.addColorStop(0.45, "rgb(255 255 255 / 0)"); l.addColorStop(1, `rgb(${pal.shade.join(" ")} / ${pal.dark ? 0.44 : 0.2})`)
    q.fillStyle = l; q.fillRect(x, y, a, b)
    q.fillStyle = t > 0 ? `rgb(255 255 255 / ${Math.min(0.2, t * 0.07)})` : `rgb(${pal.shade.join(" ")} / ${Math.min(0.14, -t * 0.05)})`; q.fillRect(x, y, a, b)
  }
  const p = g.createPattern(c, "repeat"); p.setTransform(new DOMMatrix().scale(1 / dpr))
  tiles.set(key, p)
  return p
}
/** İzin: ipliğin olmadığı yer, çapraz tarama */
export function gapTile(g, pal, dpr) {
  const key = `izin${pal.dark}|${dpr}`
  if (tiles.has(key)) return tiles.get(key)
  const n = Math.round(5 * dpr), c = document.createElement("canvas"), q = c.getContext("2d")
  c.width = c.height = n; q.strokeStyle = tone(pal.ink4, 0.75); q.lineWidth = dpr * 0.8
  for (const d of [-n, 0, n]) { q.beginPath(); q.moveTo(d, n); q.lineTo(d + n, 0); q.stroke() }
  const p = g.createPattern(c, "repeat"); p.setTransform(new DOMMatrix().scale(1 / dpr))
  tiles.set(key, p)
  return p
}
