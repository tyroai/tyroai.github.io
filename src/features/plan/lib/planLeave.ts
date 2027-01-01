import { isAbsence } from "@/lib/selfServiceNames"
import { isLive } from "@/lib/selfServiceStatus"
import { localDayKey } from "@/lib/todo"
import { isWeekend } from "./planWeekend"

export type OwnLeave = {
  id: string | number
  start?: Date | null
  end?: Date | null
  days?: number | null
  hours?: number | null
  typeCode?: string
  typeName?: string
  statusName?: string
  statusKind?: string
  extra?: { key: string; value: unknown }[]
}

export type LeaveRow = {
  kind: "myLeave"
  id: string
  title: string
  leave: OwnLeave
  pending: boolean
  firstKey: string
  lastKey: string
  clock: string | null
}

const clockOf = (leave: OwnLeave, key: string) => {
  const raw = String(leave.extra?.find((x) => x.key === key)?.value ?? "")
  const m = /^(\d{1,2}):(\d{2})/.exec(raw)
  return m ? `${m[1].padStart(2, "0")}:${m[2]}` : null
}

export function leaveClock(leave: OwnLeave): string | null {
  if (leave.days != null && leave.days >= 1) return null
  const from = clockOf(leave, "startTime")
  const to = clockOf(leave, "endTime")
  return from && to && to > from ? `${from}–${to}` : null
}

export const shownLeaves = (leaves: readonly OwnLeave[]): OwnLeave[] =>
  leaves.filter((l) => l.start && isAbsence(l) && isLive(l))

export function leaveRowsOn(leaves: readonly OwnLeave[], day: Date): LeaveRow[] {
  const key = localDayKey(day)
  return shownLeaves(leaves).flatMap((leave) => {
    const firstKey = localDayKey(leave.start as Date)
    const lastKey = localDayKey(leave.end ?? (leave.start as Date))
    if (key < firstKey || key > lastKey) return []
    if (isWeekend(day) && firstKey !== key) return []
    return [
      {
        kind: "myLeave" as const,
        id: `myLeave:${leave.id}@${key}`,
        title: leave.typeName ?? "",
        leave,
        pending: leave.statusKind === "pending",
        firstKey,
        lastKey,
        clock: leaveClock(leave),
      },
    ]
  })
}
