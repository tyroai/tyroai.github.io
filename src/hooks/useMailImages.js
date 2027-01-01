import { useEffect, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { fetchInlineImages } from "@/lib/mailImages"
import { createQueue } from "@/lib/queue"
import { STATUS } from "@/lib/graph"
import { isMsalConfigured } from "@/lib/msal"
import { onSessionClear } from "@/lib/sessionCache"
import { worstMailImages } from "@/dev/worstCase/mailBody"

const imageCache = new Map()
const IMAGE_CACHE_MAX = 40
function rememberImages(key, value) {
  if (imageCache.has(key)) imageCache.delete(key)
  imageCache.set(key, value)
  while (imageCache.size > IMAGE_CACHE_MAX) imageCache.delete(imageCache.keys().next().value)
}

export function clearMailImageCache() {
  imageCache.clear()
}
onSessionClear(clearMailImageCache)

const heroQueue = createQueue(3)
const SKIPPED = { status: STATUS.error, images: [] }

export function useMailImages(id, enabled, variant = "hero") {
  const { instance, accounts } = useMsal()
  const account = accounts[0]
  const cacheKey = `${id}::${variant}`
  const [state, setState] = useState(() =>
    imageCache.has(cacheKey) ? { key: cacheKey, value: imageCache.get(cacheKey) } : null,
  )

  useEffect(() => {
    if (!enabled || !isMsalConfigured || !account || !id) return
    if (imageCache.has(cacheKey)) {
      setState({ key: cacheKey, value: imageCache.get(cacheKey) })
      return
    }
    let cancelled = false
    ;(async () => {
      const load = () => fetchInlineImages(instance, account, id, variant)
      const res = await (variant === "hero"
        ? heroQueue(() => (cancelled ? SKIPPED : load()))
        : load())
      if (cancelled) return
      const value = res.status === STATUS.ready ? res.images : []
      if (res.status === STATUS.ready) rememberImages(cacheKey, value)
      setState({ key: cacheKey, value })
    })()
    return () => {
      cancelled = true
    }
  }, [id, cacheKey, enabled, variant, account, instance])

  const live = state && state.key === cacheKey ? state.value : null
  const worst = import.meta.env.DEV && enabled ? worstMailImages(id) : null
  return worst ?? live
}
