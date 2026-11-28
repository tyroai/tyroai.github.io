import { useCallback, useEffect, useRef, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { STATUS } from "@/lib/graph"
import { createContentCache } from "@/lib/onenote/contentCache"
import { fetchOneNotePages } from "@/lib/onenote/onenoteSource"

// Son sayfa listesi (kişisel içerik): 2 dk taze, hesap başına; çıkışta silinir (`clearOneNoteCache`).
// YALNIZ tam liste önbelleğe girer: parça parça okunan listenin devamı kaynağın içinde (kapanış), saklanamaz.
const cache = createContentCache({ ttlMs: 2 * 60_000, maxEntries: 4 })
const LOADING = { status: "loading", pages: [], hasMore: false, loadingMore: false, moreError: null }

/**
 * OneNote sayfa listesi (son düzenlenen) ya da, `filter` verilirse, başlıkta arama sonuçları
 * (`onenotePages › titleFilter`; süzgeç değişince yeni istek, eski sonuç gösterilmez; arama sonuçları
 * önbelleğe girmez). `enabled` olana dek istek yok: panel kapalıyken Graph'a gidilmez.
 * `refresh` önbelleği atlar. Döner:
 * `{ status, pages, detail, hasMore, loadingMore, moreError, loadMore, refresh }`;
 * `status`: loading | ready | denied | error | unauthenticated; `detail`: başarısızlıkta kişisel veri içermeyen
 * neden ("400 20266"). Büyük hesapta liste PARÇA PARÇA gelir: `hasMore` iken `loadMore()` sıradaki parçayı ekler
 * (panel aşağı kaydırılınca çağırır); `moreError` o parçanın nedeni, `loadMore` yeniden dener.
 */
export function useOneNotePages(enabled, filter = "") {
  const { instance, accounts } = useMsal()
  const account = accounts[0] ?? null
  const key = account?.homeAccountId ?? ""
  // `nonce`: yenileme sayacı; sonuç hangi isteğe aitse onu taşır, bayat sonuç gösterilmez.
  const [state, setState] = useState({ nonce: -1, ...LOADING })
  const [nonce, setNonce] = useState(0)
  const cached = enabled && nonce === 0 && !filter ? cache.get(key) : undefined
  // Parça kaynağı ve süren istek: durumdan ayrı, çünkü yenilemede ikisi de bırakılır.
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
    // Yenileme sırasında geldiyse bayat: eski kaynağın parçası yeni listeye karışmaz.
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

  // Yenilerken eski liste ekranda kalır; ama başka bir süzgecin (aramanın) sonucu hiç gösterilmez.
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
