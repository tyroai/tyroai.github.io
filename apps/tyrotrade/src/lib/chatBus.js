
const OPEN_EVENT = "tyrotrade:chat:open"
const FOCUS_COMPOSER_EVENT = "tyrotrade:chat:focus-composer"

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

export function requestFocusComposer(detail) {
  if (typeof window === "undefined") return
  window.dispatchEvent(new CustomEvent(FOCUS_COMPOSER_EVENT, { detail }))
}

export function onFocusComposer(cb) {
  if (typeof window === "undefined") return () => {}
  window.addEventListener(FOCUS_COMPOSER_EVENT, cb)
  return () => window.removeEventListener(FOCUS_COMPOSER_EVENT, cb)
}


const PENDING_KEY = "tyrotrade:chat:pendingAsk"

export function setPendingAsk({ question, context, agent } = {}) {
  if (typeof window === "undefined" || !question?.trim()) return
  try {
    window.sessionStorage.setItem(PENDING_KEY, JSON.stringify({ question, context, agent }))
  } catch {
  }
}

export function hasPendingAsk() {
  if (typeof window === "undefined") return false
  try {
    return Boolean(window.sessionStorage.getItem(PENDING_KEY))
  } catch {
    return false
  }
}

export function clearPendingAsk() {
  if (typeof window === "undefined") return
  try {
    window.sessionStorage.removeItem(PENDING_KEY)
  } catch {
  }
}

export function takePendingAsk() {
  if (typeof window === "undefined") return null
  try {
    const raw = window.sessionStorage.getItem(PENDING_KEY)
    if (!raw) return null
    window.sessionStorage.removeItem(PENDING_KEY)
    const parsed = JSON.parse(raw)
    return parsed?.question ? parsed : null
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
