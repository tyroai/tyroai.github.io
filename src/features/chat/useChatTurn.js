import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import { loadChatSession, scheduleChatSessionSave, clearChatSession } from "@/lib/chatSession"
import { useAnswerNotification } from "@/features/chat/hooks/useAnswerNotification"
import { notify } from "@/lib/notify"
import { safeExternalUrl } from "@/lib/utils"
import { showFirstReplyNotice } from "@/features/chat/lib/firstReplyNotice"
import { textWithStagedFiles } from "@/features/chat/lib/chatFileStaging"
import { chatFailureMessage } from "@/features/chat/lib/chatFailure"
import { copilotPort } from "@/features/chat/lib/copilotPort"
import { createTurnEngine } from "@/features/chat/lib/turnEngine"
import { initConversation } from "@/features/chat/lib/initConversation"
import { useParkedAsk } from "./useParkedAsk"
import { useChatScroll } from "./useChatScroll"

export function useChatTurn({
  agent,
  setAgent,
  agents,
  catalogSettled,
  initialAgentId,
  schemaName,
  resolveOpenAgent,
  input,
  setInput,
  setOrbState,
  startBadgeAllowed,
  onScreen,
  inDock,
  t,
}) {
  const startBadgeAllowedRef = useRef(false)
  const startBadgeRef = useRef(null)
  const [restored] = useState(() => loadChatSession(initialAgentId))
  const [messages, setMessages] = useState(() => restored?.messages ?? [])
  const [restoredCount, setRestoredCount] = useState(() => restored?.messages.length ?? 0)
  const [busy, setBusy] = useState(false)
  const [resetNonce, setResetNonce] = useState(0)
  const copilotClientRef = useRef(null)
  const conversationIdRef = useRef(restored?.conversationId ?? null)
  const [conversationTick, setConversationTick] = useState(0)
  const resumedRef = useRef(false)
  const recoveringRef = useRef(false)
  const abortGenRef = useRef(0)
  const firstReplyNoticeRef = useRef(false)
  const conversationReadyRef = useRef(Promise.resolve())
  const scroll = useChatScroll({ messages, onScreen })

  const [consentPrompt, setConsentPrompt] = useState(null)
  const [consentWait, setConsentWait] = useState(false)
  const autoConsentRef = useRef(null)
  const notifier = useAnswerNotification(onScreen)

  const sendRef = useRef(null)
  const { briefIntentRef, briefAdoptedRef, briefPending, setBriefPending } = useParkedAsk({
    onScreen,
    agents,
    catalogSettled,
    agent,
    setAgent,
    conversationReadyRef,
    sendRef,
  })

  const refs = {
    abortGenRef,
    copilotClientRef,
    startBadgeRef,
    startBadgeAllowedRef,
    autoConsentRef,
    conversationReadyRef,
    resumedRef,
    recoveringRef,
    conversationIdRef,
    firstReplyNoticeRef,
    briefIntentRef,
    briefAdoptedRef,
  }
  const setters = {
    setMessages,
    setOrbState,
    setBusy,
    setConsentPrompt,
    setConsentWait,
    setRestoredCount,
    setConversationTick,
    setResetNonce,
    setBriefPending,
    setIsNearBottom: scroll.setIsNearBottom,
    setInput,
  }
  const engineInput = {
    port: copilotPort,
    agent,
    input,
    t,
    inDock,
    schemaName,
    consentPrompt,
    resolveOpenAgent,
    notifier,
    refs,
    setters,
    effects: {
      isOffline: () => typeof navigator !== "undefined" && navigator.onLine === false,
      notifyOffline: () => notify.error(t("offline.chat")),
      showFirstReplyNotice,
      chatFailureMessage,
      textWithStagedFiles,
      openUrl: (url) => {
        const safe = safeExternalUrl(url)
        if (safe !== "#") window.open(safe, "_blank", "noopener,noreferrer")
      },
    },
  }

  const engineRef = useRef(null)
  useLayoutEffect(() => {
    startBadgeAllowedRef.current = startBadgeAllowed
    engineRef.current = createTurnEngine(engineInput)
    sendRef.current = (picked, text, card) => engineRef.current.handleSend(picked, text, card)
  })
  const handleSend = useCallback(
    (picked, text, card) => engineRef.current?.handleSend(picked, text, card),
    [],
  )
  const approveConsent = useCallback(() => engineRef.current?.approveConsent(), [])
  const rejectConsent = useCallback(() => engineRef.current?.rejectConsent(), [])
  const onRetry = useCallback((message) => engineRef.current?.handleRetry(message), [])
  const onSuggestedAction = useCallback(
    (action) => engineRef.current?.handleSuggestedAction(action),
    [],
  )
  const onCardAction = useCallback(
    (actionData) => engineRef.current?.handleCardAction(actionData),
    [],
  )

  useEffect(() => {
    scheduleChatSessionSave(agent, {
      conversationId: conversationIdRef.current,
      messages,
    })
  }, [messages, agent, conversationTick])

  useEffect(() => {
    if (!schemaName || schemaName === "agent-id") return
    copilotClientRef.current = null
    const gen = ++abortGenRef.current
    let resolveReady
    conversationReadyRef.current = new Promise((r) => {
      resolveReady = r
    })
    initConversation(
      {
        port: copilotPort,
        agent,
        schemaName,
        gen,
        notifier,
        refs,
        setters,
        streamReply: engineRef.current.streamReply,
      },
      resolveReady,
    )
  }, [agent, schemaName, resetNonce])

  function resetConversation() {
    clearChatSession(agent)
    conversationIdRef.current = null
    setRestoredCount(0)
    setResetNonce((n) => n + 1)
  }

  return {
    messages,
    restoredCount,
    busy,
    consentPrompt,
    consentWait,
    briefPending,
    scroll,
    handleSend,
    approveConsent,
    rejectConsent,
    onRetry,
    onSuggestedAction,
    onCardAction,
    resetConversation,
  }
}
