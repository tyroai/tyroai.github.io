import { readTeamService } from "@/lib/leaveService"
import { SelfServiceError } from "@/lib/selfServiceError"
import { flowOutcomes } from "@/lib/selfServiceLeaveFlow"
import { teamPeople, withBalances, withLeaves } from "@/lib/selfServiceTeamQuery"
import { takeTeamLeave } from "@/lib/teamLeaveWarm"


function fromService(srv, input) {
  const wanted = new Set(input.map((p) => p.key))
  const members = Object.fromEntries(
    Object.entries(srv.members ?? {})
      .filter(([key]) => wanted.has(key))
      .map(([key, m]) => [key, { ...m, balance: null, leaves: [] }]),
  )
  if (srv.status !== "ready" || !Object.values(members).some((m) => m.personnel))
    return { status: "empty", members, failed: [] }
  return {
    status: "ready",
    members: withLeaves(
      withBalances(members, srv.balanceRows),
      srv.leaveRows,
      flowOutcomes(srv.flows ?? []),
    ),
    failed: srv.failed ?? [],
    errors: srv.errors ?? {},
  }
}

export async function fetchTeamLeave(people, { direct = false, owner } = {}) {
  const input = teamPeople(people)
  if (direct) throw new SelfServiceError("error", "görevli · view-as")
  const srv = await (takeTeamLeave(owner) ?? readTeamService())
  if (!srv) throw new SelfServiceError("error", "görevli · unavailable")
  return fromService(srv, input)
}
