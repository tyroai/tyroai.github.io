import { useEffect, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { ensureMsalInitialized, isMsalConfigured } from "@/lib/msal"


const cache = new Map()
const inflight = new Map()
const listeners = new Set()

let scopeUnavailable = false

const PHOTO_PATH = (address) =>
  `https://graph.microsoft.com/v1.0/users/${encodeURIComponent(address)}/photos/48x48/$value`

export function clearPeoplePhotoCache() {
  cache.clear()
  inflight.clear()
  scopeUnavailable = false
  notify()
}

function notify() {
  for (const cb of listeners) cb()
}

async function fetchPhoto(instance, account, address) {
  try {
    if (scopeUnavailable) {
      cache.set(address, null)
      return
    }
    await ensureMsalInitialized()
    let token
    try {
      token = await instance.acquireTokenSilent({ scopes: ["User.ReadBasic.All"], account })
    } catch (err) {
      if (/interaction_required|consent_required|login_required|invalid_grant/.test(err?.errorCode ?? "")) {
        scopeUnavailable = true
        cache.set(address, null)
      }
      return
    }
    const res = await fetch(PHOTO_PATH(address), {
      headers: { Authorization: `Bearer ${token.accessToken}` },
    })
    if (res.status === 429 || res.status >= 500) return
    if (!res.ok) {
      cache.set(address, null)
      return
    }
    const blob = await res.blob()
    const dataUrl = await new Promise((resolve) => {
      const reader = new FileReader()
      reader.onloadend = () =>
        resolve(typeof reader.result === "string" ? reader.result : null)
      reader.onerror = () => resolve(null)
      reader.readAsDataURL(blob)
    })
    cache.set(address, dataUrl)
  } catch {
  } finally {
    inflight.delete(address)
    notify()
  }
}

export function usePeoplePhotos(addresses) {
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
    for (const address of key.split("|")) {
      if (cache.has(address) || inflight.has(address)) continue
      inflight.set(address, fetchPhoto(instance, account, address))
    }
    return () => listeners.delete(cb)
  }, [key, account, instance])

  const out = new Map()
  for (const address of key ? key.split("|") : []) {
    const hit = cache.get(address)
    if (hit) out.set(address, hit)
  }
  return out
}
