import { catalogNameKey } from "@/lib/agentName"
import { fold } from "@/lib/fold"


export const hasApp = (row, app) => {
  const k = catalogNameKey(app)
  return (row?.apps ?? []).some((a) => catalogNameKey(a) === k)
}

export function appCounts(rows, catalog) {
  return (catalog ?? []).map((name) => ({
    name,
    count: (rows ?? []).filter((r) => hasApp(r, name)).length,
  }))
}

export const isStale = (row, known) => (row?.apps ?? []).some((a) => !known.has(a))

export function filterRows(rows, { query = "", scope = "all", app = null, known }) {
  const needle = fold(query)
  return (rows ?? []).filter((r) => {
    if (scope === "admins" && !r.isAdmin) return false
    if (scope === "stale" && !isStale(r, known)) return false
    if (app && !hasApp(r, app)) return false
    return !needle || fold(`${r.upn} ${r.apps.join(" ")}`).includes(needle)
  })
}

export function groupCatalog({ agents = [], aiApps = [], businessApps = [] }, extra = []) {
  const names = (list) => [...new Set(list.map((x) => (x?.name ?? "").trim()).filter(Boolean))]
  const groups = [
    { id: "agents", names: names(agents) },
    { id: "ai", names: names(aiApps) },
    { id: "business", names: names(businessApps) },
  ]
  const all = new Set(groups.flatMap((g) => g.names.map(catalogNameKey)))
  const orphans = [...new Set(extra)].filter((n) => !all.has(catalogNameKey(n)))
  if (orphans.length) groups.push({ id: "other", names: orphans })
  return groups.filter((g) => g.names.length)
}
