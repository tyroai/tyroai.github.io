import { useEffect, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { isMsalConfigured } from "@/lib/msal"
import { graphGet, STATUS } from "@/lib/graph"
import { FILES_SCOPES } from "@/hooks/useDriveItems"
import { onSessionClear } from "@/lib/sessionCache"


const cache = new Map()
const inflight = new Map()

export function clearThumbnailCache() {
  cache.clear()
  inflight.clear()
}
onSessionClear(clearThumbnailCache)

export function useDriveThumbnail(driveId, itemId, enabled) {
  const { instance, accounts } = useMsal()
  const account = accounts[0] ?? null
  const key = driveId && itemId ? `${driveId}::${itemId}` : ""
  const [, bump] = useState(0)

  useEffect(() => {
    if (!enabled || !key || !isMsalConfigured || !account) return
    if (cache.has(key)) return
    let cancelled = false
    let job = inflight.get(key)
    if (!job) {
      job = (async () => {
        const res = await graphGet(instance, account, {
          path: `/drives/${driveId}/items/${itemId}/thumbnails?$select=large`,
          scopes: FILES_SCOPES,
        })
        const url = res.status === STATUS.ready ? (res.data?.value?.[0]?.large?.url ?? null) : null
        cache.set(key, url)
      })().finally(() => inflight.delete(key))
      inflight.set(key, job)
    }
    job.then(() => {
      if (!cancelled) bump((n) => n + 1)
    })
    return () => {
      cancelled = true
    }
  }, [enabled, key, driveId, itemId, account, instance])

  return {
    url: cache.get(key) ?? null,
    pending: enabled && Boolean(key) && !cache.has(key),
  }
}
