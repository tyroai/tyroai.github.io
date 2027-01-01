import {
  loadSdk,
  prewarmToken,
  startConversation,
  sendMessage,
  readConversationId,
} from "@/lib/copilot"
import { WARM_START } from "@/lib/warmStartPolicy"
import { foldActivityStep, foldToolCall } from "@/lib/toolTracePolicy"
import { onSessionClear } from "@/lib/sessionCache"

const warm = new Map()
const timings = { sdkMs: null, tokenMs: null, byAgent: {} }
const listeners = new Set()

const WARM_TURN_TIMEOUT_MS = 30_000

export const WARM_COLD = "cold"
export const WARM_WARMING = "warming"
export const WARM_READY = "ready"
export const WARM_FAILED = "failed"

function emit() {
  for (const fn of listeners) {
    try {
      fn()
    } catch {
    }
  }
}

export function subscribeWarm(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function getWarmState(schemaName) {
  if (!schemaName || schemaName === "agent-id") return WARM_COLD
  return warm.get(schemaName)?.state ?? WARM_COLD
}

export function getWarmTimings() {
  return { ...timings, byAgent: { ...timings.byAgent } }
}

let transportPromise = null
export function prewarmTransport() {
  transportPromise ??= (async () => {
    const t0 = performance.now()
    try {
      await loadSdk()
    } catch {
      transportPromise = null
      return false
    }
    timings.sdkMs = Math.round(performance.now() - t0)
    const t1 = performance.now()
    const ok = await prewarmToken()
    timings.tokenMs = ok ? Math.round(performance.now() - t1) : null
    emit()
    return ok
  })()
  return transportPromise
}

export function prewarmConversation(schemaName, { brief } = {}) {
  if (!schemaName || schemaName === "agent-id") return Promise.resolve(false)
  const existing = warm.get(schemaName)
  if (existing && existing.state !== WARM_FAILED) return existing.promise ?? Promise.resolve(true)

  let resolveHandshake
  const handshakePromise = new Promise((r) => {
    resolveHandshake = r
  })
  const rec = {
    state: WARM_WARMING,
    entry: null,
    error: null,
    promise: null,
    handshakePromise,
    hasBrief: !!brief,
  }
  warm.set(schemaName, rec)
  emit()

  const prompt = brief?.question || WARM_START.warmPrompt
  const briefBuf = brief
    ? {
        question: brief.question,
        text: "",
        attachments: [],
        suggestedActions: [],
        activity: { received: false, steps: [], startedAt: Date.now() },
        state: "running",
        startedAt: Date.now(),
      }
    : null

  const run = (async () => {
    await prewarmTransport()
    const t0 = performance.now()
    const greeting = { text: "", attachments: [], suggestedActions: [] }
    try {
      for await (const chunk of startConversation(schemaName)) {
        if (chunk.done) {
          const client = chunk.client
          const conversationId = chunk.conversationId ?? readConversationId(client)
          const handshakeMs = Math.round(performance.now() - t0)
          timings.byAgent[schemaName] = { handshakeMs, warmTurnMs: null }

          const entry = {
            client,
            conversationId,
            greeting,
            brief: briefBuf,
            turnPromise: null,
            warm: { handshakeMs, warmTurnMs: null },
          }
          rec.entry = entry
          resolveHandshake()
          emit()

          if (WARM_START.warmTurn && prompt) {
            const t1 = performance.now()
            const toolBuf = new Map()
            const drain = (async () => {
              for await (const chunk of sendMessage(client, prompt)) {
                if (!briefBuf) continue
                if (chunk.tool) {
                  const step = foldToolCall(toolBuf, chunk.tool)
                  if (step?.kind === "running") {
                    briefBuf.activity = {
                      ...briefBuf.activity,
                      received: true,
                      running: step.label,
                    }
                  } else if (step?.kind === "done") {
                    briefBuf.activity = foldActivityStep(
                      { ...briefBuf.activity, running: null },
                      step.label,
                      briefBuf.startedAt,
                    )
                  }
                  emit()
                  continue
                }
                if (chunk.transient) {
                  briefBuf.activity = foldActivityStep(
                    briefBuf.activity,
                    chunk.text,
                    briefBuf.startedAt,
                  )
                  emit()
                  continue
                }
                briefBuf.activity = { ...briefBuf.activity, received: true }
                briefBuf.text = chunk.text
                if (chunk.attachments?.length) briefBuf.attachments = chunk.attachments
                if (chunk.suggestedActions?.length)
                  briefBuf.suggestedActions = chunk.suggestedActions
                emit()
              }
            })()
            entry.turnPromise = drain
            drain
              .then(
                () => {
                  if (briefBuf) briefBuf.state = "done"
                },
                () => {
                  if (briefBuf) briefBuf.state = "failed"
                },
              )
              .finally(emit)
            try {
              await Promise.race([
                drain,
                new Promise((_, reject) =>
                  setTimeout(() => reject(new Error("warm turn timeout")), WARM_TURN_TIMEOUT_MS),
                ),
              ])
              entry.warm.warmTurnMs = Math.round(performance.now() - t1)
              timings.byAgent[schemaName].warmTurnMs = entry.warm.warmTurnMs
            } catch (err) {
              console.debug("[warmStart] warm turn failed:", err)
            }
          }

          rec.state = WARM_READY
          emit()
          return true
        }
        if (chunk.transient) continue
        greeting.text = chunk.text
        if (chunk.attachments?.length) greeting.attachments = chunk.attachments
        if (chunk.suggestedActions?.length) greeting.suggestedActions = chunk.suggestedActions
      }
      throw new Error("startConversation ended without a client")
    } catch (err) {
      rec.state = WARM_FAILED
      rec.error = err
      resolveHandshake()
      console.debug("[warmStart] prewarm failed:", err)
      emit()
      return false
    }
  })()

  rec.promise = run
  return run
}

export function peekWarmBrief(schemaName) {
  if (!schemaName || schemaName === "agent-id") return null
  return warm.get(schemaName)?.entry?.brief ?? null
}

export function getPendingBriefCount(maxAgeMs = Infinity) {
  let n = 0
  for (const rec of warm.values()) {
    const b = rec.entry?.brief
    if (b && Date.now() - b.startedAt <= maxAgeMs) n += 1
  }
  return n
}

function grabWarmEntry(schemaName) {
  const rec = warm.get(schemaName)
  if (!rec || !rec.entry) return null
  if (!rec.entry.brief && rec.state !== WARM_READY) return null
  const entry = rec.entry
  rec.entry = null
  emit()
  return entry
}

export function takeWarmConversation(schemaName) {
  const rec = warm.get(schemaName)
  if (!rec || rec.state !== WARM_READY || !rec.entry) return null
  const entry = rec.entry
  rec.entry = null
  emit()
  return entry
}

export async function awaitWarmConversation(schemaName, timeoutMs) {
  const ready = grabWarmEntry(schemaName)
  if (ready) return ready
  const rec = warm.get(schemaName)
  if (!rec || rec.state !== WARM_WARMING) return null
  const wait = rec.hasBrief ? rec.handshakePromise : rec.promise
  if (!wait) return null
  await Promise.race([wait, new Promise((r) => setTimeout(r, timeoutMs))])
  return grabWarmEntry(schemaName)
}

export function markConversationLive(schemaName) {
  if (!schemaName || schemaName === "agent-id") return
  const rec = warm.get(schemaName)
  if (rec) {
    if (rec.state === WARM_READY) return
    rec.state = WARM_READY
  } else {
    warm.set(schemaName, { state: WARM_READY, entry: null, error: null, promise: null })
  }
  emit()
}

export function markConversationCold(schemaName) {
  if (!schemaName) return
  const rec = warm.get(schemaName)
  if (!rec) return
  if (rec.state === WARM_WARMING) return
  if (rec.entry) return
  warm.delete(schemaName)
  emit()
}

export function clearWarmCache() {
  warm.clear()
  transportPromise = null
  timings.sdkMs = null
  timings.tokenMs = null
  timings.byAgent = {}
  emit()
}
onSessionClear(clearWarmCache)
