import { extractSubmitActions } from "@/features/chat/consentCards"
import { foldActivityStep } from "@/lib/toolTracePolicy"
import { makeId } from "@/features/chat/lib/makeId"
import { adoptWarmConversation } from "./warmAdopt"

export const WARM_ADOPT_WAIT_MS = 8000

export async function initConversation(ctx, resolveReady) {
  const { port, agent, schemaName, gen, refs, setters } = ctx
  const { setMessages, setOrbState, setBusy } = setters
  const stale = () => refs.abortGenRef.current !== gen
  port.markConversationCold(schemaName)
  const greetingId = makeId()
  const greetingStartedAt = Date.now()
  refs.autoConsentRef.current = null
  refs.firstReplyNoticeRef.current = false
  setters.setConsentPrompt(null)
  setters.setConsentWait(false)
  setBusy(true)
  setOrbState("thinking")

  const saved = port.loadChatSession(agent)
  const hadPriorSession = !!saved?.messages.length

  const briefWanted = refs.briefIntentRef.current
  const briefPendingNow = !!briefWanted && refs.briefAdoptedRef.current !== briefWanted
  const briefReady = briefPendingNow && !!port.peekWarmBrief(schemaName)
  const recovering = refs.recoveringRef.current
  refs.recoveringRef.current = false
  const resumeId = recovering || briefReady ? null : (saved?.conversationId ?? null)
  refs.conversationIdRef.current = resumeId
  setters.setConversationTick((n) => n + 1)
  if (recovering) {
  } else if (hadPriorSession && !briefReady) {
    setters.setRestoredCount(saved.messages.length)
    setMessages(saved.messages)
  } else {
    setters.setRestoredCount(0)
    setMessages([
      {
        id: greetingId,
        role: "assistant",
        agent,
        content: "",
        attachments: [],
        time: new Date(),
        activity: { received: false, steps: [], startedAt: greetingStartedAt },
      },
    ])
  }

  let greetingText = ""
  let greetingAttachments = []
  let greetingSuggested = []
  let copilotClient = null
  try {
    let resumed = false
    if (resumeId) {
      try {
        copilotClient = await port.resumeConversation(schemaName, resumeId)
        if (stale()) return
        refs.copilotClientRef.current = { client: copilotClient, agentId: agent }
        port.markConversationLive(schemaName)
        resumed = true
        refs.startBadgeRef.current = refs.startBadgeAllowedRef.current
          ? { kind: "resumed", handshakeMs: null, warmTurnMs: null }
          : null
      } catch (err) {
        console.debug("Copilot resume failed, starting fresh:", err)
        refs.conversationIdRef.current = null
        setters.setConversationTick((n) => n + 1)
      }
      if (stale()) return
    }
    refs.resumedRef.current = resumed

    const showGreeting = (!hadPriorSession || briefReady) && !recovering

    let warmAdopted = false
    if (!resumed) {
      const warmed = await port.awaitWarmConversation(schemaName, WARM_ADOPT_WAIT_MS)
      if (warmed) {
        warmAdopted = true
        resumed = true
        const adopted = await adoptWarmConversation(ctx, warmed, {
          greetingId,
          showGreeting,
          briefWanted,
        })
        copilotClient = adopted.client
        greetingText = adopted.greeting.text
        greetingAttachments = adopted.greeting.attachments
        greetingSuggested = adopted.greeting.suggestedActions
      }
    }

    if (!resumed) {
      const coldStartedAt = performance.now()
      for await (const chunk of port.startConversation(schemaName)) {
        if (stale()) return
        if (chunk.done) {
          copilotClient = chunk.client
          refs.copilotClientRef.current = { client: copilotClient, agentId: agent }
          port.markConversationLive(schemaName)
          refs.conversationIdRef.current =
            chunk.conversationId ?? port.readConversationId(copilotClient)
          setters.setConversationTick((n) => n + 1)
          refs.startBadgeRef.current = refs.startBadgeAllowedRef.current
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
                  ? {
                      ...msg,
                      activity: foldActivityStep(msg.activity, chunk.text, greetingStartedAt),
                    }
                  : msg,
              ),
            )
          }
          continue
        }
        greetingText = chunk.text
        if (chunk.attachments?.length) greetingAttachments = chunk.attachments
        if (chunk.suggestedActions?.length) greetingSuggested = chunk.suggestedActions
        if (!showGreeting) continue
        setMessages((m) =>
          m.map((msg) =>
            msg.id === greetingId
              ? {
                  ...msg,
                  content: greetingText,
                  attachments: greetingAttachments,
                  suggestedActions: greetingSuggested,
                }
              : msg,
          ),
        )
      }
      if (stale()) return
      if (
        showGreeting &&
        !greetingText &&
        !greetingAttachments.length &&
        !greetingSuggested.length
      ) {
        setMessages((m) => m.filter((msg) => msg.id !== greetingId))
      }
    }

    if (
      showGreeting &&
      (!resumed || warmAdopted) &&
      !briefPendingNow &&
      copilotClient &&
      greetingAttachments.length
    ) {
      const firstCard = greetingAttachments.find(
        (a) => a.contentType === "application/vnd.microsoft.card.adaptive",
      )
      if (firstCard?.content) {
        const actions = extractSubmitActions(firstCard.content.body || [])
        const firstAction = actions.find((a) => a.style === "positive") || actions[0]
        if (firstAction) {
          await ctx.streamReply(port.sendAction(copilotClient, firstAction.data ?? {}), gen)
        }
      }
    }
  } catch (err) {
    console.error("Copilot init error:", err)
  } finally {
    resolveReady()
    if (!stale()) {
      setBusy(false)
      setOrbState((s) => (s === "thinking" ? "idle" : s))
    }
  }
}
