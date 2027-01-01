import { onSessionClear, PERSONAL_STORAGE } from "@/lib/sessionCache"

const OPEN_EVENT = "tyro:chat:open"
const FOCUS_COMPOSER_EVENT = "tyro:chat:focus-composer"

export function requestOpenChat(detail = {}) {
  if (typeof window === "undefined") return
  window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail }))
}

export function onOpenChat(cb) {
  if (typeof window === "undefined") return () => {}
  const listener = (e) => cb(e.detail ?? {})
  window.addEventListener(OPEN_EVENT, listener)
  return () => window.removeEventListener(OPEN_EVENT, listener)
}

const CLOSE_EVENT = "tyro:chat:close"

export function requestCloseChat() {
  if (typeof window === "undefined") return
  window.dispatchEvent(new CustomEvent(CLOSE_EVENT))
}

export function onCloseChat(cb) {
  if (typeof window === "undefined") return () => {}
  window.addEventListener(CLOSE_EVENT, cb)
  return () => window.removeEventListener(CLOSE_EVENT, cb)
}

export function requestFocusComposer(detail) {
  if (typeof window === "undefined") return
  window.dispatchEvent(new CustomEvent(FOCUS_COMPOSER_EVENT, { detail }))
}

export function onFocusComposer(cb) {
  if (typeof window === "undefined") return () => {}
  window.addEventListener(FOCUS_COMPOSER_EVENT, cb)
  return () => window.removeEventListener(FOCUS_COMPOSER_EVENT, cb)
}

const TEMPLATE_EVENT = "tyro:chat:composer-template"

export function requestComposerTemplate(detail) {
  if (typeof window === "undefined") return
  window.dispatchEvent(new CustomEvent(TEMPLATE_EVENT, { detail: detail ?? null }))
}

export function onComposerTemplate(cb) {
  if (typeof window === "undefined") return () => {}
  const listener = (e) => cb(e.detail ?? null)
  window.addEventListener(TEMPLATE_EVENT, listener)
  return () => window.removeEventListener(TEMPLATE_EVENT, listener)
}


let pendingFiles = []

export function setPendingFiles(files) {
  pendingFiles = Array.from(files ?? []).filter(
    (f) => typeof Blob !== "undefined" && f instanceof Blob,
  )
}

export function takePendingFiles() {
  const out = pendingFiles
  pendingFiles = []
  return out
}


const PENDING_KEY = PERSONAL_STORAGE.pendingAsk.key

export function setPendingAsk({ question, context, agent, kind, windowId, template, card } = {}) {
  if (typeof window === "undefined" || (!question?.trim() && !template)) return
  try {
    window.sessionStorage.setItem(
      PENDING_KEY,
      JSON.stringify({ question, context, agent, kind, windowId, template, card }),
    )
  } catch {
  }
}

export function clearPendingAsk() {
  pendingFiles = []
  if (typeof window === "undefined") return
  try {
    window.sessionStorage.removeItem(PENDING_KEY)
  } catch {
  }
}
onSessionClear(clearPendingAsk)

export function hasPendingAsk() {
  if (typeof window === "undefined") return false
  try {
    return Boolean(window.sessionStorage.getItem(PENDING_KEY))
  } catch {
    return false
  }
}

export function takePendingAsk() {
  if (typeof window === "undefined") return null
  try {
    const raw = window.sessionStorage.getItem(PENDING_KEY)
    if (!raw) return null
    window.sessionStorage.removeItem(PENDING_KEY)
    const parsed = JSON.parse(raw)
    return parsed?.question || parsed?.template ? parsed : null
  } catch {
    return null
  }
}


let unread = 0
const listeners = new Set()

function emit() {
  for (const l of listeners) l()
}

export function getUnreadCount() {
  return unread
}

export function subscribeUnread(cb) {
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
  }
}

export function bumpUnread() {
  unread += 1
  emit()
}

export function clearUnread() {
  if (unread === 0) return
  unread = 0
  emit()
}
