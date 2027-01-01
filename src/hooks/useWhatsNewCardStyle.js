import { useCallback, useSyncExternalStore } from "react"
import {
  DEFAULT_WHATS_NEW_CARD_STYLE,
  readWhatsNewCardStyle,
  readWhatsNewMinimized,
  subscribeWhatsNewCardStyle,
  subscribeWhatsNewMinimized,
} from "@/lib/whatsNewCardStyle"

export function useWhatsNewCardStyle() {
  return useSyncExternalStore(
    subscribeWhatsNewCardStyle,
    readWhatsNewCardStyle,
    () => DEFAULT_WHATS_NEW_CARD_STYLE,
  )
}

export function useWhatsNewMinimized(surface = "desktop") {
  const get = useCallback(() => readWhatsNewMinimized(surface), [surface])
  return useSyncExternalStore(subscribeWhatsNewMinimized, get, get)
}
