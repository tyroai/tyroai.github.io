import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import { motion, AnimatePresence } from "motion/react"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon"
import LinkSquare02Icon from "@hugeicons/core-free-icons/LinkSquare02Icon"
import Refresh01Icon from "@hugeicons/core-free-icons/Refresh01Icon"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { BrandOrb } from "@/components/brand/BrandOrb"
import { ChatComposer } from "./ChatComposer"
import { ChatMessage } from "./ChatMessage"
import { PromptStarters } from "./PromptStarters"
import { PromptLab } from "./PromptLab"
import { useLocale } from "@/hooks/useLocale"
import { useConfig } from "@/hooks/useConfig"
import { useIsMobile } from "@/hooks/use-mobile"
import { useMe } from "@/hooks/useMe"
import { useSpeechSynthesis } from "@/hooks/useSpeechSynthesis"
import { loadChatSession, scheduleChatSessionSave, clearChatSession } from "@/lib/chatSession"
import { useAnswerNotification } from "@/hooks/useAnswerNotification"
import { toast } from "sonner"
import { showFirstReplyToast } from "@/lib/firstReplyToast"
import { onOpenChat, requestFocusComposer, takePendingAsk } from "@/lib/chatBus"
import { foldToolCall } from "@/lib/toolTracePolicy"
import { NotifyOptIn } from "@/components/chat/NotifyOptIn"
import { startConversation, resumeConversation, sendMessage, sendAction, resolveSuggestedAction, filesToAttachments, readConversationId } from "@/lib/copilot"
import { awaitWarmConversation, markConversationLive, markConversationCold, requestSpareWarm } from "@/lib/warmStart"
import { WARM_START } from "@/lib/warmStartPolicy"
import { useAccess } from "@/hooks/useAccess"
import { bcp47 } from "@/lib/intl-cache"
import { cn } from "@/lib/utils"
import { sameAgentName } from "@/lib/agentName"

function extractSubmitActions(items) {
  if (!Array.isArray(items)) return []
  const actions = []
  for (const item of items) {
    if (item.type === "ActionSet" && item.actions) actions.push(...item.actions.filter((a) => a.type === "Action.Submit"))
    if (item.body) actions.push(...extractSubmitActions(item.body))
    if (item.columns) for (const col of item.columns) actions.push(...extractSubmitActions(col.items || []))
    if (item.items) actions.push(...extractSubmitActions(item.items))
  }
  return actions
}


function findConsentCard(attachments) {
  for (const a of attachments || []) {
    if (a?.contentType !== "application/vnd.microsoft.card.adaptive") continue
    const actions = extractSubmitActions(a.content?.body || [])
    if (actions.some((x) => x?.data?.action === "Allow" || x?.data?.actionSubmitId === "Allow")) {
      return a.content
    }
  }
  return null
}

function consentActionData(cardContent, which) {
  const actions = extractSubmitActions(cardContent?.body || [])
  const a = actions.find((x) => x?.data?.action === which || x?.data?.actionSubmitId === which)
  return a?.data ?? {}
}

function consentName(cardContent) {
  const texts = []
  const walk = (items) => {
    for (const it of items || []) {
      if (it?.type === "TextBlock" && it.text) texts.push(String(it.text).trim())
      if (it?.body) walk(it.body)
      if (it?.columns) for (const c of it.columns) walk(c.items || [])
      if (it?.items) walk(it.items)
    }
  }
  walk(cardContent?.body || [])
  const mcp = texts.find((x) => /MCP\b/i.test(x))
  const line = texts.find((x) => /^-\s/.test(x))
  return mcp || (line ? line.replace(/^-\s*/, "").trim() : "Work IQ bağlantısı")
}

function EarlierConversationDivider({ at }) {
  const { t, locale } = useLocale()
  const stamp = (() => {
    if (!at) return null
    const date = at instanceof Date ? at : new Date(at)
    if (Number.isNaN(date.getTime())) return null
    const tag = bcp47(locale)
    const time = date.toLocaleTimeString(tag, { hour: "2-digit", minute: "2-digit" })
    const isToday = new Date().toDateString() === date.toDateString()
    if (isToday) return `${t("chat.session.today", "Bugün")} ${time}`
    return `${date.toLocaleDateString(tag, { day: "numeric", month: "short" })} ${time}`
  })()

  return (
    <div className="flex items-center gap-2.5 px-1 pb-1" role="separator">
      <span className="h-px flex-1 bg-border/60" />
      <span className="whitespace-nowrap text-[0.65625rem] font-medium uppercase tracking-wider text-muted-foreground/70">
        {t("chat.session.earlier", "Önceki konuşma")}
        {stamp ? ` · ${stamp}` : ""}
      </span>
      <span className="h-px flex-1 bg-border/60" />
    </div>
  )
}

function greetingKey(hour) {
  if (hour >= 5 && hour < 12) return "chat.greeting.morning"
  if (hour >= 12 && hour < 18) return "chat.greeting.afternoon"
  if (hour >= 18 && hour < 22) return "chat.greeting.evening"
  return "chat.greeting.night"
}

function makeId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID()
  return String(Date.now()) + Math.random().toString(36).slice(2, 8)
}

const NEAR_BOTTOM_THRESHOLD_PX = 120

const FIRST_REPLY_NOTICE_MS = 8_000

const wordVariants = {
  hidden: { opacity: 0, y: 6 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.22, ease: [0.23, 1, 0.32, 1] } },
}
const greetingLineVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.025 } },
}
const subtitleLineVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.015, delayChildren: 0.08 } },
}

function foldActivityStep(activity, statusText, startedAt) {
  const a = activity ?? { received: false, steps: [], startedAt }
  const status = (statusText || "").trim()
  return {
    ...a,
    received: true,
    steps:
      status && a.steps[a.steps.length - 1] !== status ? [...a.steps, status] : a.steps,
  }
}

const WARM_ADOPT_WAIT_MS = 20_000

export function ChatScreen({ onReset, initialAgent, surfaceAgent = null, onScreen = true }) {
  const { t, locale } = useLocale()
  const { isAdmin } = useAccess()
  const startBadgeAllowedRef = useRef(false)
  startBadgeAllowedRef.current =
    WARM_START.badge === "*" || (WARM_START.badge === "admins" && isAdmin)
  const startBadgeRef = useRef(null)
  const { agents, getAgent } = useConfig()
  const isMobile = useIsMobile()
  const defaultAgentId = agents[0]?.id ?? null
  const [agent, setAgent] = useState(initialAgent || defaultAgentId)
  const [restored] = useState(() => loadChatSession(initialAgent || defaultAgentId))
  const [messages, setMessages] = useState(() => restored?.messages ?? [])
  const [restoredCount, setRestoredCount] = useState(() => restored?.messages.length ?? 0)
  const [orbState, setOrbState] = useState("idle")
  const [busy, setBusy] = useState(false)
  const [resetNonce, setResetNonce] = useState(0)
  const activeAgent = getAgent(agent)
  const schemaName = activeAgent?.agentId
  const [input, setInput] = useState("")
  const [promptLabOpen, setPromptLabOpen] = useState(false)
  const lastPromptRef = useRef("")
  const [speakingLevel, setSpeakingLevel] = useState(0)
  const { isSpeaking: ttsSpeaking, speak, cancel: cancelTts } = useSpeechSynthesis()
  const typingTimerRef = useRef(null)
  const copilotClientRef = useRef(null)
  const conversationIdRef = useRef(restored?.conversationId ?? null)
  const [conversationTick, setConversationTick] = useState(0)
  const resumedRef = useRef(false)
  const recoveringRef = useRef(false)
  const abortGenRef = useRef(0)
  const firstReplyNoticeRef = useRef(false)
  const conversationReadyRef = useRef(Promise.resolve())
  const [isNearBottom, setIsNearBottom] = useState(true)
  const [unread, setUnread] = useState(0)
  const scrollRef = useRef(null)
  const [consentPrompt, setConsentPrompt] = useState(null)
  const [consentWait, setConsentWait] = useState(false)
  const autoConsentRef = useRef(null)
  const greetHour = new Date().getHours()
  const me = useMe()
  const firstName = me.name || ""
  const notifier = useAnswerNotification(onScreen)

  const sendRef = useRef(null)
  const parkedAskRef = useRef(null)
  const [askTick, setAskTick] = useState(0)

  useEffect(() => onOpenChat(() => setAskTick((n) => n + 1)), [])

  useEffect(() => {
    if (!onScreen) return
    const pending = takePendingAsk()
    if (!pending) return
    parkedAskRef.current = {
      text: pending.context ? `${pending.context}: ${pending.question}` : pending.question,
      agentName: pending.agent ?? null,
      parkedAt: Date.now(),
    }
    setAskTick((n) => n + 1)
  }, [onScreen, askTick])

  const AGENT_WAIT_MS = 5000
  useEffect(() => {
    const parked = parkedAskRef.current
    if (!parked || !onScreen) return

    let targetId = null
    if (parked.agentName) {
      const found = agents.find((a) => sameAgentName(a.name, parked.agentName))
      if (found) {
        targetId = found.id
      } else if (Date.now() - parked.parkedAt < AGENT_WAIT_MS) {
        const retry = setTimeout(() => setAskTick((n) => n + 1), 400)
        return () => clearTimeout(retry)
      }
    }

    if (targetId && targetId !== agent) {
      setAgent(targetId)
      return
    }

    const id = setTimeout(() => {
      if (parkedAskRef.current !== parked) return
      parkedAskRef.current = null
      sendRef.current?.([], parked.text)
    }, 0)
    return () => clearTimeout(id)
  }, [agent, agents, onScreen, askTick])

  const surfaceAppliedRef = useRef(false)
  useEffect(() => {
    surfaceAppliedRef.current = false
  }, [surfaceAgent, onScreen])
  useEffect(() => {
    if (!onScreen || !surfaceAgent || surfaceAppliedRef.current) return
    if (parkedAskRef.current) return
    const found = agents.find((a) => sameAgentName(a.name, surfaceAgent))
    if (!found) return
    surfaceAppliedRef.current = true
    if (found.id !== agent) {
      setAgent(found.id)
    }
  }, [onScreen, surfaceAgent, agents, agent])

  useEffect(() => {
    if (orbState !== "speaking") return
    const id = setInterval(() => {
      setSpeakingLevel(0.22 + Math.random() * 0.78)
    }, 95)
    return () => clearInterval(id)
  }, [orbState])

  const effectiveLevel = orbState === "speaking" ? speakingLevel : 0

  useEffect(() => {
    scheduleChatSessionSave(agent, {
      conversationId: conversationIdRef.current,
      messages,
    })
  }, [messages, agent, conversationTick])

  const isNearBottomRef = useRef(true)
  useEffect(() => {
    isNearBottomRef.current = isNearBottom
  }, [isNearBottom])

  const contentRef = useRef(null)
  const resizeObsRef = useRef(null)
  const attachContentRef = useCallback((node) => {
    contentRef.current = node
    if (resizeObsRef.current) {
      resizeObsRef.current.disconnect()
      resizeObsRef.current = null
    }
    if (node && typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(() => {
        const scroller = scrollRef.current
        if (scroller && isNearBottomRef.current) scroller.scrollTop = scroller.scrollHeight
      })
      ro.observe(node)
      resizeObsRef.current = ro
    }
  }, [])

  const lastSeenLengthRef = useRef(messages.length)
  useLayoutEffect(() => {
    const el = scrollRef.current
    if (!el) return
    if (isNearBottom) {
      el.scrollTop = el.scrollHeight
      lastSeenLengthRef.current = messages.length
      if (unread !== 0) setUnread(0)
    } else if (messages.length > 0) {
      const last = messages[messages.length - 1]
      if (last?.role !== "user") {
        const next = messages.length - lastSeenLengthRef.current
        if (next !== unread) setUnread(next)
      } else {
        lastSeenLengthRef.current = messages.length
      }
    }
  }, [messages])

  useEffect(() => {
    if (!onScreen) return
    const el = scrollRef.current
    if (!el || !isNearBottomRef.current) return
    const id = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const node = scrollRef.current
        if (node) node.scrollTop = node.scrollHeight
      })
    })
    return () => cancelAnimationFrame(id)
  }, [onScreen])

  useEffect(() => {
    return onOpenChat(({ focusComposer } = {}) => {
      setIsNearBottom(true)
      isNearBottomRef.current = true
      requestAnimationFrame(() => {
        const el = scrollRef.current
        if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" })
        if (focusComposer) requestAnimationFrame(() => requestFocusComposer())
      })
    })
  }, [])

  function handleScroll() {
    const el = scrollRef.current
    if (!el) return
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight
    const near = distance < NEAR_BOTTOM_THRESHOLD_PX
    setIsNearBottom(near)
    if (near) {
      setUnread(0)
      lastSeenLengthRef.current = messages.length
    }
  }

  function scrollToBottom() {
    const el = scrollRef.current
    if (!el) return
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" })
    setUnread(0)
    setIsNearBottom(true)
    lastSeenLengthRef.current = messages.length
  }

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
    setInput((current) => {
      const cur = current.trim()
      if (!cur || cur === lastPromptRef.current.trim()) return text
      return `${current.replace(/\s+$/, "")}\n\n${text}`
    })
    lastPromptRef.current = text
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

  useEffect(() => {
    if (!schemaName || schemaName === "agent-id") return

    copilotClientRef.current = null
    const gen = ++abortGenRef.current
    let resolveReady
    conversationReadyRef.current = new Promise((r) => { resolveReady = r })

    async function initConversation() {
      markConversationCold(schemaName)
      const greetingId = makeId()
      const greetingStartedAt = Date.now()
      autoConsentRef.current = null
      firstReplyNoticeRef.current = false
      setConsentPrompt(null)
      setConsentWait(false)
      setBusy(true)
      setOrbState("thinking")

      const saved = loadChatSession(agent)
      const hadPriorSession = !!saved?.messages.length
      const recovering = recoveringRef.current
      recoveringRef.current = false
      const resumeId = recovering ? null : (saved?.conversationId ?? null)
      conversationIdRef.current = resumeId
      setConversationTick((n) => n + 1)
      if (recovering) {
      } else if (hadPriorSession) {
        setRestoredCount(saved.messages.length)
        setMessages(saved.messages)
      } else {
        setRestoredCount(0)
        setMessages([{ id: greetingId, role: "assistant", agent, content: "", attachments: [], time: new Date(), activity: { received: false, steps: [], startedAt: greetingStartedAt } }])
      }

      let greetingText = ""
      let greetingAttachments = []
      let greetingSuggested = []
      let copilotClient = null
      try {
        let resumed = false
        if (resumeId) {
          try {
            copilotClient = await resumeConversation(schemaName, resumeId)
            if (abortGenRef.current !== gen) return
            copilotClientRef.current = { client: copilotClient, agentId: agent }
            markConversationLive(schemaName)
            resumed = true
            startBadgeRef.current = startBadgeAllowedRef.current
              ? { kind: "resumed", handshakeMs: null, warmTurnMs: null }
              : null
          } catch (err) {
            console.debug("Copilot resume failed, starting fresh:", err)
            conversationIdRef.current = null
            setConversationTick((n) => n + 1)
          }
          if (abortGenRef.current !== gen) return
        }
        resumedRef.current = resumed

        const showGreeting = !hadPriorSession && !recovering

        let warmAdopted = false
        if (!resumed) {
          const warmed = await awaitWarmConversation(schemaName, WARM_ADOPT_WAIT_MS)
          if (warmed) {
            warmAdopted = true
            copilotClient = warmed.client
            copilotClientRef.current = { client: copilotClient, agentId: agent }
            markConversationLive(schemaName)
            conversationIdRef.current = warmed.conversationId
            setConversationTick((n) => n + 1)
            greetingText = warmed.greeting.text
            greetingAttachments = warmed.greeting.attachments
            greetingSuggested = warmed.greeting.suggestedActions
            resumed = true
            startBadgeRef.current = startBadgeAllowedRef.current
              ? { kind: "warm", ...(warmed.warm ?? { handshakeMs: null, warmTurnMs: null }) }
              : null
            if (showGreeting && (greetingText || greetingAttachments.length || greetingSuggested.length)) {
              setMessages((m) =>
                m.map((msg) =>
                  msg.id === greetingId
                    ? { ...msg, content: greetingText, attachments: greetingAttachments, suggestedActions: greetingSuggested }
                    : msg,
                ),
              )
            } else if (showGreeting) {
              setMessages((m) => m.filter((msg) => msg.id !== greetingId))
            }
          }
        }

        if (!resumed) {
          const coldStartedAt = performance.now()
          for await (const chunk of startConversation(schemaName)) {
            if (abortGenRef.current !== gen) return
            if (chunk.done) {
              copilotClient = chunk.client
              copilotClientRef.current = { client: copilotClient, agentId: agent }
              markConversationLive(schemaName)
              conversationIdRef.current = chunk.conversationId ?? readConversationId(copilotClient)
              setConversationTick((n) => n + 1)
              startBadgeRef.current = startBadgeAllowedRef.current
                ? {
                    kind: "cold",
                    handshakeMs: Math.round(performance.now() - coldStartedAt),
                    warmTurnMs: null,
                  }
                : null
              break
            }
            if (chunk.transient) {
              if (showGreeting) {
                setMessages((m) =>
                  m.map((msg) =>
                    msg.id === greetingId
                      ? { ...msg, activity: foldActivityStep(msg.activity, chunk.text, greetingStartedAt) }
                      : msg,
                  ),
                )
              }
              continue
            }
            greetingText = chunk.text
            greetingAttachments = chunk.attachments || []
            greetingSuggested = chunk.suggestedActions || []
            if (!showGreeting) continue
            setMessages((m) => m.map((msg) => msg.id === greetingId ? { ...msg, content: greetingText, attachments: greetingAttachments, suggestedActions: greetingSuggested } : msg))
          }
          if (abortGenRef.current !== gen) return
          if (showGreeting && !greetingText && !greetingAttachments.length && !greetingSuggested.length) {
            setMessages((m) => m.filter((msg) => msg.id !== greetingId))
          }
        }

        if (showGreeting && (!resumed || warmAdopted) && copilotClient && greetingAttachments.length) {
          const firstCard = greetingAttachments.find((a) => a.contentType === "application/vnd.microsoft.card.adaptive")
          if (firstCard?.content) {
            const actions = extractSubmitActions(firstCard.content.body || [])
            const firstAction = actions.find((a) => a.style === "positive") || actions[0]
            if (firstAction) {
              await streamReply(sendAction(copilotClient, firstAction.data ?? {}), gen)
            }
          }
        }
      } catch (err) {
        console.error("Copilot init error:", err)
      } finally {
        resolveReady()
        if (abortGenRef.current === gen) {
          setMessages((m) => {
            const stuck = m.find(
              (msg) =>
                msg.id === greetingId &&
                !msg.content &&
                !msg.attachments?.length &&
                !msg.suggestedActions?.length,
            )
            return stuck ? m.filter((msg) => msg !== stuck) : m
          })
          setBusy(false)
          setOrbState((s) => (s === "thinking" ? "idle" : s))
        }
      }
    }

    initConversation()
  }, [agent, schemaName, resetNonce])

  async function streamReply(generator, gen) {
    const replyId = makeId()
    const startedAt = Date.now()
    const startBadge = startBadgeRef.current
    startBadgeRef.current = null
    setMessages((m) => [...m, { id: replyId, role: "assistant", agent, content: "", attachments: [], suggestedActions: [], time: new Date(), start: startBadge, activity: { received: false, steps: [], startedAt } }])

    const updateActivity = (fn) =>
      setMessages((m) =>
        m.map((msg) =>
          msg.id === replyId
            ? { ...msg, activity: fn(msg.activity ?? { received: false, steps: [], startedAt }) }
            : msg,
        ),
      )
    let fullText = ""
    let fullAttachments = []
    let fullSuggested = []
    let sawFinal = false
    let sawTransient = false
    const toolBuffer = new Map()
    for await (const chunk of generator) {
      if (abortGenRef.current !== gen) return { aborted: true }
      if (chunk.done) break
      if (chunk.tool) {
        sawTransient = true
        const step = foldToolCall(toolBuffer, chunk.tool)
        if (step?.kind === "running") {
          updateActivity((a) => ({
            ...(a ?? { received: false, steps: [], startedAt }),
            received: true,
            running: step.label,
          }))
        } else if (step?.kind === "done") {
          updateActivity((a) => foldActivityStep({ ...a, running: null }, step.label, startedAt))
        }
        continue
      }
      if (chunk.transient) {
        sawTransient = true
        updateActivity((a) => foldActivityStep(a, chunk.text, startedAt))
        continue
      }
      updateActivity((a) => (a.received ? a : { ...a, received: true }))
      if (chunk.final) sawFinal = true
      fullText = chunk.text
      fullAttachments = chunk.attachments || []
      fullSuggested = chunk.suggestedActions || []
      setMessages((m) => m.map((msg) => msg.id === replyId ? { ...msg, content: fullText, attachments: fullAttachments, suggestedActions: fullSuggested } : msg))
    }
    const hasContent = Boolean(fullText) || fullAttachments.length > 0 || fullSuggested.length > 0
    const incomplete = (hasContent || sawTransient) && !sawFinal
    if (!hasContent && !incomplete) {
      setMessages((m) => m.filter((msg) => msg.id !== replyId))
    }
    return { fullText, fullAttachments, fullSuggested, incomplete, replyId }
  }

  function finishStream(res, retryDescriptor) {
    notifier.resolveTurn({ answer: res.fullText, failed: !!res.incomplete })
    if (res.incomplete) {
      setMessages((m) => m.map((msg) => (msg.id === res.replyId ? { ...msg, incomplete: true, retry: retryDescriptor } : msg)))
      setOrbState("idle")
    } else {
      setOrbState("speaking")
      setTimeout(() => setOrbState("idle"), 2400)
    }
  }

  async function maybeHandleConsent(res, gen) {
    const card = findConsentCard(res?.fullAttachments)
    if (!card) return false
    if (res.replyId) setMessages((m) => m.filter((msg) => msg.id !== res.replyId))
    const client = copilotClientRef.current?.client
    if (!client) return true
    if (autoConsentRef.current === true) {
      await runConsentLoop(client, card, gen)
    } else if (autoConsentRef.current === false) {
      notifier.cancelTurn()
      await streamReply(sendAction(client, consentActionData(card, "Cancel")), gen)
    } else {
      setConsentPrompt({ name: consentName(card), card, gen })
    }
    return true
  }

  async function runConsentLoop(client, firstCard, gen) {
    setConsentWait(true)
    setBusy(true)
    try {
      let card = firstCard
      let lastRes = null
      while (card) {
        const res = await streamReply(sendAction(client, consentActionData(card, "Allow")), gen)
        if (res.aborted) {
          notifier.cancelTurn()
          return
        }
        lastRes = res
        const next = findConsentCard(res.fullAttachments)
        if (next) {
          if (res.replyId) setMessages((m) => m.filter((msg) => msg.id !== res.replyId))
          card = next
        } else {
          card = null
        }
      }
      if (lastRes) finishStream(lastRes, { kind: "action", actionData: {} })
    } finally {
      setConsentWait(false)
      if (abortGenRef.current === gen) setBusy(false)
    }
  }

  async function approveConsent() {
    const p = consentPrompt
    setConsentPrompt(null)
    if (!p) return
    autoConsentRef.current = true
    const client = copilotClientRef.current?.client
    if (client) await runConsentLoop(client, p.card, p.gen)
  }

  async function rejectConsent() {
    const p = consentPrompt
    setConsentPrompt(null)
    if (!p) return
    autoConsentRef.current = false
    const client = copilotClientRef.current?.client
    if (!client) return
    const gen = ++abortGenRef.current
    setBusy(true)
    try {
      const res = await streamReply(sendAction(client, consentActionData(p.card, "Cancel")), gen)
      if (!res.aborted) finishStream(res, { kind: "action", actionData: {} })
    } finally {
      if (abortGenRef.current === gen) setBusy(false)
    }
  }

  async function handleRetry(message) {
    if (!message?.retry) return
    await conversationReadyRef.current
    const client = copilotClientRef.current?.client
    if (!client) return
    setMessages((m) => m.filter((msg) => msg.id !== message.id))
    setIsNearBottom(true)
    setOrbState("thinking")
    setBusy(true)
    const gen = ++abortGenRef.current
    try {
      const r = message.retry
      const generator =
        r.kind === "action"
          ? sendAction(client, r.actionData ?? {})
          : sendMessage(client, String(r.text ?? ""))
      notifier.armTurn(r.kind === "message" ? r.text : "")
      const res = await streamReply(generator, gen)
      if (res.aborted) {
        notifier.cancelTurn()
        return
      }
      if (await maybeHandleConsent(res, gen)) return
      finishStream(res, r)
    } catch (err) {
      console.error("Retry error:", err)
      notifier.resolveTurn({ failed: true })
      setOrbState("idle")
    } finally {
      if (abortGenRef.current === gen) setBusy(false)
    }
  }

  async function handleSuggestedAction(action) {
    const { kind, payload } = resolveSuggestedAction(action)
    if (kind === "url") {
      if (payload) window.open(payload, "_blank", "noopener,noreferrer")
      return
    }
    await conversationReadyRef.current
    const client = copilotClientRef.current?.client
    if (!client) return
    setIsNearBottom(true)
    setMessages((m) => [...m, { id: makeId(), role: "user", content: action.title, time: new Date() }])
    setOrbState("thinking")
    setBusy(true)
    const gen = ++abortGenRef.current
    try {
      const actionData = typeof payload === "object" ? payload : { value: payload }
      const generator = kind === "action"
        ? sendAction(client, actionData)
        : sendMessage(client, String(payload))
      notifier.armTurn(action.title)
      const res = await streamReply(generator, gen)
      if (res.aborted) {
        notifier.cancelTurn()
        return
      }
      if (await maybeHandleConsent(res, gen)) return
      finishStream(res, kind === "action" ? { kind: "action", actionData } : { kind: "message", text: String(payload) })
    } catch (err) {
      console.error("Suggested action error:", err)
      notifier.resolveTurn({ failed: true })
      setOrbState("idle")
      recoverFromDeadConversation()
    } finally {
      if (abortGenRef.current === gen) setBusy(false)
    }
  }

  sendRef.current = (picked, text) => handleSend(picked, text)

  async function handleSend(picked = [], overrideText) {
    const text = (overrideText ?? input).trim()
    if (!text && picked.length === 0) return

    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      toast.error(t("offline.chat"))
      return
    }

    const displayAttachments = picked.map((a) => ({
      name: a.name,
      size: a.size,
      contentType: a.type,
    }))
    const userMsg = { id: makeId(), role: "user", content: text, attachments: displayAttachments, time: new Date() }
    setIsNearBottom(true)
    setMessages((m) => [...m, userMsg])
    setInput("")
    setOrbState("thinking")
    setBusy(true)

    if (!firstReplyNoticeRef.current && schemaName && schemaName !== "agent-id") {
      firstReplyNoticeRef.current = true
      showFirstReplyToast({
        title: t("chat.firstReply.title"),
        body: t("chat.firstReply.body"),
        duration: FIRST_REPLY_NOTICE_MS,
      })
      requestSpareWarm(schemaName)
    }

    await conversationReadyRef.current

    const gen = ++abortGenRef.current
    try {
      const activeAgent = getAgent(agent)
      const schemaName = activeAgent?.agentId

      if (!schemaName || schemaName === "agent-id") {
        await new Promise((r) => setTimeout(r, 1000))
        if (abortGenRef.current !== gen) return
        const replyText = !activeAgent ? t("chat.agents.failed") : activeAgent.description?.trim() || `${activeAgent.name} — ${t("chat.subtitle.lead")} ${t("chat.subtitle.highlight")}`
        setMessages((m) => [...m, { id: makeId(), role: "assistant", agent, content: replyText, time: new Date() }])
        setOrbState("speaking")
        setTimeout(() => setOrbState("idle"), 2400)
        return
      }

      if (!copilotClientRef.current || copilotClientRef.current.agentId !== agent) {
        setMessages((m) => [...m, { id: makeId(), role: "assistant", agent, content: t("chat.notReady", "Bu sohbet başlatılamadı. Sağ üstten yeni bir sohbet başlatıp tekrar dener misin?"), attachments: [], time: new Date() }])
        setOrbState("idle")
        return
      }

      const client = copilotClientRef.current.client
      const wireAttachments = picked.length ? await filesToAttachments(picked.map((a) => a.file)) : []
      notifier.armTurn(text)
      const res = await streamReply(sendMessage(client, text, wireAttachments), gen)
      if (res.aborted) {
        notifier.cancelTurn()
        return
      }
      if (await maybeHandleConsent(res, gen)) return
      finishStream(res, { kind: "message", text })
    } catch (err) {
      if (abortGenRef.current !== gen) return
      console.error("Copilot Studio error:", err)
      notifier.resolveTurn({ failed: true })
      setMessages((m) => [...m, { id: makeId(), role: "assistant", agent, content: t("chat.error", "Yanıt alınamadı. Aynı soruyu tekrar gönderir misin?"), attachments: [], time: new Date() }])
      setOrbState("idle")
      recoverFromDeadConversation()
    } finally {
      if (abortGenRef.current === gen) setBusy(false)
    }
  }

  function recoverFromDeadConversation() {
    if (!resumedRef.current) return
    resumedRef.current = false
    recoveringRef.current = true
    conversationIdRef.current = null
    setConversationTick((n) => n + 1)
    setResetNonce((n) => n + 1)
  }

  async function handleCardAction(actionData) {
    await conversationReadyRef.current
    const client = copilotClientRef.current?.client
    if (!client) return
    const gen = ++abortGenRef.current
    setOrbState("thinking")
    setBusy(true)
    try {
      notifier.armTurn("")
      const res = await streamReply(sendAction(client, actionData), gen)
      if (res.aborted) {
        notifier.cancelTurn()
        return
      }
      if (await maybeHandleConsent(res, gen)) return
      finishStream(res, { kind: "action", actionData })
    } catch (err) {
      console.error("Card action error:", err)
      notifier.resolveTurn({ failed: true })
      setOrbState("idle")
      recoverFromDeadConversation()
    } finally {
      if (abortGenRef.current === gen) setBusy(false)
    }
  }

  function handleResetLocal() {
    clearChatSession(agent)
    conversationIdRef.current = null
    setRestoredCount(0)
    setOrbState("idle")
    setInput("")
    setUnread(0)
    setIsNearBottom(true)
    setResetNonce((n) => n + 1)
    onReset?.()
  }

  const latestHandlers = useRef(null)
  useLayoutEffect(() => {
    latestHandlers.current = { handleRetry, handleSuggestedAction, handleCardAction }
  })
  const onRetry = useCallback((message) => latestHandlers.current?.handleRetry(message), [])
  const onSuggestedAction = useCallback(
    (action) => latestHandlers.current?.handleSuggestedAction(action),
    [],
  )
  const onCardAction = useCallback(
    (actionData) => latestHandlers.current?.handleCardAction(actionData),
    [],
  )

  const hasRenderableContent = (m) =>
    Boolean(m.content) || m.attachments?.length > 0 || m.suggestedActions?.length > 0 || m.incomplete
  const isEmpty = !messages.some(hasRenderableContent)

  if (isEmpty) {
    return (
      <div className="chat-empty-scroll @container/chat flex w-full flex-1 flex-col overflow-y-auto overflow-x-hidden overscroll-contain px-4 py-6 sm:py-8 short:py-4 shorter:py-3">
        <div className="chat-empty-center m-auto flex w-full max-w-4xl flex-col items-center [&>*]:shrink-0">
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
        {(() => {
          const greetingWords = t(greetingKey(greetHour)).split(" ")
          const leadWords = t("chat.subtitle.lead").split(" ")
          return (
            <div className="mt-4 space-y-1 text-center sm:mt-6 short:mt-3 shorter:mt-2">
              <motion.h1
                initial="hidden"
                animate="visible"
                variants={greetingLineVariants}
                className="text-2xl font-medium tracking-tight text-foreground sm:text-3xl"
                aria-label={`${t(greetingKey(greetHour))}, ${firstName}`}
              >
                {greetingWords.map((word, i) => (
                  <Fragment key={`g-${i}`}>
                    <motion.span variants={wordVariants} className="inline-block">
                      {word}
                    </motion.span>
                    {i < greetingWords.length - 1 ? " " : null}
                  </Fragment>
                ))}
                <motion.span variants={wordVariants} className="inline-block">
                  ,&nbsp;
                </motion.span>
                <motion.span
                  variants={wordVariants}
                  className="inline-block bg-gradient-to-r from-brand-from via-brand-via to-brand-to bg-clip-text text-transparent"
                >
                  {firstName}
                </motion.span>
              </motion.h1>

              <motion.p
                initial="hidden"
                animate="visible"
                variants={subtitleLineVariants}
                className="text-lg tracking-tight text-foreground/90 sm:text-xl md:text-2xl"
                aria-label={`${t("chat.subtitle.lead")} ${t("chat.subtitle.highlight")}`}
              >
                {leadWords.map((word, i) => (
                  <Fragment key={`l-${i}`}>
                    <motion.span variants={wordVariants} className="inline-block">
                      {word}
                    </motion.span>
                    {" "}
                  </Fragment>
                ))}
                <motion.span
                  variants={wordVariants}
                  className="inline-block bg-gradient-to-r from-brand-from via-brand-via to-brand-to bg-clip-text text-transparent"
                >
                  {t("chat.subtitle.highlight")}
                </motion.span>
              </motion.p>
            </div>
          )
        })()}
        <ChatComposer
          value={input}
          onChange={handleInputChange}
          onSend={handleSend}
          agent={agent}
          agentName={activeAgent?.name}
          onAgentChange={(id) => setAgent(id)}
          onMicToggle={handleMicToggle}
          onOpenPromptLab={() => setPromptLabOpen(true)}
          promptLabOpen={promptLabOpen}
          micActive={orbState === "listening"}
          disabled={busy}
          className="chat-empty-composer mt-6 w-full max-w-3xl sm:mt-8 short:mt-4 shorter:mt-3"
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
      </div>
    )
  }

  return (
    <div className="@container/chat relative mx-auto flex h-full min-h-0 w-full max-w-4xl flex-1 flex-col px-3 pt-2 sm:px-4 sm:pt-3">
      {
}
      <div className="relative shrink-0 border-b border-border/60 pb-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <BrandOrb
              surface="chat"
              state={orbState}
              level={effectiveLevel}
              size={30}
              onClick={handleOrbClick}
              ariaLabel={t("chat.orb.aria")}
            />
            <div className="flex min-w-0 flex-col leading-tight">
              <span className="truncate text-sm font-medium leading-4">{activeAgent?.name}</span>
              {orbState === "thinking" ? (
                <span className="truncate text-[0.6875rem] font-medium text-brand-deep">
                  {t("chat.status.thinking")}
                </span>
              ) : activeAgent?.description ? (
                <span className="truncate text-[0.6875rem] text-muted-foreground">
                  {activeAgent.description}
                </span>
              ) : null}
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleResetLocal}
            className="h-8 w-8 shrink-0 gap-1.5 p-0 text-xs text-muted-foreground hover:text-foreground sm:w-auto sm:px-3"
            aria-label={t("chat.reset")}
          >
            <HugeiconsIcon icon={Refresh01Icon} className="size-4 sm:size-3.5" />
            <span className="hidden sm:inline">{t("chat.reset")}</span>
          </Button>
        </div>

      </div>

      {
}
      {
}

      {
}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        onTouchStart={() => {
          if (typeof document !== "undefined" && document.activeElement instanceof HTMLElement) {
            document.activeElement.blur()
          }
        }}
        className="relative flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain px-1 py-3"
      >
        <div ref={attachContentRef} className="space-y-4">
          {
}
          {restoredCount > 0 && <EarlierConversationDivider at={messages[0]?.time ?? null} />}
          {messages.map((m) => (
            <ChatMessage key={m.id} message={m} onCardAction={onCardAction} onSuggestedAction={onSuggestedAction} onRetry={onRetry} />
          ))}
        </div>
      </div>

      {
}
      <div className="pointer-events-none relative z-10 -mb-2 flex justify-center">
        <AnimatePresence>
          {unread > 0 && !isNearBottom && (
            <motion.button
              key="new-msg-pill"
              type="button"
              initial={{ opacity: 0, y: 8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              onClick={scrollToBottom}
              className={cn(
                "pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card/90 px-3 py-1.5",
                "text-xs font-medium text-foreground shadow-lg backdrop-blur",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
              )}
              aria-label={t("chat.scrollToLatest")}
            >
              <HugeiconsIcon icon={ArrowDown01Icon} className="size-3.5" strokeWidth={2} />
              <span>{t("chat.newMessagePill").replace("{count}", String(unread))}</span>
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {
}
      <div className="chat-composer-row shrink-0 bg-background py-2 pwa:pb-5 sm:py-3">
        {
}
        <NotifyOptIn visible={messages.some((m) => m.role === "user")} />
        <ChatComposer
          value={input}
          onChange={handleInputChange}
          onSend={handleSend}
          agent={agent}
          agentName={activeAgent?.name}
          onAgentChange={(id) => setAgent(id)}
          onMicToggle={handleMicToggle}
          onOpenPromptLab={() => setPromptLabOpen(true)}
          promptLabOpen={promptLabOpen}
          micActive={orbState === "listening"}
          disabled={busy}
        />
      </div>

      <PromptLab
        open={promptLabOpen}
        onOpenChange={setPromptLabOpen}
        agentName={activeAgent?.name}
        onPick={handlePromptPick}
      />

      {
}
      {
}
      <Dialog open={!!consentPrompt} onOpenChange={(open) => !open && consentPrompt && rejectConsent()}>
        <DialogContent size="md">
          <DialogHeader>
            <div className="flex items-start gap-3.5">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-deep">
                <HugeiconsIcon icon={LinkSquare02Icon} className="size-6" strokeWidth={1.8} />
              </span>
              <div className="min-w-0">
                <DialogTitle>{t("chat.consent.title")}</DialogTitle>
                <DialogDescription>{t("chat.consent.subtitle")}</DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {t("chat.consent.body")}{" "}
            <span className="font-medium text-foreground">{t("chat.consent.question")}</span>
          </p>
          <DialogFooter>
            <Button variant="ghost" onClick={rejectConsent}>
              {t("chat.consent.decline")}
            </Button>
            <Button
              onClick={approveConsent}
              className="bg-brand-deep text-white shadow-sm hover:bg-brand-deep hover:opacity-90"
            >
              {t("chat.consent.allow")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      { }
      <AnimatePresence>
        {consentWait && (
          <motion.div
            key="consent-wait"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-background/75 backdrop-blur-sm"
          >
            <BrandOrb surface="chat" state="thinking" level={0.4} size={90} />
            <div className="text-center">
              <p className="text-sm font-medium text-foreground">{t("chat.consent.preparing")}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {t("chat.consent.preparingBody")}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
