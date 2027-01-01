import { onSessionClear } from "@/lib/sessionCache"
let entry = null
const listeners = new Set()

export function getRmEntry() {
  return entry
}

export function setRmEntry(next) {
  entry = next
  for (const fn of listeners) fn(entry)
}

export function subscribeRm(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

const cleanups = new Set()

export function onRmClear(fn) {
  cleanups.add(fn)
}

export function clearRmCache() {
  setRmEntry(null)
  for (const fn of cleanups) fn()
}
onSessionClear(clearRmCache)
