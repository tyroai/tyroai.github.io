// Makara rafı: kişileri raflara dizer. Tüpün eni, kişinin projelere ayırdığı payla orantılı. Ekran ne kadar dar olursa olsun herkes rafta.
import { clamp, sum } from "@tyro/ui"
import { MEMBER } from "../state/index.js"

/** Diziliş sıkılığı, genişten dara: aralık, bir kişinin en dar yeri, tüpün yanındaki boşluk. Sonuncusunda ad yazılmaz, yüz kalır */
const FITS = [{ gap: 6, min: 38, pad: 14 }, { gap: 2, min: 38, pad: 8 }, { gap: 2, min: 20, pad: 4, tight: true }]
const base = (id) => MEMBER.get(id).base, unit = (id) => MEMBER.get(id).unit
const cols = (row, k, f) => row.map((id) => Math.max(f.min, base(id) * k + f.pad))
const need = (row, k, f) => sum(cols(row, k, f)) + f.gap * (row.length - 1)
const widest = (rows, k, f) => Math.max(...rows.map((r) => need(r, k, f)))

/** Sırayı bozmadan n rafa böl: en dolu raf olabildiğince boş kalsın; ucu ucunaysa kesim birim sınırına gelsin */
function split(ids, n, f, grouped) {
  const K = 0.3, memo = new Map()
  const go = (from, left) => {
    if (left === 1) return { v: need(ids.slice(from), K, f), cuts: [] }
    const key = from * 8 + left
    if (memo.has(key)) return memo.get(key)
    let best = { v: Infinity, cuts: [] }
    for (let c = from + 1; c <= ids.length - left + 1; c++) {
      const rest = go(c, left - 1), v = Math.max(need(ids.slice(from, c), K, f), rest.v) + (grouped && unit(ids[c]) === unit(ids[c - 1]) ? 34 : 0)
      if (v < best.v) best = { v, cuts: [c, ...rest.cuts] }
    }
    memo.set(key, best)
    return best
  }
  const cuts = [0, ...go(0, n).cuts, ids.length]
  return cuts.slice(1).map((c, i) => ids.slice(cuts[i], c))
}

/** → { h: bir haftanın boyu, tight: adlar sığmıyor, shelves: [{ y }], at: Map(kişi → { x, y, R, col }), height } · lens: açık merceğin sağdan kapattığı yer · low: alçak pencere, sayfa kayar, raf sayısını boy değil adlar belirler */
export function racks(ids, { W, H, phone, low, grouped, left, right, lens = 0 }) {
  const top = phone ? 118 : 16, foot = phone ? 58 : 66, tall = (n) => (H - 76 - top - n * (foot + 22)) / n / 12
  let room = W - left - right, f = { gap: 4, min: 40, pad: 10 }, scale = 0.3, rows = [], per = 0
  if (phone) { per = Math.max(5, Math.floor(room / 46)); for (let i = 0; i < ids.length; i += per) rows.push(ids.slice(i, i + per)) } else {
    // Raflar ekrana göre kurulur: adlar sığana dek bir raf daha, haftalar okunur kaldıkça. Mercek açılınca kimse raf değiştirmez, yalnız sıklaşır
    const at = (n, q) => split(ids, n, q, grouped)
    let n = 2
    while (n < 5 && (low || tall(n + 1) >= 13) && widest(at(n, FITS[1]), 0.2, FITS[1]) > room) n++
    f = FITS.find((q) => widest(at(n, q), 0.2, q) <= room) ?? FITS[2]
    rows = at(n, f); scale = 0.62
    if (lens && widest(rows, 0.1, FITS[2]) <= W - left - lens) { room = W - left - lens; f = FITS.find((q) => widest(rows, 0.2, q) <= room) ?? FITS[2] }
    while (scale > 0.1 && widest(rows, scale, f) > room) scale -= 0.01
  }
  const h = phone || low ? 13 : clamp(tall(rows.length), 12, 34), at = new Map(), shelves = []
  rows.forEach((r, i) => {
    const y = top + i * (h * 12 + foot + 22), c = cols(r, scale, f), used = sum(c), edge = (k) => grouped && !phone && k && unit(r[k]) !== unit(r[k - 1]), breaks = r.filter((_, k) => edge(k)).length
    const wide = breaks ? clamp((room - used - f.gap * (r.length - 1)) / breaks, 0, 26) : 0
    const slack = phone ? (room - used) / Math.max(1, per) : clamp((room - used - wide * breaks) / Math.max(1, r.length - 1), 0, 48)
    let x = left
    shelves.push({ y })
    r.forEach((id, k) => { if (edge(k)) x += wide; at.set(id, { x, y, col: c[k], R: Math.max(5, (base(id) * scale) / 2) }); x += c[k] + slack })
  })
  return { h, shelves, at, tight: !!f.tight, height: top + rows.length * (h * 12 + foot + 22) + 120 }
}
