import { useEffect, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { graphGet, STATUS } from "@/lib/graph"
import { isMsalConfigured } from "@/lib/msal"
import { shareId } from "@/features/feed/lib/shareId"
import { onSessionClear } from "@/lib/sessionCache"


const sites = new Map()
const folders = new Map()
const inflight = new Map()
let epoch = 0

export function clearPolicyFolderCache() {
  epoch += 1
  sites.clear()
  folders.clear()
  inflight.clear()
}
onSessionClear(clearPolicyFolderCache)

export function policyFolderCacheSize() {
  return sites.size + folders.size + inflight.size
}

const encodePath = (rel) =>
  rel
    .split("/")
    .map((s) => encodeURIComponent(s))
    .join("/")
const decoded = (url) => {
  try {
    return decodeURI(url ?? "")
  } catch {
    return url ?? ""
  }
}

async function resolveSite(instance, account, target) {
  const key = `${account.homeAccountId}::${target.host}:${target.sitePath}`
  if (sites.has(key)) return { status: STATUS.ready, ...sites.get(key) }
  const startedAt = epoch
  const site = await graphGet(instance, account, {
    path: `/sites/${target.host}:${target.sitePath}?$select=id,webUrl`,
    scopes: ["Sites.Read.All"],
    retry: 2,
  })
  if (site.status !== STATUS.ready || !site.data?.id)
    return {
      status: site.status === STATUS.ready ? STATUS.error : site.status,
      httpStatus: site.httpStatus,
      detail: site.detail,
    }
  const drives = await graphGet(instance, account, {
    path: `/sites/${site.data.id}/drives?$select=id,name,webUrl`,
    scopes: ["Sites.Read.All"],
    retry: 2,
  })
  if (drives.status !== STATUS.ready)
    return { status: drives.status, httpStatus: drives.httpStatus, detail: drives.detail }
  const value = { siteId: site.data.id, drives: drives.data?.value ?? [] }
  if (startedAt === epoch) sites.set(key, value)
  return { status: STATUS.ready, ...value }
}

async function getItem(instance, account, path) {
  let last = null
  for (const scopes of [["Files.Read.All"], ["Sites.Read.All"]]) {
    last = await graphGet(instance, account, { path, scopes, retry: 1 })
    if (last.status !== STATUS.denied) return last
  }
  return last
}

async function resolvePolicy(instance, account, policy) {
  const t = policy.target
  let firstFailure = null
  if (t) {
    const site = await resolveSite(instance, account, t)
    if (site.status === STATUS.ready) {
      const lib = site.drives.find((d) =>
        decoded(d.webUrl).replace(/\/+$/, "").toLowerCase().endsWith(`/${t.library}`.toLowerCase()),
      )
      if (lib) {
        const item = await getItem(
          instance,
          account,
          `/drives/${lib.id}/root:/${encodePath(t.relPath)}?$select=id,name,webUrl,parentReference`,
        )
        if (item.status === STATUS.ready && item.data?.id) {
          return {
            status: STATUS.ready,
            driveId: item.data.parentReference?.driveId ?? lib.id,
            itemId: item.data.id,
            webUrl: item.data.webUrl ?? t.folderUrl,
          }
        }
        firstFailure = item
      } else firstFailure = { status: STATUS.error, httpStatus: 404, detail: "Graph · HTTP 404" }
    } else firstFailure = site
  }
  const shareUrl = t?.folderUrl ? encodeURI(t.folderUrl) : policy.fallbackUrl
  const share = await getItem(
    instance,
    account,
    `/shares/${shareId(shareUrl)}/driveItem?$select=id,name,webUrl,parentReference`,
  )
  if (share.status === STATUS.ready && share.data?.id) {
    return {
      status: STATUS.ready,
      driveId: share.data.parentReference?.driveId ?? null,
      itemId: share.data.id,
      webUrl: share.data.webUrl ?? policy.fallbackUrl,
    }
  }
  const f = firstFailure ?? share
  console.warn(
    `[files] politika klasörü "${policy.policyId}" çözülemedi: HTTP ${f?.httpStatus ?? "?"} · ${f?.status}`,
  )
  return {
    status: f?.status === STATUS.denied ? STATUS.denied : STATUS.error,
    httpStatus: f?.httpStatus,
    detail: f?.detail,
  }
}

export function usePolicyFolder(policy, nonce = 0) {
  const { instance, accounts } = useMsal()
  const account = accounts[0] ?? null
  const signedIn = isMsalConfigured && Boolean(account)
  const key = policy && account ? `${account.homeAccountId}::${policy.policyId}` : ""
  const [state, setState] = useState({ key: "", value: null })

  useEffect(() => {
    if (!signedIn || !key) return
    const hit = folders.get(key)
    if (hit && !nonce) {
      setState({ key, value: hit })
      return
    }
    let alive = true
    const flightKey = `${key}::${nonce}`
    let flight = inflight.get(flightKey)
    if (!flight) {
      const startedAt = epoch
      flight = resolvePolicy(instance, account, policy)
        .then((value) => {
          if (value.status === STATUS.ready && startedAt === epoch) folders.set(key, value)
          return value
        })
        .finally(() => {
          if (inflight.get(flightKey) === flight) inflight.delete(flightKey)
        })
      inflight.set(flightKey, flight)
    }
    flight.then((value) => {
      if (alive) setState({ key, value })
    })
    return () => {
      alive = false
    }
  }, [signedIn, key, nonce, instance, account])

  if (!signedIn) return { status: STATUS.unauthenticated }
  if (!key) return { status: "idle" }
  return state.key === key && state.value ? state.value : { status: "loading" }
}
