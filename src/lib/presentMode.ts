import { useSyncExternalStore } from "react"

const KEY = "tyro-present-mode-v1"

function read(): boolean {
  try {
    return sessionStorage.getItem(KEY) === "1"
  } catch {
    return false
  }
}

let on = typeof window === "undefined" ? false : read()
const subs = new Set<() => void>()

function apply() {
  if (typeof document === "undefined") return
  document.documentElement.toggleAttribute("data-present", on)
}

apply()

export function setPresentMode(next: boolean) {
  if (next === on) return
  on = next
  try {
    if (on) sessionStorage.setItem(KEY, "1")
    else sessionStorage.removeItem(KEY)
  } catch {
  }
  apply()
  for (const fn of subs) fn()
}

export const presentModeOn = (): boolean => on

function subscribe(fn: () => void) {
  subs.add(fn)
  return () => {
    subs.delete(fn)
  }
}

export const usePresentMode = (): boolean =>
  useSyncExternalStore(
    subscribe,
    () => on,
    () => false,
  )
