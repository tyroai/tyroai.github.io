import { useCallback, useEffect, useMemo, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { useIsAppAdmin } from "@/hooks/useAuthorizations"
import { useMyTeam } from "@/hooks/useMyTeam"
import { useTeamAs } from "@/hooks/useTeamAs"
import { errorCause } from "@/lib/errorCause"
import { isMsalConfigured } from "@/lib/msal"
import { fetchTeamLeave } from "@/lib/selfServiceTeamApi"
import { teamPeople } from "@/lib/selfServiceTeamQuery"
import { createSessionCache } from "@/lib/sessionCache"
import { warmTeamLeave } from "@/lib/teamLeaveWarm"
import { worstTeam } from "@/dev/worstCase/team"

const cache = createSessionCache({ ttlMs: 60 * 60 * 1000, name: "selfServiceTeam" })

const LOADING = { status: "loading", members: {}, failed: [] }
const NONE = { status: "none", members: {}, failed: [] }

export function clearSelfServiceTeamCache() {
  cache.clear()
}

function load(key, people, { force = false, interactive = false, direct = false, owner } = {}) {
  if (!force && cache.has(key)) return Promise.resolve(cache.get(key))
  return cache.dedupe(
    key,
    (commit) =>
      fetchTeamLeave(people, { interactive, direct, owner: force ? undefined : owner })
        .then((res) => ({ ...res, updatedAt: Date.now() }))
        .catch((err) => ({
          status: err?.kind === "denied" ? "denied" : "error",
          reason: /^HTTP /.test(err?.message ?? "") ? "role" : "consent",
          detail: err?.kind ? err.message : errorCause("erp", err),
          members: {},
          failed: [],
        }))
        .then((value) => {
          if (value.status === "ready" || value.status === "empty") commit(value)
          return value
        }),
    { share: !interactive },
  )
}

export function useSelfServiceTeam(enabled = true, requestedAs = null) {
  const { accounts } = useMsal()
  const account = accounts[0] ?? null
  const signedIn = isMsalConfigured && Boolean(account)
  const asUpn = useIsAppAdmin() === true ? requestedAs : null
  const mine = useMyTeam(enabled && signedIn && !asUpn)
  const other = useTeamAs(asUpn, enabled && signedIn && Boolean(asUpn))
  const team = asUpn ? other : mine
  const people = team.people
  const input = useMemo(() => teamPeople(people), [people])
  const key =
    signedIn && team.status === "ready" && input.length
      ? `${account.homeAccountId}|${input.map((p) => `${p.key}:${p.relation}`).join(",")}`
      : null
  const [state, setState] = useState(null)
  const [busy, setBusy] = useState(false)

  const owner = account?.homeAccountId
  const waiting = enabled && signedIn && !requestedAs && team.status === "loading"
  useEffect(() => {
    if (waiting) warmTeamLeave(owner)
  }, [waiting, owner])

  useEffect(() => {
    if (!enabled || !key) return undefined
    let alive = true
    load(key, input, { direct: Boolean(asUpn), owner }).then(
      (value) => alive && setState({ key, value }),
    )
    return () => {
      alive = false
    }
  }, [enabled, key, input, asUpn, owner])

  const run = useCallback(
    (opts) => {
      if (!key) return
      setBusy(true)
      load(key, input, { ...opts, direct: Boolean(asUpn) }).then((value) => {
        setState((prev) => (prev && prev.key !== key ? prev : { key, value }))
        setBusy(false)
      })
    },
    [key, input, asUpn],
  )

  const worst = import.meta.env.DEV ? worstTeam() : null
  const cached = key ? cache.get(key, { stale: true }) : null
  const leave = !key
    ? team.status === "loading"
      ? LOADING
      : NONE
    : state?.key === key
      ? state.value
      : (cached ?? LOADING)
  if (worst) return { ...worst, busy: false, refresh: () => {}, connect: () => {} }
  return {
    status: team.status,
    detail: team.detail,
    subject: asUpn ? (other.subject ?? null) : null,
    people,
    failed: team.failed,
    leave,
    busy,
    refresh: () => {
      if (team.failed.length) team.retry()
      run({ force: true })
    },
    connect: () => run({ force: true, interactive: true }),
  }
}
