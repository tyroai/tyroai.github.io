import { loadSdk, prewarmToken, startConversation, sendMessage, readConversationId } from "@/lib/copilot"
import { WARM_START } from "@/lib/warmStartPolicy"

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

export function prewarmConversation(schemaName) {
  if (!schemaName || schemaName === "agent-id") return Promise.resolve(false)
  const existing = warm.get(schemaName)
  if (existing && (existing.state === WARM_WARMING || existing.entry)) {
    return existing.promise ?? Promise.resolve(true)
  }

  const rec = { state: WARM_WARMING, entry: null, error: null, promise: null }
  warm.set(schemaName, rec)
  emit()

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

          if (WARM_START.warmTurn && WARM_START.warmPrompt) {
            const t1 = performance.now()
            try {
              const drain = (async () => {
                for await (const chunk of sendMessage(client, WARM_START.warmPrompt)) {
                  void chunk
                }
              })()
              await Promise.race([
                drain,
                new Promise((_, reject) =>
                  setTimeout(() => reject(new Error("warm turn timeout")), WARM_TURN_TIMEOUT_MS),
                ),
              ])
              timings.byAgent[schemaName].warmTurnMs = Math.round(performance.now() - t1)
            } catch (err) {
              console.debug("[warmStart] warm turn failed:", err)
            }
          }

          rec.state = WARM_READY
          rec.entry = {
            client,
            conversationId,
            greeting,
            warm: {
              handshakeMs,
              warmTurnMs: timings.byAgent[schemaName]?.warmTurnMs ?? null,
            },
          }
          emit()
          return true
        }
        if (chunk.transient) continue
        greeting.text = chunk.text
        greeting.attachments = chunk.attachments || []
        greeting.suggestedActions = chunk.suggestedActions || []
      }
      throw new Error("startConversation ended without a client")
    } catch (err) {
      rec.state = WARM_FAILED
      rec.error = err
      console.debug("[warmStart] prewarm failed:", err)
      emit()
      return false
    }
  })()

  rec.promise = run
  return run
}

export async function awaitWarmConversation(schemaName, timeoutMs) {
  const ready = takeWarmConversation(schemaName)
  if (ready) return ready
  const rec = warm.get(schemaName)
  if (!rec || rec.state !== WARM_WARMING || !rec.promise) return null
  await Promise.race([rec.promise, new Promise((r) => setTimeout(r, timeoutMs))])
  return takeWarmConversation(schemaName)
}

export function takeWarmConversation(schemaName) {
  const rec = warm.get(schemaName)
  if (!rec || rec.state !== WARM_READY || !rec.entry) return null
  const entry = rec.entry
  rec.entry = null
  emit()
  return entry
}

export function markConversationLive(schemaName) {
  if (!schemaName || schemaName === "agent-id") return
  const rec = warm.get(schemaName)
  if (rec) {
    if (rec.state === WARM_READY || rec.state === WARM_WARMING) return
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

const eligible = new Set()
const spareTimers = new Map()
let sparesStarted = 0
const SPARE_DELAY_MS = 20_000
const MAX_SPARES = 4

export function markWarmEligible(schemaName) {
  if (!schemaName || schemaName === "agent-id") return
  eligible.add(schemaName)
}

export function requestSpareWarm(schemaName) {
  if (!eligible.has(schemaName) || spareTimers.has(schemaName)) return
  if (sparesStarted >= MAX_SPARES) return
  const busy = (rec) => rec && (rec.state === WARM_WARMING || rec.entry)
  if (busy(warm.get(schemaName))) return
  const id = setTimeout(() => {
    spareTimers.delete(schemaName)
    if (!eligible.has(schemaName) || busy(warm.get(schemaName))) return
    sparesStarted += 1
    prewarmConversation(schemaName)
  }, SPARE_DELAY_MS)
  spareTimers.set(schemaName, id)
}

export function clearWarmCache() {
  warm.clear()
  eligible.clear()
  for (const id of spareTimers.values()) clearTimeout(id)
  spareTimers.clear()
  sparesStarted = 0
  transportPromise = null
  timings.sdkMs = null
  timings.tokenMs = null
  timings.byAgent = {}
  emit()
}
