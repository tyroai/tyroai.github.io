import { onSessionClear } from "@/lib/sessionCache"

let found = []
const listeners = new Set()
const emit = () => listeners.forEach((l) => l())

export function markRequestFound(kind, record) {
  if (!kind || !record) return
  found = [...found, { kind, at: Date.now(), id: record.id ?? null, number: record.number || null }]
  emit()
}

export function clearRequestStatus() {
  found = []
  emit()
}
onSessionClear(clearRequestStatus)

export const subscribeRequestStatus = (l) => {
  listeners.add(l)
  return () => listeners.delete(l)
}
export const requestStatusSnapshot = () => found

export function foundFor(list, kind, since) {
  const at = since instanceof Date ? since.getTime() : new Date(since ?? 0).getTime()
  return list.find((f) => f.kind === kind && f.at >= at) ?? null
}
