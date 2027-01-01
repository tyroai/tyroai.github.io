// Afiş duvarının ölçüsü: bir eksen zaman, öteki raylar. Afiş yayında kaldığı gün kadar uzun, ulaştığı kişi kadar boylu.
import { HOLIDAYS, PEOPLE } from "@tyro/world"
import { addDays, daysBetween, iso, parseIso } from "@tyro/ui"
import { campaignDays, campaigns, D, identity, lateBanner, setCampaign, T } from "../state/index.js"

export const n = (d) => daysBetween(T, parseIso(d))
/** Raylara dizer: aynı anda yayında olan iki afiş hiç üst üste binmez. Her afiş en uzun süredir boş duran raya asılır.
 *  box: araya girecek ek kutu (bayram yeri). Döner: { lanes, of: Map(kimlik → ray) } */
export function pack(list, least = 3) {
  const ends = Array(least).fill(-1e6), of = new Map()
  for (const it of [...list].sort((x, y) => x.s - y.s || x.e - y.e)) {
    let k = ends.reduce((m, e, i) => (e < ends[m] ? i : m), 0)
    if (ends[k] + 1 >= it.s) { k = ends.length; ends.push(0) }
    ends[k] = it.e; of.set(it.id, k)
  }
  return { lanes: ends.length, of }
}
/** Biten afişi hâlâ taşıyan imzalar: [{ id, end, palette, people:[kimlik] }] */
export function loose() {
  const m = new Map()
  for (const p of PEOPLE) { const i = identity(p.id), c = i.banner; if (lateBanner(i)) { if (!m.has(c.id)) m.set(c.id, { id: c.id, title: c.title, end: c.end, palette: c.palette, people: [] }); m.get(c.id).people.push(p.id) } }
  return [...m.values()]
}
/** Günlük tıklama, iki yana yumuşatılmış: hafta sonu çukuru gürültü yapmasın */
export function spill(cid) {
  const l = campaignDays(cid)
  return l.map((x, i) => { let s = 0, w = 0; for (let k = -3; k <= 3; k++) { const q = l[i + k]; if (q) { const a = 4 - Math.abs(k); s += q.clicks * a; w += a } } return { d: n(x.d), v: s / w, clicks: x.clicks, sent: x.sent } })
}
/** Son 30 gün ve önceki 30 gün */
export function month30() {
  const sum = (a, b) => campaigns().map((c) => ({ c, v: campaignDays(c.id).filter((x) => x.d > D(a) && x.d <= D(b)).reduce((s, x) => s + x.clicks, 0) })).filter((x) => x.v)
  const now = sum(-30, 0), old = sum(-60, -30), t = (l) => l.reduce((s, x) => s + x.v, 0)
  return { rows: now, v: t(now), was: t(old) }
}
/** phone: telefonda geçmiş kısa başlar, bugün ilk ekranda kalır */
export const RANGES = [{ id: "ay", label: "Ay", a: -13, b: 30 }, { id: "ceyrek", label: "Mevsim", a: -31, b: 64, phone: -24 }, { id: "yil", label: "Yıl", a: -148, b: 196, phone: -80 }]
/** Penceredeki ay başları ve tatiller */
export const months = (a, b) => { const out = []; for (let d = new Date(T.getFullYear(), T.getMonth() - 8, 1); daysBetween(T, d) <= b; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) { const k = daysBetween(T, d); if (k >= a) out.push({ k, d }) } return out }
export const feasts = (a, b) => { const l = HOLIDAYS instanceof Map ? [...HOLIDAYS] : HOLIDAYS; return l.map(([d, name]) => ({ k: n(d), name })).filter((h) => h.k >= a && h.k <= b) }
export const at = (k) => iso(addDays(T, k))
/** Çekirdek, hazır afişin kimliğini ve evresini yalnız yamadan okuyor: kimlik, tarihler ve taslak bilgisi hep yazılır */
export const whole = (c, p) => ({ id: c.id, start: c.start, end: c.end, draft: !!c.draft, ...p })
export const patch = (id, p, label) => setCampaign(id, whole(campaigns().find((c) => c.id === id) ?? { id }, p), label)
