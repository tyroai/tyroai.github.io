import { KIND_ORDER } from "@/data/changelogRules"
import { isReturningBrowser, readSeenId, writeSeenId } from "@/lib/changelogSeen"

export function pick(field, locale) {
  if (!field) return ""
  return field[locale] ?? field.en ?? ""
}

export function kindText(t, kind, long = false) {
  return t(long && kind === "feature" ? "whatsNew.kindLong.feature" : `whatsNew.kind.${kind}`)
}

export function formatEntryDate(iso) {
  const [y, m, d] = String(iso).split("-")
  return y && m && d ? `${d}.${m}.${y}` : iso
}

export { fold } from "@/lib/fold"

export { KIND_ORDER, isReturningBrowser, readSeenId, writeSeenId }
