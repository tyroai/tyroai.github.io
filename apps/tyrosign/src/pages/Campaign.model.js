// Tezgâhın ölçüsü: bir eksen zaman, öteki 72 kişi. Afiş, hedeflediği kişilerin iplikleri kadar geniş, yayında kaldığı gün kadar uzun.
import { HOLIDAYS, PEOPLE } from "@tyro/world"
import { addDays, daysBetween, iso, parseIso } from "@tyro/ui"
import { audience, campaignDays, campaigns, D, expired, identity, setCampaign, T } from "../state/index.js"

export const n = (d) => daysBetween(T, parseIso(d))
const FIRMS = ["TYLJ", "TYHL", "TYTC", "TYDZ", "TYEN", "TYBO", "TYYK", "TYIZ"]
// Aynı afişi taşıyan komşu dursun: satışçılar şirketin öteki satışçılara bakan ucunda
const sells = (p) => p.dept === "Satış" || p.dept === "Bayi Ağı", LATE = ["TYTC", "TYYK", "TYHL", "TYLJ"]
const near = (p) => `${sells(p) === LATE.includes(p.companyId) ? 1 : 0}${p.dept}`
/** 72 iplik: { ids, at: Map(kimlik → sıra), firms:[{ id, from, to }] } */
export function threads() {
  const ids = PEOPLE.map((p) => identity(p.id)).sort((a, b) => FIRMS.indexOf(a.companyId) - FIRMS.indexOf(b.companyId) || near(a).localeCompare(near(b), "tr")), firms = []
  ids.forEach((p, i) => { const f = firms[firms.length - 1]; f?.id === p.companyId ? (f.to = i + 1) : firms.push({ id: p.companyId, name: p.companyName, from: i, to: i + 1 }) })
  return { ids: ids.map((p) => p.id), at: new Map(ids.map((p, i) => [p.id, i])), firms }
}
/** Hedefin bitişik iplik öbekleri [[baş, son)] */
export function runs(cid, at) {
  const l = audience(cid).map((id) => at.get(id)).sort((a, b) => a - b), out = []
  for (const i of l) { const r = out[out.length - 1]; r && r[1] === i ? (r[1] = i + 1) : out.push([i, i + 1]) }
  return out
}
/** Boyacı sırası: önceliği yüksek, eşitse sonra başlayan üstte; gerçek yayın kuralının aynısı */
export const layered = () => [...campaigns()].sort((a, b) => a.priority - b.priority || (a.start < b.start ? -1 : 1))
/** Biten afişten kopmayan iplikler: [{ id, end, palette, people:[kimlik] }] */
export function loose() {
  const m = new Map()
  for (const p of PEOPLE) { const c = identity(p.id).banner; if (expired(c)) { if (!m.has(c.id)) m.set(c.id, { id: c.id, title: c.title, end: c.end, palette: c.palette, people: [] }); m.get(c.id).people.push(p.id) } }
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
export const RANGES = [{ id: "ay", label: "Ay", a: -16, b: 26 }, { id: "ceyrek", label: "Mevsim", a: -52, b: 78, phone: -34 }, { id: "yil", label: "Yıl", a: -148, b: 196 }]
/** Penceredeki ay başları ve tatiller */
export const months = (a, b) => { const out = []; for (let d = new Date(T.getFullYear(), T.getMonth() - 8, 1); daysBetween(T, d) <= b; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) { const k = daysBetween(T, d); if (k >= a) out.push({ k, d }) } return out }
export const feasts = (a, b) => { const l = HOLIDAYS instanceof Map ? [...HOLIDAYS] : HOLIDAYS; return l.map(([d, name]) => ({ k: n(d), name })).filter((h) => h.k >= a && h.k <= b) }
export const at = (k) => iso(addDays(T, k))
/** Çekirdek, hazır afişin kimliğini ve evresini yalnız yamadan okuyor: kimlik, tarihler ve taslak bilgisi hep yazılır */
export const whole = (c, p) => ({ id: c.id, start: c.start, end: c.end, draft: !!c.draft, ...p })
export const patch = (id, p, label) => setCampaign(id, whole(campaigns().find((c) => c.id === id) ?? { id }, p), label)
