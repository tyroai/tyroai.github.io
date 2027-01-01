import { CBOT_PAGES } from "@/cbot/routes"
import { NONAGRO_PAGES } from "@/nonagro/routes"

export const PAGE_LABEL_KEY = {
  dashboard: "nav.dashboard",
  chat: "nav.chat",
  profile: "profile.title",
  "whats-new": "whatsNew.title",
  notifications: "notif.title",
  security: "nav.security",
  definitions: "nav.definitions",
  help: "nav.help",
  vessels: "nav.vessels",
  "em-overview": "nav.emOverview",
  data: "nav.data",
  "fixed-costs": "nav.fixedCosts",
  ...Object.fromEntries(CBOT_PAGES.map((p) => [p.id, p.labelKey])),
  ...Object.fromEntries(NONAGRO_PAGES.map((p) => [p.id, p.labelKey])),
}
