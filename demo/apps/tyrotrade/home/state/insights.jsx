// TYRO içgörüleri: hepsi veriden hesaplanır, her biri tek gerçek eylem taşır ve geri alınır. Kararı verilen kendiliğinden düşer.
import { useMemo, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { money, toast } from "@tyro/ui"
import { Hint } from "@tyro/ui/look.jsx"
import { bestBerth, useWatch } from "./model.js"
import { acceptEta, extendLaycan, moveBerth, nameVessel, nudge } from "./decisions.js"
import { draftFor } from "./drafts.js"
import { moment, view } from "./view.js"
import { DAY, fmtSpan, HOUR } from "./time.js"
import { modeOf, sails } from "./modes.js"
import { laneOf } from "../lanes/lanes.js"
import { days, tx } from "./words.js"

const usd = (v) => money(v, "USD")
const most = (list, f) => [...list].sort((a, b) => f(b) - f(a))[0]

/** [{ id, ship, at, text, usd, action }] → useLight().light(liste). Sıra: önce yanan para, sonra tarihi kaçan, sonra kazanç. */
export function insightsOf(w) {
  const out = [], of = (f) => w.ships.filter((s) => !s.handled && f(s))
  const put = (id, s, text, usd, action, at) => out.push({ id: `${id}:${s.id}`, ship: s.id, at: at ?? `ship:${s.id}`, text, usd, action })
  const waiting = of((s) => s.stage === "wait")

  // Sırası değişince limanın toplam demurajını en çok düşüren gemi
  const swap = most(waiting.map((s) => ({ s, b: bestBerth(w, s) })).filter((x) => x.b), (x) => x.b.saving)
  if (swap) put("berth", swap.s, tx(`${swap.s.to} limanında ${swap.s.label} ${swap.b.ids.indexOf(swap.s.id) ? "öne geçsin" : "ilk sıraya geçsin"}, ${usd(swap.b.saving)} kurtar.`, `Berth ${swap.s.label} ${swap.b.ids.indexOf(swap.s.id) ? "earlier" : "first"} in ${swap.s.to} and save ${usd(swap.b.saving)}.`), swap.b.saving, { label: tx("Öne al", "Move her up"), done: tx("Rıhtım sırası değişti", "Berth line changed"), run: () => moveBerth(swap.s.to, swap.b.ids, swap.s) }, swap.b.ids.map((id) => `ship:${id}`))

  // Tek bir eksik belge yüzünden yanan gemi
  const held = most(waiting.filter((s) => s.clock?.over && s.docs.some((d) => d.blocks) && !s.nudged), (s) => s.risk.perDay)
  if (held) put("held", held, tx(`${held.label} tek bir belgeyi beklerken günde ${usd(held.risk.perDay)} yakıyor.`, `${held.label} burns ${usd(held.risk.perDay)} a day waiting for one certificate.`), held.risk.toCome, { label: tx("Belgeyi iste", "Ask for it"), done: tx(`${held.agent.name} uyarıldı`, `${held.agent.name} nudged`), run: () => nudge(held, draftFor(held, "document")) })

  // Demuraja sürüklenen: süresi en önce dolacak gemi
  const drift = most(waiting.filter((s) => s.clock && !s.clock.over && s.risk.toCome > 0 && !s.nudged), (s) => -s.clock.leftH)
  if (drift) put("drift", drift, tx(sails(drift) ? `${drift.label} ${fmtSpan(drift.clock.leftH * HOUR)} sonra demuraja giriyor, toplam ${usd(drift.risk.toCome)}.` : `${drift.label} için ücretsiz süre ${fmtSpan(drift.clock.leftH * HOUR)} sonra bitiyor, toplam ${usd(drift.risk.toCome)}.`, sails(drift) ? `${drift.label} starts demurrage in ${fmtSpan(drift.clock.leftH * HOUR)}, ${usd(drift.risk.toCome)} in all.` : `${drift.label} runs out of free time in ${fmtSpan(drift.clock.leftH * HOUR)}, ${usd(drift.risk.toCome)} in all.`), drift.risk.toCome, { label: modeOf(drift).nudge, done: tx(`${drift.agent.name} uyarıldı`, `${drift.agent.name} nudged`), run: () => nudge(drift, draftFor(drift, "agent")) })

  const miss = most(of((s) => s.stage === "booked" && s.laycan && s.loadEta > s.laycan.to), (s) => -s.laycan.to)
  if (miss) { const n = Math.ceil((miss.loadEta - miss.laycan.to) / DAY); put("laycan", miss, tx(`${miss.label} ${modeOf(miss).window} için ${days(n)} geç.`, `${miss.label} misses the ${modeOf(miss).window} by ${days(n)}.`), 0, { label: modeOf(miss).extend, done: tx(`${modeOf(miss).Window} ${days(n)} uzadı`, `${modeOf(miss).Window} extended ${days(n)}`), run: () => extendLaycan(miss, n + miss.laycan.extended) }) }

  const late = most(of((s) => s.report && !s.report.accepted), (s) => s.report.days)
  if (late) put("eta", late, tx(`${late.label} ${days(late.report.days)} gecikiyor. ${late.report.why}.`, `${late.label} slips ${days(late.report.days)}. ${late.report.why}.`), 0, { label: tx("Yeni varışı kabul et", "Accept the new ETA"), done: tx("Varış güncellendi", "ETA updated"), run: () => acceptEta(late) })

  const open = most(of((s) => s.stage === "open").map((s) => ({ s, o: s.offers.find((o) => o.best) })).filter((x) => x.o), (x) => -x.s.laycan.from)
  if (open) put("vessel", open.s, tx(`${open.s.label} yüküne en düşük bedelle ${open.o.label} yetişiyor.`, `${open.o.label} makes the ${open.s.label} ${modeOf(open.s).window} at the lowest price.`), 0, { label: modeOf(open.s).name, done: tx(`${open.o.label} ile anlaşıldı`, `${open.o.label} ${sails(open.s) ? "named" : "booked"}`), run: () => nameVessel(open.s, open.o) })

  const best = most(of((s) => s.despatch && s.stage === "berth" && !s.nudged), (s) => s.despatch.usd)
  if (best) put("despatch", best, tx(`${best.label} ${fmtSpan(best.despatch.hours * HOUR)} erken bitiyor, ${usd(best.despatch.usd)} despatch kazandırıyor.`, `${best.label} earns ${usd(best.despatch.usd)} despatch, finishing ${fmtSpan(best.despatch.hours * HOUR)} early.`), best.despatch.usd, { label: tx("Despatch iste", "Claim despatch"), done: tx("Despatch talebi gönderildi", "Despatch claim sent"), run: () => nudge(best, draftFor(best, "despatch")) })
  return out
}

/** Işık sahneye düşsün diye: açık mercek kapanır, kaydırılan an şimdiye döner, süzgeçler kalkar */
export function useInsights(look) {
  const w = useWatch(), [, set] = useSearchParams(), drawn = view.use((v) => look === "pano" || (look === "zaman" && v.kind === "flow"))
  return useMemo(() => {
    if (w.state !== "ready") return []
    // Listede ve satırlarda ışık tek gemiye düşer; haritada ve akışta limandaki komşularını da kapsar
    return insightsOf(w).map((s) => ({ ...s, at: drawn ? s.at : look === "hatlar" ? `hat:${laneOf(w.byId[s.ship])?.id}` : `ship:${s.ship}`, before: () => {
      const ship = w.byId[s.ship]
      if (moment.get().at != null || moment.get().hover) moment.set({ at: null, hover: null })
      if (view.get().risk && !(ship.needs.length || ship.risk.total > 0)) view.set({ risk: false })
      moment.set({ zone: "dunya" })
      set((p) => { const n = new URLSearchParams(p); for (const k of ["v", "q", "mode", "market", "cargo", "port", "stage", "hat"]) n.delete(k); return n }, { replace: true })
      document.querySelector(".is-pano .p-harita")?.scrollIntoView({ block: "nearest" })
    } }))
  }, [w, drawn, look]) // eslint-disable-line
}

/** Çizelgede yalnız tarihle ilgili olan, panoda en değerlisi; listede satırın, akışta sahnenin kendi sözü var */
const ABOUT = { pano: null, zaman: ["laycan", "eta", "drift"], gemiler: [], akis: [], hatlar: null }
const shut = (id) => { try { return JSON.parse(localStorage.getItem("tyro-ipucu") ?? "{}")?.[id] === new Date().toISOString().slice(0, 10) } catch { return false } }
/**
 * Sayfanın tek önerisi: [içgörü ya da null, şerit]. Süzülmüş sevkiyatlardan biriyle ilgilidir ve bugün kapatılmamıştır.
 * Düğme işi yapar, bildirimden ya da ⌘Z ile geri alınır. İçgörü dışarı da verilir: aynı iş listede ikinci kez durmasın.
 */
export function useTip(steps, look, rows) {
  const [, again] = useState(0), ids = new Set(rows.map((s) => s.id)), only = ABOUT[look], x = steps.find((s) => ids.has(s.ship) && !shut(s.id) && (!only || only.includes(s.id.split(":")[0]))) ?? null
  const run = () => toast(x.action.done, { undo: x.action.run() })
  // Kit kapatmayı haber vermez: tıklamadan sonra yeniden bakılır
  return [x, x && <div onClick={() => setTimeout(() => again((n) => n + 1))}><Hint key={x.id} of={{ ...x, action: { ...x.action, run } }} /></div>]
}
