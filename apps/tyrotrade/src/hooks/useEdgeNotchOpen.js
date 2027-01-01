import { useSyncExternalStore } from "react"
import { EDGE_NOTCH_FALLBACK, readEdgeNotchOpen, subscribeEdgeNotch } from "@/lib/edgeNotchState"

export function useEdgeNotchOpen() {
  return useSyncExternalStore(subscribeEdgeNotch, readEdgeNotchOpen, () => EDGE_NOTCH_FALLBACK)
}
