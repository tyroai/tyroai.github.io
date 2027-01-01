// Üç görünümün ortak parçaları: adres ve süzgeç, tür seçimi, işler, durum etiketi ve sefer çizgisi.
import { useMemo } from "react"
import { useSearchParams } from "react-router-dom"
import { money, num, Segmented, toast } from "@tyro/ui"
import { finder } from "@tyro/ui/lib/route.js"
import { State } from "@tyro/ui/look.jsx"
import { bestBerth } from "../state/model.js"
import { nudge, sent } from "../state/decisions.js"
import { draftFor } from "../state/drafts.js"
import { view } from "../state/view.js"
import { fmtDay } from "../state/time.js"
import { days, tx, word } from "../state/words.js"
import { planFor } from "../lens/plan.js"
import { Mark, ModeIcon } from "../marks.jsx"
import { MODE_IDS, modeOf, sails } from "../state/modes.js"

export const usd = (v) => money(v, "USD")
export const LOOKS = (short) => short ? [{ id: "pano", label: tx("Pano", "Dashboard") }, { id: "gemiler", label: tx("Sevkiyat", "Shipments") }, { id: "zaman", label: tx("Zaman", "Timeline") }, { id: "hatlar", label: tx("Hatlar", "Lanes") }] : [{ id: "pano", label: tx("Pano", "Dashboard") }, { id: "gemiler", label: tx("Sevkiyatlar", "Shipments") }, { id: "zaman", label: tx("Zaman çizelgesi", "Timeline") }, { id: "hatlar", label: tx("Ticaret hatları", "Trade lanes") }]
export const KEYS = ["q", "mode", "market", "cargo", "port", "stage"]
/** Süzgeçlerin hepsi boş: merceğin "oradaki sevkiyatlar" gidişi temiz listeye düşer */
export const BARE = Object.fromEntries(KEYS.map((k) => [k, null]))

// ── Adres: görünüm, süzgeç, açık gemi ──
/**
 * Görünüm: adres (?view=), sonra en son seçilen, yoksa Pano.
 * go(id): görünüm düğmesi, hatırlanır · go(id, { stage, sort… }): bir rakamdan ya da addan gidiş; geçmişe yazılır, geri tuşu aynı yere döner
 */
export function useLook() {
  const [p, set] = useSearchParams(), ids = ["pano", "gemiler", "zaman", "hatlar"], kept = view.use((v) => v.look), look = [p.get("view"), kept].find((x) => ids.includes(x)) ?? "pano"
  const to = (id, more, replace) => set((q) => { const n = new URLSearchParams(q); n.set("view", id); n.delete("sort"); n.delete("olay"); n.delete("hat"); for (const [k, v] of Object.entries(more)) v ? n.set(k, v) : n.delete(k); return n }, { replace })
  return [look, (id, more) => {
    if (!more) { view.set({ look: id }); return to(id, {}, true) }
    if (!p.get("view")) to(look, {}, true) // geri dönünce hatırlanan değil, çıkılan görünüm açılsın
    return to(id, more, false)
  }]
}
export function useSift() {
  const [p, set] = useSearchParams()
  return useMemo(() => {
    const now = Object.fromEntries(KEYS.map((k) => [k, p.get(k)])), put = (patch) => set((q) => { const n = new URLSearchParams(q); for (const [k, v] of Object.entries(patch)) v ? n.set(k, v) : n.delete(k); return n }, { replace: true })
    return { ...now, q: now.q ?? "", on: KEYS.some((k) => now[k]), set: put, clear: () => put(BARE) }
  }, [p, set])
}
/** Süzülmüş sevkiyatlar. `mode`: taşıma türü. `stage`: aşama kimliği ya da küme (bkz. inStage) */
export const sifted = (ships, sift, skip) => { const ok = finder(sift.q); return ships.filter((s) => ok(s.label, s.nos.join(" "), s.from, s.to, s.at, modeOf(s).one, word(s.cargo), s.cargo, s.segment, s.seller, s.owner, s.parcels.map((x) => x.buyer).join(" ")) && (!sift.mode || s.mode === sift.mode) && (!sift.market || s.segment === sift.market) && (!sift.cargo || s.cargo === sift.cargo) && (!sift.port || calls(s).includes(sift.port)) && (skip || !sift.stage || inStage(s, sift.stage))) }
/** Yükün uğradığı yerler */
export const calls = (s) => [s.to, s.from, s.at]
/** Varışı kayan: kabul edilmemiş bildirim ya da plandan bir günden çok sapma */
export const slipping = (s) => s.stage !== "done" && ((!!s.report && !s.report.accepted) || s.slip > 1)
/** Kümeler: canli (bitmemiş) · is (bekleyen işi olan) · risk (para yakan ya da yakacak) · gec (varışı kayan); gerisi aşama */
export const inStage = (s, k) => (k === "canli" ? s.stage !== "done" : k === "risk" ? s.stage !== "done" && s.risk.total > 0 : k === "is" ? s.needs.length > 0 && !s.handled : k === "gec" ? slipping(s) : s.stage === k)
export const SETS = () => [["is", tx("Seni isteyen", "Needs you"), "var(--ty-light)"], ["risk", tx("Parası riskte", "Money at risk"), "var(--td-burn)"], ["gec", tx("Geciken", "Running late"), "var(--td-wait)"]]
export const stageName = (k) => [["canli", tx("Canlı", "Live")], ...SETS(), ...STAGES()].find((x) => x[0] === k)?.[1] ?? k
const options = (list, f, g = (x) => x) => [...new Set(list.map(f))].map((id) => ({ id, label: g(id) })).sort((a, b) => a.label.localeCompare(b.label))
export const picksOf = (ships) => [
  { key: "market", label: tx("Pazar", "Market"), all: tx("Bütün pazarlar", "All markets"), options: options(ships, (s) => s.segment) },
  { key: "cargo", label: tx("Yük", "Cargo"), all: tx("Bütün yükler", "All cargo"), options: options(ships, (s) => s.cargo, word) },
  { key: "port", label: tx("Yer", "Place"), all: tx("Bütün yerler", "All places"), options: options(ships.flatMap(calls), (x) => x) },
]
export const hitsOf = (w, open, sift) => (t) => {
  const ok = finder(t), ports = [...new Set(w.ships.flatMap(calls))], buyers = [...new Set(w.ships.flatMap((s) => s.parcels.map((x) => x.buyer)))]
  return [...w.ships.filter((s) => ok(s.label, s.nos.join(" "))).slice(0, 5).map((s) => ({ id: s.id, label: s.label, kind: stageOf(s)[1], mark: <ShipMark s={s} size={24} />, run: () => open(s.id) })), ...ports.filter((x) => ok(x)).slice(0, 3).map((x) => ({ id: `p:${x}`, label: x, kind: tx("Yer", "Place"), run: () => sift.set({ port: x, q: null }) })), ...buyers.filter((x) => ok(x)).slice(0, 3).map((x) => ({ id: `b:${x}`, label: x, kind: tx("Alıcı", "Buyer"), run: () => sift.set({ q: x }) }))].slice(0, 8)
}

// ── Aşama ──
export const STAGES = () => [["open", tx("Taşıyıcısı yok", "No carrier"), "var(--td-plan)"], ["booked", tx("Ayarlandı", "Booked"), "var(--td-plan)"], ["load", tx("Yüklüyor", "Loading"), "var(--td-load)"], ["sea", tx("Yolda", "On the way"), "var(--td-sea)"], ["wait", tx("Bekliyor", "Waiting"), "var(--td-wait)"], ["berth", tx("Boşaltma, teslim", "Unloading"), "var(--td-berth)"], ["done", tx("Bitti", "Finished"), "var(--td-hull)"]]
/** [işaret, söz] */
export const stageOf = (s) => { const W = modeOf(s), name = { open: W.none, sea: W.go, berth: W.out }[s.stage] ?? STAGES().find((x) => x[0] === s.stage)[1]; return s.stage === "wait" && s.clock?.over ? ["kotu", W.burning] : [{ open: "yeni", wait: "uyari", berth: "iyi", done: "iyi" }[s.stage], name] }
export const StageTag = ({ s }) => { const [t, name] = stageOf(s); return <State t={t}>{name}</State> }

export const ShipMark = Mark

// ── Sefer çizgisi: yükleme, deniz, bekleme, boşaltma; işaret geminin bugünkü yeri ──
/** Parçalar: [tür, başlangıç, bitiş]. Süre dolunca bekleme ve boşaltma "burn" olur */
export function legsOf(s) {
  const due = s.clock?.due ?? Infinity
  return [["load", s.loadEta, s.bl], ["sea", s.bl, s.notice], ["wait", s.notice, Math.min(s.berthAt, Math.max(s.notice, due))], ["burn", Math.max(s.notice, due), s.berthAt], ...(sails(s) ? [["berth", s.berthAt, Math.min(s.doneAt, Math.max(s.berthAt, due))], ["burn", Math.max(s.berthAt, due), s.doneAt]] : [["berth", s.berthAt, s.doneAt]])].filter(([, a, b]) => b > a)
}
export const planned = (s) => s.stage === "open" || s.stage === "booked"
export function Track({ s, now }) {
  const [a, b] = [s.loadEta, s.doneAt], x = (t) => Math.min(100, Math.max(0, ((t - a) / (b - a)) * 100))
  return <span className="td-iz" data-plan={planned(s) || undefined}>{legsOf(s).map(([k, p, q], i) => <i key={i} data-k={k} style={{ left: `${x(p)}%`, width: `${x(q) - x(p)}%` }} />)}{now > a && now < b && <b style={{ left: `${x(now)}%` }} />}</span>
}

/** Taşıma türü: bütün görünümlerde süzgeç satırının sağında tek bölmeli seçici; seçilenin adı yazar, ötekiler ipucunda */
export function Modes({ ships, sift }) {
  const have = MODE_IDS.filter((m) => m === sift.mode || ships.some((s) => s.mode === m)), n = (m) => ships.filter((s) => s.mode === m).length
  if (have.length < 2 && !sift.mode) return null
  return <span className="td-turler" data-light="turler"><Segmented label={tx("Taşıma türü", "Transport")} value={sift.mode ?? "all"} onChange={(m) => sift.set({ mode: m === "all" ? null : m })} options={[{ id: "all", label: tx("Hepsi", "All") }, ...have.map((m) => ({ id: m, tip: `${modeOf(m).many}, ${num(n(m))}`, label: <><ModeIcon mode={m} size={19} /><span className={sift.mode === m ? undefined : "ty-sr"}>{modeOf(m).many}</span></> }))]} /></span>
}

// ── İşler: gemi başına en acil iş, tek dokunuşla ──
const VERB = { acceptEta: ["Kabul et", "Accept"], extendLaycan: ["Uzat", "Extend"] }
/** open(id): gemiyi açar. En çok para üstte, parası olmayan aciliyet sırasıyla; sorulan (nudged) gemiler sona iner. */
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
      id: s.id, kind: n.kind, asked, usd: n.usd || 0, mark: <ShipMark s={s} />, name: s.label, text: why || n.text, open: go, run,
      value: n.usd ? usd(n.usd) : n.kind === "eta" ? `+${days(s.report.days)}` : n.kind === "vessel" ? fmtDay(s.laycan.from) : n.by ? fmtDay(n.by) : "", tone: n.kind === "demurrage" || n.kind === "laycan" ? "kotu" : undefined,
      label: asked ? tx("Soruldu", "Asked") : !plan || plan.off ? tx("Aç", "Open") : plan.letter ? (plan.letter === "document" ? tx("Belgeyi iste", "Ask for it") : modeOf(s).ask) : swap ? tx("Öne al", "Move up") : n.act === "nameVessel" ? modeOf(s).name : tx(...(VERB[n.act] ?? ["Uygula", "Apply"])),
    })
  }
  return out.sort((a, b) => a.asked - b.asked || b.usd - a.usd)
}
export const late = (s) => (s.slip > 0 ? tx(`${days(s.slip)} geç`, `${days(s.slip)} late`) : s.slip < 0 ? tx(`${days(-s.slip)} erken`, `${days(-s.slip)} early`) : tx("planında", "on plan"))
