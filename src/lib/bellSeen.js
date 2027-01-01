const KEY = "tyro-bell-seen-v1"
const EVENT = "tyro:bell-seen"

export function hashKey(s) {
  let h = 0x811c9dc5
  for (const ch of String(s ?? "")) {
    h ^= ch.codePointAt(0)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h.toString(36)
}

export function specialKeysOf(soon, people) {
  return [
    ...soon.map((s) => `h:${hashKey(`${s.id}|${s.from}`)}`),
    ...people
      .filter((p) => p.inDays === 0 && !p.self)
      .map((p) => `p:${hashKey(`${p.kind}|${p.mail || p.name || ""}`)}`),
  ]
}

export function readBellSeenRaw() {
  if (typeof window === "undefined") return null
  try {
    return window.localStorage.getItem(KEY)
  } catch {
    return null
  }
}

export function parseBellSeen(raw) {
  try {
    const v = raw ? JSON.parse(raw) : null
    if (!v || typeof v !== "object") return null
    return {
      day: typeof v.day === "string" ? v.day : null,
      keys: Array.isArray(v.keys) ? v.keys.filter((k) => typeof k === "string") : [],
      feedAt: Number.isFinite(Date.parse(v.feedAt ?? "")) ? v.feedAt : null,
    }
  } catch {
    return null
  }
}

const ms = (d) => (d ? new Date(d).getTime() : Number.NaN)

const NOTICE = "tyro-oof-notice-v1"

export function readBellNotice() {
  try {
    return window.localStorage.getItem(NOTICE)
  } catch {
    return null
  }
}

export function writeBellNotice(value) {
  if ((value || null) === readBellNotice()) return
  try {
    if (value) window.localStorage.setItem(NOTICE, value)
    else window.localStorage.removeItem(NOTICE)
  } catch {
    return
  }
  window.dispatchEvent(new Event(EVENT))
}

export function bellCounts({ day, specialKeys, notice, feed }, seen) {
  const seenKeys = new Set(seen?.day === day ? seen.keys : [])
  const special = specialKeys.filter((k) => !seenKeys.has(k)).length
  const ask = [notice ?? []].flat().filter((k) => k && !seenKeys.has(k)).length
  const items = feed?.items ?? []
  const count = feed?.count ?? 0
  const at = ms(seen?.feedAt)
  let fresh = count
  if (Number.isFinite(at)) {
    const newer = items.filter((i) => ms(i.received) > at).length
    fresh = newer < items.length ? newer : Math.max(newer, count)
  }
  const feedNew = Math.min(fresh, count)
  return { special, feed: feedNew, total: special + ask + feedNew }
}

export function markBellSeen({ day, specialKeys, notice, feedItems }) {
  if (typeof window === "undefined") return
  const prev = parseBellSeen(readBellSeenRaw())
  const newest = Math.max(
    Number.NEGATIVE_INFINITY,
    ...(feedItems ?? []).map((i) => ms(i.received)).filter(Number.isFinite),
  )
  const prevAt = ms(prev?.feedAt)
  const feedAt =
    Number.isFinite(newest) && !(prevAt >= newest)
      ? new Date(newest).toISOString()
      : (prev?.feedAt ?? null)
  const now = [...specialKeys, ...[notice ?? []].flat().filter(Boolean)]
  const keys = [...new Set([...(prev?.day === day ? prev.keys : []), ...now])]
  const next = JSON.stringify({ day, keys, feedAt })
  if (next === readBellSeenRaw()) return
  try {
    window.localStorage.setItem(KEY, next)
  } catch {
  }
  window.dispatchEvent(new Event(EVENT))
}

export function subscribeBellSeen(callback) {
  window.addEventListener(EVENT, callback)
  window.addEventListener("storage", callback)
  return () => {
    window.removeEventListener(EVENT, callback)
    window.removeEventListener("storage", callback)
  }
}
