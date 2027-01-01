import { useMemo } from "react"
import { useConfig } from "@/hooks/useConfig"
import { catalogNameKey } from "@/lib/agentName"
import { catalogLookup } from "./appIndex"

export function useCatalogLookup() {
  const { allAgents, allAiApps, allBusinessApps } = useConfig()
  return useMemo(
    () => catalogLookup({ agents: allAgents, aiApps: allAiApps, businessApps: allBusinessApps }),
    [allAgents, allAiApps, allBusinessApps],
  )
}

export const lookupApp = (lookup, name) => lookup.get(catalogNameKey(name)) ?? null
