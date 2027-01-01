import { currentUserKey } from "@/lib/chatSession"
import { onSessionClear } from "@/lib/sessionCache"

const VERSION = 1

export function reactionKeys(post) {
  return [post?.messageId, post?.id].filter(Boolean)
}

export function recordOf(items, post) {
  for (const key of reactionKeys(post)) if (items.has(key)) return items.get(key)
  return undefined
}

export function savedRecordOf(items, post, handoff) {
  return recordOf(items, post) ?? (handoff?.state === "done" && handoff.taskId ? handoff : null)
}

export function createUserStore(prefix, max) {
  let snap = { user: null, items: new Map() }
  const listeners = new Set()
  const storageKey = (user) => `${prefix}${user}`

  function read(user) {
    try {
      const parsed = JSON.parse(window.localStorage.getItem(storageKey(user)) ?? "null")
      if (parsed?.v === VERSION && Array.isArray(parsed.items)) return new Map(parsed.items)
    } catch {
    }
    return new Map()
  }

  function commit(items) {
    snap = { user: snap.user, items }
    try {
      window.localStorage.setItem(
        storageKey(snap.user),
        JSON.stringify({ v: VERSION, items: [...items] }),
      )
    } catch {
    }
    for (const fn of listeners) fn()
  }

  function current() {
    if (snap.user && snap.user !== "anon") return snap
    const user = currentUserKey()
    if (user !== snap.user)
      snap = { user, items: typeof window === "undefined" ? new Map() : read(user) }
    return snap
  }

  function onStorage(e) {
    if (!snap.user || e.key !== storageKey(snap.user)) return
    snap = { user: snap.user, items: read(snap.user) }
    for (const fn of listeners) fn()
  }

  return {
    subscribe(fn) {
      if (!listeners.size && typeof window !== "undefined")
        window.addEventListener("storage", onStorage)
      listeners.add(fn)
      return () => {
        listeners.delete(fn)
        if (!listeners.size && typeof window !== "undefined")
          window.removeEventListener("storage", onStorage)
      }
    },
    getSnapshot: current,
    get: (post) => recordOf(current().items, post),
    set(post, value) {
      const [primary, ...rest] = reactionKeys(post)
      if (!primary) return
      const items = new Map(current().items)
      for (const key of [primary, ...rest]) items.delete(key)
      items.set(primary, value)
      while (items.size > max) items.delete(items.keys().next().value)
      commit(items)
    },
    remove(post) {
      const keys = reactionKeys(post)
      const { items: now } = current()
      if (!keys.some((k) => now.has(k))) return
      const items = new Map(now)
      for (const key of keys) items.delete(key)
      commit(items)
    },
    reset() {
      snap = { user: null, items: new Map() }
      for (const fn of listeners) fn()
    },
  }
}

const likes = createUserStore("tyro-feed-likes-v1:", 500)

export const likeStore = {
  ...likes,
  toggle(post) {
    if (likes.get(post)) {
      likes.remove(post)
      return false
    }
    likes.set(post, 1)
    return true
  },
  countOf: () => null,
}

export const savedStore = createUserStore("tyro-feed-saved-v1:", 300)

export function resetFeedReactions() {
  likeStore.reset()
  savedStore.reset()
}
onSessionClear(resetFeedReactions)
