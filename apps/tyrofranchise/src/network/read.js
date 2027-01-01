// Ağ ekranının okumaları: kahraman rakam, farkı, nedeni, riski. Seçicilerden toplanır; burada yeni kural yok.
import { money, num, pct, signedPct, sum } from "@tyro/ui"
import { allDealers, dealers, GRACE, LIVE, memo, metric, networkAt, NOW, pulse, renewals, RISK_DAYS, totalsAt } from "@/state/index.js"
import { ENDS } from "./model.js"

const NEAR = ENDS.reduce((a, e, m) => (Math.abs(e + 90) < Math.abs(ENDS[a] + 90) ? m : a), 0) // bugünden üç ay öncesine en yakın ay sonu
const back = (m) => (m === NOW ? NEAR : m - 3)
const scoped = (region) => dealers().filter((d) => !region || d.region === region)

/** { value, change, dealers, kind, good }: seçili ay, ölçü ve bölge */
export const heroOf = memo((m = NOW, id = "abonelik", region = null) => {
  const t = totalsAt(m, id, region), was = back(m) >= 0 ? totalsAt(back(m), id, region).value : null
  return { value: t.value, dealers: t.dealers, kind: metric(id).kind, good: metric(id).good, change: id === "abonelik" ? t.growth : id === "buyume" ? null : was ? t.value / was - 1 : null }
})
/** 30 günde kaçması beklenen tutar */
export const riskOf = memo((region = null) => sum(renewals({ to: RISK_DAYS }).filter((r) => !region || r.region === region), (r) => r.amount * r.risk), ["paid", "grace", "gone", "remind"])

const name = new Map(), title = (id) => { if (!name.has(id)) for (const d of allDealers()) name.set(d.id, d.name); return name.get(id) ?? "" }
/** "Neden?" satırları: her ölçü için o ayın, o bölgenin hesabı */
export const whyOf = memo((m = NOW, id = "abonelik", region = null) => {
  const list = scoped(region), ids = new Set(list.map((d) => d.id)), rows = networkAt(m, id).filter((r) => ids.has(r.id)), t = totalsAt(m, id, region), M = metric(id)
  if (id === "abonelik" || id === "buyume") {
    const now = m === NOW, line = (k) => (now ? sum(list, (d) => d[`${k}90`]) : sum(list, (d) => sum(pulse(d.id).slice(Math.max(1, m - 2), m + 1), (p) => p[k]))), fresh = line("fresh"), lost = line("lost"), was = t.live - fresh + lost
    const steps = [{ label: now ? "90 gün önce" : "Üç ay önce", v: was, text: num(was) }, { label: "Yeni", v: fresh, text: num(fresh), op: "+", tone: "var(--ty-good)" }, { label: "Kaçan", v: lost, text: num(lost), op: "−", tone: "var(--ty-bad)" }]
    return { rows: id === "abonelik" ? [...steps, { label: "Abonelik", text: num(t.live), total: true }] : [...steps, { label: "Büyüme", text: signedPct(t.growth), total: true }], source: LIVE }
  }
  // Ciro ve kayıp: nereden geldiği. Bölge seçiliyken bayi, değilken bölge
  const g = new Map(); for (const r of rows) { const k = region || list.length === 1 ? title(r.id) : list.find((d) => d.id === r.id).region; g.set(k, (g.get(k) ?? 0) + r.value) }
  const all = [...g].filter(([, v]) => v).sort((a, b) => b[1] - a[1]), top = all.slice(0, 5), rest = sum(all.slice(5), ([, v]) => v)
  return { rows: [...top, ...(rest ? [["Diğer", rest]] : [])].map(([label, v], k) => ({ label, v, text: M.format(v), op: k ? "+" : "", tone: id === "kayip" ? "var(--ty-bad)" : undefined })).concat({ label: M.label, text: M.format(t.value), total: true }), source: id === "ciro" ? "Son 30 günün ödemeleri, iadeler düşülmüş, KDV hariç" : `Son 30 günde ${GRACE} günlük hoşgörüsü dolan ya da iade edilen` }
})
/** Üstüne gelince: bayi ya da il, seçili ayın gerçeği */
export function tipOf(hit, m, id, provinceOf, waiting) {
  if (hit.id) {
    const d = dealers().find((x) => x.id === hit.id), r = networkAt(m, id).find((x) => x.id === hit.id)
    if (!d || !r) return null
    return [d.name === d.city ? d.name : `${d.name}, ${d.city}`, [["Abonelik", num(r.live)], ["Büyüme", r.growth == null ? "yeni bayi" : signedPct(r.growth, 0)], ...(id === "ciro" ? [["Ciro, 30 gün", money(r.ciro)]] : id === "kayip" ? [["Kaçan, 30 gün", num(r.lost)]] : [])]]
  }
  const p = hit.plate && provinceOf(hit.plate)
  if (!p) return null
  const open = networkAt(m, id).filter((r) => r.open && p.dealers.includes(r.id)), n = waiting(p.plate)
  return [p.name, open.length ? [["Bayi", num(open.length)], ["Abonelik", num(sum(open, (r) => r.live))], ["Ulaşılan", pct(p.biz / Math.max(1, p.biz + p.gap))]] : [["Bayi", "yok"], ["Boşluk", `${num(p.gap || Math.round(p.potential * 0.055))} işletme`], ...(n ? [["Aday", num(n)]] : [])]]
}
