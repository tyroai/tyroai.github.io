import { useCallback, useEffect, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { peekSelfService, pendingSelfService } from "@/hooks/useSelfService"
import { errorCause } from "@/lib/errorCause"
import { isMsalConfigured } from "@/lib/msal"
import { loadLeaveSummaryData } from "@/lib/leaveRecords"
import { createSessionCache } from "@/lib/sessionCache"

const cache = createSessionCache({ ttlMs: 6 * 60 * 60 * 1000, maxEntries: 1, name: "leaveSummary" })

export function peekLeaveSummary(account) {
  const key = account?.homeAccountId
  return key ? (cache.get(key) ?? null) : null
}

export function clearLeaveSummaryCache() {
  cache.clear()
}

export function loadLeaveSummary(account, { force = false, interactive = false } = {}) {
  const key = account.homeAccountId
  const full = peekSelfService(account)
  if (!force && full?.status === "ready") return Promise.resolve(full)
  if (!force && cache.has(key)) return Promise.resolve(cache.get(key))
  const failed = force ? undefined : cache.failure(key)
  if (failed) return Promise.resolve(failed.value)
  return cache.dedupe(
    key,
    (commit) => {
      const light = () =>
        loadLeaveSummaryData(account, { force: force || interactive }).then((data) => {
          const value = data.worker ? { status: "ready", data } : { status: "notFound", data: null }
          commit(value)
          return value
        })
      return Promise.resolve()
        .then(() => (force || interactive ? null : pendingSelfService(account)))
        .then((shared) => shared ?? light())
        .catch((err) => {
          const value = {
            status: err?.kind === "denied" ? "denied" : "error",
            detail: err?.kind ? err.message : errorCause("erp", err),
            data: null,
          }
          cache.fail(key, value)
          return value
        })
    },
    { share: !interactive },
  )
}

export function useLeaveSummary() {
  const { accounts } = useMsal()
  const account = accounts[0] ?? null
  const signedIn = isMsalConfigured && Boolean(account)
  const key = signedIn ? account.homeAccountId : null
  const [state, setState] = useState(null)

  const run = useCallback(
    (opts = {}) => {
      if (!signedIn) return
      const owner = account.homeAccountId
      loadLeaveSummary(account, opts).then((value) => setState({ key: owner, value }))
    },
    [account, signedIn],
  )

  useEffect(() => {
    run()
  }, [run])

  const current =
    key && state?.key === key
      ? state.value
      : { status: signedIn ? "loading" : "signedOut", data: null }
  return {
    ...current,
    connect: () => run({ force: true, interactive: true }),
    refresh: () => run({ force: true }),
  }
}
