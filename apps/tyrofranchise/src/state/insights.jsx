// TYRO'nun ışığı: findings.js'teki kanıtı sahnede gösterir ve tek işi geri alınabilir yapar. Metin en çok 12 sözcük.
import { go, money, pct } from "@tyro/ui"
import { advance, bestGap, ending, fading, hold, LAST, monthKey, oddCut, planVisit, remind, renewContract, riskCluster, setQuery, STAGES, useSel } from "@/state/index.js"
import { visit } from "@/network/glance.js"

/** Defter satırı sahnenin altında kalır: ışık aramadan önce satırı görünür yere getir */
const reveal = (name, tries = 40) => { const el = document.querySelector(`[data-light="${CSS.escape(name)}"]`); if (el) el.scrollIntoView({ block: "center" }); else if (tries) setTimeout(reveal, 50, name, tries - 1) }
const build = () => {
  const c = riskCluster(), f = fading(), g = bestGap(), o = oddCut(), e = ending(), out = [], last = g && g.candidate.stage >= STAGES.length - 1
  if (c) out.push({ id: `obek-${c.dealer}`, page: "yenileme", before: () => setQuery({ gun: null, sec: null, gorunum: null }), at: "gelgit-obek", text: `${c.name}: ${c.n} yenilemede ${money(c.risk)} riskte.`, action: { label: "Hatırlat", done: `${c.todo.length} işletmeye hatırlatıldı`, run: () => remind(c.todo) } })
  if (f) out.push({ id: `nabiz-${f.id}`, page: "ag", before: visit({ dealer: f.id }), at: `bayi-${f.id}`, text: `${f.name} sönüyor: satış üç ayda ${pct(f.salesDrop)} düştü.`, action: { label: "Ziyaret planla", done: `${f.repName} yola çıkıyor`, run: () => planVisit(f.id, { kind: "Kurtarma" }) } })
  if (g) out.push({ id: `bosluk-${g.province.plate}`, page: "ag", before: visit({ plate: g.province.plate }), at: `il-${g.province.plate}`, text: `${g.province.name} boş; ${g.candidate.name} ${g.candidate.fit.score} uyumla hazır.`, action: { label: last ? "Bayiyi aç" : `${STAGES[g.candidate.stage + 1].label} adımı`, done: last ? "Yeni bayi açıldı" : `${g.candidate.name} ilerledi`, run: () => advance(g.candidate.id) } })
  if (o) out.push({ id: `kesinti-${o.id}`, before: () => { go(`hakedis/${monthKey(LAST)}`); reveal(`row-${o.id}`) }, at: `row-${o.id}`, text: `${o.name} iade kesintisi olağanın ${Math.round(o.times)} katı.`, action: { label: "İncelemeye al", done: `${o.name} incelemede`, run: () => hold(o.id, true) } })
  if (e && e.id !== f?.id) out.push({ id: `sozlesme-${e.id}`, page: "ag", before: visit({ dealer: e.id }), at: `bayi-${e.id}`, text: `${e.name} sözleşmesi ${e.contract} gün sonra bitiyor.`, action: { label: "Üç yıl uzat", done: "Sözleşme uzadı", run: () => renewContract(e.id) } })
  return out
}
let last = [], sign = ""
/** Kabuğun `tyro` listesi; metin değişmedikçe aynı dizi */
export function useInsights() { const next = useSel(build), s = next.map((x) => x.id + x.text + x.action.label).join(); if (s !== sign) { sign = s; last = next } return last }
