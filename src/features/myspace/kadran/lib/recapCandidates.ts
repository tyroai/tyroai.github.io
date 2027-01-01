import type { DayItem, DayModel } from "./dayModel"

export const RECAP_MAX = 4

type CalEvent = { joinUrl?: string | null; start?: Date; end?: Date } & Record<string, unknown>
export type RecapCandidate = { item: DayItem; event: CalEvent }

export function recapCandidates(
  model: DayModel,
  eventOf: (x: DayItem) => CalEvent | null,
  real: number,
): RecapCandidate[] {
  const out: RecapCandidate[] = []
  for (const item of model.items) {
    if (item.kind !== "meet" || item.end > real) continue
    const e = eventOf(item)
    const joinUrl = e?.joinUrl || item.joinUrl
    if (e && joinUrl) out.push({ item, event: { ...e, joinUrl } })
  }
  return out.sort((a, b) => b.item.end - a.item.end).slice(0, RECAP_MAX)
}
