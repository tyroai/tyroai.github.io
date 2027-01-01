import { useSyncExternalStore } from "react"
import { pwaSnapshot, subscribePwa } from "@/lib/pwaInstall"

export function usePwaInstall() {
  return useSyncExternalStore(subscribePwa, pwaSnapshot, pwaSnapshot)
}
