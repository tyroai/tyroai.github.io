import { peekSelfService, pendingSelfService } from "@/hooks/useSelfService"
import { createSessionCache } from "@/lib/sessionCache"
import { fetchLeaveSummary } from "@/lib/selfServiceApi"

const cache = createSessionCache({ ttlMs: 6 * 3600_000, maxEntries: 1, name: "leaveRecords" })

export function loadLeaveSummaryData(account, { force = false } = {}) {
  const key = account?.homeAccountId
  if (!key) return Promise.reject(new Error("no account"))
  if (!force && cache.has(key)) return Promise.resolve(cache.get(key))
  const failed = force ? undefined : cache.failure(key)
  if (failed) return Promise.reject(failed.value)
  return cache.dedupe(
    key,
    (commit) =>
      fetchLeaveSummary(account).then(
        (data) => {
          if (!data?.failed?.length) commit(data)
          return data
        },
        (err) => {
          cache.fail(key, err)
          throw err
        },
      ),
    { share: !force },
  )
}

export function loadLeaveRecords(account) {
  if (!account?.homeAccountId) return Promise.resolve(null)
  const leavesOf = (full) =>
    full?.status === "ready" && Array.isArray(full.data?.leaves) ? full.data.leaves : null
  const fresh = leavesOf(peekSelfService(account))
  if (fresh) return Promise.resolve(fresh)
  return Promise.resolve()
    .then(() => pendingSelfService(account))
    .catch(() => null)
    .then((full) => leavesOf(full) ?? loadLeaveSummaryData(account).then((d) => d?.leaves))
    .then((leaves) => (Array.isArray(leaves) ? leaves : null))
    .catch(() => null)
}
