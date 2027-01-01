import { useSyncExternalStore } from "react"

export interface StickyPeek {
  count: number
  top: { id: string; color: string }[]
}

let peek: StickyPeek | null = null
const listeners = new Set<() => void>()

export function setStickyPeek(next: StickyPeek | null) {
  const same =
    next === peek ||
    (next &&
      peek &&
      next.count === peek.count &&
      next.top.length === peek.top.length &&
      next.top.every((x, i) => x.id === peek!.top[i].id && x.color === peek!.top[i].color))
  if (same) return
  peek = next
  listeners.forEach((l) => l())
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

export const currentStickyPeek = (): StickyPeek | null => peek

export function useStickyPeek(): StickyPeek | null {
  return useSyncExternalStore(
    subscribe,
    () => peek,
    () => null,
  )
}

export function useStickyCount(): number | null {
  return useStickyPeek()?.count ?? null
}
