import { useSyncExternalStore } from "react"
import { getIsBrave, subscribeBrave } from "@/lib/brave"

export function useIsBrave() {
  return useSyncExternalStore(subscribeBrave, getIsBrave, () => false)
}
