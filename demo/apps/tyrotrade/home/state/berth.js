// Rıhtım sırasının hesabı (React yok): anasayfa da sohbet asistanı da bunu kullanır. w: { ships, whatIf, berths }
const add = (list, f) => list.reduce((a, x) => a + f(x), 0)

/** Rıhtım sırası değişirse ne olur: { ids, before, after, saving, ships: [{ id, label, from, to, was, will }] } */
export function berthPreview(w, port, ids) {
  const pick = (list) => list.filter((s) => s.to === port && s.stage === "wait")
  const a = pick(w.ships), b = pick(w.whatIf({ berth: { ...w.berths, [port]: ids } }))
  const cost = (l) => add(l, (s) => s.risk.total)
  return { port, ids, before: cost(a), after: cost(b), saving: cost(a) - cost(b), ships: a.map((s) => { const n = b.find((x) => x.id === s.id); return { id: s.id, label: s.label, from: s.berthAt, to: n.berthAt, was: s.risk.total, will: n.risk.total } }) }
}
/** Geminin rıhtımda öne alınması en çok neyi kurtarır? En iyi sıra ya da null */
export function bestBerth(w, ship) {
  if (!ship.line || ship.line.of < 2) return null
  const rest = ship.line.ids.filter((x) => x !== ship.id)
  const tries = rest.map((_, i) => [...rest.slice(0, i), ship.id, ...rest.slice(i)]).filter((x) => x.join() !== ship.line.ids.join()).map((ids) => berthPreview(w, ship.to, ids))
  const best = tries.sort((a, b) => b.saving - a.saving)[0]
  return best?.saving > 0 ? best : null
}
