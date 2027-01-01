import { useEffect, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { CONSENT_CODES, STATUS, graphGet, tokenDenied } from "@/lib/graph"
import { isMsalConfigured } from "@/lib/msal"
import { onSessionClear } from "@/lib/sessionCache"


const TTL_MS = 45_000

const cache = new Map()
const inflight = new Map()
const listeners = new Set()

let scopeUnavailable = false

export function presenceState(availability) {
  switch (availability) {
    case "Available":
    case "AvailableIdle":
      return "available"
    case "Busy":
    case "BusyIdle":
    case "DoNotDisturb":
      return "busy"
    case "Away":
    case "BeRightBack":
      return "away"
    default:
      return availability === "Offline" ? "offline" : null
  }
}

export function clearPresenceCache() {
  cache.clear()
  inflight.clear()
  scopeUnavailable = false
  notify()
}
onSessionClear(clearPresenceCache)

function notify() {
  for (const cb of listeners) cb()
}

export async function readPresence(instance, account, address) {
  const r = await graphGet(instance, account, {
    path: `/users/${encodeURIComponent(address)}/presence`,
    scopes: ["Presence.Read.All"],
    quiet: true,
  })
  if (r.status === STATUS.ready) return { state: presenceState(r.data?.availability) }
  if (tokenDenied(r)) {
    return CONSENT_CODES.test(r.error ?? "") ? { consent: false } : { skip: true }
  }
  if (!r.httpStatus || r.httpStatus === 429 || r.httpStatus >= 500) return { skip: true }
  return { state: null }
}

async function fetchPresence(instance, account, address) {
  try {
    if (scopeUnavailable) return
    const got = await readPresence(instance, account, address)
    if (got.consent === false) scopeUnavailable = true
    else if (!got.skip) cache.set(address, { state: got.state, at: Date.now() })
  } catch {
  } finally {
    inflight.delete(address)
    notify()
  }
}

export function usePresence(addresses) {
  const { instance, accounts } = useMsal()
  const account = accounts[0] ?? null
  const [, bump] = useState(0)

  const key = (addresses ?? [])
    .map((a) => (a || "").trim().toLowerCase())
    .filter(Boolean)
    .sort()
    .join("|")

  useEffect(() => {
    if (!isMsalConfigured || !account || !key) return
    const cb = () => bump((n) => n + 1)
    listeners.add(cb)
    const now = Date.now()
    for (const address of key.split("|")) {
      const hit = cache.get(address)
      if (hit && now - hit.at < TTL_MS) continue
      if (inflight.has(address)) continue
      inflight.set(address, fetchPresence(instance, account, address))
    }
    return () => listeners.delete(cb)
  }, [key, account, instance])

  const out = new Map()
  const now = Date.now()
  for (const address of key ? key.split("|") : []) {
    const hit = cache.get(address)
    if (hit && hit.state && now - hit.at < TTL_MS) out.set(address, hit.state)
  }
  return out
}
