// TYRO önerileri: signals() listesini ışık adımlarına çevirir. Işık, konunun olduğu sayfayı ve satırı kendisi açar.
import { useMemo } from "react"
import { toast } from "@tyro/ui"
import { actions, goStone, openAssign, openProject, plan, signals } from "./index.js"

const person = (x) => openAssign({ kisi: x.p }), SHOW = { sikisan: person, kopan: person, kapasite: (x) => openProject(x.pr, "ekip"), kayan: (x) => goStone(x.stone) }
/** Konusu zaten ekrandaysa sayfa değişmez, ışık olduğu yerde yanar */
const show = (x) => document.querySelector(`[data-light="${x.light}"]`) || SHOW[x.kind](x)
/** [{ id, kind, p?, pr?, stone?, at, text, before, action }] */
export function useInsights() {
  const s = plan.use()
  // Işık açıkken başka öneri uygulanmış olabilir: eylem o anki plandan yeniden hesaplanır
  const run = (x) => { const f = signals(plan.get()).find((y) => y.id === x.id)?.fix, undo = f && actions.applyFix(f); toast(undo ? f.done : "Zaten çözülmüş", { undo: undo || undefined }) }
  return useMemo(() => signals(s).map((x) => ({ id: x.id, kind: x.kind, p: x.p, pr: x.pr, stone: x.stone, at: x.light, text: x.text, before: () => show(x), action: x.fix && { label: x.fix.label, done: false, run: () => run(x) } })), [s]) // eslint-disable-line
}
