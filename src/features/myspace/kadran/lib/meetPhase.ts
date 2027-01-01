export type MeetPhase = "upcoming" | "soon" | "live" | "ended"

export const SOON_MIN = 15

export function meetPhase(x: { start: number; end: number }, now: number): MeetPhase {
  if (now >= x.end) return "ended"
  if (now >= x.start) return "live"
  return x.start - now <= SOON_MIN ? "soon" : "upcoming"
}

export function meetAction(
  x: { start: number; end: number; online?: boolean },
  now: number,
): "prepare" | "join" | "summary" | null {
  const p = meetPhase(x, now)
  if (p === "upcoming") return "prepare"
  if (p === "ended") return x.online ? "summary" : null
  if (p === "live") return x.online ? "join" : null
  return x.online ? "join" : "prepare"
}

export function inviteJoins(
  x: { start: number; end: number; online?: boolean; invite?: boolean },
  now: number,
): boolean {
  return Boolean(x.invite && x.online && meetPhase(x, now) === "live")
}

export type ItemAct = "answer" | "join" | "prepare" | "summary" | "done" | null

export function itemAct(
  x: {
    kind: string
    start: number
    end: number
    online?: boolean
    invite?: boolean
    done?: boolean
  },
  now: number,
): ItemAct {
  if (x.kind === "task") return x.done ? null : "done"
  if (x.kind !== "meet") return null
  if (!x.invite) return meetAction(x, now)
  const p = meetPhase(x, now)
  if (p === "ended") return x.online ? "summary" : null
  if (p === "live") return x.online ? "join" : null
  return "answer"
}
