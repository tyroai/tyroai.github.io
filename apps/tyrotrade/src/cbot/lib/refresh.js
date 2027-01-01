import { formatDate } from "@/freight/lib/format"

export function latestFetch(manifest) {
  const times = Object.values(manifest?.sources ?? {})
    .map((source) => source?.fetchedAt)
    .filter(Boolean)
  return times.length ? times.reduce((a, b) => (a > b ? a : b)) : null
}

export function refreshOutcome({ before, after, failed }) {
  if (failed.length || !after) return "failed"
  return before && after <= before ? "same" : "fresh"
}

export function formatStamp(iso) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return "—"
  const time = new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit" }).format(date)
  return `${formatDate(iso)} ${time}`
}

export function shortSourceName(text) {
  const i = String(text).indexOf(" · ")
  return i < 0 ? String(text) : String(text).slice(i + 3)
}

export function liveOutcome(results) {
  const out = { updated: [], notYet: [], failed: [] }
  for (const [id, r] of Object.entries(results ?? {})) {
    if (r?.state === "updated") out.updated.push(id)
    else if (r?.state === "same") out.notYet.push(id)
    else if (r?.state === "error" || r?.state === "timeout") out.failed.push(id)
  }
  return out
}
