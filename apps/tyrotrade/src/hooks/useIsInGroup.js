import { useEffect, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { ensureMsalInitialized, isMsalConfigured } from "@/lib/msal"


export const UNKNOWN = "unknown"

const membershipCache = new Map()

export function clearGroupMembershipCache() {
  membershipCache.clear()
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
      try {
        await ensureMsalInitialized()
        const tokenResp = await instance.acquireTokenSilent({
          scopes: ["GroupMember.Read.All"],
          account,
        })
        const res = await fetch(
          "https://graph.microsoft.com/v1.0/me/checkMemberGroups",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${tokenResp.accessToken}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ groupIds: [groupId] }),
          },
        )
        if (cancelled) return
        if (!res.ok) {
          setResult(UNKNOWN)
          return
        }
        const json = await res.json()
        const isMember = Array.isArray(json.value) && json.value.includes(groupId)
        membershipCache.set(key, isMember)
        setResult(isMember)
      } catch {
        if (!cancelled) setResult(UNKNOWN)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [account?.homeAccountId, groupId])

  return result
}
