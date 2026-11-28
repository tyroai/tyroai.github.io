// Small window-event + subscribable-store bus for chat-wide signals.
//
// Two things travel here:
//
//   1. requestOpenChat() — "take me back to the conversation". Fired by a
//      browser-notification click or its in-app toast action. App.jsx listens
//      and navigates to /chat; ChatScreen listens and jumps to the latest
//      message.
//
//   2. Unread count — answers that landed while the user was elsewhere. A
//      module store rather than an event so the sidebar badge can read it
//      with useSyncExternalStore, without threading props through
//      DashboardLayout → Sidebar → NavMain.

const OPEN_EVENT = "tyrotrade:chat:open"
const FOCUS_COMPOSER_EVENT = "tyrotrade:chat:focus-composer"

/**
 * @param {{focusComposer?: boolean}} [detail] focusComposer is set by the
 *   notification's "Yanıtla" button — the user's intent is to type, not just
 *   to read, so the caret should already be waiting for them.
 */
export function requestOpenChat(detail = {}) {
  if (typeof window === "undefined") return
  window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail }))
}

/** Subscribe to open-chat requests. Returns an unsubscribe function. */
export function onOpenChat(cb) {
  if (typeof window === "undefined") return () => {}
  const listener = (e) => cb(e.detail ?? {})
  window.addEventListener(OPEN_EVENT, listener)
  return () => window.removeEventListener(OPEN_EVENT, listener)
}

/** Ask the composer to take the caret (ChatComposer owns its own textarea ref). */
/**
 * @param {{selectPlaceholder?: boolean}} [detail] `selectPlaceholder`, hazır
 *   bir istem yazıldığında verilir: composer imleci sona koymak yerine ilk
 *   `[köşeli parantez]`i SEÇER, böylece kullanıcı yazmaya başlayınca üzerine
 *   yazar. Bildirimden gelen "Yanıtla" bunu vermez — orada yazılacak metin
 *   kullanıcınındır, seçilecek bir şey yok.
 */
export function requestFocusComposer(detail) {
  if (typeof window === "undefined") return
  window.dispatchEvent(new CustomEvent(FOCUS_COMPOSER_EVENT, { detail }))
}

export function onFocusComposer(cb) {
  if (typeof window === "undefined") return () => {}
  window.addEventListener(FOCUS_COMPOSER_EVENT, cb)
  return () => window.removeEventListener(FOCUS_COMPOSER_EVENT, cb)
}

/* ── Pending ask ──────────────────────────────────────────────────────── */

// A question typed somewhere OTHER than the composer — today the quick-ask on
// a voyage card. It can't be delivered as an event: the chat may not be
// mounted yet when the user hits send (the dock mounts it on open), and an
// event fired into an empty room is lost. So it is parked here and claimed by
// the chat as soon as it is on screen.
//
// sessionStorage rather than a module variable so it also survives the full
// page load that the /chat route still does.
const PENDING_KEY = "tyrotrade:chat:pendingAsk"

/**
 * Park a question for the chat to claim.
 *
 * `agent` names the assistant the ask belongs to — mail and calendar say
 * "tyro office", a voyage card says "tyro trader" — and ChatScreen switches to
 * it before sending. It is a NAME, not an id: the catalog row's GUID differs
 * between the dev and prod Dataverse environments — the same reason
 * `surfaceAgent.js` and the visibility seed match on name.
 *
 * That field used to be dropped right here: the destructure and the stored
 * payload both listed only question/context, so every caller's routing was
 * discarded on the wire while both ends looked correct. It survived review
 * because the receiver's fallback ("no agent named — keep the current one") is
 * also the legitimate path for asks that don't name one, so a silently empty
 * field is indistinguishable from a deliberate omission. Anything added to the
 * ask has to be added in three places: the destructure, the payload, and
 * takePendingAsk's guard.
 */
export function setPendingAsk({ question, context, agent } = {}) {
  if (typeof window === "undefined" || !question?.trim()) return
  try {
    window.sessionStorage.setItem(PENDING_KEY, JSON.stringify({ question, context, agent }))
  } catch {
    // Storage unavailable — the question is lost, but the chat still opens
    // and the user can retype. Failing loudly here would be worse.
  }
}

/**
 * Park edilmiş bir soru VAR MI — okumadan, silmeden.
 *
 * ⚠️ `takePendingAsk` okur VE SİLER; "yenilikler penceresi açılsın mı"
 * kararı için onu çağırmak, sohbetin göndereceği soruyu çalmak olurdu.
 * Bu fonksiyon yalnız varlığa bakar ve hiçbir şeye dokunmaz.
 */
export function hasPendingAsk() {
  if (typeof window === "undefined") return false
  try {
    return Boolean(window.sessionStorage.getItem(PENDING_KEY))
  } catch {
    return false
  }
}

/** Reads AND clears — a pending ask must be sent exactly once. */
/** Sign-out hook (msal.js): a parked question can carry meeting details —
 *  another user signing into the same tab must not inherit and auto-send it. */
export function clearPendingAsk() {
  if (typeof window === "undefined") return
  try {
    window.sessionStorage.removeItem(PENDING_KEY)
  } catch {
    // storage blocked — nothing was persisted to leak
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

/* ── Unread store ─────────────────────────────────────────────────────── */

let unread = 0
const listeners = new Set()

function emit() {
  for (const l of listeners) l()
}

/** useSyncExternalStore getSnapshot */
export function getUnreadCount() {
  return unread
}

/** useSyncExternalStore subscribe */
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
