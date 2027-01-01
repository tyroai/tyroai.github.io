import { useEffect, useState } from "react"
import { fetchCelebrations, narrowToToday } from "@/lib/celebrations"
import { STATUS } from "@/lib/graph"
import { msalInstance } from "@/lib/msal"
import { onSessionClear, PERSONAL_STORAGE } from "@/lib/sessionCache"

const KEY = PERSONAL_STORAGE.celebrations.key
const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString()
const VERSION = 2

function ownerHash(identity) {
  let h = 5381
  const s = String(identity || "")
  for (let i = 0; i < s.length; i += 1) h = ((h << 5) + h + s.charCodeAt(i)) | 0
  return (h >>> 0).toString(36)
}

function currentOwner() {
  return ownerHash(msalInstance.getActiveAccount()?.username ?? "")
}

function readStored(now) {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const snap = JSON.parse(raw)
    if (snap?.v !== VERSION) return null
    if (snap.owner !== currentOwner()) return null
    if (!Array.isArray(snap.birthdays) || !Array.isArray(snap.anniversaries)) return null
    if (!Array.isArray(snap.joiners)) return null
    if (!sameDay(snap.at, now)) return null
    return {
      status: STATUS.ready,
      birthdays: snap.birthdays,
      anniversaries: snap.anniversaries,
      joiners: snap.joiners,
    }
  } catch {
    return null
  }
}

function writeStored(data, now) {
  if (data?.status !== STATUS.ready) return
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        v: VERSION,
        owner: currentOwner(),
        at: now,
        birthdays: data.birthdays ?? [],
        anniversaries: data.anniversaries ?? [],
        joiners: data.joiners ?? [],
      }),
    )
  } catch {
  }
}

let cache = null

export function clearCelebrationsCache() {
  cache = null
  try {
    localStorage.removeItem(KEY)
  } catch {
  }
}
onSessionClear(clearCelebrationsCache)

export function primeCelebrations() {
  if (cache) return
  const now = Date.now()
  const stored = readStored(now)
  if (stored) {
    cache = { promise: Promise.resolve(stored), data: stored }
    return
  }
  cache = { promise: fetchCelebrations(now), data: null }
  cache.promise.then((data) => {
    if (cache) cache.data = data
    writeStored(data, now)
  })
}

export function useCelebrations() {
  const [state, setState] = useState(() => cache?.data ?? { status: "loading" })

  useEffect(() => {
    let alive = true
    primeCelebrations()
    cache.promise.then((data) => {
      if (alive) setState(data)
    })
    return () => {
      alive = false
    }
  }, [])

  return state.status === STATUS.ready ? narrowToToday(state) : state
}

export { STATUS }
