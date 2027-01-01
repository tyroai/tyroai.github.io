import { useCallback, useEffect } from "react"
import { useMsal } from "@azure/msal-react"
import { prefetchSelfService } from "@/hooks/useSelfService"
import { prefetchRoute, preloadRequestForm } from "@/lib/routeChunks"

const FORM_KINDS = new Set(["leave", "expense", "advance"])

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
