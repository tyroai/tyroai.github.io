import { readTeamService, type TeamServiceBody } from "@/lib/leaveService"
import { onSessionClear } from "@/lib/sessionCache"

type Early = { owner: string; at: number; job: Promise<TeamServiceBody | null> }
const MAX_AGE_MS = 60_000
let early: Early | null = null

const live = (owner: string) =>
  early?.owner === owner && Date.now() - early.at < MAX_AGE_MS ? early : null

export function warmTeamLeave(owner: string): void {
  if (live(owner)) return
  const job = readTeamService()
  job.catch(() => {})
  early = { owner, at: Date.now(), job }
}

export function takeTeamLeave(owner: string | undefined): Early["job"] | null {
  const hit = owner ? live(owner) : null
  if (hit) early = null
  return hit?.job ?? null
}

onSessionClear(() => {
  early = null
}, "teamLeaveWarm")
