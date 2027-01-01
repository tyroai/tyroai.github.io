import { useSyncExternalStore } from "react"
import {
  DEFAULT_MASCOT_SETTINGS,
  ORB_STYLE,
  readMascotSettings,
  subscribeMascotSettings,
} from "@/lib/orbStyle"

export const useOrbStyle = () => ORB_STYLE

export function useMascotSettings() {
  return useSyncExternalStore(
    subscribeMascotSettings,
    readMascotSettings,
    () => DEFAULT_MASCOT_SETTINGS,
  )
}
