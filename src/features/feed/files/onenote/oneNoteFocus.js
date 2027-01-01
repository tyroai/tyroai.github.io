import { onSessionClear } from "@/lib/sessionCache"

let focus = null
const listeners = new Set()
const emit = () => listeners.forEach((cb) => cb())

export const getOneNoteFocus = () => focus

export function setOneNoteFocus(next) {
  focus = next
  emit()
}

export function subscribeOneNoteFocus(cb) {
  listeners.add(cb)
  return () => listeners.delete(cb)
}

onSessionClear(() => setOneNoteFocus(null), "oneNoteFocus")
