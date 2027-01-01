import { STATUS, graphGet } from "@/lib/graph"
import { teamsLinkIn } from "@/lib/teamsJoin"
import { onSessionClear } from "@/lib/sessionCache"

const OTHER_LINKS = [
  /https:\/\/[\w.-]*zoom\.us\/(?:j|my|w)\/[^\s<>"')\]]+/i,
  /https:\/\/meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}/i,
  /https:\/\/[\w.-]+\.webex\.com\/[^\s<>"')\]]*(?:j\.php|\/meet\/|\/join\/)[^\s<>"')\]]*/i,
]
const SAFE_LINK = /https:\/\/[\w.-]*safelinks\.protection\.outlook\.com\/\?[^\s<>"']+/gi

function unwrapSafeLinks(text) {
  return text.replace(SAFE_LINK, (wrapped) => {
    try {
      return new URL(wrapped.replace(/&amp;/g, "&")).searchParams.get("url") ?? wrapped
    } catch {
      return wrapped
    }
  })
}

export function joinUrlIn(content) {
  if (!content) return null
  const text = unwrapSafeLinks(String(content))
  const hit = teamsLinkIn(text) ?? OTHER_LINKS.map((re) => text.match(re)?.[0]).find(Boolean)
  return hit ? hit.replace(/&amp;/g, "&") : null
}

const cache = new Map()
const inflight = new Map()

export function cachedJoinUrl(id) {
  return cache.get(id)
}

export function resolveJoinUrl(instance, account, id) {
  if (cache.has(id)) return Promise.resolve(cache.get(id))
  if (inflight.has(id)) return inflight.get(id)
  const job = graphGet(instance, account, {
    path: `/me/events/${encodeURIComponent(id)}?$select=body,onlineMeeting,onlineMeetingUrl,location`,
    scopes: ["Calendars.Read"],
    retry: 1,
  }).then((res) => {
    inflight.delete(id)
    if (res.status !== STATUS.ready) return null
    const e = res.data ?? {}
    const url =
      e.onlineMeeting?.joinUrl ||
      e.onlineMeetingUrl ||
      joinUrlIn(e.body?.content) ||
      joinUrlIn(e.location?.displayName) ||
      null
    cache.set(id, url)
    return url
  })
  inflight.set(id, job)
  return job
}

export function clearJoinUrlCache() {
  cache.clear()
  inflight.clear()
}
onSessionClear(clearJoinUrlCache)
