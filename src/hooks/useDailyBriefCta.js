import { useEffect, useMemo, useState } from "react"
import { useLocale } from "@/hooks/useLocale"
import { useAppLock, useIsAppAdmin } from "@/hooks/useAuthorizations"
import { useConfig } from "@/hooks/useConfig"
import { loadChatSession } from "@/lib/chatSession"
import {
  DAILY_BRIEF,
  briefPromptFor,
  briefWindowId,
  briefWindowName,
  briefWindowStart,
  resolveBriefWindow,
} from "@/lib/dailyBriefPolicy"

export function useDailyBriefCta(briefAgent) {
  const { t, locale } = useLocale()
  const isAdmin = useIsAppAdmin() === true

  const [tick, setTick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setTick((n) => n + 1), 60_000)
    const onVis = () => setTick((n) => n + 1)
    document.addEventListener("visibilitychange", onVis)
    return () => {
      clearInterval(id)
      document.removeEventListener("visibilitychange", onVis)
    }
  }, [])

  const brief = useMemo(() => {
    if (!briefAgent) return null
    const audienceOk =
      DAILY_BRIEF.audience === "*" ? true : DAILY_BRIEF.audience === "admins" ? isAdmin : false
    if (!audienceOk) return null
    const now = new Date()
    const win = resolveBriefWindow(now)
    if (!win) return null
    const windowId = briefWindowId(now, win)
    const question = briefPromptFor(briefAgent.name, windowId, locale)
    if (!question) return null
    const msgs = loadChatSession(briefAgent.id)?.messages ?? []
    const from = briefWindowStart(now, win)
    const mine = msgs.filter((m) => m.role === "user" && (m.at ?? 0) >= from)
    if (mine.some((m) => (m.content || "").trim() !== question.trim())) return null
    return {
      windowId,
      question,
      agentName: briefAgent.name,
      already: mine.length > 0,
    }
  }, [briefAgent, isAdmin, locale, tick])

  const label = brief
    ? t(`dashboard.hero.cta.${briefWindowName(brief.windowId)}`)
    : t("dashboard.hero.cta")
  const ask = brief ? (brief.already ? { navigateOnly: true } : brief) : undefined
  return { brief, label, ask }
}

export function useAppBriefCta() {
  const { agents } = useConfig()
  const lock = useAppLock()
  const briefAgent = lock.ready
    ? (agents.find((a) => !lock.isLocked(a.name)) ?? null)
    : (agents[0] ?? null)
  return useDailyBriefCta(briefAgent)
}
