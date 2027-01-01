import { useCallback, useEffect, useRef, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { isMsalConfigured } from "@/lib/msal"
import { graphGet, graphPost, STATUS } from "@/lib/graph"


export const FILES_SCOPES = ["Files.Read.All"]
export const SITES_SCOPES = ["Sites.Read.All"]

const cache = new Map()
const TTL_MS = 2 * 60 * 1000

export function clearDriveCache() {
  cache.clear()
}


export const RECENT = { kind: "recent" }
export const ONEDRIVE = { kind: "onedrive" }
export const SITES = { kind: "sites" }

export function folderLocation({ driveId, itemId, name }) {
  return { kind: "folder", driveId, itemId, name }
}
export function driveLocation({ driveId, name }) {
  return { kind: "drive", driveId, name }
}
export function siteLocation({ siteId, name }) {
  return { kind: "site", siteId, name }
}
export function searchLocation(q) {
  return { kind: "search", q }
}

function requestFor(loc) {
  const sel = "id,name,size,lastModifiedDateTime,lastModifiedBy,webUrl,folder,file,parentReference"
  const page = `$top=200&$select=${sel}`
  switch (loc.kind) {
    case "search":
      return { mode: "search", q: loc.q, scopes: FILES_SCOPES }
    case "recent":
      return { mode: "get", paths: ["/me/drive/recent?$top=200"], scopes: FILES_SCOPES }
    case "onedrive":
      return { mode: "get", paths: [`/me/drive/root/children?${page}`], scopes: FILES_SCOPES }
    case "sites":
      return {
        mode: "get",
        paths: ["/sites/root", "/me/followedSites"],
        scopes: SITES_SCOPES,
      }
    case "site":
      return { mode: "get", paths: [`/sites/${loc.siteId}/drives`], scopes: SITES_SCOPES }
    case "drive":
      return { mode: "get", paths: [`/drives/${loc.driveId}/root/children?${page}`], scopes: FILES_SCOPES }
    case "folder":
      return {
        mode: "get",
        paths: [`/drives/${loc.driveId}/items/${loc.itemId}/children?${page}`],
        scopes: FILES_SCOPES,
      }
    default:
      return null
  }
}

function searchBody(q) {
  return {
    requests: [
      {
        entityTypes: ["driveItem"],
        query: { queryString: q },
        from: 0,
        size: 50,
        fields: [
          "id",
          "name",
          "size",
          "lastModifiedDateTime",
          "lastModifiedBy",
          "webUrl",
          "parentReference",
          "file",
          "folder",
        ],
      },
    ],
  }
}

function cacheKeyFor(loc) {
  return [loc.kind, loc.siteId, loc.driveId, loc.itemId, loc.q].filter(Boolean).join("::")
}


function extOf(name) {
  const i = (name ?? "").lastIndexOf(".")
  return i > 0 ? name.slice(i + 1).toLowerCase() : ""
}

function normaliseDriveItem(r) {
  const isFolder = Boolean(r.folder)
  return {
    id: r.id,
    kind: isFolder ? "folder" : "file",
    name: r.name ?? "",
    ext: isFolder ? "" : extOf(r.name),
    size: r.size ?? null,
    childCount: isFolder ? (r.folder.childCount ?? null) : null,
    modified: r.lastModifiedDateTime ?? null,
    modifiedBy: r.lastModifiedBy?.user?.displayName ?? "",
    webUrl: r.webUrl ?? "",
    driveId: r.parentReference?.driveId ?? null,
    driveType: r.parentReference?.driveType ?? "",
    itemId: r.id,
  }
}

function normaliseSite(r) {
  return {
    id: r.id,
    kind: "site",
    name: r.displayName || r.name || r.webUrl || "",
    subtitle: r.webUrl ?? "",
    webUrl: r.webUrl ?? "",
    siteId: r.id,
  }
}

function normaliseDrive(r) {
  return {
    id: r.id,
    kind: "drive",
    name: r.name ?? "",
    subtitle: r.description ?? "",
    webUrl: r.webUrl ?? "",
    driveId: r.id,
  }
}

function normalise(loc, values) {
  if (loc.kind === "sites") return values.map(normaliseSite)
  if (loc.kind === "site") return values.map(normaliseDrive)
  return values.map(normaliseDriveItem)
}

async function fetchPages(instance, account, paths, scopes) {
  const results = await Promise.all(
    paths.map((path) => graphGet(instance, account, { path, scopes })),
  )
  const ok = results.filter((r) => r.status === STATUS.ready)
  if (ok.length === 0) return { status: results[0]?.status ?? STATUS.error, rows: [], next: [] }

  const rows = []
  const next = []
  for (const r of ok) {
    const d = r.data
    if (Array.isArray(d?.value)) rows.push(...d.value)
    else if (d?.id) rows.push(d)
    if (d?.["@odata.nextLink"]) next.push(d["@odata.nextLink"])
  }
  return { status: "ready", rows, next }
}

function dedupe(rows) {
  const seen = new Set()
  const out = []
  for (const row of rows) {
    const id = row.id ?? row.webUrl
    if (id && seen.has(id)) continue
    if (id) seen.add(id)
    out.push(row)
  }
  return out
}

export function useDriveItems(loc, nonce = 0) {
  const { instance, accounts } = useMsal()
  const account = accounts[0]
  const [state, setState] = useState({ status: "loading", items: [], next: [] })
  const [loadingMore, setLoadingMore] = useState(false)
  const seq = useRef(0)

  const signedIn = isMsalConfigured && Boolean(account)
  const req = loc ? requestFor(loc) : null
  const key = loc ? cacheKeyFor(loc) : ""
  const ck = account ? `${account.homeAccountId}::${key}` : ""

  useEffect(() => {
    if (!signedIn) return
    if (!req) {
      setState({ status: STATUS.error, items: [], next: [] })
      return
    }
    const hit = cache.get(ck)
    if (hit && Date.now() - hit.at < TTL_MS && hit.nonce === nonce) {
      setState(hit.value)
      return
    }

    let cancelled = false
    const mySeq = ++seq.current
    setState((prev) => (prev.items.length ? prev : { status: "loading", items: [], next: [] }))
    ;(async () => {
      let value
      if (req.mode === "search") {
        const res = await graphPost(instance, account, {
          path: "/search/query",
          scopes: req.scopes,
          body: searchBody(req.q),
        })
        if (cancelled || mySeq !== seq.current) return
        const hits = res.data?.value?.[0]?.hitsContainers?.[0]?.hits ?? []
        value =
          res.status === STATUS.ready
            ? { status: "ready", items: normalise(loc, hits.map((h) => h.resource).filter(Boolean)), next: [] }
            : { status: res.status, items: [], next: [] }
      } else {
        const res = await fetchPages(instance, account, req.paths, req.scopes)
        if (cancelled || mySeq !== seq.current) return
        value =
          res.status === "ready"
            ? { status: "ready", items: normalise(loc, dedupe(res.rows)), next: res.next }
            : { status: res.status, items: [], next: [] }
      }
      if (value.status === "ready") cache.set(ck, { at: Date.now(), nonce, value })
      setState(value)
    })()

    return () => {
      cancelled = true
    }
  }, [signedIn, key, nonce, account, instance, ck])

  const loadMore = useCallback(async () => {
    if (!signedIn || !req || loadingMore || state.next.length === 0) return
    setLoadingMore(true)
    const mySeq = seq.current
    const res = await fetchPages(instance, account, state.next, req.scopes)
    if (mySeq !== seq.current) {
      setLoadingMore(false)
      return
    }
    if (res.status === "ready") {
      setState((prev) => {
        const value = {
          status: "ready",
          items: dedupe([...prev.items, ...normalise(loc, dedupe(res.rows))]),
          next: res.next,
        }
        cache.set(ck, { at: Date.now(), nonce, value })
        return value
      })
    }
    setLoadingMore(false)
  }, [signedIn, key, nonce, account, instance, ck, loadingMore, state.next])

  return {
    ...state,
    hasMore: state.next.length > 0,
    loadingMore,
    loadMore,
    scopes: req?.scopes ?? FILES_SCOPES,
  }
}
