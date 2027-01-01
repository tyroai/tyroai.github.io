import { fold } from "@/lib/fold"

export const CATALOG_GROUPS = [
  {
    id: "day",
    ids: ["brief", "focus", "planner", "focus-window", "focus-timer", "horizon"],
  },
  {
    id: "time",
    ids: ["next-meeting", "rhythm", "world-clock", "holiday", "travel", "outcomes"],
  },
  {
    id: "mail",
    ids: ["pending-mail", "saved-search", "onenote", "sticky"],
  },
  { id: "team", ids: ["team-today", "leave-balance", "requests", "rm-pulse"] },
  {
    id: "tibot",
    ids: ["tibot-rings", "tibot-summary", "tibot-rhythm", "tibot-intro"],
  },
  { id: "markets", ids: ["market", "tyro-fx", "trader", "report-day", "region-weather"] },
  {
    id: "ambient",
    ids: [
      "tyro-welcome",
      "tyro-kadran",
      "ask",
      "help",
      "tyro-radio-stage",
      "tyro-radio-disc",
      "tyro-translate",
    ],
  },
] as const

export type CatalogGroupId = (typeof CATALOG_GROUPS)[number]["id"]

const GROUP_OF: Record<string, CatalogGroupId> = Object.fromEntries(
  CATALOG_GROUPS.flatMap((g) => g.ids.map((id) => [id, g.id])),
)

export const groupOf = (id: string): CatalogGroupId => GROUP_OF[id] ?? "day"

const foldAll = (s: string) =>
  fold(s)
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")

export function searchCatalog(
  ids: readonly string[],
  query: string,
  textOf: (id: string) => string,
): string[] {
  const words = foldAll(query).split(/\s+/).filter(Boolean)
  if (!words.length) return [...ids]
  return ids.filter((id) => {
    const hay = foldAll(textOf(id))
    return words.every((w) => hay.includes(w))
  })
}

export function groupCatalog(ids: readonly string[]): { id: CatalogGroupId; ids: string[] }[] {
  const order = new Map<string, number>()
  CATALOG_GROUPS.forEach((g) => g.ids.forEach((id, i) => order.set(id, i)))
  return CATALOG_GROUPS.map((g) => ({
    id: g.id,
    ids: ids
      .filter((id) => groupOf(id) === g.id)
      .sort((a, b) => (order.get(a) ?? 99) - (order.get(b) ?? 99)),
  })).filter((g) => g.ids.length)
}
