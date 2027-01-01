import { useMemo } from "react"
import { useConfig } from "@/hooks/useConfig"
import { useAppLock } from "@/hooks/useAuthorizations"
import { sameCatalogName } from "@/lib/agentName"

export function useAgentAccess() {
  const { agents } = useConfig()
  const lock = useAppLock()
  return useMemo(() => {
    const openAgents = agents.filter((a) => !lock.isLocked(a.name))
    return {
      ready: lock.ready,
      openAgents,
      locked: lock.ready && agents.length > 0 && openAgents.length === 0,
      lock,
    }
  }, [agents, lock])
}

export function agentOpenByName(name, { agents, openAgents, ready }) {
  const known = (list) => list.some((a) => sameCatalogName(a.name, name))
  if (!ready || !known(agents)) return true
  return known(openAgents)
}
