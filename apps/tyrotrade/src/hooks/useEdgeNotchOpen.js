import { useSyncExternalStore } from "react"
import { EDGE_NOTCH_FALLBACK, readEdgeNotchOpen, subscribeEdgeNotch } from "@/lib/edgeNotchState"

/** Çentik açık mı (kullanıcı tercihi, bu tarayıcıda; bkz. `edgeNotchState`). */
export function useEdgeNotchOpen() {
  return useSyncExternalStore(subscribeEdgeNotch, readEdgeNotchOpen, () => EDGE_NOTCH_FALLBACK)
}
