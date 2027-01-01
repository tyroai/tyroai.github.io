import { useEffect, useState } from "react"
import { lookupUpn } from "@/access/accessStore"
import { msalInstance } from "@/lib/msal"
import { dvApi } from "@/lib/dataverse"
import { sameAgentName } from "@/lib/agentName"

export function useTyroAgentAccess(enabled) {
  const [apps, setApps] = useState(null)
  useEffect(() => {
    if (!enabled) return undefined
    const upn = lookupUpn(msalInstance.getActiveAccount()?.username)
    if (!upn) return undefined
    let alive = true
    dvApi(
      `/tyro_authorizedapps?$select=tyro_apps&$filter=tyro_useremail eq '${upn.replace(/'/g, "''")}'&$top=1`,
    )
      .then((data) => {
        if (!alive) return
        const row = data?.value?.[0]
        setApps(
          String(row?.tyro_apps ?? "")
            .split(";")
            .map((s) => s.trim())
            .filter(Boolean),
        )
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [enabled])
  return apps
}

export function liveAgentsOnly(agents, signedIn) {
  if (!signedIn) return agents
  return agents.filter((a) => a.agentId && a.agentId !== "agent-id")
}

export function filterAgentsByTyro(agents, apps) {
  if (!apps) return agents
  return agents.filter((a) => apps.some((name) => sameAgentName(name, a.name)))
}
