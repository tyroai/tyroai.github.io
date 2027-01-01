import { isAbsence } from "@/lib/selfServiceNames"
import { isLive } from "@/lib/selfServiceStatus"
import { seesAll } from "@/lib/teamCircle"


export const isPartial = (r) => (r?.days ?? 0) < 1 && (r?.hours ?? 0) > 0

export const isFullDay = (r) => (r?.days == null ? !((r?.hours ?? 0) > 0) : r.days >= 1)

export const shareable = (r) => Boolean(r?.start) && isLive(r) && isAbsence(r) && isFullDay(r)

const time = (d) => (d instanceof Date ? d.getTime() : 0)

export function neutralLeave(r) {
  const end = r.end ?? r.start
  return {
    kind: "leave",
    id: `away-${time(r.start)}-${time(end)}`,
    neutral: true,
    start: r.start,
    end,
    days: r.days ?? null,
    date: r.start,
    ...(r.statusKind === "pending" && { status: r.status, statusKind: "pending" }),
  }
}

export function neutralLeaves(list) {
  const byRange = new Map()
  for (const r of list ?? []) {
    if (!shareable(r)) continue
    const n = neutralLeave(r)
    const hit = byRange.get(n.id)
    if (!hit || (n.days ?? 0) > (hit.days ?? 0)) byRange.set(n.id, n)
  }
  return [...byRange.values()].sort((a, b) => a.start - b.start)
}

export const visibleLeaves = (member, list) =>
  seesAll(member) ? [...(list ?? [])] : neutralLeaves(list)
