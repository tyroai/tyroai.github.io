import { useCallback, useEffect, useRef, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { isMsalConfigured } from "@/lib/msal"
import { graphGet, graphGetBlob, STATUS } from "@/lib/graph"
import {
  fetchFeedPage,
  fetchImportantMail,
  fetchMailById,
  fetchPostById,
  resetFeedQuery,
} from "@/lib/feed"
import { FEED, FEED_SOURCES, sourceForTag } from "@/lib/feedPolicy"
import { clearForYouSession } from "@/features/feed/lib/forYouSession"
import { worstFeedPosts } from "@/dev/worstCase/feedMessages"
import { onSessionClear } from "@/lib/sessionCache"
import { useRefreshEdge } from "@/hooks/useRefreshEdge"


const cache = new Map()
const TTL_MS = 15 * 60_000

const fileCache = new Map()

export function clearFeedCache() {
  cache.clear()
  fileCache.clear()
  importantCache = null
  resetFeedQuery()
  clearForYouSession()
}
onSessionClear(clearFeedCache)

function addressesFor(tag) {
  const source = sourceForTag(tag)
  return source ? [source.address] : FEED_SOURCES.map((s) => s.address)
}

export function useFeedPosts(tag = null) {
  const { instance, accounts } = useMsal()
  const account = accounts[0]
  const [state, setState] = useState({ status: "loading", posts: [], nextLink: null, pages: 0 })
  const [nonce, setNonce] = useState(0)
  const refreshed = useRefreshEdge(nonce)
  const [loadingMore, setLoadingMore] = useState(false)
  const [loadError, setLoadError] = useState(null)
  const [refreshing, setRefreshing] = useState(false)
  const seq = useRef(0)
  const postsRef = useRef(state.posts)
  useEffect(() => {
    postsRef.current = state.posts
  }, [state.posts])
  const pendingRefresh = useRef(null)

  const signedIn = isMsalConfigured && Boolean(account)
  const key = signedIn ? `${account.homeAccountId}::${tag ?? "all"}` : null

  useEffect(() => {
    if (!signedIn || !FEED.enabled) return
    if (refreshed()) cache.delete(key)
    const hit = cache.get(key)
    if (hit && Date.now() - hit.at < TTL_MS) {
      setState(hit.value)
      return
    }

    let cancelled = false
    const mySeq = ++seq.current
    setState((prev) =>
      prev.posts.length ? prev : { status: "loading", posts: [], nextLink: null, pages: 0 },
    )
    ;(async () => {
      const res = await fetchFeedPage(instance, account, { addresses: addressesFor(tag) })
      if (cancelled || mySeq !== seq.current) return

      const pending = pendingRefresh.current
      pendingRefresh.current = null
      const settle = (value) => {
        if (!pending) return
        setRefreshing(false)
        pending.resolve(pending.key === key ? value : null)
      }

      if (res.status !== STATUS.ready) {
        if (pending && postsRef.current.length) {
          settle({ status: res.status, added: 0, kept: true, detail: res.detail })
          return
        }
        setState({ ...res, pages: 0 })
        settle({ status: res.status, added: 0 })
        return
      }
      const value = { status: STATUS.ready, posts: res.posts, nextLink: res.nextLink, pages: 1 }
      cache.set(key, { at: Date.now(), value, nonce })
      setState(value)
      settle({
        status: STATUS.ready,
        added: pending ? res.posts.filter((p) => !pending.prevIds.has(p.id)).length : 0,
      })
    })()

    return () => {
      cancelled = true
    }
  }, [instance, account, signedIn, key, tag, nonce, refreshed])

  const loadMore = useCallback(async () => {
    const current = cache.get(key)?.value ?? state
    if (!current.nextLink || current.pages >= FEED.maxPages || loadingMore) return
    const mySeq = seq.current
    const myKey = key
    setLoadingMore(true)
    setLoadError(null)
    const res = await fetchFeedPage(instance, account, { nextLink: current.nextLink })
    if (mySeq !== seq.current || myKey !== key) return
    setLoadingMore(false)
    if (res.status !== STATUS.ready) {
      setLoadError({ status: res.status, detail: res.detail })
      return
    }
    const seen = new Set(current.posts.map((p) => p.id))
    const merged = [...current.posts, ...res.posts.filter((p) => !seen.has(p.id))]
    const value = {
      status: STATUS.ready,
      posts: merged,
      nextLink: res.nextLink,
      pages: current.pages + 1,
    }
    cache.set(key, { at: Date.now(), value, nonce })
    setState(value)
  }, [instance, account, key, state, loadingMore, nonce])

  const refresh = useCallback(() => {
    cache.delete(key)
    setLoadError(null)
    setRefreshing(true)
    pendingRefresh.current?.resolve(null)
    return new Promise((resolve) => {
      pendingRefresh.current = { key, prevIds: new Set(postsRef.current.map((p) => p.id)), resolve }
      setNonce((n) => n + 1)
    })
  }, [key])

  const idle = {
    posts: [],
    hasMore: false,
    loadMore,
    refresh,
    loadingMore: false,
    loadError: null,
    refreshing: false,
  }
  if (!FEED.enabled) return { status: STATUS.ready, ...idle }
  const worst = import.meta.env.DEV ? worstFeedPosts(tag) : null
  if (worst) return { ...idle, ...worst }
  if (!signedIn) return { status: STATUS.unauthenticated, ...idle }
  return {
    ...state,
    hasMore: Boolean(state.nextLink) && state.pages < FEED.maxPages,
    loadingMore,
    loadError,
    loadMore,
    refresh,
    refreshing,
  }
}

export function useFeedPostById(id, enabled) {
  const { instance, accounts } = useMsal()
  const account = accounts[0]
  const [post, setPost] = useState(null)

  useEffect(() => {
    if (!enabled || !isMsalConfigured || !account || !id) return
    let cancelled = false
    ;(async () => {
      const p = await fetchPostById(instance, account, id)
      if (!cancelled) setPost(p)
    })()
    return () => {
      cancelled = true
    }
  }, [id, enabled, account, instance])

  return post && post.id === id ? post : null
}

let importantCache = null
const IMPORTANT_TTL_MS = 15 * 60_000

export function useImportantMail(enabled) {
  const { instance, accounts } = useMsal()
  const account = accounts[0]
  const signedIn = isMsalConfigured && Boolean(account)
  const key = signedIn ? account.homeAccountId : null
  const [state, setState] = useState(() =>
    importantCache && importantCache.key === key
      ? importantCache.value
      : { status: "loading", items: [], missing: [], capped: {} },
  )
  const [nonce, setNonce] = useState(0)
  const [refreshing, setRefreshing] = useState(false)
  const pending = useRef(null)
  const itemsRef = useRef(state.items)
  useEffect(() => {
    itemsRef.current = state.items
  }, [state.items])

  useEffect(() => {
    if (!enabled || !signedIn) return undefined
    const hit =
      importantCache &&
      importantCache.key === key &&
      Date.now() - importantCache.at < IMPORTANT_TTL_MS
    if (hit && !pending.current) {
      setState(importantCache.value)
      return undefined
    }
    let cancelled = false
    fetchImportantMail(instance, account).then((res) => {
      if (cancelled) return
      const waiting = pending.current
      pending.current = null
      if (res.status !== STATUS.ready && waiting && itemsRef.current.length) {
        setRefreshing(false)
        waiting.resolve({ status: res.status, kept: true, detail: res.detail })
        return
      }
      const value = {
        status: res.status,
        items: res.items,
        missing: res.missing ?? [],
        pinnedPartial: Boolean(res.pinnedPartial),
        capped: res.capped ?? {},
        detail: res.detail,
      }
      if (res.status === STATUS.ready) importantCache = { key, at: Date.now(), value }
      setState(value)
      if (waiting) {
        setRefreshing(false)
        waiting.resolve({
          status: res.status,
          added: res.items.filter((x) => !waiting.ids.has(x.id)).length,
        })
      }
    })
    return () => {
      cancelled = true
    }
  }, [enabled, signedIn, key, nonce, instance, account])

  const refresh = useCallback(() => {
    importantCache = null
    setRefreshing(true)
    pending.current?.resolve(null)
    return new Promise((resolve) => {
      pending.current = { ids: new Set(itemsRef.current.map((x) => x.id)), resolve }
      setNonce((n) => n + 1)
    })
  }, [])

  if (!signedIn)
    return {
      status: STATUS.unauthenticated,
      items: [],
      missing: [],
      capped: {},
      refresh,
      refreshing: false,
    }
  return { ...state, refresh, refreshing }
}

export function useMailById(id, enabled) {
  const { instance, accounts } = useMsal()
  const account = accounts[0]
  const [item, setItem] = useState(null)
  useEffect(() => {
    if (!enabled || !isMsalConfigured || !account || !id) return
    let cancelled = false
    fetchMailById(instance, account, id).then((x) => {
      if (!cancelled) setItem(x)
    })
    return () => {
      cancelled = true
    }
  }, [id, enabled, account, instance])
  return item && item.id === id ? item : null
}

export function useMailAttachments(id, enabled) {
  const { instance, accounts } = useMsal()
  const account = accounts[0]
  const [state, setState] = useState(() =>
    fileCache.has(id) ? { key: id, value: fileCache.get(id) } : null,
  )

  useEffect(() => {
    if (!enabled || !isMsalConfigured || !account || !id) return
    if (fileCache.has(id)) {
      setState({ key: id, value: fileCache.get(id) })
      return
    }
    let cancelled = false
    ;(async () => {
      const res = await graphGet(instance, account, {
        path: `/me/messages/${encodeURIComponent(id)}/attachments?$select=id,name,contentType,size,isInline`,
        scopes: ["Mail.Read"],
      })
      if (cancelled) return
      if (res.status !== STATUS.ready) {
        setState({ key: id, value: [] })
        return
      }
      const value = (res.data.value ?? [])
        .filter((a) => !a.isInline)
        .map((a) => ({
          id: a.id,
          name: a.name || "",
          size: typeof a.size === "number" ? a.size : null,
          contentType: String(a.contentType ?? "")
            .split(";")[0]
            .trim()
            .toLowerCase(),
          kind:
            a["@odata.type"] === "#microsoft.graph.referenceAttachment"
              ? "reference"
              : a["@odata.type"] === "#microsoft.graph.itemAttachment"
                ? "item"
                : "file",
        }))
      fileCache.set(id, value)
      setState({ key: id, value })
    })()
    return () => {
      cancelled = true
    }
  }, [id, enabled, account, instance])

  return state && state.key === id ? state.value : null
}

export async function downloadMailAttachment(instance, account, messageId, att) {
  const res = await graphGetBlob(instance, account, {
    path: `/me/messages/${encodeURIComponent(messageId)}/attachments/${encodeURIComponent(att.id)}/$value`,
    scopes: ["Mail.Read"],
  })
  if (res.status !== STATUS.ready || !res.blob) return { ok: false, detail: res.detail }
  const url = URL.createObjectURL(res.blob)
  const a = document.createElement("a")
  a.href = url
  a.download =
    att.kind === "item" && !/\.[a-z0-9]{2,5}$/i.test(att.name)
      ? `${att.name || "mail"}.eml`
      : att.name || "attachment"
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
  return { ok: true }
}
