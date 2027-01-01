import { useSyncExternalStore } from "react"
import { DEFAULT_TRADE_DESIGN, readTradeDesign, subscribeTradeDesign } from "@/lib/tradeDesign"

export function useTradeDesign() {
  return useSyncExternalStore(subscribeTradeDesign, readTradeDesign, () => DEFAULT_TRADE_DESIGN)
}
