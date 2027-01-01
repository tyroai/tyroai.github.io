import { useEffect } from "react"
import { useAccess } from "@/hooks/useAccess"
import { useConfig } from "@/hooks/useConfig"
import { isMsalConfigured } from "@/lib/msal"
import { loadChatSession } from "@/lib/chatSession"
import { WARM_START } from "@/lib/warmStartPolicy"
import { sameAgentName } from "@/lib/agentName"
import { prewarmTransport, prewarmConversation, getWarmTimings, markWarmEligible } from "@/lib/warmStart"


export function WarmStart() {
  const access = useAccess()
  const { agents } = useConfig()
  const enabled =
    isMsalConfigured &&
    WARM_START.enabled &&
    access.personId !== null &&
    (WARM_START.audience === "*"
      ? true
      : WARM_START.audience === "admins"
        ? access.isAdmin
        : WARM_START.audience.includes(access.personId))

  useEffect(() => {
    if (!enabled) return
    prewarmTransport()
  }, [enabled])

  useEffect(() => {
    if (!enabled || !agents?.length) return
    const selected =
      WARM_START.agents === "*"
        ? agents
        : agents.filter((a) => WARM_START.agents.some((n) => sameAgentName(n, a.name)))
    const targets = selected.slice(0, WARM_START.maxAgents)
    for (const agent of targets) {
      markWarmEligible(agent.agentId)
      if (loadChatSession(agent.id)?.conversationId) continue
      prewarmConversation(agent.agentId)
    }

    if (import.meta.env.DEV) {
      if (targets.length === 0) {
        console.warn(
          "[warmStart] Isıtılacak asistan yok — /settings'te hiçbir asistan" +
            " etkin değil ya da WARM_START.agents listesi eşleşmiyor.",
        )
      } else if (selected.length > targets.length) {
        console.info(
          `[warmStart] ${selected.length} asistan etkin, ilk ${targets.length} tanesi` +
            ` ısıtılıyor (WARM_START.maxAgents).`,
        )
      }
    }
  }, [enabled, agents])

  useEffect(() => {
    if (!enabled) return
    const id = window.setInterval(() => {
      const t = getWarmTimings()
      if (t.sdkMs == null) return
      window.clearInterval(id)
      console.info("[warmStart] fazlar (ms):", t)
    }, 500)
    return () => window.clearInterval(id)
  }, [enabled])

  return null
}
