import { useSyncExternalStore } from "react"
import { DEFAULT_TRADE_DESIGN, readTradeDesign, subscribeTradeDesign } from "@/lib/tradeDesign"

/** Trade sayfalarının seçili tasarımı ("new" · "classic"); depo değişince yeniden çizer. */
export function useTradeDesign() {
  return useSyncExternalStore(subscribeTradeDesign, readTradeDesign, () => DEFAULT_TRADE_DESIGN)
}
