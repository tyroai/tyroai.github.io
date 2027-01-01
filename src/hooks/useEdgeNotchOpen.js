import { useCallback, useSyncExternalStore } from "react"
import { edgeNotchFallback, readEdgeNotchOpen, subscribeEdgeNotch } from "@/lib/edgeNotchState"

export function useEdgeNotchOpen(scope = "pages") {
  const read = useCallback(() => readEdgeNotchOpen(scope), [scope])
  return useSyncExternalStore(subscribeEdgeNotch, read, () => edgeNotchFallback(scope))
}
