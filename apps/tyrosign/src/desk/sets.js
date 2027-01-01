// Takımlar: imza, kart ve sanat birlikte seçilir; Masa'daki ileri/geri bütün masayı giydirir.
import { flushSync } from "react-dom"
import { isCalm } from "@tyro/ui"

export const SETS = [
  { id: "isik", label: "Işık", signature: "cizgi", card: "ufuk", art: "demet", paper: "mat" }, { id: "matbaa", label: "Matbaa", signature: "antet", card: "kolofon", art: "topografya", paper: "kabartma" },
  { id: "damga", label: "Dijital kart", signature: "dijital", card: "damga", art: "halka", paper: "kabartma" }, { id: "atolye", label: "Atölye", signature: "portre", card: "pencere", art: "murekkep", paper: "mat" },
  { id: "sinir", label: "Kurumsal", signature: "kurumsal", card: "dikey", art: "cini", paper: "mat" }, { id: "perde", label: "Perde", signature: "ters", card: "perde", art: "dokuma", paper: "yaldiz" },
  { id: "deniz", label: "Deniz", signature: "afis", card: "ufuk", art: "dalga", paper: "mat" }, { id: "gece", label: "Gece", signature: "fisilti", card: "kolofon", art: "takimyildiz", paper: "yaldiz" },
  { id: "gazete", label: "Gece kartı", signature: "gecekart", card: "dikey", art: "murekkep", paper: "mat" }, { id: "monogram", label: "Karekod", signature: "karekod", card: "pencere", art: "dalga", paper: "kabartma" },
]
/** Kimliğe en yakın takım (yoksa imzası aynı olan) */
export const setAt = (me) => { const full = SETS.findIndex((s) => s.signature === me.signature && s.card === me.card && s.art === me.art); return full >= 0 ? full : Math.max(0, SETS.findIndex((s) => s.signature === me.signature)) }
export const wear = ({ signature, card, art, paper }) => ({ signature, card, art, paper })

let live = null
/** Renk basması: değişiklik (x, y) noktasından daire olarak yayılır. dir: ±1 ise yandan perde gibi açılır */
export function flood(stage, { x, y, dir }, apply) {
  if (!document.startViewTransition || isCalm() || document.hidden || !stage) { apply(); return }
  live?.skipTransition()
  const r = stage.getBoundingClientRect(), root = document.documentElement
  root.style.setProperty("--fx", `${(x ?? r.left + r.width / 2) - r.left}px`); root.style.setProperty("--fy", `${(y ?? r.bottom) - r.top}px`)
  root.dataset.sgmFlood = dir ? (dir > 0 ? "ileri" : "geri") : "renk"
  const t = (live = document.startViewTransition(() => flushSync(apply)))
  const end = () => { if (live === t) { live = null; delete root.dataset.sgmFlood } }
  t.ready.catch(() => {}); t.finished.then(end, end)
}
