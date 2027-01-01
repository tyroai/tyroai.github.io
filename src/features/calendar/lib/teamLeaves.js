import { memberKey } from "@/lib/selfServiceTeamQuery"

const EMPTY = []

export function teamLeaves(team) {
  if (team?.status !== "ready") return EMPTY
  return team.people.map((p) => ({
    person: { ...p, key: memberKey(p) },
    leaves: team.leave?.members?.[memberKey(p)]?.leaves ?? EMPTY,
  }))
}
