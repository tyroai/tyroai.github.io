import { useEffect, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { isMsalConfigured } from "@/lib/msal"
import { graphGet, STATUS } from "@/lib/graph"
import { FILES_SCOPES } from "@/hooks/useDriveItems"


const cache = new Map()
const inflight = new Set()

export function clearThumbnailCache() {
  cache.clear()
  inflight.clear()
}

export function useDriveThumbnail(driveId, itemId, enabled) {
  const { instance, accounts } = useMsal()
  const account = accounts[0] ?? null
  const key = driveId && itemId ? `${driveId}::${itemId}` : ""
  const [, bump] = useState(0)

  useEffect(() => {
    if (!enabled || !key || !isMsalConfigured || !account) return
    if (cache.has(key) || inflight.has(key)) return
    let cancelled = false
    inflight.add(key)
    ;(async () => {
      const res = await graphGet(instance, account, {
        path: `/drives/${driveId}/items/${itemId}/thumbnails?$select=large`,
        scopes: FILES_SCOPES,
      })
      inflight.delete(key)
      if (cancelled) return
      const url =
        res.status === STATUS.ready ? (res.data?.value?.[0]?.large?.url ?? null) : null
      cache.set(key, url)
      bump((n) => n + 1)
    })()
    return () => {
      cancelled = true
    }
  }, [enabled, key, driveId, itemId, account, instance])

  return {
    url: cache.get(key) ?? null,
    pending: enabled && Boolean(key) && !cache.has(key),
  }
}
