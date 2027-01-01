// Ağ: 25 noktalık zaman, ölçüler, genel rakamlar. Harita, kahraman rakam ve Sor aynı işlevlerden okur.
import { money, num, pct, signedPct } from "@tyro/ui/lib/format.js"
import { GRACE, HORIZON, SOON } from "../data/catalog.js"
import { DEALERS } from "../data/world.js"
import { NOW } from "../data/time.js"
import { AGO, breathOf, facts, total } from "./facts.js"
import { allDealers, dealers } from "./dealers.js"
import { renewals, RISK_DAYS } from "./renewals.js"
import { memo } from "./store.js"

/** Ölçüler. good: artış iyi mi · span: rakamın dönemi (kahraman rakamın altında yazılır; geçmiş ayda yerini ayın adı alır) */
export const METRICS = [
  { id: "abonelik", label: "Abonelik", tip: "Bugün canlı abonelik", format: (v) => num(v), kind: "num", good: true },
  { id: "ciro", label: "Ciro", tip: "Son 30 gün, KDV hariç", span: "son 30 gün", format: (v) => money(v), kind: "money", good: true },
  { id: "buyume", label: "Büyüme", tip: "90 gün öncesine göre", span: "90 günde", format: (v) => signedPct(v), kind: "pct", good: true },
  { id: "kayip", label: "Kayıp", tip: "Son 30 günde kaçan", span: "son 30 gün", format: (v) => num(v), kind: "num", good: false },
]
export const metric = (id) => METRICS.find((x) => x.id === id) ?? METRICS[0]

/** Bir ayın ağı: bayi başına { id, i, open, live, ciro, growth, lost, value }. Sürüklerken doğrudan çağrılır (her ay bir kez kurulur). */
export const networkAt = memo((m = NOW, id = "abonelik") => {
  const { M } = facts(), cols = NOW + 2
  return dealers().map((d) => {
    const o = d.i * cols + m, base = d.i < DEALERS.length, live = base ? M.live[o] : 0, was = base ? (m === NOW ? d.was : m >= 3 ? M.live[o - 3] : 0) : 0
    const growth = was >= 8 ? live / was - 1 : null, ciro = base ? M.rev30[o] : 0, lost = base ? M.lost30[o] : 0
    return { id: d.id, i: d.i, open: base ? live > 0 : m === NOW, live, ciro, growth, lost, value: id === "ciro" ? ciro : id === "buyume" ? growth : id === "kayip" ? lost : live }
  })
})
/** Bir ayın ağ toplamı: { dealers, live, ciro, lost, growth, value } */
export const totalsAt = memo((m = NOW, id = "abonelik", region = null) => {
  const inside = region && new Set(allDealers().filter((d) => d.region === region).map((d) => d.id))
  const rows = networkAt(m).filter((r) => !inside || inside.has(r.id)), sum = (k) => rows.reduce((s, r) => s + (r[k] ?? 0), 0)
  const live = sum("live"), was = m === NOW ? dealers().filter((d) => !inside || inside.has(d.id)).reduce((s, d) => s + d.was, 0) : m >= 3 ? networkAt(m - 3).filter((r) => !inside || inside.has(r.id)).reduce((s, r) => s + r.live, 0) : 0
  const out = { dealers: rows.filter((r) => r.open).length, live, ciro: sum("ciro"), lost: sum("lost"), growth: was >= 8 ? live / was - 1 : null }
  return { ...out, value: id === "ciro" ? out.ciro : id === "buyume" ? out.growth : id === "kayip" ? out.lost : out.live }
})
/** 25 noktalık çizgi: series("abonelik") */
export const series = memo((id = "abonelik", region = null) => Array.from({ length: NOW + 1 }, (_, m) => totalsAt(m, id, region).value))

/** Genel rakamlar: bütün ekranların kahraman rakamı buradan */
export const kpis = memo(() => {
  const list = dealers(), live = total("live", NOW), was = total("live", AGO), now = breathOf(total("ren12", NOW), total("lap12", NOW)), then = breathOf(total("ren12", AGO), total("lap12", AGO)), queue = renewals()
  const sum = (a, f) => a.reduce((s, x) => s + f(x), 0), ahead = queue.filter((r) => r.due >= 0 && r.due <= HORIZON), late = queue.filter((r) => r.due < 0)
  return {
    live, was, growth: was ? live / was - 1 : null, fresh30: total("fresh30", NOW), lost30: total("lost30", NOW), fresh90: total("fresh90", NOW), lost90: total("lost90", NOW),
    dealers: list.length, dealersFresh: list.filter((d) => d.fresh).length, biz: sum(list, (d) => d.biz), term: sum(list, (d) => d.term), quiet: sum(list, (d) => d.quiet),
    arr: sum(list, (d) => d.arr), rev30: total("rev30", NOW), rev30Was: total("rev30", NOW - 1), breath: now.rate, breathWas: then.rate,
    soon: ahead.filter((r) => r.due <= SOON).length, soonAmount: sum(ahead.filter((r) => r.due <= SOON), (r) => r.amount), late: late.length, lateAmount: sum(late, (r) => r.amount),
    ahead: ahead.length, aheadAmount: sum(ahead, (r) => r.amount), risk: sum(queue, (r) => r.amount * r.risk), risk30: sum(queue.filter((r) => r.due <= RISK_DAYS), (r) => r.amount * r.risk),
  }
})
/** Canlı sayılan: dökümlerin dayanağı */
export const LIVE = `Vadesi en çok ${GRACE} gün geçmiş abonelik`
/** "Neden?" satırları (kitin <Why rows source>): why("live") … */
export function why(id) {
  const k = kpis()
  if (id === "live") return { rows: [{ label: "90 gün önce", v: k.was, text: num(k.was) }, { label: "Yeni", v: k.fresh90, text: num(k.fresh90), op: "+", tone: "var(--ty-good)" }, { label: "Kaçan", v: k.lost90, text: num(k.lost90), op: "−", tone: "var(--ty-bad)" }, { label: "Abonelik", text: num(k.live), total: true }], source: LIVE }
  if (id === "breath") { const a = total("ren12", NOW), b = total("lap12", NOW); return { rows: [{ label: "Yenilenen", v: a, text: num(a), tone: "var(--ty-good)" }, { label: "Kaçan", v: b, text: num(b), op: "+", tone: "var(--ty-bad)" }, { label: "Yenileme oranı", text: pct(k.breath, 1), total: true }], source: "Son 365 gün, yıllık abonelikler" } }
  if (id === "risk") { const all = renewals({ to: RISK_DAYS }).reduce((s, r) => s + r.amount, 0), safe = all - k.risk30; return { rows: [{ label: "Vadesi gelen", v: all, text: money(all) }, { label: "Yenilenmesi beklenen", v: safe, text: money(safe), op: "−" }, { label: "Riskte", text: money(k.risk30), total: true }], source: `Tutar × kaçma olasılığı, ${RISK_DAYS} gün` } }
  return null
}
