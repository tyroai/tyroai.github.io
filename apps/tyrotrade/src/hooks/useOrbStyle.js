import { useSyncExternalStore } from "react"
import {
  DEFAULT_MASCOT_SETTINGS,
  DEFAULT_ORB_STYLE,
  readMascotSettings,
  readOrbStyle,
  subscribeMascotSettings,
  subscribeOrbStyle,
} from "@/lib/orbStyle"

export function useOrbStyle() {
  return useSyncExternalStore(subscribeOrbStyle, readOrbStyle, () => DEFAULT_ORB_STYLE)
}

export function useMascotSettings() {
  return useSyncExternalStore(
    subscribeMascotSettings,
    readMascotSettings,
    () => DEFAULT_MASCOT_SETTINGS,
  )
}
