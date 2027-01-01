
import { catalogNameKey } from "./agentName"

const normalise = catalogNameKey

export const DEFAULT_FIRST_AGENTS = ["tyroOffice", "tyroTrader"]

export function applyDefaultOrder(items, preferred = DEFAULT_FIRST_AGENTS) {
  if (!items?.length) return items
  if (items.some((i) => Number.isFinite(i.sortOrder))) return items
  const rank = new Map(preferred.map((name, i) => [normalise(name), i]))
  const at = (item) => rank.get(normalise(item.name)) ?? Number.MAX_SAFE_INTEGER
  return [...items].sort((a, b) => at(a) - at(b))
}
