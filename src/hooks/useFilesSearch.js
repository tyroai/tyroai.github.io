import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { errorCause } from "@/lib/errorCause"
import { graphGet, graphPost, STATUS } from "@/lib/graph"
import { isMsalConfigured } from "@/lib/msal"
import { useMyDrive } from "@/hooks/useMyDrive"
import { FILES_PAGE } from "@/lib/filesPolicy"
import { resetCaps, runLadder } from "@/lib/filesLadder"
import {
  ensureMineRung,
  knownRung,
  mineKql,
  personClauseFor,
  rootPending,
  walkRungs,
} from "@/lib/filesIdentity"
import {
  buildSearchRequest,
  normaliseHit,
  searchTrials,
  sortItems,
  typeCounts,
  typesNeedClientFilter,
} from "@/lib/filesQuery"
import { onSessionClear } from "@/lib/sessionCache"
import { useRefreshEdge } from "@/hooks/useRefreshEdge"


const TTL_MS = 15 * 60_000
const MAX_ENTRIES = 40
export const SEARCH_CAP = FILES_PAGE.maxResults
const FILES = ["Files.Read.All"]
const CLIENT_SORTS = new Set(["modified", "name", "size"])

const cache = new Map()
const inflight = new Map()
let epoch = 0

export function clearFilesSearchCache() {
  epoch += 1
  cache.clear()
  inflight.clear()
  resetCaps("search")
}
onSessionClear(clearFilesSearchCache)

export function filesSearchCacheSize() {
  return cache.size + inflight.size
}

function remember(key, value, nonce) {
  cache.delete(key)
  cache.set(key, { at: Date.now(), value, nonce })
  while (cache.size > MAX_ENTRIES) cache.delete(cache.keys().next().value)
}

const LOADING = Object.freeze({
  status: "loading",
  items: [],
  total: 0,
  moreAvailable: false,
  aggregations: null,
  typeCounts: null,
  sortApplied: false,
  clientSorted: false,
  clientFiltered: false,
  personApplied: false,
  personUnavailable: false,
  mineRung: null,
  rejected: false,
})

async function searchOnce(instance, account, params, from, size) {
  const folders = params.kind === "folders"
  const call = folders ? "folders" : "search"
  const { res, req } = await runLadder({
    domain: "search",
    accountKey: account.homeAccountId,
    call,
    build: (caps) => buildSearchRequest({ ...params, from, size, caps }),
    send: (body) =>
      graphPost(instance, account, { path: "/search/query", scopes: FILES, body, retry: 1 }),
    trials: searchTrials,
  })
  if (res.status !== STATUS.ready) {
    return {
      ...LOADING,
      status: res.status,
      httpStatus: res.httpStatus,
      code: res.code,
      error: res.error,
      detail: res.detail,
      call: res.call ?? call,
      rejected: Boolean(res.rejected),
    }
  }
  const container = res.data?.value?.[0]?.hitsContainers?.[0] ?? {}
  let items = (container.hits ?? []).map(normaliseHit).filter(Boolean)
  if (folders) items = items.map((it) => ({ ...it, kind: "folder", ext: "" }))
  const r0 = req?.requests?.[0] ?? {}
  return {
    ...LOADING,
    status: STATUS.ready,
    items,
    total: Number(container.total) || items.length,
    moreAvailable: Boolean(container.moreResultsAvailable),
    aggregations: container.aggregations ?? null,
    sortApplied: Boolean(r0.sortProperties),
  }
}

function recentParams(params, rung) {
  return {
    kind: "files",
    text: params.text ?? "",
    scope: [...(params.scope ?? []), mineKql(rung)],
    types: params.types ?? [],
    date: params.date ?? "",
    sort: params.sort || "modified",
  }
}

async function fetchMyMail(instance, account) {
  const res = await graphGet(instance, account, {
    path: "/me?$select=mail,userPrincipalName",
    scopes: ["User.Read"],
    retry: 1,
  })
  return res.status === STATUS.ready ? String(res.data?.mail ?? "") : ""
}

async function runQuery(instance, account, params, from, size, ids) {
  const accountKey = account.homeAccountId
  const fetchMail = () => fetchMyMail(instance, account)
  if (params.recent) {
    return walkRungs({
      accountKey,
      ids,
      fetchMail,
      attempt: (rung) => searchOnce(instance, account, recentParams(params, rung), from, size),
    })
  }
  if (params.person && params.kind !== "folders") {
    let rung = knownRung(accountKey, ids)
    if (!rung) {
      const probe = await ensureMineRung({
        accountKey,
        ids,
        fetchMail,
        attempt: (r) => searchOnce(instance, account, recentParams({}, r), 0, 1),
      })
      if (!probe.rung) return { ...LOADING, ...(probe.result ?? {}), items: [], mineRung: null }
      rung = probe.rung
    }
    if (!rung.value) return { ...LOADING, ...rootPending(ids) }
    const pc = personClauseFor(params.person, rung)
    const res = await searchOnce(
      instance,
      account,
      { ...params, personClause: pc.clause },
      from,
      size,
    )
    return {
      ...res,
      personApplied: pc.applied,
      personUnavailable: pc.unavailable,
      mineRung: rung.id,
    }
  }
  return searchOnce(instance, account, params, from, size)
}

function dedupe(items) {
  const seen = new Set()
  return items.filter((it) => {
    const k = `${it.driveId}::${it.itemId}`
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
}

function derive(value, params) {
  if (value.status !== STATUS.ready) return value
  let items = dedupe(value.items)
  const sortKey = CLIENT_SORTS.has(params.sort) ? params.sort : ""
  const clientSorted = Boolean(sortKey) && !value.sortApplied
  if (clientSorted) items = sortItems(items, sortKey, { foldersFirst: false })
  return {
    ...value,
    items,
    clientSorted,
    clientFiltered: typesNeedClientFilter(params.types),
    typeCounts: typeCounts({ aggregations: value.aggregations, items }),
  }
}

export function useFilesSearch(
  params,
  { nonce = 0, firstPage = FILES_PAGE.pageFirst, identity = null } = {},
) {
  const { instance, accounts } = useMsal()
  const account = accounts[0] ?? null
  const signedIn = isMsalConfigured && Boolean(account)
  const myDrive = useMyDrive({ nonce })
  const refreshed = useRefreshEdge(nonce)
  const paramsJson = params ? JSON.stringify(params) : ""
  const key = paramsJson && account ? `${account.homeAccountId}::${firstPage}::${paramsJson}` : ""
  const [state, setState] = useState({ key: "", value: LOADING })
  const [loadingMore, setLoadingMore] = useState(false)
  const seq = useRef(0)

  const upn = params?.upn || account?.username || ""
  const mail = identity?.mail
  const myRoot = identity?.myRoot || myDrive.webUrl || ""
  const myRootStatus = identity?.myRoot ? STATUS.ready : myDrive.status
  const ids = useMemo(
    () => ({
      upn,
      mail,
      myRoot,
      myRootStatus,
      myRootHttp: myDrive.httpStatus,
      myRootCode: myDrive.code,
      myRootDetail: myDrive.detail,
    }),
    [upn, mail, myRoot, myRootStatus, myDrive.httpStatus, myDrive.code, myDrive.detail],
  )
  const current = state.key === key ? state.value : null
  const waitDep = current?.waiting ? `${myRoot}|${myRootStatus}` : ""
  const readIds = useEffectEvent(() => ids)

  useEffect(() => {
    if (!signedIn || !key) return
    if (refreshed()) cache.delete(key)
    const hit = cache.get(key)
    if (hit && Date.now() - hit.at < TTL_MS) {
      const value = hit.value.nonce === nonce ? hit.value : { ...hit.value, nonce }
      setState((s) => (s.key === key && s.value === hit.value ? s : { key, value }))
      return
    }
    const mySeq = ++seq.current
    let alive = true
    const flightKey = `${key}::${nonce}::${waitDep}`
    let flight = inflight.get(flightKey)
    if (!flight) {
      const parsed = JSON.parse(paramsJson)
      const startedAt = epoch
      flight = runQuery(instance, account, parsed, 0, firstPage, readIds())
        .catch((e) => ({
          ...LOADING,
          status: STATUS.error,
          error: String(e?.message ?? e),
          detail: errorCause("graph", e),
          call: "search",
        }))
        .then((raw) => {
          const value = { ...derive(raw, parsed), nonce }
          if (value.status === STATUS.ready && startedAt === epoch) remember(key, value, nonce)
          return value
        })
        .finally(() => {
          if (inflight.get(flightKey) === flight) inflight.delete(flightKey)
        })
      inflight.set(flightKey, flight)
    }
    flight.then((value) => {
      if (!alive || mySeq !== seq.current) return
      setState({ key, value })
    })
    return () => {
      alive = false
    }
  }, [signedIn, key, paramsJson, nonce, refreshed, instance, account, firstPage, waitDep])

  const loadMore = useCallback(async () => {
    if (!current || current.status !== STATUS.ready || !current.moreAvailable || loadingMore) return
    if (current.items.length >= SEARCH_CAP) return
    setLoadingMore(true)
    const mySeq = seq.current
    const startedAt = epoch
    const parsed = JSON.parse(paramsJson)
    const size = Math.min(FILES_PAGE.pageNext, SEARCH_CAP - current.items.length)
    const page = await runQuery(instance, account, parsed, current.items.length, size, ids)
    setLoadingMore(false)
    if (mySeq !== seq.current || page.status !== STATUS.ready || startedAt !== epoch) return
    const value = {
      ...derive(
        {
          ...current,
          items: [...current.items, ...page.items],
          moreAvailable: page.moreAvailable,
          total: page.total || current.total,
        },
        parsed,
      ),
      nonce,
    }
    remember(key, value, nonce)
    setState({ key, value })
  }, [current, loadingMore, instance, account, key, paramsJson, nonce, ids])

  if (!signedIn)
    return {
      ...LOADING,
      status: STATUS.unauthenticated,
      key,
      loadMore,
      loadingMore: false,
      capReached: false,
      stale: null,
    }
  if (!key)
    return {
      ...LOADING,
      status: "idle",
      key,
      loadMore,
      loadingMore: false,
      capReached: false,
      stale: null,
    }
  const value = current ?? LOADING
  return {
    ...value,
    key,
    loadMore,
    loadingMore,
    capReached: value.items.length >= SEARCH_CAP,
    stale: !current && state.value.status === STATUS.ready ? state.value : null,
  }
}
