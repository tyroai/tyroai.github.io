// Çalışma sayfalarının (Ekip, Kampanya) ortak parçaları: görünüm, süzgeç, durum rozeti, TYRO önerisi. İskelet kitten gelir (@tyro/ui/look.jsx, work.jsx).
import { useMemo } from "react"
import { toast } from "@tyro/ui"
import { Hint, lookOf, State } from "@tyro/ui/look.jsx"
import { finder, routeOf } from "@tyro/ui/lib/route.js"
import { PHASE, STATUS, view } from "../state/index.js"
import { useInsights } from "../state/insights.jsx"
import "./look.css"

export { finder }
export const useLook = lookOf(view, "masa")
export const { setQuery, useSift } = routeOf("masa", ["q", "durum", "sirket", "birim", "neden"])

/** İmzanın durumu: renk, biçim ve sözcük birlikte */
export const Status = ({ of: p }) => <State t={{ guncel: "iyi", eski: "uyari", eksik: "kotu" }[p.status]} tip={p.reasons?.map((r) => r.tip).join(". ") || undefined}>{STATUS[p.status]}</State>
export const Phase = ({ of: c }) => <State t={{ live: "iyi", planned: "yeni", draft: "", ended: "" }[c.phase]}>{PHASE[c.phase]}</State>

/** Hangi sayfada hangi içgörüler, önem sırasıyla; kapatılmamış ilki görünür */
const ON = { masa: ["biten-afis", "muhursuz-fark"], ekip: ["eksik-cep", "eski-unvan", "muhursuz-kisi", "biten-afis", "koyu-isaret"], kampanya: ["biten-afis", "bayram-afisi"] }
/** Öneri şeridi: düğme içgörünün kendi işini yapar, bildirimden geri alınır */
export function Tip({ page }) {
  const all = useInsights(), list = useMemo(() => ON[page].map((id) => all.find((x) => x.id === id)).filter((x) => x && (x.mine !== false || page === "ekip" || page === "kampanya")).map((x) => {
    const y = { ...x, ...x.on?.[page] }, run = y.run ?? x.action.run, done = y.done ?? x.action.done
    return { ...y, id: `${x.id}-${page}`, action: { label: x.action.label, done: false, run: () => { const undo = run(); if (done !== false) toast(done, { undo: undo ?? undefined }) } } }
  }), [all, page])
  return <Hint of={list} />
}
