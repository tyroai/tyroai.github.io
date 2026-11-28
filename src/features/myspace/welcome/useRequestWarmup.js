import { useCallback, useEffect } from "react"
import { useMsal } from "@azure/msal-react"
import { prefetchSelfService } from "@/hooks/useSelfService"
import { prefetchRoute, preloadRequestForm } from "@/lib/routeChunks"

// Self Servis'in formuyla açılan talepler (görev ve toplantı Takvim'de).
const FORM_KINDS = new Set(["leave", "expense", "advance"])

/**
 * Karşılama çekmecesinden yeni talebe giden yolu ısıtır — çekmece kapanıp sayfa açılana dek
 * geçen süre boşa gitmesin:
 * - Çekmece açılınca, tarayıcı boşalınca Self Servis sayfasının ve talep formunun KODU iner (ERP'ye
 *   istek değil; uygulamanın kendi dosyaları).
 * - "Yeni izin / masraf / avans"a BASINCA kayıt isteği hemen başlar (`prefetchSelfService`): sayfa
 *   açılınca aynı uçuşu bekler. Basılmadan veri istenmez.
 * Dönüş: `warm(kind)` — düğmenin işinden önce çağrılır.
 */
export function useRequestWarmup() {
  const { accounts } = useMsal()
  const account = accounts[0] ?? null

  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((fn) => window.setTimeout(fn, 600))
    const cancel = window.cancelIdleCallback ?? window.clearTimeout
    const id = idle(
      () => {
        prefetchRoute("selfservice")
        preloadRequestForm()
      },
      { timeout: 2000 },
    )
    return () => cancel(id)
  }, [])

  return useCallback(
    (kind) => {
      if (!FORM_KINDS.has(kind)) return
      prefetchRoute("selfservice")
      preloadRequestForm()
      prefetchSelfService(account)
    },
    [account],
  )
}
