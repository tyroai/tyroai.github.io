/**
 * Kişi sohbete yöneldi mi: sohbet düğmesine uzandı (üstüne geldi, odakladı, bastı) ya da soru
 * kutusuna yazmaya başladı. Copilot'un düz ısıtma turu faturalı bir mesaj; açılışta değil bu işaretle
 * başlar (`features/chat/WarmStart.jsx`, `docs/tazelik.md` › Copilot ısıtması).
 *
 * İşaret tıklamadan ÖNCE gelmeli: ısıtma konuşmayı sohbet ekranı açılmadan kurarsa ekran onu
 * devralır; ekran kendi konuşmasını kurduktan sonra gelen ısıtma hiçbir şey yapmaz
 * (`markConversationLive`). Kişisel veri değil, yalnız bu sayfa yüklemesinin bir biti.
 */
export const CHAT_INTENT_ATTR = "data-chat-intent"

/** Sohbete açılan öğeye yayılır: `<button {...CHAT_INTENT}>`. */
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

/** İşaretli öğeye uzanmayı belgenin tamamında tek dinleyiciyle yakalar; bırakma fonksiyonu döner. */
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

/** Yalnız testler için. */
export function resetChatIntent(): void {
  intent = false
}
