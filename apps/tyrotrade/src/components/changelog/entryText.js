import { entriesSince, latestEntryId, visibleEntries } from "@/data/changelog"
import { isReturningBrowser, readSeenId, writeSeenId } from "@/lib/changelogSeen"

export function pick(field, locale) {
  if (!field) return ""
  return field[locale] ?? field.en ?? ""
}

export const KIND_ORDER = { feature: 0, improvement: 1, fix: 2 }

export function kindText(t, kind, long = false) {
  return t(long && kind === "feature" ? "whatsNew.kindLong.feature" : `whatsNew.kind.${kind}`)
}

export function entryText(entry, locale) {
  const points = (entry.points ?? []).map((pt) => pick(pt, locale)).join(" ")
  return `${pick(entry.title, locale)} ${pick(entry.body, locale)} ${points}`
}

export function formatEntryDate(iso) {
  const [y, m, d] = String(iso).split("-")
  return y && m && d ? `${d}.${m}.${y}` : iso
}

export { foldSearch as fold } from "@/lib/foldSearch"

export {
  entriesSince,
  latestEntryId,
  visibleEntries,
  isReturningBrowser,
  readSeenId,
  writeSeenId,
}
