import * as React from "react"
import { useIsAuthenticated } from "@azure/msal-react"
import { isMsalConfigured } from "@/lib/msal"
import { listCacheSnapshots } from "@/freight/lib/storage/entityCache"
import { useLocale } from "@/hooks/useLocale"
import { AUTO_REFRESH_FLAG_KEY, CORE_SETS, MIRROR_FRESH_MS, runMirrorRefresh } from "@/freight/lib/mirrorRefresh"

const FLAG_KEY = AUTO_REFRESH_FLAG_KEY

function alreadyRanThisTab(): boolean {
  try {
    return sessionStorage.getItem(FLAG_KEY) === "1"
  } catch {
    return true
  }
}

function markRan(): void {
  try {
    sessionStorage.setItem(FLAG_KEY, "1")
  } catch {
  }
}

function mirrorIsFresh(): boolean {
  const stamps = new Map(listCacheSnapshots().map((s) => [s.entitySet, s.fetchedAt]))
  let oldest = Infinity
  for (const set of CORE_SETS) {
    const at = stamps.get(set)
    if (!at) return false
    const parsed = Date.parse(at)
    if (!Number.isFinite(parsed)) return false
    oldest = Math.min(oldest, parsed)
  }
  return Date.now() - oldest < MIRROR_FRESH_MS
}

export function FreightAutoRefresh() {
  const isAuthenticated = useIsAuthenticated()
  const { t } = useLocale()

  React.useEffect(() => {
    if (!isMsalConfigured || !isAuthenticated) return
    if (alreadyRanThisTab() && mirrorIsFresh()) return
    if (mirrorIsFresh()) {
      markRan()
      return
    }
    markRan()

    void runMirrorRefresh(t, true)
  }, [isAuthenticated, t])

  return null
}
