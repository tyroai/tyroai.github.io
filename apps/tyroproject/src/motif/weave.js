// Dokuma: hücre ızgarasını ipliğe çevirir. Her atkı tanesi ışığı ayrı alır; satırdan satıra boya farkı (abraj), dilimler (ilik) ve kabarma piksel piksel hesaplanır.
import { rng } from "@tyro/ui"
import { ink, rgbOf } from "../state/index.js"
import { grid } from "./pattern.js"

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
const dyes = new Map()
/** Projenin altı boyası [r,g,b]: konunun rengi ve üç doğal yün */
export function dye(pr, theme) {
  const key = `${pr}|${theme}`
  if (!dyes.has(key)) {
    const dark = theme === "dark", h = ink(pr, theme).rgb, wool = dark ? [214, 204, 188] : [240, 231, 215], coal = dark ? [38, 34, 42] : [40, 34, 44]
    dyes.set(key, [h, mix(h, [22, 14, 34], dark ? 0.52 : 0.5), mix(h, wool, 0.52), wool, dark ? [166, 134, 104] : [190, 154, 118], coal])
  }
  return dyes.get(key)
}
const board = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, w); c.height = Math.max(1, h); return c }

/**
 * Hücreleri boya. cell: hücrenin piksel boyu · edge: son satırlar düzensiz bitsin (dokuma sürüyor)
 * → canvas (n*cell × rows*cell)
 */
export function weave(cells, n, rows, cell, colors, { seed = "k", edge = false } = {}) {
  const W = Math.round(n * cell), H = Math.round(rows * cell), c = board(W, H), g = c.getContext("2d"), im = g.createImageData(W, H), px = im.data
  const r = rng(`dokuma:${seed}`), pass = cell / 2, lots = Math.ceil(H / pass) + 2
  // Abraj: boya kazanı değiştikçe satırların tonu yürür
  const tone = new Float32Array(lots)
  let t = 0
  for (let i = 0; i < lots; i++) { t = t * 0.93 + r.gauss(0, 0.012); tone[i] = t + r.gauss(0, 0.012) }
  const stop = Array.from({ length: W }, () => 0)
  if (edge) { let e = 0; for (let x = 0; x < W; x++) { if (x % Math.max(2, Math.round(cell)) === 0) e = r.between(0, cell * 1.6); stop[x] = e } }
  const grain = new Float32Array(1024)
  for (let i = 0; i < 1024; i++) grain[i] = r.gauss(0, 0.028)
  for (let y = 0; y < H; y++) {
    const j = Math.min(rows - 1, (y / cell) | 0), q = (y / pass) | 0, off = q & 1 ? pass : 0, fy = (y % pass) / pass - 0.5 + 0.5 / pass, base = 1 + tone[q]
    for (let x = 0; x < W; x++) {
      if (edge && y >= H - stop[x]) continue
      const i = Math.min(n - 1, (x / cell) | 0), k = cells[j * n + i], rgb = colors[k], fx = ((x + off) % cell) / cell - 0.5 + 0.5 / cell
      // Tane: ortası yüksek, kenarı alçak; ışık sol üstten
      let l = 0.98 + 0.2 * (0.5 - fx * fx * 2.6 - fy * fy * 2.4) - fx * 0.16 - fy * 0.2
      // İlik: renk sınırında dokuma yarılır
      if (x % cell < 1 && i > 0 && cells[j * n + i - 1] !== k) l *= 0.74
      // Kumaşın ağırlığı: iki kenarda döner, ortada hafif dalga
      const u = x / W
      l *= base * (1.01 + 0.05 * Math.cos(u * Math.PI * 2.2 + 0.4) - 0.2 * Math.max(0, u - 0.9) * 6 * Math.max(0, u - 0.9) * 10) + grain[(x * 7 + y * 131) & 1023]
      const o = (y * W + x) * 4
      px[o] = Math.min(255, rgb[0] * l); px[o + 1] = Math.min(255, rgb[1] * l); px[o + 2] = Math.min(255, rgb[2] * l); px[o + 3] = 255
    }
  }
  g.putImageData(im, 0, 0)
  return c
}
const cloths = new Map()
/** Projenin kumaşı, hazırsa bellekten. w, h piksel; full: bitmiş boyu; cell piksel; marks satır cinsinden */
export function cloth(pr, theme, w, h, cell, marks, edge, full = h) {
  const n = Math.max(7, Math.floor(w / cell / 2) * 2 + 1), rows = Math.max(1, Math.round(h / (w / n))), key = [pr, theme, n, rows, Math.round(w), edge, Math.round(full / 4), marks.map((m) => `${m.y}:${m.slips}`)].join("|")
  if (!cloths.has(key)) {
    if (cloths.size > 90) cloths.delete(cloths.keys().next().value)
    cloths.set(key, weave(grid(pr, n, rows, marks, Math.round(full / (w / n))), n, rows, w / n, dye(pr, theme), { seed: pr, edge }))
  }
  return cloths.get(key)
}
