import { useEffect, useMemo, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { pickCompany, toCompany } from "@/lib/hrCompany"
import { readCompanyService } from "@/lib/hrService"
import { isMsalConfigured } from "@/lib/msal"
import { createSessionCache } from "@/lib/sessionCache"

const cache = createSessionCache({ name: "hrCompany" })

export function clearHrCompanyCache() {
  cache.clear()
}

export async function fetchHrCompany({ personnel = "", addresses = [] } = {}) {
  const srv = await readCompanyService(addresses)
  if (!srv) throw new Error("görevli · unavailable")
  return pickCompany(srv.rows.map(toCompany), {
    personnel: String(personnel ?? "").trim() || srv.personnel,
    addresses,
  })
}

function load(key, query) {
  if (cache.has(key)) return Promise.resolve(cache.get(key))
  return cache.dedupe(key, (commit) =>
    fetchHrCompany(query)
      .then((value) => {
        commit(value)
        return value
      })
      .catch(() => null),
  )
}

export function useHrCompany({ personnel = "", addresses = [], enabled = true } = {}) {
  const { accounts } = useMsal()
  const account = accounts[0] ?? null
  const ids = useMemo(
    () =>
      [...new Set((addresses ?? []).filter(Boolean).map((a) => String(a).trim().toLowerCase()))]
        .filter(Boolean)
        .sort(),
    [addresses],
  )
  const number = String(personnel ?? "").trim()
  const key =
    enabled && isMsalConfigured && account && (number || ids.length)
      ? `${account.homeAccountId}|${number}|${ids.join(",")}`
      : null
  const [state, setState] = useState(null)

  useEffect(() => {
    if (!key || cache.has(key)) return undefined
    let alive = true
    const [, p, joined] = key.split("|")
    load(key, { personnel: p, addresses: joined ? joined.split(",") : [] }).then(
      (value) => alive && setState({ key, value }),
    )
    return () => {
      alive = false
    }
  }, [key])

  if (!key) return { status: "idle", company: null }
  if (cache.has(key)) return { status: "ready", company: cache.get(key) }
  return state?.key === key
    ? { status: "ready", company: state.value }
    : { status: "loading", company: null }
}
