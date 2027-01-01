import type { DayItem, DayModel, TyroItem } from "./dayModel"

export const NEAR_MIN = 12

const rank = (x: DayItem) => (x.kind === "meet" || x.kind === "trip" ? 0 : x.prop ? 2 : 1)

export function scrubFocus(model: DayModel, at: number): DayItem | TyroItem | null {
  const bars = model.items.filter(
    (x) => x.kind !== "task" && !x.late && x.start <= at && at < x.end,
  )
  if (bars.length) return [...bars].sort((a, b) => rank(a) - rank(b) || a.start - b.start)[0]
  const dots: Array<{ x: DayItem | TyroItem; d: number }> = [
    ...model.tyro.map((x) => ({ x, d: Math.abs(x.at - at) })),
    ...model.items
      .filter((x) => x.kind === "task" && !x.untimed)
      .map((x) => ({ x, d: Math.abs(x.start - at) })),
  ].filter((o) => o.d <= NEAR_MIN)
  if (dots.length) return dots.sort((a, b) => a.d - b.d)[0].x
  const later = model.items
    .filter((x) => !x.late && !x.untimed && x.start > at)
    .sort((a, b) => a.start - b.start || rank(a) - rank(b))
  return later[0] ?? null
}
