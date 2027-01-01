import { useEffect, useState, useSyncExternalStore } from "react"
import { hasChatIntent, subscribeChatIntent, watchChatIntent } from "@/lib/chatIntent"
import { useMsal } from "@azure/msal-react"
import { useAgentAccess } from "@/hooks/useAgentAccess"
import { useIsAppAdmin } from "@/hooks/useAuthorizations"
import { isMsalConfigured } from "@/lib/msal"
import { loadChatSession } from "@/lib/chatSession"
import { WARM_START } from "@/lib/warmStartPolicy"
import {
  DAILY_BRIEF,
  briefPromptFor,
  briefWindowId,
  canArmBrief,
  markBriefArmed,
  releaseBriefArm,
  resolveBriefWindow,
} from "@/lib/dailyBriefPolicy"
import { useLocale } from "@/hooks/useLocale"
import {
  prewarmTransport,
  prewarmConversation,
  getWarmTimings,
  getWarmState,
  WARM_COLD,
} from "@/lib/warmStart"
import { claimWarmToday } from "@/lib/warmDayStamp"

const norm = (v) => (v ?? "").trim().toLowerCase()

const SETTLE_MS = 3000

function usePageSettled() {
  const [settled, setSettled] = useState(false)
  useEffect(() => {
    let timer = 0
    const arm = () => {
      timer = window.setTimeout(() => setSettled(true), SETTLE_MS)
    }
    if (document.readyState === "complete") arm()
    else window.addEventListener("load", arm, { once: true })
    return () => {
      window.removeEventListener("load", arm)
      window.clearTimeout(timer)
    }
  }, [])
  return settled
}

export function WarmStart() {
  const settled = usePageSettled()
  const { accounts } = useMsal()
  const { openAgents: agents, ready: lockReady } = useAgentAccess()
  const isAdmin = useIsAppAdmin()
  const upn = norm(accounts[0]?.username)
  const { locale } = useLocale()

  const briefAudienceOk =
    DAILY_BRIEF.enabled &&
    (DAILY_BRIEF.audience === "*"
      ? true
      : DAILY_BRIEF.audience === "admins"
        ? isAdmin === true
        : DAILY_BRIEF.audience.map(norm).includes(upn))

  const enabled =
    settled &&
    isMsalConfigured &&
    WARM_START.enabled &&
    !!accounts.length &&
    (WARM_START.audience === "*"
      ? true
      : WARM_START.audience === "admins"
        ? isAdmin === true
        : WARM_START.audience.map(norm).includes(upn))

  const intent = useSyncExternalStore(subscribeChatIntent, hasChatIntent)
  useEffect(() => {
    if (!enabled || intent) return
    return watchChatIntent()
  }, [enabled, intent])

  useEffect(() => {
    if (!enabled) return
    prewarmTransport()
  }, [enabled])

  useEffect(() => {
    if (!enabled || !lockReady || !agents?.length) return
    const selected =
      WARM_START.agents === "*"
        ? agents
        : agents.filter((a) => WARM_START.agents.map(norm).includes(norm(a.name)))
    const targets = selected.slice(0, WARM_START.maxAgents)
    for (const agent of targets) {
      const saved = loadChatSession(agent.id)

      const win = resolveBriefWindow()
      const windowId = win ? briefWindowId(new Date(), win) : null
      const question =
        briefAudienceOk &&
        windowId &&
        WARM_START.warmTurn &&
        navigator.onLine !== false &&
        canArmBrief(windowId) &&
        getWarmState(agent.agentId) === WARM_COLD
          ? briefPromptFor(agent.name, windowId, locale)
          : null

      const midnight = new Date()
      midnight.setHours(0, 0, 0, 0)
      const savedIsFromToday = !!saved && (saved.updatedAt ?? 0) >= midnight.getTime()
      if (saved?.conversationId && (savedIsFromToday || !question)) continue

      if (question) {
        if (!markBriefArmed(windowId)) {
          prewarmConversation(agent.agentId)
          continue
        }
        prewarmConversation(agent.agentId, { brief: { question } })
        prewarmTransport().then((ok) => {
          if (!ok) releaseBriefArm(windowId)
        })
        continue
      }

      if (!intent) continue
      if (!claimWarmToday(agent.agentId)) continue
      prewarmConversation(agent.agentId)
    }

    if (import.meta.env.DEV) {
      const first = targets[0]
      if (first && briefAudienceOk && resolveBriefWindow()) {
        const wid = briefWindowId()
        if (wid && !briefPromptFor(first.name, wid, locale)) {
          console.warn(
            `[dailyBrief] İlk açık asistan "${first.name}" — onun için özet istemi yok` +
              " (DAILY_BRIEF.prompts). Gün özeti bu kullanıcıda kapalı.",
          )
        }
      }
      if (targets.length === 0) {
        console.warn(
          "[warmStart] Isıtılacak asistan yok — katalogda açık asistan" +
            " bulunmuyor ya da WARM_START.agents listesi eşleşmiyor.",
        )
      } else if (selected.length > targets.length) {
        console.info(
          `[warmStart] ${selected.length} asistan uygun, ilk ${targets.length} tanesi` +
            ` ısıtılıyor (WARM_START.maxAgents).`,
        )
      }
    }
  }, [enabled, lockReady, agents, briefAudienceOk, locale, intent])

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
