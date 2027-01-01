import { useEffect, useRef, useState } from "react"
import { onOpenChat, takePendingAsk, takePendingFiles } from "@/lib/chatBus"
import { sameCatalogName } from "@/lib/agentName"
import { asAttachments } from "./composerFiles"
import { openParkedTemplate } from "./openParkedTemplate"

const AGENT_WAIT_MS = 5000

export function useParkedAsk({
  onScreen,
  agents,
  catalogSettled,
  agent,
  setAgent,
  conversationReadyRef,
  sendRef,
}) {
  const parkedAskRef = useRef(null)
  const [askTick, setAskTick] = useState(0)
  const briefIntentRef = useRef(null)
  const briefAdoptedRef = useRef(null)
  const [briefPending, setBriefPending] = useState(null)

  useEffect(() => onOpenChat(() => setAskTick((n) => n + 1)), [])

  useEffect(() => {
    if (!onScreen) return
    const pending = takePendingAsk()
    if (!pending) return
    const files = takePendingFiles()
    const text = pending.context ? `${pending.context}: ${pending.question}` : pending.question
    parkedAskRef.current = {
      text,
      agentName: pending.agent ?? null,
      parkedAt: Date.now(),
      kind: pending.kind ?? null,
      windowId: pending.windowId ?? null,
      template: pending.template ?? null,
      card: pending.card ?? null,
      files,
    }
    if (pending.kind === "brief" && pending.windowId) {
      briefIntentRef.current = pending.windowId
      setBriefPending({ text, time: new Date() })
    }
    setAskTick((n) => n + 1)
  }, [onScreen, askTick])

  useEffect(() => {
    const parked = parkedAskRef.current
    if (!parked || !onScreen) return

    let targetId = null
    if (parked.agentName) {
      const found = agents.find((a) => sameCatalogName(a.name, parked.agentName))
      if (found) {
        targetId = found.id
      } else if (!catalogSettled && Date.now() - parked.parkedAt < AGENT_WAIT_MS) {
        const retry = setTimeout(() => setAskTick((n) => n + 1), 400)
        return () => clearTimeout(retry)
      }
      if (!found) {
        console.warn(
          `[chat] "${parked.agentName}" adlı asistan katalogda yok; soru mevcut asistana gidiyor`,
        )
      }
    }

    if (targetId && targetId !== agent) {
      setAgent(targetId)
      return
    }

    const id = setTimeout(async () => {
      if (parkedAskRef.current !== parked) return
      parkedAskRef.current = null
      if (parked.template) {
        openParkedTemplate(parked.template, conversationReadyRef)
        return
      }
      if (parked.kind !== "brief") {
        sendRef.current?.(asAttachments(parked.files), parked.text, parked.card)
        return
      }
      try {
        await conversationReadyRef.current
        if (briefAdoptedRef.current !== parked.windowId) sendRef.current?.([], parked.text)
      } finally {
        setBriefPending(null)
        briefIntentRef.current = null
      }
    }, 0)
    return () => clearTimeout(id)
  }, [agent, agents, onScreen, askTick, catalogSettled, setAgent, conversationReadyRef, sendRef])

  return { briefIntentRef, briefAdoptedRef, briefPending, setBriefPending }
}
