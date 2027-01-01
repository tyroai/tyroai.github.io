import { useSyncExternalStore } from "react"
import { getRadioState, subscribeRadio } from "@/lib/radioPlayer"

export function useRadioPlayer() {
  return useSyncExternalStore(subscribeRadio, getRadioState, getRadioState)
}
