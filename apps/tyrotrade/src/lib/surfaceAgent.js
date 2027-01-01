import { sameAgentName } from "@/lib/agentName"

const SURFACE_AGENTS = {
  "/fixed-costs": "tyro trader",
}

export function surfaceAgentFor(pathname) {
  if (!pathname) return null
  return SURFACE_AGENTS[pathname] ?? null
}

export const DEFAULT_AGENT_NAME = "tyro trader"

export function hoistDefaultAgent(agents) {
  if (!Array.isArray(agents) || agents.length < 2) return agents
  const i = agents.findIndex(
    (a) => sameAgentName(a?.name, DEFAULT_AGENT_NAME),
  )
  if (i <= 0) return agents
  const next = agents.slice()
  next.unshift(next.splice(i, 1)[0])
  return next
}
