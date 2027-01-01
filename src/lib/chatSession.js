
import { keepInSession } from "./botFiles"
import { msalInstance } from "./msal"
import { worstChatSession } from "@/dev/worstCase/chat"

export const CHAT_SESSION_TTL_MS = 24 * 60 * 60 * 1000

const STORAGE_PREFIX = "tyro:chat:session:v1:"
const LEGACY_PREFIX = "tyro-chat-v1:"
const SCHEMA_VERSION = 1

const MAX_MESSAGES = 60
const MAX_TEXT_CHARS = 12_000
const MAX_PAYLOAD_CHARS = 300_000

const SAVE_DEBOUNCE_MS = 800

function storageKey(agentId) {
  return STORAGE_PREFIX + (agentId || "default")
}

export function currentUserKey() {
  try {
    const account = msalInstance.getActiveAccount() || msalInstance.getAllAccounts()[0]
    return account?.localAccountId || account?.homeAccountId || account?.username || "anon"
  } catch {
    return "anon"
  }
}


export function loadChatSession(agentId) {
  const worst = import.meta.env.DEV ? worstChatSession() : null
  if (worst) return worst
  purgeLegacy()
  if (typeof window === "undefined" || !agentId) return null
  let raw
  try {
    raw = window.localStorage.getItem(storageKey(agentId))
  } catch {
    return null
  }
  if (!raw) return null

  const userKey = currentUserKey()
  try {
    const parsed = JSON.parse(raw)
    const valid =
      parsed?.v === SCHEMA_VERSION &&
      parsed.userKey === userKey &&
      Array.isArray(parsed.messages) &&
      typeof parsed.updatedAt === "number"
    if (!valid || Date.now() - parsed.updatedAt > CHAT_SESSION_TTL_MS) {
      clearChatSession(agentId)
      return null
    }
    const messages = parsed.messages.filter(isRenderableMessage).map(rehydrate)
    if (messages.length === 0) {
      clearChatSession(agentId)
      return null
    }
    return {
      conversationId: parsed.conversationId ?? null,
      messages,
      updatedAt: parsed.updatedAt,
    }
  } catch {
    clearChatSession(agentId)
    return null
  }
}

function isRenderableMessage(m) {
  return (
    !!m &&
    typeof m.id === "string" &&
    (m.role === "user" || m.role === "assistant") &&
    typeof m.content === "string"
  )
}

function rehydrate(m) {
  return { ...m, time: m.at ? new Date(m.at) : new Date() }
}


let pendingTimer = null
let pendingWrite = null
let flushHookInstalled = false

export function scheduleChatSessionSave(agentId, snapshot) {
  if (typeof window === "undefined" || !agentId) return
  pendingWrite = { agentId, snapshot }
  installFlushHook()
  if (pendingTimer !== null) return
  pendingTimer = window.setTimeout(() => {
    pendingTimer = null
    flushChatSessionSave()
  }, SAVE_DEBOUNCE_MS)
}

export function flushChatSessionSave() {
  if (pendingTimer !== null) {
    window.clearTimeout(pendingTimer)
    pendingTimer = null
  }
  const queued = pendingWrite
  pendingWrite = null
  if (!queued) return
  writeSnapshot(queued.agentId, queued.snapshot)
}

function installFlushHook() {
  if (flushHookInstalled || typeof window === "undefined") return
  flushHookInstalled = true
  window.addEventListener("pagehide", flushChatSessionSave)
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flushChatSessionSave()
  })
}

function writeSnapshot(agentId, snapshot) {
  let messages = sanitizeMessages(snapshot.messages)
  if (messages.length === 0) {
    clearChatSession(agentId)
    return
  }

  const updatedAt =
    messages.reduce((newest, m) => (m.at && m.at > newest ? m.at : newest), 0) || Date.now()

  for (let attempt = 0; attempt < 4; attempt++) {
    const payload = {
      v: SCHEMA_VERSION,
      userKey: currentUserKey(),
      agentId,
      conversationId: snapshot.conversationId ?? null,
      messages,
      updatedAt,
    }
    let serialized
    try {
      serialized = JSON.stringify(payload)
    } catch {
      return
    }
    if (serialized.length > MAX_PAYLOAD_CHARS && messages.length > 2) {
      messages = messages.slice(Math.ceil(messages.length / 2))
      continue
    }
    try {
      window.localStorage.setItem(storageKey(agentId), serialized)
      return
    } catch {
      if (messages.length <= 2) return
      messages = messages.slice(Math.ceil(messages.length / 2))
    }
  }
}

function sanitizeMessages(messages) {
  const recent = (messages || []).slice(-MAX_MESSAGES)
  const out = []
  for (const m of recent) {
    const content = m.content ?? ""
    const attachments = slimAttachments(m.attachments)
    const suggested = m.suggestedActions || []
    if (!content && !attachments.length && !suggested.length && !m.incomplete) continue
    const at = m.at ?? (m.time ? new Date(m.time).getTime() : Date.now())
    out.push({
      id: m.id,
      role: m.role,
      ...(m.agent ? { agent: m.agent } : {}),
      content: content.length > MAX_TEXT_CHARS ? `${content.slice(0, MAX_TEXT_CHARS)}…` : content,
      ...(attachments.length ? { attachments } : {}),
      ...(suggested.length ? { suggestedActions: suggested } : {}),
      ...(m.incomplete ? { incomplete: true, ...(m.retry ? { retry: m.retry } : {}) } : {}),
      at: Number.isFinite(at) ? at : Date.now(),
    })
  }
  return out
}

function slimAttachments(attachments) {
  return (attachments || []).map((att) => {
    if (
      typeof att?.contentUrl === "string" &&
      att.contentUrl.startsWith("data:") &&
      !keepInSession(att)
    ) {
      const { contentUrl, ...rest } = att
      return rest
    }
    return att
  })
}


export function clearChatSession(agentId) {
  if (pendingTimer !== null) {
    window.clearTimeout(pendingTimer)
    pendingTimer = null
  }
  pendingWrite = null
  if (typeof window === "undefined") return
  try {
    window.localStorage.removeItem(storageKey(agentId))
  } catch {
  }
}

let legacyPurged = false

function purgeLegacy() {
  if (legacyPurged || typeof window === "undefined") return
  legacyPurged = true
  try {
    const doomed = []
    for (let i = 0; i < window.sessionStorage.length; i++) {
      const k = window.sessionStorage.key(i)
      if (k?.startsWith(LEGACY_PREFIX)) doomed.push(k)
    }
    for (const k of doomed) window.sessionStorage.removeItem(k)
  } catch {
  }
}
