// Makara rafı: kişileri raflara dizer. Tüpün eni, kişinin projelere ayırdığı payla orantılı.
import { clamp, sum } from "@tyro/ui"
import { MEMBER } from "../state/index.js"

/** → { h: bir haftanın boyu, tight: adlar sığmıyor, shelves: [{ y }], at: Map(kişi → { x, y, R, col }), height } */
export function racks(ids, { W, H, phone, grouped, left, right }) {
  const room = W - left - right, top = phone ? 118 : 16, rows = []
  let scale, min, gap, per
  if (phone) { per = Math.max(5, Math.floor(room / 46)); scale = 0.3; min = 40; gap = 4; for (let i = 0; i < ids.length; i += per) rows.push(ids.slice(i, i + per)) } else {
    // Payların toplamını iki rafa eşit böl
    const total = sum(ids, (id) => MEMBER.get(id).base + 24)
    let z = 0, cut = 0, best = 1e9
    ids.forEach((id, i) => { if (i && (!grouped || MEMBER.get(id).unit !== MEMBER.get(ids[i - 1]).unit) && Math.abs(z - total / 2) < best) { best = Math.abs(z - total / 2); cut = i } z += MEMBER.get(id).base + 24 })
    rows.push(ids.slice(0, cut), ids.slice(cut))
    gap = room > 760 ? 8 : 2; min = room > 760 ? 38 : 24
    // Ölçek: en sıkışık raf bile sığsın
    scale = 0.62
    const need = (r, k) => sum(r, (id) => Math.max(min, MEMBER.get(id).base * k + (room > 760 ? 14 : 6))) + gap * (r.length - 1)
    while (scale > 0.2 && rows.some((r) => need(r, scale) > room)) scale -= 0.01
  }
  const foot = phone ? 58 : 66, h = phone ? 13 : clamp((H - 76 - top - rows.length * (foot + 22)) / rows.length / 12, 14, 34), at = new Map(), shelves = []
  rows.forEach((r, i) => {
    const y = top + i * (h * 12 + foot + 22), cols = r.map((id) => Math.max(min, MEMBER.get(id).base * scale + (phone ? 10 : room > 760 ? 14 : 6)))
    const breaks = grouped && !phone ? r.filter((id, k) => k && MEMBER.get(id).unit !== MEMBER.get(r[k - 1]).unit).length : 0, wide = breaks ? Math.min(26, (room - sum(cols) - gap * (r.length - 1)) / breaks) : 0
    const slack = phone ? (room - sum(cols)) / Math.max(1, per) : clamp((room - sum(cols) - wide * breaks) / Math.max(1, r.length - 1), 0, 48)
    let x = left
    shelves.push({ y })
    r.forEach((id, k) => { const m = MEMBER.get(id); if (breaks && k && m.unit !== MEMBER.get(r[k - 1]).unit) x += Math.max(0, wide); at.set(id, { x, y, col: cols[k], R: Math.max(5, (m.base * scale) / 2) }); x += cols[k] + slack })
  })
  return { h, shelves, at, tight: !phone && room <= 760, height: top + rows.length * (h * 12 + foot + 22) + 120 }
}
