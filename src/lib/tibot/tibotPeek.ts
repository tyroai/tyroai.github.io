import { useSyncExternalStore } from "react"

export interface TibotPeek {
  assigned: number
  late: number
  waiting: number
  needsMe: number
}

let peek: TibotPeek | null = null
const listeners = new Set<() => void>()

export function setTibotPeek(next: TibotPeek | null) {
  const same =
    next === peek ||
    (next &&
      peek &&
      next.assigned === peek.assigned &&
      next.late === peek.late &&
      next.waiting === peek.waiting &&
      next.needsMe === peek.needsMe)
  if (same) return
  peek = next
  listeners.forEach((l) => l())
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

export function useTibotPeek(): TibotPeek | null {
  return useSyncExternalStore(
    subscribe,
    () => peek,
    () => null,
  )
}
