// Kampanyanın ölçüsü: günler bugüne göre sayılır (0 bugün). Takvimin penceresi, boş ve üst üste günler, sonuçlar.
import { HOLIDAYS, PEOPLE } from "@tyro/world"
import { addDays, daysBetween, iso, parseIso, weekStart } from "@tyro/ui"
import { addCampaign, audience, campaignDays, campaigns, D, identity, lateBanner, setCampaign, T } from "../state/index.js"

export const n = (d) => daysBetween(T, parseIso(d))
export const at = (k) => iso(addDays(T, k))
/** Biten afişi hâlâ taşıyan imzalar: [{ id, title, end, people:[kimlik] }] */
export function loose() {
  const m = new Map()
  for (const p of PEOPLE) { const i = identity(p.id), c = i.banner; if (lateBanner(i)) { if (!m.has(c.id)) m.set(c.id, { id: c.id, title: c.title, end: c.end, people: [] }); m.get(c.id).people.push(p.id) } }
  return [...m.values()]
}
/** Takvimin genişliği, gün olarak. phone: dar ekranda kısa pencere */
export const RANGES = [{ id: "ay", label: "Ay", a: -10, b: 32, phone: [-4, 24] }, { id: "ceyrek", label: "Mevsim", a: -25, b: 79, phone: [-8, 48] }, { id: "yil", label: "Yıl", a: -148, b: 196, phone: [-60, 120] }]
/** Penceredeki ay başları ve tatiller */
export const months = (a, b) => { const out = []; for (let d = new Date(T.getFullYear(), T.getMonth() - 12, 1); daysBetween(T, d) <= b; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) { const k = daysBetween(T, d); if (k >= a) out.push({ k, d }) } return out }
export const feasts = (a, b) => [...HOLIDAYS].map(([d, name]) => ({ k: n(d), name })).filter((h) => h.k >= a && h.k <= b)
/** Penceredeki günlerin öbekleri: bos (o gün hiç afiş yok), tek, ust (aynı kişide iki afiş) → [{ t, s, e, on: [afiş], people, most: aynı gün en çok kaç afiş }] */
export function cover(a, b) {
  const list = campaigns().filter((c) => !c.draft).map((c) => ({ c, s: n(c.start), e: n(c.end), who: new Set(audience(c.id)) })), out = []
  for (let k = a; k <= b; k++) {
    const on = list.filter((x) => x.s <= k && x.e >= k), both = new Set(on.flatMap((x, i) => on.slice(i + 1).flatMap((y) => [...x.who].filter((id) => y.who.has(id))))), t = !on.length ? "bos" : both.size ? "ust" : "tek", last = out.at(-1)
    if (last?.t === t) { last.e = k; last.people = Math.max(last.people, both.size); last.most = Math.max(last.most, on.length); for (const x of on) if (!last.on.includes(x.c)) last.on.push(x.c) } else out.push({ t, s: k, e: k, on: on.map((x) => x.c), people: both.size, most: on.length })
  }
  return out
}
/** Son 30 gün ve önceki 30 gün: { clicks, sent, was } */
export function month30() {
  const sum = (a, b, f) => campaigns().reduce((t, c) => t + campaignDays(c.id).filter((x) => x.d > D(a) && x.d <= D(b)).reduce((s, x) => s + x[f], 0), 0)
  return { clicks: sum(-30, 0, "clicks"), sent: sum(-30, 0, "sent"), was: sum(-60, -30, "clicks"), wasSent: sum(-60, -30, "sent") }
}
/** Son haftalar: [{ d: pazartesi, v, of: { afiş: tık } }] */
export function weeks(count = 14) {
  const first = addDays(weekStart(T), -7 * (count - 1)), out = Array.from({ length: count }, (_, i) => ({ d: addDays(first, 7 * i), v: 0, of: {} }))
  for (const c of campaigns()) for (const x of campaignDays(c.id)) { const i = Math.floor(daysBetween(first, parseIso(x.d)) / 7); if (i >= 0) { out[i].v += x.clicks; out[i].of[c.id] = (out[i].of[c.id] ?? 0) + x.clicks } }
  return out
}
/** Çekirdek, hazır afişin kimliğini ve evresini yalnız yamadan okuyor: kimlik, tarihler ve taslak bilgisi hep yazılır */
export const whole = (c, p) => ({ id: c.id, start: c.start, end: c.end, draft: !!c.draft, ...p })
export const patch = (id, p, label) => setCampaign(id, whole(campaigns().find((c) => c.id === id) ?? { id }, p), label)
/** Aynı afişi yeni tarihle taslak olarak açar → { id, undo } */
export const again = ({ phase: _, id: __, ...c }) => addCampaign({ ...c, start: D(3), end: D(17), draft: true, seed: `${c.seed}-2` })
/** Kime gidiyor: "Herkes" ya da şirket ve birim adları */
export const toWhom = (c, name) => [...c.target.companies.map(name), ...c.target.depts].join(", ") || "Herkes"
