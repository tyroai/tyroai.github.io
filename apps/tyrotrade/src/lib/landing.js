import { PERMISSIONS, can, canOpenRoute } from "@/access"
import { CBOT_HOME } from "@/cbot/routes"
import { NONAGRO_HOME, NONAGRO_PAGES } from "@/nonagro/routes"

const TRADE_PAGES = [
  PERMISSIONS.EM_OVERVIEW_VIEW,
  PERMISSIONS.VESSELS_VIEW,
  PERMISSIONS.FIXED_COSTS_VIEW,
  PERMISSIONS.DATA_VIEW,
]

export function energyHomeFor(access) {
  return NONAGRO_PAGES.find((page) => canOpenRoute(access, page.id))?.path ?? NONAGRO_HOME
}

export function homePathFor(access) {
  if (access.isAdmin || TRADE_PAGES.some((p) => can(access, p))) return "/dashboard"
  if (can(access, PERMISSIONS.NONAGRO_VIEW)) return energyHomeFor(access)
  if (can(access, PERMISSIONS.CBOT_VIEW)) return CBOT_HOME
  return "/dashboard"
}

let landed = false
export const hasLanded = () => landed
export const markLanded = () => {
  landed = true
}
