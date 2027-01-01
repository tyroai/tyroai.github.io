import { useEffect, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { isMsalConfigured } from "@/lib/msal"
import { graphGet, graphPost, STATUS } from "@/lib/graph"
import { FILES_SCOPES } from "@/hooks/useDriveItems"
import { decodeHtml, liveHtmlItems } from "@/lib/htmlPreview"
import { onSessionClear } from "@/lib/sessionCache"


const TTL_MS = 4 * 60 * 1000
const cache = new Map()
const inflight = new Map()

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
  dlCache.clear()
  dlInflight.clear()
  htmlCache.clear()
  htmlInflight.clear()
  liveHtmlItems.clear()
}
onSessionClear(clearPreviewCache)

export function useDrivePreview(driveId, itemId, enabled) {
  const { instance, accounts } = useMsal()
  const account = accounts[0] ?? null
  const key = driveId && itemId ? `${driveId}::${itemId}` : ""
  const [, bump] = useState(0)

  useEffect(() => {
    if (!enabled || !key || !isMsalConfigured || !account) return
    if (takeFresh(key)) return
    let cancelled = false
    let job = inflight.get(key)
    if (!job) {
      job = (async () => {
        const res = await graphPost(instance, account, {
          path: `/drives/${driveId}/items/${itemId}/preview`,
          scopes: FILES_SCOPES,
          body: {},
        })
        const url = res.status === STATUS.ready ? (res.data?.getUrl ?? null) : null
        cache.set(key, { at: Date.now(), state: url ? { status: "ready", url } : UNAVAILABLE })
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

  if (!enabled) return LOADING
  if (!key) return UNAVAILABLE
  if (!isMsalConfigured || !account) return UNAVAILABLE
  return cache.get(key)?.state ?? LOADING
}

const DL_TTL_MS = 10 * 60 * 1000
const dlCache = new Map()
const dlInflight = new Map()

export function useDriveDownload(driveId, itemId, enabled) {
  const { instance, accounts } = useMsal()
  const account = accounts[0] ?? null
  const key = driveId && itemId ? `${driveId}::${itemId}` : ""
  const [, bump] = useState(0)

  useEffect(() => {
    if (!enabled || !key || !isMsalConfigured || !account) return
    const hit = dlCache.get(key)
    if (hit && Date.now() - hit.at < DL_TTL_MS) return
    let cancelled = false
    let job = dlInflight.get(key)
    if (!job) {
      job = (async () => {
        const res = await graphGet(instance, account, {
          path: `/drives/${driveId}/items/${itemId}`,
          scopes: FILES_SCOPES,
        })
        const url =
          res.status === STATUS.ready ? (res.data?.["@microsoft.graph.downloadUrl"] ?? null) : null
        dlCache.set(key, { at: Date.now(), url })
      })().finally(() => dlInflight.delete(key))
      dlInflight.set(key, job)
    }
    job.then(() => {
      if (!cancelled) bump((n) => n + 1)
    })
    return () => {
      cancelled = true
    }
  }, [enabled, key, driveId, itemId, account, instance])

  if (!enabled || !key) return { status: "unavailable", url: null }
  const hit = dlCache.get(key)
  if (!hit) return { status: "loading", url: null }
  return hit.url ? { status: "ready", url: hit.url } : { status: "unavailable", url: null }
}

const HTML_CAP = 5 * 1024 * 1024
const htmlCache = new Map()
const htmlInflight = new Map()

async function readHtml(url) {
  let res
  try {
    res = await fetch(url, { credentials: "omit", referrerPolicy: "no-referrer" })
  } catch {
    return UNAVAILABLE
  }
  if (!res.ok) return UNAVAILABLE
  if (Number(res.headers.get("content-length") || 0) > HTML_CAP)
    return { status: "tooLarge", html: null }
  try {
    const buf = await res.arrayBuffer()
    if (buf.byteLength > HTML_CAP) return { status: "tooLarge", html: null }
    return { status: "ready", html: decodeHtml(buf, res.headers.get("content-type") || "") }
  } catch {
    return UNAVAILABLE
  }
}

export function useDriveHtml(driveId, itemId, enabled) {
  const dl = useDriveDownload(driveId, itemId, enabled)
  const key = driveId && itemId ? `${driveId}::${itemId}` : ""
  const [, bump] = useState(0)

  useEffect(() => {
    if (!enabled || !key || dl.status !== "ready") return
    const hit = htmlCache.get(key)
    if (hit && Date.now() - hit.at < DL_TTL_MS) return
    let cancelled = false
    let job = htmlInflight.get(key)
    if (!job) {
      job = readHtml(dl.url)
        .then((state) => {
          htmlCache.set(key, { at: Date.now(), state })
        })
        .finally(() => htmlInflight.delete(key))
      htmlInflight.set(key, job)
    }
    job.then(() => {
      if (!cancelled) bump((n) => n + 1)
    })
    return () => {
      cancelled = true
    }
  }, [enabled, key, dl.status, dl.url])

  if (!enabled || !key) return UNAVAILABLE
  if (dl.status === "unavailable") return UNAVAILABLE
  return htmlCache.get(key)?.state ?? LOADING
}
