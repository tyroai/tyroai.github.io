import { useEffect, useMemo, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { isMsalConfigured } from "@/lib/msal"
import { createSessionCache } from "@/lib/sessionCache"
import { readTeamDatesService } from "@/lib/hrService"
import { teamDatesFrom } from "@/lib/teamOccasions"
import { worstTeamDates } from "@/dev/worstCase/team"

const EMPTY = Object.freeze({})
const cache = createSessionCache({ name: "teamDates" })

export function clearTeamDatesCache() {
  cache.clear()
}

async function fetchTeamDates(addresses) {
  const srv = await readTeamDatesService(addresses)
  if (!srv) throw new Error("görevli · unavailable")
  return teamDatesFrom(srv)
}

function load(key, addresses) {
  if (cache.has(key)) return Promise.resolve(cache.get(key))
  return cache.dedupe(key, (commit) =>
    fetchTeamDates(addresses)
      .then((value) => {
        commit(value)
        return value
      })
      .catch(() => EMPTY),
  )
}

export function useTeamDates(people, enabled = true) {
  const { accounts } = useMsal()
  const account = accounts[0] ?? null
  const addresses = useMemo(
    () =>
      [...new Set((people ?? []).flatMap((p) => [p.address, p.upn]).filter(Boolean))]
        .map((a) => a.toLowerCase())
        .sort(),
    [people],
  )
  const key =
    enabled && isMsalConfigured && account && addresses.length
      ? `${account.homeAccountId}|${addresses.join(",")}`
      : null
  const [state, setState] = useState(null)

  useEffect(() => {
    if (!key) return undefined
    let alive = true
    load(key, key.slice(key.indexOf("|") + 1).split(",")).then(
      (value) =>
        alive &&
        setState((prev) => (prev?.key === key && prev.value === value ? prev : { key, value })),
    )
    return () => {
      alive = false
    }
  }, [key])

  const worst = import.meta.env.DEV ? worstTeamDates() : null
  if (worst) return worst
  if (!key) return EMPTY
  return state?.key === key ? state.value : (cache.get(key) ?? EMPTY)
}
