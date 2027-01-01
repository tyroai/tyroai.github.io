import { useEffect, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { isMsalConfigured } from "@/lib/msal"
import { graphPost, STATUS } from "@/lib/graph"
import { FILES_SCOPES } from "@/hooks/useDriveItems"


const TTL_MS = 4 * 60 * 1000
const cache = new Map()
const inflight = new Set()

const LOADING = { status: "loading", url: null }
const UNAVAILABLE = { status: "unavailable", url: null }

function takeFresh(key) {
  const hit = cache.get(key)
  if (!hit) return null
  if (Date.now() - hit.at >= TTL_MS) {
    cache.delete(key)
    return null
  }
  return hit.state
}

export function clearPreviewCache() {
  cache.clear()
  inflight.clear()
}

export function useDrivePreview(driveId, itemId, enabled) {
  const { instance, accounts } = useMsal()
  const account = accounts[0] ?? null
  const key = driveId && itemId ? `${driveId}::${itemId}` : ""
  const [, bump] = useState(0)

  useEffect(() => {
    if (!enabled || !key || !isMsalConfigured || !account) return
    if (takeFresh(key) || inflight.has(key)) return
    let cancelled = false
    inflight.add(key)
    ;(async () => {
      const res = await graphPost(instance, account, {
        path: `/drives/${driveId}/items/${itemId}/preview`,
        scopes: FILES_SCOPES,
        body: {},
      })
      inflight.delete(key)
      const url = res.status === STATUS.ready ? (res.data?.getUrl ?? null) : null
      cache.set(key, { at: Date.now(), state: url ? { status: "ready", url } : UNAVAILABLE })
      if (!cancelled) bump((n) => n + 1)
    })()
    return () => {
      cancelled = true
    }
  }, [enabled, key, driveId, itemId, account, instance])

  if (!enabled || !key) return LOADING
  if (!isMsalConfigured || !account) return UNAVAILABLE
  return cache.get(key)?.state ?? LOADING
}
