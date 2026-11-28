import { useCallback, useEffect, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { fetchPageContent } from "@/lib/onenote/onenoteSource"

/**
 * Bir OneNote sayfasının içeriği — okuyucu (`images`: görseller gömülü) ve kartın ön izlemesi
 * (yalnız metin). `id` yoksa istek yok. `retry` aynı sayfayı yeniden ister.
 * Döner: `{ status: "loading" | ready | denied | error, html, raw, retry }`.
 */
interface ContentState {
  key: string | null
  status: string
  html: string
  raw: string
}

export function usePageContent(id: string | null, { images = true }: { images?: boolean } = {}) {
  const { instance, accounts } = useMsal()
  const account = accounts[0] ?? null
  const [state, setState] = useState<ContentState>({
    key: null,
    status: "loading",
    html: "",
    raw: "",
  })
  const [nonce, setNonce] = useState(0)
  const key = id ? `${id}:${images}:${nonce}` : null
  useEffect(() => {
    if (!key || !id) return undefined
    let live = true
    fetchPageContent(instance, account, id, { images }).then((res) => {
      if (live) setState({ key, ...res })
    })
    return () => {
      live = false
    }
  }, [key, instance, account, id, images])

  const retry = useCallback(() => setNonce((n) => n + 1), [])
  if (!id) return { status: "idle", html: "", raw: "", retry }
  return state.key === key ? { ...state, retry } : { status: "loading", html: "", raw: "", retry }
}
