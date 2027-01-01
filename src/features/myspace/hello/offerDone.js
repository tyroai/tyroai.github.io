import { useSyncExternalStore } from "react"

const KEY = "tyro-welcome-done-v1"
const EMPTY = new Set()

const dayOf = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`

function read() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null")
    return raw?.day === dayOf() && Array.isArray(raw.keys) ? new Set(raw.keys) : EMPTY
  } catch {
    return EMPTY
  }
}

let state = typeof window === "undefined" ? EMPTY : read()
const subs = new Set()

export function markOfferDone(doneKey) {
  if (!doneKey) return
  const fresh = read()
  if (fresh.has(doneKey)) return
  const keys = [...fresh, doneKey]
  try {
    localStorage.setItem(KEY, JSON.stringify({ day: dayOf(), keys }))
  } catch {
  }
  state = new Set(keys)
  for (const fn of subs) fn()
}

function subscribe(fn) {
  subs.add(fn)
  return () => subs.delete(fn)
}

const snapshot = () => {
  const fresh = read()
  if (fresh.size !== state.size || [...fresh].some((k) => !state.has(k))) state = fresh
  return state
}

export const useOfferDone = () => useSyncExternalStore(subscribe, snapshot, () => EMPTY)
