// Hedefe götür: istenen satışa en az oynayarak varan kollar.
import { LEVERS } from "./format.js"
import { scenarioWorld } from "./hooks.js"

/**
 * Hedefe varmak için kollar ne olmalı? Oynanabilen üç kolun (kampanya, büyüme, fiyat) en az yer değiştiren bileşimi.
 * Kur dışarıdan gelir, dokunulmaz. Döndürdüğü fonksiyon hedef satışı alır, kolları verir.
 */
export function seeker(x, s, sel, unit, m) {
  const L = x.levers, at = (p) => scenarioWorld({ ...x, levers: { ...L, ...p } }, s).sums(sel, unit, m).mid, now = at({}), g = LEVERS.find((l) => l.id === "buyume"), f = LEVERS.find((l) => l.id === "fiyat")
  const ks = Array.from({ length: 13 }, (_, k) => [k, at({ kampanya: k }) / now]), slope = (at({ buyume: L.buyume + 0.01 }) / now - 1) / 0.01
  const fs = Array.from({ length: 16 }, (_, i) => Math.round((f.min + i * 0.02) * 100) / 100).map((p) => [p, at({ fiyat: p }) / now]), bs = Array.from({ length: 26 }, (_, i) => Math.round((g.min + i * 0.01) * 100) / 100)
  return (goal) => {
    let best = null, cost = Infinity
    for (const [k, a] of ks) for (const [p, c] of fs) for (const b of bs) {
      const v = now * a * c * (1 + slope * (b - L.buyume)), d = (Math.abs(v - goal) / now) * 900 + Math.abs(k - L.kampanya) / 7 + Math.abs(b - L.buyume) * 34 + Math.abs(p - L.fiyat) * 42
      if (d < cost) { cost = d; best = { kampanya: k, fiyat: p, buyume: b } }
    }
    return { ...L, ...best }
  }
}
