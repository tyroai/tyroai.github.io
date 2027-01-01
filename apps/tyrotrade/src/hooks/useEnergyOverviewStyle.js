import { useSyncExternalStore } from "react"
import {
  DEFAULT_ENERGY_OVERVIEW_STYLE,
  readEnergyOverviewStyle,
  subscribeEnergyOverviewStyle,
} from "@/lib/energyOverviewStyle"

export function useEnergyOverviewStyle() {
  return useSyncExternalStore(
    subscribeEnergyOverviewStyle,
    readEnergyOverviewStyle,
    () => DEFAULT_ENERGY_OVERVIEW_STYLE,
  )
}
