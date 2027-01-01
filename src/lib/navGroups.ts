export interface NavGroup {
  key: string
  ids: readonly string[]
}

export const NAV_GROUPS: readonly NavGroup[] = [
  { key: "nav.groupMain", ids: ["myspace", "feed", "find", "chat"] },
  { key: "nav.groupHr", ids: ["selfservice", "approvals", "tibot"] },
  { key: "nav.groupPlan", ids: ["plan", "todo"] },
]

export const GENERAL_PAGE_IDS: readonly string[] = NAV_GROUPS[0].ids

export const NO_NOTCH_PAGE_IDS: readonly string[] = [
  "profile",
  "security",
  "help",
  "whats-new",
  "plan",
]
