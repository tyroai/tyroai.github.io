// Üç görünümün ortak parçaları: süzgeç, işler, durum etiketi, küçük gemi ve sefer çizgisi.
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
import { cargoTone } from "../lens/Hull.jsx"

export const usd = (v) => money(v, "USD")
export const LOOKS = () => [{ id: "pano", label: tx("Pano", "Dashboard") }, { id: "gemiler", label: tx("Gemiler", "Ships") }, { id: "zaman", label: tx("Zaman çizelgesi", "Timeline") }]
const KEYS = ["q", "market", "cargo", "port", "stage"]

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
/** Süzülmüş gemiler. `stage`: aşama kimliği, `risk` (para yakan ya da yakacak) ya da `is` (bekleyen işi olan) */
export const sifted = (ships, sift, skip) => { const ok = finder(sift.q); return ships.filter((s) => ok(s.label, s.nos.join(" "), s.from, s.to, word(s.cargo), s.cargo, s.segment, s.seller, s.owner, s.parcels.map((x) => x.buyer).join(" ")) && (!sift.market || s.segment === sift.market) && (!sift.cargo || s.cargo === sift.cargo) && (!sift.port || s.to === sift.port || s.from === sift.port) && (skip || !sift.stage || inStage(s, sift.stage))) }
export const inStage = (s, k) => (k === "risk" ? s.stage !== "done" && s.risk.total > 0 : k === "is" ? s.needs.length > 0 && !s.handled : s.stage === k)
const options = (list, f, g = (x) => x) => [...new Set(list.map(f))].map((id) => ({ id, label: g(id) })).sort((a, b) => a.label.localeCompare(b.label))
export const picksOf = (ships) => [
  { key: "market", label: tx("Pazar", "Market"), all: tx("Bütün pazarlar", "All markets"), options: options(ships, (s) => s.segment) },
  { key: "cargo", label: tx("Yük", "Cargo"), all: tx("Bütün yükler", "All cargo"), options: options(ships, (s) => s.cargo, word) },
  { key: "port", label: tx("Liman", "Port"), all: tx("Bütün limanlar", "All ports"), options: options(ships.flatMap((s) => [s.from, s.to]), (x) => x) },
]
export const hitsOf = (w, open, sift) => (t) => {
  const ok = finder(t), ports = [...new Set(w.ships.flatMap((s) => [s.to, s.from]))], buyers = [...new Set(w.ships.flatMap((s) => s.parcels.map((x) => x.buyer)))]
  return [...w.ships.filter((s) => ok(s.label, s.nos.join(" "))).slice(0, 5).map((s) => ({ id: s.id, label: s.label, kind: stageOf(s)[1], mark: <ShipMark s={s} size={24} />, run: () => open(s.id) })), ...ports.filter((x) => ok(x)).slice(0, 3).map((x) => ({ id: `p:${x}`, label: x, kind: tx("Liman", "Port"), run: () => sift.set({ port: x, q: null }) })), ...buyers.filter((x) => ok(x)).slice(0, 3).map((x) => ({ id: `b:${x}`, label: x, kind: tx("Alıcı", "Buyer"), run: () => sift.set({ q: x }) }))].slice(0, 8)
}

// ── Aşama ──
export const STAGES = () => [["open", tx("Gemisi yok", "No ship"), "var(--td-plan)"], ["booked", tx("Gemisi belli", "Booked"), "var(--td-plan)"], ["load", tx("Yüklüyor", "Loading"), "var(--td-load)"], ["sea", tx("Denizde", "At sea"), "var(--td-sea)"], ["wait", tx("Bekliyor", "Waiting"), "var(--td-wait)"], ["berth", tx("Boşaltıyor", "Discharging"), "var(--td-berth)"], ["done", tx("Bitti", "Finished"), "var(--td-hull)"]]
/** [işaret, söz] */
export const stageOf = (s) => { const name = STAGES().find((x) => x[0] === s.stage)[1]; return s.stage === "wait" && s.clock?.over ? ["kotu", tx("Demurajda", "On demurrage")] : [{ open: "yeni", wait: "uyari", berth: "iyi", done: "iyi" }[s.stage], name] }
export const StageTag = ({ s }) => { const [t, name] = stageOf(s); return <State t={t}>{name}</State> }

// ── Küçük gemi: yandan, ambarı yükün renginde ──
export const ShipMark = ({ s, size = 34 }) => (
  <svg className="td-im" width={size} height={size} viewBox="0 0 34 34" aria-hidden="true" data-bos={s.stage === "open" || undefined}>
    <rect width="34" height="34" rx="9" className="td-im-z" />
    {s.stage !== "open" && <path d="M6.800 17.500v-7h4.200v7z" className="td-im-k" />}
    {[12.200, 17.400, 22.600].map((x) => <path key={x} d={`M${x} 17.500v-3.400q2.300-2.600 4.600 0v3.400z`} fill={s.stage === "open" ? "none" : cargoTone(s.cargo)} className="td-im-y" />)}
    <path d="M5.500 17.500h23.500l-2.800 5.600q-.5 1-1.700 1H9.300q-1.200 0-1.700-1z" className="td-im-g" />
  </svg>
)

// ── Sefer çizgisi: yükleme, deniz, bekleme, boşaltma; işaret geminin bugünkü yeri ──
export function Track({ s, now }) {
  const [a, b] = [s.loadEta, s.doneAt], x = (t) => Math.min(100, Math.max(0, ((t - a) / (b - a)) * 100)), due = s.clock?.due ?? Infinity, plan = s.stage === "open" || s.stage === "booked"
  const parts = [["load", a, s.bl], ["sea", s.bl, s.notice], ["wait", s.notice, Math.min(s.berthAt, Math.max(s.notice, due))], ["burn", Math.max(s.notice, due), s.berthAt], ["berth", s.berthAt, Math.min(s.doneAt, Math.max(s.berthAt, due))], ["burn", Math.max(s.berthAt, due), s.doneAt]].filter(([, p, q]) => q > p)
  return <span className="td-iz" data-plan={plan || undefined} data-tip={`${s.from} → ${s.to}`}>{parts.map(([k, p, q], i) => <i key={i} data-k={k} style={{ left: `${x(p)}%`, width: `${x(q) - x(p)}%` }} />)}{now > a && now < b && <b style={{ left: `${x(now)}%` }} />}</span>
}

// ── İşler: gemi başına en acil iş, tek dokunuşla ──
const VERB = { nameVessel: ["Anlaş", "Name ship"], acceptEta: ["Kabul et", "Accept"], extendLaycan: ["Uzat", "Extend"] }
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
      label: asked ? tx("Soruldu", "Asked") : !plan || plan.off ? tx("Aç", "Open") : plan.letter ? (plan.letter === "document" ? tx("Belgeyi iste", "Ask for it") : tx("Acenteyi uyar", "Nudge agent")) : swap ? tx("Öne al", "Move up") : tx(...(VERB[n.act] ?? ["Uygula", "Apply"])),
    })
  }
  return out.sort((a, b) => a.asked - b.asked)
}
export const late = (s) => (s.slip > 0 ? tx(`${days(s.slip)} geç`, `${days(s.slip)} late`) : s.slip < 0 ? tx(`${days(-s.slip)} erken`, `${days(-s.slip)} early`) : tx("planında", "on plan"))
export const over = (s) => fmtSpan(Math.max(0, s.doneAt - s.clock.due))
export { DAY }
