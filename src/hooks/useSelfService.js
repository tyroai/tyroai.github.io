import { useCallback, useEffect, useRef, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { isMsalConfigured } from "@/lib/msal"
import { fetchSelfService } from "@/lib/selfServiceApi"
import { fetchSelfServiceRecord, replaceRecord } from "@/lib/selfServiceRecord"
import { createSessionCache, onSessionClear } from "@/lib/sessionCache"
import { readSelfService, saveSelfService } from "@/lib/selfServiceStore"
import { worstSelfService } from "@/dev/worstCase/selfService"

const TTL_MS = 60 * 60 * 1000
const cache = createSessionCache({ ttlMs: TTL_MS, maxEntries: 1, name: "selfService" })

const hydrated = new Set()
onSessionClear(() => hydrated.clear(), "selfServiceHydrate")

function hydrate(key) {
  if (!key || hydrated.has(key)) return
  hydrated.add(key)
  if (cache.get(key, { stale: true })) return
  const hit = readSelfService(key)
  if (hit?.value?.status === "ready") cache.set(key, hit.value, hit.at)
}

export function peekSelfService(account, { stale = false } = {}) {
  const key = account?.homeAccountId
  hydrate(key)
  return key ? (cache.get(key, { stale }) ?? null) : null
}

export function pendingSelfService(account) {
  const key = account?.homeAccountId
  return key ? (cache.pending(key) ?? null) : null
}

export function prefetchSelfService(account) {
  if (isMsalConfigured && account) load(account)
}

export function clearSelfServiceCache() {
  cache.clear()
}

function load(account, { force = false, interactive = false } = {}) {
  const key = account.homeAccountId
  hydrate(key)
  if (!force && cache.has(key)) return Promise.resolve(cache.get(key))
  const failed = force ? undefined : cache.failure(key)
  if (failed) return Promise.resolve(failed.value)
  return cache.dedupe(
    key,
    (commit) =>
      fetchSelfService(account, { interactive })
        .then((data) => {
          const updatedAt = Date.now()
          const value = data.worker
            ? { status: "ready", data, updatedAt }
            : { status: "notFound", data: null, updatedAt }
          if (commit(value) && value.status === "ready") saveSelfService(key, value, updatedAt)
          return value
        })
        .catch((err) => {
          const value = {
            status: err?.kind === "denied" ? "denied" : "error",
            data: null,
            detail: err?.message,
            busy: err?.kind === "busy",
            retryAfterMs: err?.retryAfterMs ?? null,
          }
          if (!value.busy) cache.fail(key, value)
          return value
        }),
    { share: !interactive },
  )
}

export function useSelfService() {
  const { accounts } = useMsal()
  const account = accounts[0] ?? null
  const signedIn = isMsalConfigured && Boolean(account)
  const key = signedIn ? account.homeAccountId : null
  const [state, setState] = useState(() => {
    hydrate(key)
    const last = key ? cache.get(key, { stale: true }) : undefined
    return last ? { key, value: last } : null
  })
  const [busy, setBusy] = useState(false)
  const retry = useRef({ timer: null, used: false })
  const runRef = useRef(null)
  useEffect(() => {
    const r = retry.current
    return () => clearTimeout(r.timer)
  }, [])

  const run = useCallback(
    (opts = {}) => {
      if (!signedIn) return
      const owner = account.homeAccountId
      setBusy(true)
      return load(account, opts).then((value) => {
        setState((prev) => {
          const keep =
            (opts.quiet || value.busy || value.status === "error") &&
            value.status !== "ready" &&
            prev?.key === owner &&
            prev.value.status === "ready"
          return keep
            ? { ...prev, pollFailed: true, pollDetail: value.detail }
            : { key: owner, value }
        })
        setBusy(false)
        const throttled =
          value.busy ||
          Object.values(value.data?.errors ?? {}).some((m) => /HTTP 429/.test(String(m)))
        if (!throttled) retry.current.used = false
        else if (!retry.current.used) {
          retry.current.used = true
          clearTimeout(retry.current.timer)
          retry.current.timer = setTimeout(
            () => runRef.current?.({ force: true, quiet: true }),
            Math.min(value.retryAfterMs ?? 5_000, 60_000),
          )
        }
        return !value.busy && value.status !== "error" && value.status !== "denied"
      })
    },
    [account, signedIn],
  )
  useEffect(() => {
    runRef.current = run
  }, [run])

  const refreshRecord = useCallback(
    async (kind, id) => {
      if (!signedIn) return
      const owner = account.homeAccountId
      let fresh
      try {
        fresh = await fetchSelfServiceRecord(kind, id)
      } catch {
        return
      }
      const latest = cache.get(owner, { stale: true })
      const data = latest?.status === "ready" ? replaceRecord(latest.data, kind, fresh) : null
      if (!data) return
      const value = { ...latest, data }
      cache.set(owner, value, latest.updatedAt)
      saveSelfService(owner, value, latest.updatedAt)
      setState((prev) =>
        prev?.key === owner && prev.value.status === "ready" ? { ...prev, value } : prev,
      )
    },
    [account, signedIn],
  )

  useEffect(() => {
    run()
  }, [run])

  const worst = import.meta.env.DEV ? worstSelfService() : null
  const current =
    worst ??
    (key && state?.key === key
      ? state.value
      : { status: signedIn ? "loading" : "signedOut", data: null })
  return {
    ...current,
    pollFailed: Boolean(key && state?.key === key && state.pollFailed),
    pollDetail: key && state?.key === key && state.pollFailed ? (state.pollDetail ?? null) : null,
    busy,
    refresh: () => run({ force: true }),
    poll: () => run({ force: true, quiet: true }),
    connect: () => run({ force: true, interactive: true }),
    refreshRecord,
  }
}
