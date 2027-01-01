import { useEffect, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { ensureMsalInitialized, isMsalConfigured } from "@/lib/msal"


const TTL_MS = 45_000

const cache = new Map()
const inflight = new Map()
const listeners = new Set()

let scopeUnavailable = false

const PRESENCE_PATH = (address) =>
  `https://graph.microsoft.com/v1.0/users/${encodeURIComponent(address)}/presence`

function toState(availability) {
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

function notify() {
  for (const cb of listeners) cb()
}

async function fetchPresence(instance, account, address) {
  try {
    if (scopeUnavailable) return
    await ensureMsalInitialized()
    let token
    try {
      token = await instance.acquireTokenSilent({ scopes: ["Presence.Read.All"], account })
    } catch (err) {
      if (/interaction_required|consent_required|login_required|invalid_grant/.test(err?.errorCode ?? "")) {
        scopeUnavailable = true
      }
      return
    }
    const res = await fetch(PRESENCE_PATH(address), {
      headers: { Authorization: `Bearer ${token.accessToken}` },
    })
    if (res.status === 429 || res.status >= 500) return
    if (!res.ok) {
      cache.set(address, { state: null, at: Date.now() })
      return
    }
    const data = await res.json()
    cache.set(address, { state: toState(data?.availability), at: Date.now() })
  } catch {
  } finally {
    inflight.delete(address)
    notify()
  }
}

export function usePresence(addresses) {
  const { instance, accounts } = useMsal()
  const account = accounts[0] ?? null
  const [snapshot, setSnapshot] = useState(() => new Map())

  const key = (addresses ?? [])
    .map((a) => (a || "").trim().toLowerCase())
    .filter(Boolean)
    .sort()
    .join("|")

  useEffect(() => {
    if (!isMsalConfigured || !account || !key) return
    const rebuild = () => {
      const now = Date.now()
      const out = new Map()
      for (const address of key.split("|")) {
        const hit = cache.get(address)
        if (hit && hit.state && now - hit.at < TTL_MS) out.set(address, hit.state)
      }
      setSnapshot(out)
    }
    listeners.add(rebuild)
    const now = Date.now()
    for (const address of key.split("|")) {
      const hit = cache.get(address)
      if (hit && now - hit.at < TTL_MS) continue
      if (inflight.has(address)) continue
      inflight.set(address, fetchPresence(instance, account, address))
    }
    rebuild()
    return () => listeners.delete(rebuild)
  }, [key, account, instance])

  return snapshot
}
