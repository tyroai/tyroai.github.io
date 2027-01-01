// Üç görünümün ortak parçaları: süzgeç, tür seçimi, işler, durum etiketi ve sefer çizgisi.
import { useMemo } from "react"
import { useSearchParams } from "react-router-dom"
import { money, toast } from "@tyro/ui"
import { finder } from "@tyro/ui/lib/route.js"
import { State } from "@tyro/ui/look.jsx"
import { bestBerth } from "../state/model.js"
import { nudge, sent } from "../state/decisions.js"
import { draftFor } from "../state/drafts.js"
import { view } from "../state/view.js"
import { DAY, fmtDay, fmtSpan } from "../state/time.js"
import { days, tx, word } from "../state/words.js"
import { planFor } from "../lens/plan.js"
import { Mark, ModeIcon } from "../marks.jsx"
import { MODE_IDS, modeOf, sails } from "../state/modes.js"

export const usd = (v) => money(v, "USD")
export const LOOKS = () => [{ id: "pano", label: tx("Pano", "Dashboard") }, { id: "gemiler", label: tx("Sevkiyatlar", "Shipments") }, { id: "zaman", label: tx("Zaman çizelgesi", "Timeline") }]
export const KEYS = ["q", "mode", "market", "cargo", "port", "stage"]

// ── Adres: görünüm, süzgeç, açık gemi ──
/** Görünüm: adres (?view=), sonra en son seçilen, yoksa Pano */
export function useLook() {
  const [p, set] = useSearchParams(), ids = ["pano", "gemiler", "zaman"], kept = view.use((v) => v.look), look = [p.get("view"), kept].find((x) => ids.includes(x)) ?? "pano"
  return [look, (id, more = {}) => { view.set({ look: id }); set((q) => { const n = new URLSearchParams(q); n.set("view", id); for (const [k, v] of Object.entries(more)) v ? n.set(k, v) : n.delete(k); return n }, { replace: true }) }]
}
export function useSift() {
  const [p, set] = useSearchParams()
  return useMemo(() => {
    const now = Object.fromEntries(KEYS.map((k) => [k, p.get(k)])), put = (patch) => set((q) => { const n = new URLSearchParams(q); for (const [k, v] of Object.entries(patch)) v ? n.set(k, v) : n.delete(k); return n }, { replace: true })
    return { ...now, q: now.q ?? "", on: KEYS.some((k) => now[k]), set: put, clear: () => put(Object.fromEntries(KEYS.map((k) => [k, null]))) }
  }, [p, set])
}
/** Süzülmüş sevkiyatlar. `mode`: taşıma türü. `stage`: aşama kimliği, `risk` (para yakan ya da yakacak) ya da `is` (bekleyen işi olan) */
export const sifted = (ships, sift, skip) => { const ok = finder(sift.q); return ships.filter((s) => ok(s.label, s.nos.join(" "), s.from, s.to, s.at, modeOf(s).one, word(s.cargo), s.cargo, s.segment, s.seller, s.owner, s.parcels.map((x) => x.buyer).join(" ")) && (!sift.mode || s.mode === sift.mode) && (!sift.market || s.segment === sift.market) && (!sift.cargo || s.cargo === sift.cargo) && (!sift.port || [s.to, s.from, s.at].includes(sift.port)) && (skip || !sift.stage || inStage(s, sift.stage))) }
export const inStage = (s, k) => (k === "risk" ? s.stage !== "done" && s.risk.total > 0 : k === "is" ? s.needs.length > 0 && !s.handled : s.stage === k)
const options = (list, f, g = (x) => x) => [...new Set(list.map(f))].map((id) => ({ id, label: g(id) })).sort((a, b) => a.label.localeCompare(b.label))
export const picksOf = (ships) => [
  { key: "market", label: tx("Pazar", "Market"), all: tx("Bütün pazarlar", "All markets"), options: options(ships, (s) => s.segment) },
  { key: "cargo", label: tx("Yük", "Cargo"), all: tx("Bütün yükler", "All cargo"), options: options(ships, (s) => s.cargo, word) },
  { key: "port", label: tx("Yer", "Place"), all: tx("Bütün yerler", "All places"), options: options(ships.flatMap((s) => [s.from, s.to, s.at]), (x) => x) },
]
export const hitsOf = (w, open, sift) => (t) => {
  const ok = finder(t), ports = [...new Set(w.ships.flatMap((s) => [s.to, s.from, s.at]))], buyers = [...new Set(w.ships.flatMap((s) => s.parcels.map((x) => x.buyer)))]
  return [...w.ships.filter((s) => ok(s.label, s.nos.join(" "))).slice(0, 5).map((s) => ({ id: s.id, label: s.label, kind: stageOf(s)[1], mark: <ShipMark s={s} size={24} />, run: () => open(s.id) })), ...ports.filter((x) => ok(x)).slice(0, 3).map((x) => ({ id: `p:${x}`, label: x, kind: tx("Yer", "Place"), run: () => sift.set({ port: x, q: null }) })), ...buyers.filter((x) => ok(x)).slice(0, 3).map((x) => ({ id: `b:${x}`, label: x, kind: tx("Alıcı", "Buyer"), run: () => sift.set({ q: x }) }))].slice(0, 8)
}

// ── Aşama ──
export const STAGES = () => [["open", tx("Taşıyıcısı yok", "No carrier"), "var(--td-plan)"], ["booked", tx("Ayarlandı", "Booked"), "var(--td-plan)"], ["load", tx("Yüklüyor", "Loading"), "var(--td-load)"], ["sea", tx("Yolda", "On the way"), "var(--td-sea)"], ["wait", tx("Bekliyor", "Waiting"), "var(--td-wait)"], ["berth", tx("Boşaltma, teslim", "Unloading"), "var(--td-berth)"], ["done", tx("Bitti", "Finished"), "var(--td-hull)"]]
/** [işaret, söz] */
export const stageOf = (s) => { const W = modeOf(s), name = { open: W.none, sea: W.go, berth: W.out }[s.stage] ?? STAGES().find((x) => x[0] === s.stage)[1]; return s.stage === "wait" && s.clock?.over ? ["kotu", W.burning] : [{ open: "yeni", wait: "uyari", berth: "iyi", done: "iyi" }[s.stage], name] }
export const StageTag = ({ s }) => { const [t, name] = stageOf(s); return <State t={t}>{name}</State> }

export const ShipMark = Mark

// ── Sefer çizgisi: yükleme, deniz, bekleme, boşaltma; işaret geminin bugünkü yeri ──
export function Track({ s, now }) {
  const [a, b] = [s.loadEta, s.doneAt], x = (t) => Math.min(100, Math.max(0, ((t - a) / (b - a)) * 100)), due = s.clock?.due ?? Infinity, plan = s.stage === "open" || s.stage === "booked"
  const parts = [["load", a, s.bl], ["sea", s.bl, s.notice], ["wait", s.notice, Math.min(s.berthAt, Math.max(s.notice, due))], ["burn", Math.max(s.notice, due), s.berthAt], ...(sails(s) ? [["berth", s.berthAt, Math.min(s.doneAt, Math.max(s.berthAt, due))], ["burn", Math.max(s.berthAt, due), s.doneAt]] : [["berth", s.berthAt, s.doneAt]])].filter(([, p, q]) => q > p)
  return <span className="td-iz" data-plan={plan || undefined} data-tip={`${s.from} → ${s.to}`}>{parts.map(([k, p, q], i) => <i key={i} data-k={k} style={{ left: `${x(p)}%`, width: `${x(q) - x(p)}%` }} />)}{now > a && now < b && <b style={{ left: `${x(now)}%` }} />}</span>
}

/** Taşıma türü: bütün görünümlerin üstünde, tek dokunuşla daralır */
export function Modes({ ships, sift }) {
  const have = MODE_IDS.filter((m) => m === sift.mode || ships.some((s) => s.mode === m))
  if (have.length < 2 && !sift.mode) return null
  const chip = (id, label, n, mark) => <button key={id ?? "all"} type="button" className="fv-hap" aria-pressed={(sift.mode ?? null) === id} onClick={() => sift.set({ mode: sift.mode === id ? null : id })}>{mark}{label}<b>{n}</b></button>
  return <div className="fw-hapla td-turler" role="group" aria-label={tx("Taşıma türü", "Transport")} data-light="turler">{chip(null, tx("Hepsi", "All"), ships.length)}{have.map((m) => chip(m, modeOf(m).many, ships.filter((s) => s.mode === m).length, <ModeIcon mode={m} />))}</div>
}

// ── İşler: gemi başına en acil iş, tek dokunuşla ──
const VERB = { acceptEta: ["Kabul et", "Accept"], extendLaycan: ["Uzat", "Extend"] }
/** open(id): gemiyi açar. Sorulan (nudged) gemiler sona iner. */
export function jobsOf(w, ships, open) {
  const ids = new Set(ships.map((s) => s.id)), seen = new Set(), out = []
  for (const n of w.needs) {
    const s = w.byId[n.ship]
    if (!ids.has(s.id) || seen.has(s.id)) continue
    seen.add(s.id)
    const best = s.offers?.find((o) => o.best), swap = s.stage === "wait" ? bestBerth(w, s) : null, plan = planFor(w, s, { offer: best?.name }), asked = !!s.nudged && (!plan || plan.letter), go = () => open(s.id)
    const why = s.stage === "open" ? (best ? tx(`En iyi teklif ${best.label}`, `Best offer ${best.label}`) : "") : swap ? tx(`Öne alınırsa ${usd(swap.saving)} kurtulur`, `Move her up, save ${usd(swap.saving)}`) : s.hold ? s.hold.text : s.report && !s.report.accepted ? s.report.why : ""
    const run = !plan || plan.off || asked ? go : plan.letter ? () => { const d = draftFor(s, plan.letter); toast(sent(d), { undo: nudge(s, d) }) } : () => { const undo = plan.run(); if (undo) toast(plan.done, { undo }) }
    out.push({
      id: s.id, kind: n.kind, asked, mark: <ShipMark s={s} />, name: s.label, text: why || n.text, open: go, run,
      value: n.usd ? usd(n.usd) : n.kind === "eta" ? `+${days(s.report.days)}` : n.kind === "vessel" ? fmtDay(s.laycan.from) : n.by ? fmtDay(n.by) : "", tone: n.kind === "demurrage" || n.kind === "laycan" ? "kotu" : undefined,
      label: asked ? tx("Soruldu", "Asked") : !plan || plan.off ? tx("Aç", "Open") : plan.letter ? (plan.letter === "document" ? tx("Belgeyi iste", "Ask for it") : modeOf(s).ask) : swap ? tx("Öne al", "Move up") : n.act === "nameVessel" ? modeOf(s).name : tx(...(VERB[n.act] ?? ["Uygula", "Apply"])),
    })
  }
  return out.sort((a, b) => a.asked - b.asked)
}
export const late = (s) => (s.slip > 0 ? tx(`${days(s.slip)} geç`, `${days(s.slip)} late`) : s.slip < 0 ? tx(`${days(-s.slip)} erken`, `${days(-s.slip)} early`) : tx("planında", "on plan"))
export const over = (s) => fmtSpan(Math.max(0, s.costEnd - s.clock.due))
export { DAY }
