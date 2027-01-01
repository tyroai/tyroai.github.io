import { CHANGELOG_INDEX } from "@/data/changelogIndex"
import { hasIdIn, latestIdIn, sinceIn, visibleIn } from "@/data/changelogRules"


export const visibleEntries = (opts) => visibleIn(CHANGELOG_INDEX, opts)
export const latestEntryId = latestIdIn
export const hasEntry = (id) => hasIdIn(CHANGELOG_INDEX, id)
export const entriesSince = (seenId, entries) => sinceIn(CHANGELOG_INDEX, seenId, entries)

export async function loadEntries(items) {
  const { CHANGELOG } = await import("@/data/changelog")
  const byId = new Map(CHANGELOG.map((e) => [e.id, e]))
  return items.map((e) => byId.get(e.id)).filter(Boolean)
}
