import { useSyncExternalStore } from "react"

let top = null
const subs = new Set()

export function setStackTop(id) {
  if (id === top) return
  top = id
  for (const fn of subs) fn()
}

function subscribe(fn) {
  subs.add(fn)
  return () => subs.delete(fn)
}

export const useStackTop = () =>
  useSyncExternalStore(
    subscribe,
    () => top,
    () => null,
  )
