// TYRO önerileri: signals() listesini ışık adımlarına çevirir. Işık, konunun olduğu sayfayı ve satırı kendisi açar.
import { useMemo } from "react"
import { go, toast } from "@tyro/ui"
import { actions, openProject, openStone, plan, signals } from "./index.js"

const SHOW = { sikisan: () => go("ekip", { gorunum: "doluluk" }), kopan: () => go("ekip", { gorunum: "doluluk" }), kapasite: (x) => openProject(x.pr, "ekip"), kayan: (x) => openStone(x.stone) }
export function useInsights() {
  const s = plan.use()
  // Işık açıkken başka öneri uygulanmış olabilir: eylem o anki plandan yeniden hesaplanır
  const run = (x) => { const f = signals(plan.get()).find((y) => y.id === x.id)?.fix, undo = f && actions.applyFix(f); toast(undo ? f.done : "Zaten çözülmüş", { undo: undo || undefined }) }
  return useMemo(() => signals(s).map((x) => ({ id: x.id, at: x.light, text: x.text, before: () => SHOW[x.kind](x), action: x.fix && { label: x.fix.label, done: false, run: () => run(x) } })), [s]) // eslint-disable-line
}
