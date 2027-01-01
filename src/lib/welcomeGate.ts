import { useSyncExternalStore } from "react"

let open = false
const subs = new Set<() => void>()

export function setWelcomeOpen(value: boolean): void {
  if (open === value) return
  open = value
  for (const fn of subs) fn()
}

function subscribe(fn: () => void): () => void {
  subs.add(fn)
  return () => {
    subs.delete(fn)
  }
}

export function useWelcomeOpen(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => open,
    () => false,
  )
}
