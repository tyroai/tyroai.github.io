import { useSyncExternalStore } from "react"
import { isSessionExpired, subscribeSession } from "@/lib/sessionHealth"

export function useSessionExpired() {
  return useSyncExternalStore(subscribeSession, isSessionExpired, () => false)
}
