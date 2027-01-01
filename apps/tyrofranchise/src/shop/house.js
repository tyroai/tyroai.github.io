// Dükkânın ölçüsü ve anlamı: en = canlı abonelik, kat = kademe, ışık = puan, kepenk = sönüyor, erguvan fidanı = ilk yenilemesi gelmemiş.
import { clamp } from "@tyro/ui"
import { TIERS } from "@/state/index.js"

export const GROUND = 44, FLOOR = 21, DEPTH = 5, RISE = 3.5 // dükkân katı, üst kat, derinlik (birim)
const hash = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x) }

/** Bir bayinin cephesi: Shop bileşeninin istediği her şey (birim ölçü, ölçek dışarıda) */
export function houseOf(d) {
  const up = (TIERS.find((t) => t.id === d.tier)?.rank ?? 1) - 1, w = Math.max(48, Math.round(39 + 62 * Math.sqrt(Math.min(1.2, d.live / 280))))
  const roof = [4, 2.5, Math.min(15, w * 0.24), 8][d.front], body = GROUND + up * FLOOR
  return {
    id: d.id, name: d.name, w, up, kind: d.front, tone: Math.floor(hash(d.i ?? 7) * 4), seed: (d.i ?? 0) + 3, body, h: body + roof,
    light: d.live ? clamp((d.score - 30) / 60, 0.03, 1) : d.fresh ? 0.9 : 0, // açılış gecesi bütün ışıklar yanık
     shut: d.mood === "sonuyor" ? clamp(0.98 - d.score / 100, 0.42, 0.72) : 0,
    bud: d.mood === "tomurcuk" ? clamp(d.age / 330, 0.35, 1) : 0, fresh: d.fresh, note: d.contract <= 60 ? d.contract : null, mix: d.mix, live: d.live,
  }
}
/** Aday modeli: yapım aşaması hattaki adımı söyler */
export const siteOf = (c) => ({ id: c.id, name: c.spot === "Merkez" ? c.city : c.spot, w: 46 + c.capital * 3, up: 0, kind: c.front, tone: 0, seed: +c.id.slice(2) + 40, body: GROUND, h: GROUND + [4, 2.5, 12, 8][c.front], light: 0, shut: 0, mix: null, build: c.stage })

/** Üst kat pencereleri: hangisi yanıyor. Yananların payı puandır */
export function panes({ w, up, light, seed }) {
  const n = Math.max(2, Math.floor((w - 4) / 12.5)), all = Array.from({ length: n * up }, (_, k) => ({ k, x: ((k % n) + 0.5) * (w / n), row: Math.floor(k / n), r: hash(seed * 31 + k) })), on = Math.round(light * all.length)
  const lit = new Set([...all].sort((a, b) => a.r - b.r).slice(0, on).map((p) => p.k))
  return all.map((p) => ({ ...p, on: lit.has(p.k) }))
}

const PAVE = 11, GAP = 4
/**
 * Dükkânları raflara diz: her raf doludur, ölçek (s) sahneye sığan en büyük değerdir.
 * → { s, rows: [{ y, items: [{ id, x }] }], at: Map(id → { x, y, row }), height }
 */
export function pack(list, { W, H, first = 0, head = 0, lip = 22, min = 1, max = 2.1, air = 12, breaks }) {
  const wide = (h) => h.w + DEPTH + GAP
  const fill = (cap, s) => {
    const rows = [[]]; let used = first / s
    list.forEach((h, i) => { const row = rows[rows.length - 1], extra = breaks?.has(i) && row.length ? 14 : 0; if (used + extra + wide(h) > cap && row.length) { rows.push([h]); used = wide(h) } else { row.push(h); used += wide(h) + extra } })
    return rows
  }
  // Son raf boş kalmasın: aynı sayıda rafla en dar sığan genişlik
  const even = (s) => { const n = fill(W / s, s).length; let a = W / s / 2, b = W / s; for (let k = 0; k < 14; k++) { const c = (a + b) / 2; if (fill(c, s).length <= n) b = c; else a = c } return fill(b, s) }
  const top = (r, i, s) => Math.max(Math.max(...r.map((h) => h.h), 40) * s, i ? 0 : head), tall = (rows, s) => rows.reduce((t, r, i) => t + top(r, i, s) + PAVE * s + lip + air, -air)
  let s = max, rows = even(s)
  while (s > min && tall(rows, s) > H) { s = Math.max(min, s - 0.02); rows = even(s) }
  if (H) air += Math.max(0, Math.min(34, (H - tall(rows, s)) / rows.length)) // artan boy rafların arasına
  const at = new Map(), out = []
  let y = H ? Math.max(0, Math.min(18, air - 12)) : 0
  rows.forEach((r, ri) => {
    const lead = ri ? 0 : first, last = ri === rows.length - 1, starts = r.map((h) => (breaks?.has(list.indexOf(h)) ? 1 : 0)), marks = starts.slice(1).reduce((a, b) => a + b, 0)
    const room = W - lead, used = r.reduce((t, h) => t + (h.w + DEPTH) * s, 0), gap = Math.min((room - used) / Math.max(1, r.length - 1 + marks * 1.6), last ? 30 : r.length < 3 ? 44 : 999)
    y += top(r, ri, s)
    let x = r.length < 3 && !last ? lead + (room - used - gap * (r.length - 1)) / 2 : lead
    r.forEach((h, k) => { if (k && starts[k]) x += gap * 1.6; at.set(h.id, { x, y, row: ri }); x += (h.w + DEPTH) * s + gap })
    out.push({ y, n: r.length, pave: PAVE * s })
    y += PAVE * s + lip + air
  })
  return { s, rows: out, at, height: y - air }
}
