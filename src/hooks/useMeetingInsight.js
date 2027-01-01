import { useCallback, useEffect, useState } from "react"
import { useMsal } from "@azure/msal-react"
import {
  fetchMeetingInsight,
  forgetMeetingIdentity,
  grantMeetingScopes,
  INSIGHT,
} from "@/lib/meetingInsights"
import { onSessionClear } from "@/lib/sessionCache"

const cache = new Map()
const MIN = 60_000
const RECENT_MS = 6 * 60 * MIN
const RECHECK_MS = 30 * MIN

const failures = new Map()

export function clearMeetingInsightCache() {
  cache.clear()
  failures.clear()
  forgetMeetingIdentity()
}
onSessionClear(clearMeetingInsightCache)

function cached(key, event) {
  const v = cache.get(key)
  if (!v) return null
  const now = Date.now()
  const recent = event?.end && now - event.end.getTime() < RECENT_MS
  if (v.status === INSIGHT.none && recent && now - v.at > RECHECK_MS) {
    cache.delete(key)
    return null
  }
  return v
}

const keyOf = (event) =>
  event?.joinUrl ? `${event.joinUrl}|${event.start?.getTime?.() ?? ""}` : null

export async function loadMeetingInsight(instance, account, event) {
  const key = keyOf(event)
  if (!key) return { status: INSIGHT.none }
  const hit = cached(key, event)
  if (hit) return hit
  const failed = failures.get(key)
  if (failed && Date.now() < failed.until) return failed.value
  const value = await fetchMeetingInsight(instance, account, event)
  if (value.status === INSIGHT.ready || value.status === INSIGHT.none)
    cache.set(key, { ...value, at: Date.now() })
  else
    failures.set(key, {
      value,
      until: value.status === INSIGHT.denied ? Infinity : Date.now() + RECHECK_MS,
    })
  return value
}

export function useMeetingInsight(event) {
  const { instance, accounts } = useMsal()
  const account = accounts[0] ?? null
  const key = keyOf(event)
  const [loaded, setLoaded] = useState(null)
  const [nonce, setNonce] = useState(0)

  useEffect(() => {
    if (!key || cached(key, event)) return undefined
    let live = true
    fetchMeetingInsight(instance, account, event).then((value) => {
      if (value.status === INSIGHT.ready || value.status === INSIGHT.none)
        cache.set(key, { ...value, at: Date.now() })
      if (live) setLoaded({ key, value })
    })
    return () => {
      live = false
    }
  }, [key, nonce, instance, account])

  const retry = useCallback(() => {
    if (key) cache.delete(key)
    failures.clear()
    setLoaded(null)
    setNonce((n) => n + 1)
  }, [key])

  const grant = useCallback(async () => {
    if (await grantMeetingScopes(instance, account)) retry()
  }, [instance, account, retry])

  if (!key) return { status: INSIGHT.none, retry, grant }
  const value = cache.get(key) ?? (loaded?.key === key ? loaded.value : { status: INSIGHT.loading })
  return { ...value, retry, grant }
}
