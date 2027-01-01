// TYRO içgörüleri: signals() listesini ışık adımlarına çevirir. (paket: tezgah)
// Öneri yazıyla değil çizimle anlatılır: TYRO konuşurken ipliğin gideceği yer kumaşta soluk ışıkla belirir.
import { useMemo } from "react"
import { toast } from "@tyro/ui"
import { actions, balance, derive, heir, plan, scene, signals } from "./index.js"

/** Önerinin taşıyacağı iplikler; quiet: dock değişmez, ışık kapanınca söner */
function sketch(s, x) {
  if (!x.fix) return null
  if (x.kind === "sikisan") return { ...balance(s, { only: x.p }), only: x.p, quiet: true }
  const D = derive(s)
  if (x.kind === "kapasite") return { state: x.fix.apply(s), moves: D.segsIn(x.pr).filter((q) => q.w >= 0).map((q) => ({ id: q.id, pr: q.pr, k: q.k, skill: q.skill, pct: q.pct, from: q.p, to: q.p, by: x.gap.best, part: [q.w, q.w + q.n - 1] })), quiet: true }
  if (x.kind !== "kopan") return null
  const part = [Math.max(0, x.cut.w0), x.cut.w1], who = heir(s, x.cut.segs[0], part)
  return who && { state: x.fix.apply(s), moves: x.cut.segs.map((id) => { const q = D.seg(id); return { id, pr: q.pr, k: q.k, skill: q.skill, pct: q.pct, from: q.p, to: who.p, by: 0, part: [Math.max(part[0], q.w), Math.min(part[1], q.w + q.n - 1)] } }), quiet: true }
}

export function useInsights() {
  const s = plan.use()
  // Işık açıkken başka öneri uygulanmış olabilir: eylem o anki plandan yeniden hesaplanır
  const run = (x) => { const f = signals(plan.get()).find((y) => y.id === x.id)?.fix, undo = f && actions.applyFix(f); toast(undo ? f.done : "Zaten çözülmüş", { undo: undo || undefined }) }
  return useMemo(() => signals(s).map((x) => ({
    id: x.id, page: x.page, at: x.page === "tezgah" ? [x.light, "oneri"] : x.light, text: x.text,
    before: () => scene.set({ pr: x.kind === "kapasite" ? x.pr : null, preview: sketch(s, x), quiet: true }),
    action: x.fix && { label: x.fix.label, done: false, run: () => run(x) },
  })), [s]) // eslint-disable-line
}
