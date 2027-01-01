
export const NEWS_APP_TRADE = 492150000

const KIND_BY_VALUE = { 492150000: "feature", 492150001: "improvement", 492150002: "fix" }

export const NEWS_COLUMNS = [
  "tyro_key", "tyro_date", "tyro_kind", "tyro_name", "tyro_titleen", "tyro_bodytr", "tyro_bodyen",
  "tyro_pointstr", "tyro_pointsen", "tyro_notify", "tyro_adminsonly", "tyro_route", "tyro_link", "createdon",
]

const lines = (text) => String(text ?? "").split(/\r?\n/).map((s) => s.trim()).filter(Boolean)

export function newsRowToEntry(row) {
  const tr = lines(row.tyro_pointstr)
  const en = lines(row.tyro_pointsen)
  const points = Array.from({ length: Math.max(tr.length, en.length) }, (_, i) => ({
    tr: tr[i] ?? en[i],
    en: en[i] ?? tr[i],
  }))
  const entry = {
    id: row.tyro_key,
    date: String(row.tyro_date ?? "").slice(0, 10),
    kind: KIND_BY_VALUE[row.tyro_kind] ?? "improvement",
    title: { tr: row.tyro_name ?? "", en: row.tyro_titleen || row.tyro_name || "" },
    body: { tr: row.tyro_bodytr ?? "", en: row.tyro_bodyen || row.tyro_bodytr || "" },
    createdOn: row.createdon ?? "",
  }
  if (points.length) entry.points = points
  if (row.tyro_notify) entry.notify = true
  if (row.tyro_adminsonly) entry.audience = "admins"
  if (row.tyro_route) entry.route = row.tyro_route
  if (row.tyro_link) entry.to = row.tyro_link
  return entry
}

export function localToday() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

export function publishedEntries(entries, today = localToday()) {
  return entries
    .filter((e) => e.id && e.date && e.date <= today)
    .sort((a, b) => b.date.localeCompare(a.date) || String(b.createdOn).localeCompare(String(a.createdOn)))
}

export function latestEntryId(entries) {
  return entries[0]?.id ?? null
}

export function visibleEntries(entries, { isAdmin = false, canOpen = () => true, surface = "page" } = {}) {
  return entries.filter((e) => {
    if (e.audience === "admins" && !isAdmin) return false
    if (e.route && !canOpen(e.route)) return false
    if (e.kind === "fix" && (!isAdmin || surface !== "page")) return false
    return true
  })
}

export function entriesSince(seenId, entries) {
  if (!seenId) return []
  const at = entries.findIndex((e) => e.id === seenId)
  return at === -1 ? [] : entries.slice(0, at)
}
