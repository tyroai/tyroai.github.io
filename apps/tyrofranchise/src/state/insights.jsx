// TYRO'nun önerileri: findings.js'teki kanıtı yerinde gösterir ve tek işi geri alınabilir yapar. Metin en çok 12 sözcük.
import { useReducer } from "react"
import { go, money, pct, toast } from "@tyro/ui"
import { Hint } from "@tyro/ui/look.jsx"
import { advance, bestGap, ending, fading, hold, LAST, monthKey, oddCut, openDealer, planVisit, remind, renewContract, riskCluster, STAGES, useSel } from "@/state/index.js"

/** Satır listenin altında kalabilir: ışık aramadan önce görünür yere getir */
const reveal = (name, tries = 40) => { const el = document.querySelector(`[data-light="${CSS.escape(name)}"]`); if (el) el.scrollIntoView({ block: "center" }); else if (tries) setTimeout(reveal, 50, name, tries - 1) }
const build = () => {
  const c = riskCluster(), f = fading(), g = bestGap(), o = oddCut(), e = ending(), out = [], last = g && g.candidate.stage >= STAGES.length - 1
  if (c) out.push({ id: `obek-${c.dealer}`, before: () => go("yenileme", { gorunum: "liste", bayi: c.dealer }), at: "liste", text: `${c.name}: ${c.n} yenilemede ${money(c.risk)} riskte.`, action: { label: "Hatırlat", done: `${c.todo.length} işletmeye hatırlatıldı`, run: () => remind(c.todo) } })
  if (f) out.push({ id: `nabiz-${f.id}`, before: () => openDealer(f.id), at: "b-aylar", text: `${f.name} yavaşladı: satış üç ayda ${pct(f.salesDrop)} düştü.`, action: { label: "Ziyaret planla", done: `${f.repName} yola çıkıyor`, run: () => planVisit(f.id, { kind: "Kurtarma" }) } })
  if (g) out.push({ id: `bosluk-${g.province.plate}`, before: () => { go("adaylar", { gorunum: "harita" }); reveal(`bosluk-${g.province.plate}`) }, at: `bosluk-${g.province.plate}`, text: `${g.province.name} boş; ${g.candidate.name} ${g.candidate.fit.score} uyumla hazır.`, action: { label: last ? "Bayiyi aç" : `${STAGES[g.candidate.stage + 1].label} adımı`, done: last ? "Yeni bayi açıldı" : `${g.candidate.name} ilerledi`, run: () => advance(g.candidate.id) } })
  if (o) out.push({ id: `kesinti-${o.id}`, before: () => { go(`hakedis/${monthKey(LAST)}`, { gorunum: "tablo", durum: "karar" }); reveal(`row-${o.id}`) }, at: `row-${o.id}`, text: `${o.name} iade kesintisi olağanın ${Math.round(o.times)} katı.`, action: { label: "İncelemeye al", done: `${o.name} incelemede`, run: () => hold(o.id, true) } })
  if (e && e.id !== f?.id) out.push({ id: `sozlesme-${e.id}`, before: () => openDealer(e.id), at: "b-kademe", text: `${e.name} sözleşmesi ${e.contract} gün sonra bitiyor.`, action: { label: "Üç yıl uzat", done: "Sözleşme uzadı", run: () => renewContract(e.id) } })
  return out
}
let last = [], sign = ""
/** Kabuğun `tyro` listesi; metin değişmedikçe aynı dizi */
export function useInsights() { const next = useSel(build), s = next.map((x) => x.id + x.text + x.action.label).join(); if (s !== sign) { sign = s; last = next } return last }
/** Bugünlük kapatılan öneri (Hint'in defteri) */
const shut = (id) => { try { return JSON.parse(localStorage.getItem("tyro-ipucu") ?? "{}")?.[id] === new Date().toISOString().slice(0, 10) } catch { return false } }
/** Sayfanın önerisi: useHint("nabiz", "sozlesme") → [şerit, şeritteki iş]. Şeritteki iş aynı sayfanın listesinde ikinci kez yazılmaz, kapatılınca listeye döner */
export function useHint(...kinds) {
  const [, again] = useReducer((n) => n + 1, 0), all = useInsights(), x = kinds.map((k) => all.find((h) => h.id.startsWith(`${k}-`) && !shut(h.id))).find(Boolean)
  if (!x) return [null, null]
  const { run, done, label } = x.action
  return [<div key={x.id} className="fr-ipucu" onClick={again}><Hint of={{ ...x, action: { label, done: false, run: () => { toast(done, { undo: run() }) } } }} /></div>, x.id.replace("kesinti-", "karar-")]
}
