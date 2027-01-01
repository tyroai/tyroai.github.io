// Kilimin ölçüleri: haftada duran gerçek değerler (piksel yok). Ekranlar aynı ölçüden çizer.
import { rng } from "@tyro/ui"
import { NOW, workDays } from "../state/index.js"

const seen = new WeakMap()
/** Günün hafta ekseninde yeri (iş günü biterken) */
export const weekAt = (d) => (d + 0.8) / 7
/**
 * { a: başlangıç, edge: işin geldiği hafta (dokuma kenarı), end: söz, marks: [{ id, k, w, slips, name, d }], width: haftalık saat, open: [w0, w1, pay] | null, first: oynatılabilen ilk hafta }
 * Dokuma kenarı planın iş eğrisinden okunur: kenarla bugün arasındaki açıklık gerçek gecikmedir.
 */
export function measure(D, pr) {
  let m = seen.get(D)
  if (!m) seen.set(D, (m = new Map()))
  if (m.has(pr)) return m.get(pr)
  const p = D.project(pr), segs = D.segsIn(pr), end = weekAt(p.end), a = p.w0, days = (w) => workDays(w) / 5
  let edge = p.state === "bitti" ? end : a
  if (p.state === "suruyor") {
    const total = p.hours, goal = p.progress * total
    let z = 0
    for (let w = a; w <= p.w1; w++) {
      let h = 0
      for (const x of segs) if (w >= x.w && w < x.w + x.n) h += x.pct * 0.4 * days(w)
      if (z + h >= goal) { edge = w + (h ? (goal - z) / h : 0) * 5 / 7; break }
      z += h
    }
    edge = Math.min(edge, NOW)
  }
  const open = segs.filter((x) => !x.p && x.w + x.n > 0), first = Math.min(...segs.filter((x) => x.w + x.n > 0).map((x) => Math.max(0, x.w)))
  const gap = open.length ? { w0: Math.min(...open.map((x) => x.w)), w1: Math.max(...open.map((x) => x.w + x.n)), share: open.reduce((s, x) => s + x.pct * x.n, 0) / segs.reduce((s, x) => s + (x.w + x.n > 0 ? x.pct * x.n : 0), 0) } : null
  const out = { p, a, edge, end, open: gap, first, width: p.hours / (p.w1 - p.w0 + 1), marks: p.stones.map((t) => ({ id: t.id, k: t.k, w: weekAt(t.d), slips: t.trail.length - 1, name: t.name, d: t.d })) }
  m.set(pr, out)
  return out
}
/**
 * Tahminin iplikleri: n iplik, her biri benzetimin eşit paylı bir denemesi (kantil). late: sözü aşıyor.
 * shuffle: kumaştaki doğal sıra; yoksa taranmış (erkenden geçe)
 */
export function fringe(p, n, shuffle = true) {
  const { all, end } = p.finish
  if (!all) return []
  const list = Array.from({ length: n }, (_, i) => { const d = all[Math.min(all.length - 1, Math.floor(((i + 0.5) / n) * all.length))]; return { rank: i, d, w: weekAt(d), late: d > end } })
  return shuffle ? rng(`sacak:${p.id}`).shuffle(list) : list
}
/** d gününe söz verilirse geç kalma olasılığı */
export const lateAt = (p, d) => { const { all } = p.finish; if (!all) return 0; let n = 0; for (const x of all) if (x > d) n++; return n / all.length }
