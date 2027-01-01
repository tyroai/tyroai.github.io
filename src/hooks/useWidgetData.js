import { useCallback, useEffect, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { STATUS } from "@/lib/graph"
import { isMsalConfigured } from "@/lib/msal"
import { cached, forgetWidget } from "@/lib/widgetCache"
import { useRefreshEdge } from "@/hooks/useRefreshEdge"
import { worstWidgetData } from "@/dev/worstCase/widgets"

export function useWidgetData(name, loader, ttl = 120_000) {
  const { instance, accounts } = useMsal()
  const account = accounts[0] ?? null
  const key = isMsalConfigured && account ? `${account.homeAccountId}:${name}` : null
  const [state, setState] = useState({ key: null, status: "loading", data: null })
  const [nonce, setNonce] = useState(0)
  const refreshed = useRefreshEdge(nonce)

  useEffect(() => {
    if (!key) return undefined
    let live = true
    const slot = `${key}:data`
    if (refreshed()) forgetWidget(slot)
    cached(slot, ttl, () => loader(instance, account)).then((res) => {
      if (live) setState({ key, status: res?.status ?? STATUS.error, data: res?.data ?? null })
    })
    return () => {
      live = false
    }
  }, [key, nonce, refreshed, ttl, loader, instance, account])

  const refresh = useCallback(() => setNonce((n) => n + 1), [])
  const worst = import.meta.env.DEV ? worstWidgetData(name) : null
  if (worst) return { ...worst, refresh }
  if (!key) return { status: STATUS.unauthenticated, data: null, refresh }
  return state.key === key ? { ...state, refresh } : { status: "loading", data: null, refresh }
}
