import { useEffect, useState, useSyncExternalStore } from "react"
import { useMsal } from "@azure/msal-react"
import { isMsalConfigured } from "@/lib/msal"
import { graphGet, STATUS } from "@/lib/graph"
import { feedFilter, toPost } from "@/lib/feed"
import { FEED_SOURCES } from "@/lib/feedPolicy"
import { feedSeenThreshold, readFeedSeen, subscribeFeedSeen } from "@/lib/feedSeen"
import { usePageAccess } from "@/hooks/usePageAccess"
import { worstFeedFresh } from "@/dev/worstCase/home"
import { onSessionClear } from "@/lib/sessionCache"

const cache = new Map()
const inflight = new Map()
const TTL_MS = 15 * 60_000
const SHOW = 3
let orderedOk = true

const EMPTY = { count: 0, items: [] }

export function clearFeedUnreadCache() {
  cache.clear()
  inflight.clear()
  orderedOk = true
}
onSessionClear(clearFeedUnreadCache)

async function ask(instance, account, seen) {
  const senders = feedFilter(FEED_SOURCES.map((s) => s.address))
  const after = feedSeenThreshold(seen)
  if (!after) return EMPTY
  const call = (ordered) => {
    const params = new URLSearchParams({
      $filter: ordered
        ? `receivedDateTime ge ${after} and (${senders})`
        : `(${senders}) and receivedDateTime ge ${after}`,
      $count: "true",
      $top: String(ordered ? SHOW : 25),
      $select: "id,internetMessageId,subject,from,receivedDateTime,bodyPreview,webLink",
    })
    if (ordered) params.set("$orderby", "receivedDateTime desc")
    return graphGet(instance, account, {
      path: `/me/messages?${params.toString()}`,
      scopes: ["Mail.Read"],
    })
  }

  let res = await call(orderedOk)
  if (orderedOk && res.status === STATUS.error && res.httpStatus === 400) {
    orderedOk = false
    console.info(
      "[feed] yeni duyuru sorgusu sıralı biçimde reddedildi; sırasız biçime dönülüyor:",
      res.code ?? "",
      res.error ?? "",
    )
    res = await call(false)
  }
  if (res.status !== STATUS.ready || typeof res.data["@odata.count"] !== "number") return EMPTY
  const items = (res.data.value ?? [])
    .map(toPost)
    .filter(Boolean)
    .sort((a, b) => (b.received?.getTime() ?? 0) - (a.received?.getTime() ?? 0))
    .slice(0, SHOW)
    .map(({ id, messageId, tag, accent, subject, author, received, preview, webLink }) => ({
      id,
      messageId,
      tag,
      accent,
      subject,
      author,
      received,
      preview,
      webLink,
    }))
  return { count: res.data["@odata.count"], items }
}

export function useFeedFresh() {
  const { instance, accounts } = useMsal()
  const account = accounts[0]
  const seen = useSyncExternalStore(subscribeFeedSeen, readFeedSeen, () => null)
  const [state, setState] = useState({ key: null, value: EMPTY })
  const open = usePageAccess().feed

  const signedIn = isMsalConfigured && Boolean(account)
  const key = open && signedIn && seen ? `${account.homeAccountId}::${seen}` : null

  useEffect(() => {
    if (!key) return
    const hit = cache.get(key)
    if (hit && Date.now() - hit.at < TTL_MS) {
      setState({ key, value: hit.value })
      return
    }
    let cancelled = false
    let job = inflight.get(key)
    if (!job) {
      job = ask(instance, account, seen)
        .then((value) => {
          cache.set(key, { at: Date.now(), value })
          return value
        })
        .finally(() => inflight.delete(key))
      inflight.set(key, job)
    }
    job.then((value) => {
      if (!cancelled) setState({ key, value })
    })
    return () => {
      cancelled = true
    }
  }, [instance, account, key, seen])

  const worst = import.meta.env.DEV ? worstFeedFresh() : null
  if (worst) return worst
  return key && state.key === key ? state.value : EMPTY
}

export function useFeedUnread() {
  return useFeedFresh().count
}
