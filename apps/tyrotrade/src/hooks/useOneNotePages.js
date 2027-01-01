import { useCallback, useEffect, useRef, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { STATUS } from "@/lib/graph"
import { createContentCache } from "@/lib/onenote/contentCache"
import { fetchOneNotePages } from "@/lib/onenote/onenoteSource"

const cache = createContentCache({ ttlMs: 2 * 60_000, maxEntries: 4 })
const LOADING = { status: "loading", pages: [], hasMore: false, loadingMore: false, moreError: null }

export function useOneNotePages(enabled, filter = "") {
  const { instance, accounts } = useMsal()
  const account = accounts[0] ?? null
  const key = account?.homeAccountId ?? ""
  const [state, setState] = useState({ nonce: -1, ...LOADING })
  const [nonce, setNonce] = useState(0)
  const cached = enabled && nonce === 0 && !filter ? cache.get(key) : undefined
  const sourceRef = useRef(null)
  const busyRef = useRef(false)

  useEffect(() => {
    if (!enabled || cached) return undefined
    let live = true
    sourceRef.current = null
    busyRef.current = false
    fetchOneNotePages(instance, account, { filter }).then((res) => {
      if (!live) return
      if (res.status === STATUS.ready) {
        const pages = res.data?.pages ?? []
        const source = res.data?.source ?? null
        sourceRef.current = source
        if (!source && !filter) cache.set(key, pages)
        setState({ nonce, filter, status: STATUS.ready, pages, hasMore: !!source, loadingMore: false, moreError: null })
      } else {
        if (res.status === STATUS.error)
          console.warn(`[onenote] sayfa listesi okunamadı: ${res.detail ?? "neden yok"}`)
        setState({ nonce, filter, status: res.status, pages: [], detail: res.detail, hasMore: false, loadingMore: false, moreError: null })
      }
    })
    return () => {
      live = false
    }
  }, [enabled, cached, instance, account, key, nonce, filter])

  const refresh = useCallback(() => {
    cache.delete(key)
    sourceRef.current = null
    setNonce((n) => n + 1)
  }, [key])

  const loadMore = useCallback(async () => {
    const source = sourceRef.current
    if (!source || busyRef.current) return
    busyRef.current = true
    setState((s) => ({ ...s, loadingMore: true, moreError: null }))
    const r = await source.next()
    busyRef.current = false
    if (sourceRef.current !== source) return
    if (r.status === "ready") {
      if (r.done) sourceRef.current = null
      setState((s) => {
        const seen = new Set(s.pages.map((p) => p.id))
        const added = r.pages.filter((p) => !seen.has(p.id))
        return { ...s, pages: [...s.pages, ...added], hasMore: !r.done, loadingMore: false }
      })
    } else {
      setState((s) => ({ ...s, loadingMore: false, moreError: r.failure.detail ?? "error" }))
    }
  }, [])

  const sameFilter = (state.filter ?? "") === filter
  let shown = !sameFilter ? LOADING : state.nonce === nonce ? state : state.status === STATUS.ready ? state : LOADING
  if (cached) shown = { ...LOADING, status: STATUS.ready, pages: cached }
  return {
    status: shown.status,
    pages: shown.pages,
    detail: shown.detail,
    hasMore: shown.hasMore,
    loadingMore: shown.loadingMore,
    moreError: shown.moreError,
    loadMore,
    refresh,
  }
}
