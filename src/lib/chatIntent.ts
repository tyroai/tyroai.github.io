export const CHAT_INTENT_ATTR = "data-chat-intent"

export const CHAT_INTENT = Object.freeze({ [CHAT_INTENT_ATTR]: "" })

let intent = false
const subscribers = new Set<() => void>()

export function markChatIntent(): void {
  if (intent) return
  intent = true
  for (const fn of subscribers) fn()
}

export function hasChatIntent(): boolean {
  return intent
}

export function subscribeChatIntent(fn: () => void): () => void {
  subscribers.add(fn)
  return () => {
    subscribers.delete(fn)
  }
}

const EVENTS = ["pointerover", "focusin", "pointerdown"] as const

export function watchChatIntent(root: Document = document): () => void {
  const onEvent = (e: Event) => {
    const target = e.target
    if (target instanceof Element && target.closest(`[${CHAT_INTENT_ATTR}]`)) markChatIntent()
  }
  for (const type of EVENTS) root.addEventListener(type, onEvent, { capture: true, passive: true })
  return () => {
    for (const type of EVENTS) root.removeEventListener(type, onEvent, { capture: true })
  }
}

export function resetChatIntent(): void {
  intent = false
}
