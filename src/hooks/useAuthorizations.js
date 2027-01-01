import { useCallback, useEffect, useMemo, useState } from "react"
import { useMsal } from "@azure/msal-react"
import {
  countOpenRequests,
  fetchMyAuthorization,
  fetchAuthorizations,
  fetchMyOpenRequests,
  fetchRequests,
} from "@/lib/authorizations"
import { ensureMsalInitialized, isMsalConfigured, msalInstance } from "@/lib/msal"
import { errorCause } from "@/lib/errorCause"
import { APP_LOCK } from "@/lib/appLockPolicy"
import { catalogNameKey } from "@/lib/agentName"
import { onSessionClear } from "@/lib/sessionCache"
import { AUTHZ_MEMO, forget, recall, remember } from "./authzMemo"


export const UNKNOWN = "unknown"

const rowCache = new Map()

const inflight = new Map()

function inflightRow(key) {
  const existing = inflight.get(key)
  if (existing) return existing
  const promise = fetchMyAuthorization().finally(() => inflight.delete(key))
  inflight.set(key, promise)
  return promise
}

export function clearAdminCache() {
  rowCache.clear()
  inflight.clear()
}
onSessionClear(clearAdminCache)

function activeUpn() {
  if (!isMsalConfigured) return null
  const account = msalInstance.getActiveAccount() ?? msalInstance.getAllAccounts()[0] ?? null
  return account?.username ?? null
}

export function useMyAuthorizationRow() {
  const { accounts } = useMsal()
  const account = accounts[0]
  const key = account?.homeAccountId ?? null
  const upn = activeUpn()
  const cached = key ? rowCache.get(key) : undefined
  const [resolved, setResolved] = useState({ key: null, value: undefined })

  useEffect(() => {
    if (!upn || !key) return
    if (rowCache.get(key) !== undefined) return
    const failed = recall("rowFail", key, AUTHZ_MEMO.rowFail)
    if (failed !== undefined) {
      setResolved({ key, value: UNKNOWN, detail: failed })
      return
    }
    let cancelled = false
    ;(async () => {
      try {
        await ensureMsalInitialized()
        const row = await inflightRow(key)
        rowCache.set(key, row ?? null)
        if (!cancelled) setResolved({ key, value: row ?? null })
      } catch (err) {
        const detail = errorCause("dataverse", err)
        remember("rowFail", key, detail)
        if (!cancelled) setResolved({ key, value: UNKNOWN, detail })
      }
    })()
    return () => {
      cancelled = true
    }
  }, [key, upn])

  if (!upn || !key) return { state: "anonymous", row: null }
  const value = cached !== undefined ? cached : resolved.key === key ? resolved.value : undefined
  if (value === undefined) return { state: "pending", row: null }
  if (value === UNKNOWN) return { state: "unknown", row: null, detail: resolved.detail ?? null }
  return { state: "ready", row: value }
}

export function useIsAppAdmin() {
  const { state, row } = useMyAuthorizationRow()
  if (state === "anonymous") return false
  if (state === "pending") return undefined
  if (state === "unknown") return UNKNOWN
  return row?.isAdmin === true
}

export function useAppAdminFailure() {
  const { state, detail } = useMyAuthorizationRow()
  return state === "unknown" ? (detail ?? null) : null
}

export function useAppLock() {
  const { state, row } = useMyAuthorizationRow()
  return useMemo(() => {
    const off = { enabled: false, ready: true, isLocked: () => false }
    if (!APP_LOCK.enabled) return off
    if (state === "pending" || state === "unknown") {
      return { enabled: true, ready: state !== "pending", isLocked: () => false }
    }
    if (state === "ready" && APP_LOCK.adminBypass && row?.isAdmin === true) return off
    const allowed = new Set((state === "ready" ? (row?.apps ?? []) : []).map(catalogNameKey))
    return {
      enabled: true,
      ready: true,
      isLocked: (name) => !allowed.has(catalogNameKey(name)),
    }
  }, [state, row])
}

export function useAuthorizationData(enabled) {
  const upn = activeUpn()
  const [state, setState] = useState(() => {
    const kept = recall("admin", upn, AUTHZ_MEMO.admin)
    return kept
      ? { status: "ready", ...kept, error: null }
      : { status: "idle", authorizations: [], requests: [], error: null, fetchedAt: null }
  })

  const load = useCallback(
    async ({ useMemo: fromMemo = false } = {}) => {
      const kept = fromMemo ? recall("admin", upn, AUTHZ_MEMO.admin) : undefined
      if (kept) {
        setState((s) =>
          s.fetchedAt === kept.fetchedAt ? s : { status: "ready", ...kept, error: null },
        )
        return
      }
      setState((s) => ({ ...s, status: "loading", error: null }))
      try {
        await ensureMsalInitialized()
        const [authorizations, requests] = await Promise.all([
          fetchAuthorizations(),
          fetchRequests(),
        ])
        const fetchedAt = Date.now()
        remember("admin", upn, { authorizations, requests, fetchedAt })
        setState({
          status: "ready",
          authorizations,
          requests,
          error: null,
          fetchedAt,
        })
      } catch (err) {
        setState((s) => ({ ...s, status: "error", error: err }))
      }
    },
    [upn],
  )

  useEffect(() => {
    if (!enabled) return
    load({ useMemo: true })
  }, [enabled, load])

  const reload = useCallback(() => load(), [load])
  return { ...state, reload }
}

export function useMyPendingRequests(enabled) {
  const { accounts } = useMsal()
  const account = accounts[0]
  const key = account?.homeAccountId ?? null
  const upn = activeUpn()
  const [state, setState] = useState({ key: null, rows: null })

  const load = useCallback(
    async ({ useMemo: fromMemo = false } = {}) => {
      if (!enabled || !upn || !key) return
      const kept = fromMemo ? recall("mine", key, AUTHZ_MEMO.mine) : undefined
      if (kept) {
        setState((s) => (s.key === key && s.rows === kept ? s : { key, rows: kept }))
        return
      }
      try {
        await ensureMsalInitialized()
        const list = await fetchMyOpenRequests(upn)
        remember("mine", key, list)
        setState({ key, rows: list })
      } catch {
        setState({ key, rows: [] })
      }
    },
    [enabled, upn, key],
  )

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      if (cancelled) return
      await load({ useMemo: true })
    })()
    return () => {
      cancelled = true
    }
  }, [load])

  const rows = state.key === key ? state.rows : null

  const byApp = useMemo(() => {
    const m = new Map()
    for (const r of rows ?? []) m.set(catalogNameKey(r.app), r)
    return m
  }, [rows])

  const isPending = useCallback((name) => byApp.has(catalogNameKey(name)), [byApp])

  const getRequest = useCallback((name) => byApp.get(catalogNameKey(name)) ?? null, [byApp])

  const markPending = useCallback(
    (name, row) => {
      const app = (name ?? "").trim()
      if (!app) return
      const entry = row ?? {
        id: null,
        upn: upn ?? "",
        app,
        isCompleted: false,
        createdOn: null,
        userNote: "",
        adminNote: "",
      }
      forget("mine")
      setState((s) => {
        const next = (s.key === key ? (s.rows ?? []) : []).filter(
          (r) => catalogNameKey(r.app) !== catalogNameKey(app),
        )
        return { key, rows: [entry, ...next] }
      })
    },
    [key, upn],
  )

  const refresh = useCallback(() => load(), [load])
  return { isPending, getRequest, markPending, refresh }
}

let requestCountNonce = 0
const requestCountListeners = new Set()

export function bumpRequestCount() {
  requestCountNonce += 1
  for (const fn of requestCountListeners) fn()
}

export function useOpenRequestCount() {
  const isAdmin = useIsAppAdmin()
  const [count, setCount] = useState(0)
  const [nonce, setNonce] = useState(requestCountNonce)

  useEffect(() => {
    const onBump = () => setNonce(requestCountNonce)
    requestCountListeners.add(onBump)
    return () => {
      requestCountListeners.delete(onBump)
    }
  }, [])

  useEffect(() => {
    if (isAdmin !== true) return undefined
    const memoKey = `${activeUpn()}|${nonce}`
    const kept = recall("count", memoKey, AUTHZ_MEMO.count)
    if (kept !== undefined) {
      setCount(kept)
      return undefined
    }
    let cancelled = false
    ;(async () => {
      try {
        await ensureMsalInitialized()
        const n = await countOpenRequests()
        remember("count", memoKey, n)
        if (!cancelled) setCount(n)
      } catch {
        if (!cancelled) setCount(0)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [isAdmin, nonce])

  return isAdmin === true ? count : 0
}
