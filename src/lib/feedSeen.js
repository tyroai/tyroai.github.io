import { FEED } from "@/lib/feedPolicy"

const KEY = FEED.seenKey
const EVENT = "tyro:feed-seen"

export function readFeedSeen() {
  if (typeof window === "undefined") return null
  try {
    const raw = window.localStorage.getItem(KEY)
    if (!raw) return null
    const t = Date.parse(raw)
    return Number.isFinite(t) ? raw : null
  } catch {
    return null
  }
}

export function writeFeedSeen(iso) {
  if (typeof window === "undefined" || !iso) return
  const next = Date.parse(iso)
  if (!Number.isFinite(next)) return
  const current = readFeedSeen()
  if (current && Date.parse(current) >= next) return
  try {
    window.localStorage.setItem(KEY, new Date(next).toISOString())
  } catch {
  }
  window.dispatchEvent(new Event(EVENT))
}

export function feedSeenThreshold(seen) {
  const t = Date.parse(seen ?? "")
  if (!Number.isFinite(t)) return null
  return new Date(Math.floor(t / 1000) * 1000 + 1000).toISOString()
}

export function seenDividerIndex(posts, seen) {
  const t = Date.parse(seen ?? "")
  if (!Number.isFinite(t)) return -1
  const i = posts.findIndex((p) => p.received && p.received.getTime() <= t)
  return i > 0 ? i : -1
}

export function subscribeFeedSeen(callback) {
  window.addEventListener(EVENT, callback)
  window.addEventListener("storage", callback)
  return () => {
    window.removeEventListener(EVENT, callback)
    window.removeEventListener("storage", callback)
  }
}
