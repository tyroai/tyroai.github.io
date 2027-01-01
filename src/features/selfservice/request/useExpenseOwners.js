import { useEffect, useMemo, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { COMPANIES } from "@/data/hrValues"
import { fetchExpenseOwners } from "@/features/selfservice/lib/expenseOwnersApi"
import { ownersCache } from "@/features/selfservice/lib/expenseOwnersCache"
import { isMsalConfigured } from "@/lib/msal"

export function useExpenseOwners(enabled, me = null) {
  const { accounts } = useMsal()
  const account = accounts[0] ?? null
  const live = enabled && isMsalConfigured && Boolean(account)
  const key = account?.homeAccountId ?? ""
  const [state, setState] = useState(() => {
    const hit = live ? ownersCache.get(key) : undefined
    return hit
      ? { status: "ready", owners: hit }
      : { status: live ? "loading" : "ready", owners: [] }
  })

  useEffect(() => {
    if (!live || ownersCache.has(key)) return undefined
    let alive = true
    ownersCache
      .dedupe(key, (commit) =>
        fetchExpenseOwners(account).then((owners) => {
          commit(owners)
          return owners
        }),
      )
      .then((owners) => alive && setState({ status: "ready", owners }))
      .catch(() => alive && setState({ status: "error", owners: [] }))
    return () => {
      alive = false
    }
  }, [live, account, key])

  const self = account?.username ?? ""
  const name = String(me?.name ?? "").trim() || String(account?.name ?? "").trim()
  const code = String(me?.companyCode ?? "")
    .trim()
    .toUpperCase()
  const company = COMPANIES[code] ? code : ""
  return useMemo(() => ({ ...state, self, name, company }), [state, self, name, company])
}
