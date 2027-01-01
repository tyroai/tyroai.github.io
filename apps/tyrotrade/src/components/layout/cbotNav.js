import { CBOT_GROUPS, CBOT_PAGES } from "@/cbot/routes"
import { pageIcon } from "@/cbot/icons"
import { NONAGRO_SEARCH_PAGES } from "./nonagroNav"

export const CBOT_NAV_GROUPS = CBOT_GROUPS.map((g) => ({
  group: g.id,
  labelKey: g.labelKey,
  items: CBOT_PAGES.filter((p) => p.group === g.id).map((p) => ({
    id: p.id,
    labelKey: p.labelKey,
    tooltipKey: p.helpKey,
    icon: pageIcon(p.id),
    ready: true,
  })),
}))

export const CBOT_SEARCH_PAGES = CBOT_PAGES.map((p) => ({
  id: p.id,
  path: p.path,
  labelKey: p.labelKey,
  icon: pageIcon(p.id),
}))

const SHARED_IDS = new Set(["profile", "whats-new", "help"])

export function searchPagesFor(app, basePages) {
  const shared = basePages.filter((p) => SHARED_IDS.has(p.id))
  if (app === "cbot") return [...CBOT_SEARCH_PAGES, ...shared]
  if (app === "nonagro") return [...NONAGRO_SEARCH_PAGES, ...shared]
  return [...basePages, ...CBOT_SEARCH_PAGES, ...NONAGRO_SEARCH_PAGES]
}
