// Hedefi ne tutturur? TYRO en az kampanya haftasını arar; yetmezse en iyi hâlini verir.
import { worldOf } from "../state/world.js"

/** { levers, weeks, from, to (olasılık), full: yarıya ulaştı mı } ya da null (zaten tutuyor) */
export const reach = (w, sel = {}, unit = "lira", m = 12) => w.once(`ulas${m}${unit}${JSON.stringify(sel)}`, () => {
  const L = w.what.levers, now = w.total(sel, unit, m), at = (k) => worldOf({ ...w.what, levers: { ...L, kampanya: k } })
  if (now.odds >= 0.5) return null
  let k = Math.floor(L.kampanya) + 1
  while (k < 12 && at(k).sums(sel, unit, m).gap < 0) k++
  if (k > 12) return null
  const t = at(k).total(sel, unit, m)
  return t.odds <= now.odds ? null : { levers: { ...L, kampanya: k }, weeks: k, from: now.odds, to: t.odds, full: t.odds >= 0.47 }
})
