import { useEffect, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { isMsalConfigured } from "@/lib/msal"
import { STATUS, graphPost } from "@/lib/graph"
import { onSessionClear } from "@/lib/sessionCache"


export const UNKNOWN = "unknown"

const membershipCache = new Map()
const failures = new Map()

export function clearGroupMembershipCache() {
  membershipCache.clear()
  failures.clear()
}
onSessionClear(clearGroupMembershipCache)

export function checkMemberGroup(instance, account, groupId) {
  return graphPost(instance, account, {
    path: "/me/checkMemberGroups",
    scopes: ["GroupMember.Read.All"],
    body: { groupIds: [groupId] },
    quiet: true,
  })
}

function cacheKey(account, groupId) {
  return `${account?.homeAccountId ?? "anon"}::${groupId}`
}

export function useIsInGroup(groupId) {
  const { accounts, instance } = useMsal()
  const account = accounts[0]

  const [result, setResult] = useState(() => {
    if (!isMsalConfigured || !account) return false
    const claimGroups = account.idTokenClaims?.groups
    if (Array.isArray(claimGroups)) return claimGroups.includes(groupId)
    const cached = membershipCache.get(cacheKey(account, groupId))
    return cached === undefined ? undefined : cached
  })

  useEffect(() => {
    if (!isMsalConfigured || !account) {
      setResult(false)
      return
    }
    const claimGroups = account.idTokenClaims?.groups
    if (Array.isArray(claimGroups)) {
      setResult(claimGroups.includes(groupId))
      return
    }
    const key = cacheKey(account, groupId)
    const cached = membershipCache.get(key)
    if (cached !== undefined) {
      setResult(cached)
      return
    }

    let cancelled = false
    ;(async () => {
      const r = await checkMemberGroup(instance, account, groupId)
      if (cancelled) return
      if (r.status !== STATUS.ready) {
        failures.set(key, r.detail)
        setResult(UNKNOWN)
        return
      }
      const isMember = Array.isArray(r.data?.value) && r.data.value.includes(groupId)
      membershipCache.set(key, isMember)
      setResult(isMember)
    })()

    return () => {
      cancelled = true
    }
  }, [account?.homeAccountId, groupId])

  return result
}

export function useGroupFailure(groupId) {
  const { accounts } = useMsal()
  return failures.get(cacheKey(accounts[0], groupId)) ?? null
}
