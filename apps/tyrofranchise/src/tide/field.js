// Gelgitin alanı: abonelikler gün × kıyı düzlemine dökülür. Kıyı boyu bayilerdir (payı büyük olanın kıyısı uzun), her gün bir dalgadır.
import { clamp, fold, hash, sum } from "@tyro/ui"
import { REGIONS } from "@tyro/world"
import { PACKAGES } from "@/state/index.js"

export const FROM = -21, TO = 45, DAYS = TO - FROM + 1, ROWS = 384

/** Kıyının bölünüşü. by: "bolge" (bayiler, bölge bölge) | "paket". → { lanes: Map(id → {y0,y1,name,group}), groups: [{ id, label, y0, y1 }] } */
export function coast(items, dealers, by) {
  const amount = new Map()
  for (const r of items) { const k = by === "paket" ? r.pkg : r.dealer; amount.set(k, (amount.get(k) ?? 0) + r.amount) }
  const all = by === "paket" ? PACKAGES.map((p) => ({ id: p.id, name: p.name, group: p.name })) : [...dealers].sort((a, b) => REGIONS.indexOf(a.region) - REGIONS.indexOf(b.region) || a.lon - b.lon).map((d) => ({ id: d.id, name: d.name, group: d.region }))
  const total = sum([...amount.values()]) || 1, w = all.map((l) => 0.45 / all.length + (0.55 * (amount.get(l.id) ?? 0)) / total), lanes = new Map(), groups = []
  let y = 0
  all.forEach((l, i) => {
    const lane = { ...l, i, y0: y, y1: (y += w[i]) }, g = groups[groups.length - 1]
    lanes.set(l.id, lane)
    if (g?.label === l.group) g.y1 = y; else groups.push({ id: fold(l.group), label: l.group, y0: lane.y0, y1: y })
  })
  return { lanes, groups, by }
}
/** Aboneliğin kıyıdaki yeri 0..1 (aynı bayininkiler kendi kıyısına yayılır, hep aynı yere) */
export function along(r, shore) {
  const l = shore.lanes.get(shore.by === "paket" ? r.pkg : r.dealer)
  return l ? l.y0 + (l.y1 - l.y0) * (0.16 + 0.68 * ((hash(r.id) % 997) / 997)) : 0.5
}
/** Riskin boyası: %12 altı berrak, %55 üstü doygun */
export const dye = (risk) => { const t = clamp((risk - 0.12) / 0.43, 0, 1); return t * t * (3 - 2 * t) }

/** Doku: gün × kıyı → [açık tutar, boya, kayıp, seçili]; day: gün → [açık, risk, kayıp, seçili] (₺, en büyük güne göre) */
export function pour(items, shore, { threshold = 0, picked } = {}) {
  const tex = new Float32Array(DAYS * ROWS * 4), day = new Float32Array(DAYS * 4), S = ROWS * 0.02, R = Math.ceil(S * 4.6)
  for (const r of items) {
    const c = r.due - FROM
    if (c < 0 || c >= DAYS) continue
    const lost = r.state === "kacti", on = lost || r.risk >= threshold, w = 0.62 * (r.amount / 10400) ** 0.62 * (on ? 1 : 0.12), at = along(r, shore) * ROWS, hue = on && !lost ? dye(r.risk) : 0, sel = picked?.has(r.id) ? 1 : 0
    for (let y = Math.max(0, Math.floor(at) - R); y <= Math.min(ROWS - 1, at + R); y++) {
      const g = Math.exp(-0.5 * ((y + 0.5 - at) / S) ** 2) * w, k = (y * DAYS + c) * 4
      if (lost) tex[k + 2] += g; else { tex[k] += g; tex[k + 1] += Math.exp(-0.5 * ((y + 0.5 - at) / S / 1.6) ** 2) * w * hue } // boya dalgadan geniş yayılır
      tex[k + 3] += g * sel
    }
    day[c * 4 + (lost ? 2 : 0)] += r.amount
    if (!lost && on) day[c * 4 + 1] += r.amount * r.risk
    if (sel) day[c * 4 + 3] += r.amount
  }
  for (let k = 0; k < tex.length; k += 4) { tex[k] = 1 - Math.exp(-1.15 * tex[k]); tex[k + 1] = 1 - Math.exp(-1.05 * tex[k + 1]); tex[k + 2] = 1 - Math.exp(-1.5 * tex[k + 2]); tex[k + 3] = 1 - Math.exp(-2.4 * tex[k + 3]) }
  return { tex, day }
}
/** Günlük kesitin ortak ölçeği (₺): en dolu günün açık tutarı */
export const peakOf = (day) => { let m = 1; for (let k = 0; k < day.length; k += 4) m = Math.max(m, day[k]); return m }

/** Kıyı çizgisinin ve dalgaların kıvrımı (gün). Gölgelendiricideki `warp` ile birebir aynı */
export const warp = (x, y) => 0.3 * Math.sin(y * 0.0105 + 0.6) + 0.17 * Math.sin(y * 0.027 + x * 0.0045 + 2.1) + 0.08 * Math.sin(y * 0.061 - x * 0.008)

/** Öbekler: aynı kıyıda, araları en çok 3 gün olan abonelikler. Tehlikedeki tutara göre sıralı */
export function swells(items, shore, threshold = 0) {
  const by = new Map(), out = []
  for (const r of items) { if (r.risk < threshold && r.state !== "kacti") continue; const k = `${shore.by === "paket" ? r.pkg : r.dealer}|${r.state === "kacti" ? 1 : 0}`; by.has(k) ? by.get(k).push(r) : by.set(k, [r]) }
  const close = (lane, xs) => out.push({ id: `${lane}.${xs[0].due}`, lane, name: shore.lanes.get(lane)?.name ?? "", items: xs, from: xs[0].due, to: xs[xs.length - 1].due, amount: sum(xs, (r) => r.amount), risk: sum(xs, (r) => r.amount * r.risk), lost: xs[0].state === "kacti" })
  for (const [k, xs] of by) {
    const lane = k.split("|")[0]
    let cur = []
    for (const r of [...xs].sort((a, b) => a.due - b.due)) { if (cur.length && (r.due - cur[cur.length - 1].due > 3 || r.due - cur[0].due > 9)) { close(lane, cur); cur = [] } cur.push(r) }
    if (cur.length) close(lane, cur)
  }
  return out.sort((a, b) => b.risk - a.risk)
}
/** Küre ileri çekilirse: o güne dek kimse dokunmazsa kaçması beklenen tutar */
export const drained = (items, day) => sum(items, (r) => (r.state !== "kacti" && r.due < day - 7 ? r.amount * r.risk : 0))
/** Nokta çokgenin içinde mi */
export function within(poly, x, y) { let on = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [c, d] = poly[j]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) on = !on } return on }
