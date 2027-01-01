import { useCallback, useEffect, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import { BrandOrb } from "@/components/brand/BrandOrb"
import { ChatComposer } from "./ChatComposer"
import { ChatMessage } from "./ChatMessage"
import { PromptStarters } from "./PromptStarters"
import { PromptLab } from "./PromptLab"
import { useLocale } from "@/hooks/useLocale"
import { useConfig } from "@/hooks/useConfig"
import { useAppLock, useIsAppAdmin } from "@/hooks/useAuthorizations"
import { useAgentAccess } from "@/hooks/useAgentAccess"
import { ChatAccessFrame } from "./ChatAccessFrame"
import { useIsMobile } from "@/hooks/use-mobile"
import { useMe } from "@/hooks/useMe"
import { useSpeechSynthesis } from "@/hooks/useSpeechSynthesis"
import { requestFocusComposer } from "@/lib/chatBus"
import { promptPickUpdater } from "@/features/chat/lib/promptMerge"
import { NotifyOptIn } from "@/features/chat/NotifyOptIn"
import { WARM_START } from "@/lib/warmStartPolicy"
import { bcp47 } from "@/lib/intl-cache"
import { greetingKey } from "@/lib/greeting"
import { EarlierConversationDivider } from "./EarlierConversationDivider"
import { ChatWelcome } from "./ChatWelcome"
import { ChatHeader } from "./ChatHeader"
import { DockBar } from "./DockControls"
import { useDockBar } from "@/components/layout/dockBar"
import { NewMessagePill } from "./NewMessagePill"
import { ConsentOverlays } from "./ConsentOverlays"
import { useChatTurn } from "./useChatTurn"

export function ChatScreen({ onReset, initialAgent, onScreen = true, inDock = false }) {
  const { t, locale } = useLocale()
  const isAdmin = useIsAppAdmin() === true
  const startBadgeAllowed = WARM_START.badge === "*" || (WARM_START.badge === "admins" && isAdmin)
  const { agents, getAgent, settled: catalogSettled } = useConfig()
  const isMobile = useIsMobile()
  const lock = useAppLock()
  const navigate = useNavigate()
  const agentAccess = useAgentAccess()
  const dockBar = useDockBar()
  const openAgents = agentAccess.openAgents
  const defaultAgentId = openAgents[0]?.id ?? agents[0]?.id ?? null
  const requestedOpen =
    initialAgent && openAgents.some((a) => a.id === initialAgent) ? initialAgent : null
  const [agent, setAgent] = useState(requestedOpen || defaultAgentId)
  const [orbState, setOrbState] = useState("idle")
  const [promptLabOpen, setPromptLabOpen] = useState(false)
  const lastPromptRef = useRef("")
  const resolveOpenAgent = useCallback(
    (id) => {
      const found = getAgent(id)
      if (found && !lock.isLocked(found.name)) return found
      return openAgents[0] ?? null
    },
    [getAgent, lock, openAgents],
  )
  const activeAgent = resolveOpenAgent(agent)
  const activeAgentId = activeAgent?.id ?? agent
  const schemaName = activeAgent?.agentId
  const [input, setInput] = useState("")
  const [speakingLevel, setSpeakingLevel] = useState(0)
  const { isSpeaking: ttsSpeaking, speak, cancel: cancelTts } = useSpeechSynthesis()
  const typingTimerRef = useRef(null)
  const turn = useChatTurn({
    agent,
    setAgent,
    agents,
    catalogSettled,
    initialAgentId: requestedOpen || defaultAgentId,
    schemaName,
    resolveOpenAgent,
    input,
    setInput,
    setOrbState,
    startBadgeAllowed,
    onScreen,
    inDock,
    t,
  })
  const { messages, restoredCount, busy, briefPending } = turn
  const {
    isNearBottom,
    setIsNearBottom,
    unread,
    setUnread,
    attachScrollRef,
    attachContentRef,
    handleScroll,
    scrollToBottom,
  } = turn.scroll
  const greetHour = new Date().getHours()
  const me = useMe()
  const firstName = me.name || ""

  useEffect(() => {
    if (orbState !== "speaking") return
    const id = setInterval(() => {
      setSpeakingLevel(0.22 + Math.random() * 0.78)
    }, 95)
    return () => clearInterval(id)
  }, [orbState])

  const effectiveLevel = orbState === "speaking" ? speakingLevel : 0

  function handleOrbClick() {
    if (orbState === "listening") return
    if (ttsSpeaking) {
      cancelTts()
      return
    }
    const greeting = t(greetingKey(greetHour))
    const lead = t("chat.subtitle.lead")
    const highlight = t("chat.subtitle.highlight")
    const fullText = `${greeting}, ${firstName}. ${lead} ${highlight}`
    const lang = bcp47(locale)
    speak(fullText, { lang, rate: 1.1 })
  }

  function handleMicToggle(nextListening) {
    if (nextListening) setOrbState("listening")
    else setOrbState((s) => (s === "listening" ? "idle" : s))
  }

  function handlePromptPick(text) {
    setInput(promptPickUpdater(lastPromptRef, text))
    setPromptLabOpen(false)
    requestAnimationFrame(() => requestFocusComposer({ selectPlaceholder: true }))
  }

  function handleInputChange(next) {
    setInput(next)
    if (orbState === "listening" || orbState === "speaking" || ttsSpeaking) return
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current)
    if (next.trim()) {
      if (orbState !== "thinking") setOrbState("thinking")
      typingTimerRef.current = setTimeout(() => {
        setOrbState((s) => (s === "thinking" ? "idle" : s))
      }, 600)
    } else {
      setOrbState((s) => (s === "thinking" ? "idle" : s))
    }
  }

  useEffect(() => {
    if (ttsSpeaking) {
      setOrbState("speaking")
    } else {
      setOrbState((s) => (s === "speaking" ? "idle" : s))
    }
  }, [ttsSpeaking])

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current)
    }
  }, [])

  function handleResetLocal() {
    turn.resetConversation()
    setOrbState("idle")
    setInput("")
    setUnread(0)
    setIsNearBottom(true)
    onReset?.()
  }

  const hasRenderableContent = (m) =>
    Boolean(m.content) ||
    m.attachments?.length > 0 ||
    m.suggestedActions?.length > 0 ||
    m.incomplete
  const isEmpty = !messages.some(hasRenderableContent)
  const ownBar = dockBar && (isEmpty || agentAccess.locked) ? <DockBar bar={dockBar} /> : null

  const withAccessOverlay = (node) => (
    <ChatAccessFrame
      locked={agentAccess.locked}
      bar={ownBar}
      onGoToCatalogue={() => navigate("/dashboard")}
    >
      {node}
    </ChatAccessFrame>
  )

  if (isEmpty) {
    return withAccessOverlay(
      <div className="@container/chat flex w-full flex-1 flex-col overflow-y-auto overscroll-contain px-4 py-6 sm:py-8 short:py-4 shorter:py-3">
        <div className="m-auto flex w-full max-w-4xl flex-col items-center [&>*]:shrink-0">
          {
}
          <BrandOrb
            surface="chat"
            state={orbState}
            level={effectiveLevel}
            size={isMobile ? 110 : 150}
            onClick={handleOrbClick}
            ariaLabel={t("chat.orb.aria")}
          />
          <ChatWelcome greetHour={greetHour} firstName={firstName} />
          <ChatComposer
            value={input}
            onChange={handleInputChange}
            onSend={turn.handleSend}
            agent={activeAgentId}
            agentName={activeAgent?.name}
            onAgentChange={(id) => setAgent(id)}
            onMicToggle={handleMicToggle}
            onOpenPromptLab={() => setPromptLabOpen(true)}
            promptLabOpen={promptLabOpen}
            micActive={orbState === "listening"}
            disabled={busy}
            className="mt-6 w-full max-w-3xl sm:mt-8 short:mt-4 shorter:mt-3"
          />
          <div className="mt-4 w-full max-w-3xl short:mt-3 shorter:mt-2">
            <PromptStarters
              agentName={activeAgent?.name}
              onPick={handlePromptPick}
              onOpenLab={() => setPromptLabOpen(true)}
              collapsed
            />
          </div>
          <PromptLab
            open={promptLabOpen}
            onOpenChange={setPromptLabOpen}
            agentName={activeAgent?.name}
            onPick={handlePromptPick}
          />
        </div>
      </div>,
    )
  }

  return withAccessOverlay(
    <div className="@container/chat relative mx-auto flex h-full min-h-0 w-full max-w-4xl flex-1 flex-col px-3 pt-2 sm:px-4 sm:pt-3">
      {
}
      <ChatHeader
        orbState={orbState}
        level={effectiveLevel}
        onOrbClick={handleOrbClick}
        activeAgent={activeAgent}
        onReset={handleResetLocal}
        bar={agentAccess.locked ? null : dockBar}
      />

      {
}
      <div
        ref={attachScrollRef}
        onScroll={handleScroll}
        onTouchStart={() => {
          if (typeof document !== "undefined" && document.activeElement instanceof HTMLElement) {
            document.activeElement.blur()
          }
        }}
        className="relative flex-1 min-h-0 overflow-y-auto overscroll-contain px-1 py-3"
      >
        <div ref={attachContentRef} className="space-y-4">
          {
}
          {restoredCount > 0 && <EarlierConversationDivider at={messages[0]?.time ?? null} />}
          {messages.map((m) => (
            <ChatMessage
              key={m.id}
              message={m}
              onCardAction={turn.onCardAction}
              onSuggestedAction={turn.onSuggestedAction}
              onRetry={turn.onRetry}
            />
          ))}
          {
}
          {briefPending && (
            <ChatMessage
              message={{
                id: "brief-pending",
                role: "user",
                content: briefPending.text,
                attachments: [],
                time: briefPending.time,
              }}
            />
          )}
        </div>
      </div>

      {
}
      <NewMessagePill unread={unread} isNearBottom={isNearBottom} onClick={scrollToBottom} />

      {
}
      <div className="chat-composer-row shrink-0 bg-background py-2 pwa:pb-5 sm:py-3">
        {
}
        <NotifyOptIn visible={messages.some((m) => m.role === "user")} />
        <ChatComposer
          value={input}
          onChange={handleInputChange}
          onSend={turn.handleSend}
          agent={activeAgentId}
          agentName={activeAgent?.name}
          onAgentChange={(id) => setAgent(id)}
          onMicToggle={handleMicToggle}
          onOpenPromptLab={() => setPromptLabOpen(true)}
          promptLabOpen={promptLabOpen}
          micActive={orbState === "listening"}
          disabled={busy}
        />
      </div>

      {
}
      <PromptLab
        open={promptLabOpen}
        onOpenChange={setPromptLabOpen}
        agentName={activeAgent?.name}
        onPick={handlePromptPick}
      />

      <ConsentOverlays
        prompt={turn.consentPrompt}
        waiting={turn.consentWait}
        onApprove={turn.approveConsent}
        onReject={turn.rejectConsent}
      />
    </div>,
  )
}
