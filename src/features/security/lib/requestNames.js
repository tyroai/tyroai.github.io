import { catalogNameKey } from "@/lib/agentName"

export function withCatalogNames(requests, catalogNames) {
  const byKey = new Map()
  for (const name of catalogNames ?? []) {
    const key = catalogNameKey(name)
    if (key && !byKey.has(key)) byKey.set(key, String(name).trim())
  }
  return (requests ?? []).map((r) => {
    const current = byKey.get(catalogNameKey(r.app))
    return current && current !== r.app ? { ...r, app: current, requestedApp: r.app } : r
  })
}
