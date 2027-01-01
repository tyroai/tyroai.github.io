import { catalogNameKey } from "@/lib/agentName"
import { fold } from "@/lib/fold"


export const GROUP_ORDER = ["agents", "ai", "business", "other"]

export function catalogLookup({ agents = [], aiApps = [], businessApps = [] } = {}) {
  const map = new Map()
  const add = (list, group) => {
    for (const item of list ?? []) {
      const name = String(item?.name ?? "").trim()
      const key = catalogNameKey(name)
      if (!key || map.has(key)) continue
      map.set(key, { name, group, logo: item.logo || null, iconName: item.iconName || null })
    }
  }
  add(agents, "agents")
  add(aiApps, "ai")
  add(businessApps, "business")
  return map
}

export function buildAppIndex(lookup, rows = [], requests = []) {
  const apps = new Map()
  for (const [key, item] of lookup) apps.set(key, { key, ...item, people: 0, pending: 0 })
  const ensure = (name) => {
    const key = catalogNameKey(name)
    if (!key) return null
    if (!apps.has(key)) {
      const label = String(name).trim()
      apps.set(key, {
        key,
        name: label,
        group: "other",
        logo: null,
        iconName: null,
        people: 0,
        pending: 0,
      })
    }
    return apps.get(key)
  }
  for (const row of rows ?? []) {
    const seen = new Set()
    for (const name of row.apps ?? []) {
      const app = ensure(name)
      if (!app || seen.has(app.key)) continue
      seen.add(app.key)
      app.people += 1
    }
  }
  for (const req of requests ?? []) {
    if (req.isCompleted) continue
    const app = ensure(req.app)
    if (app) app.pending += 1
  }
  return [...apps.values()]
}

export function groupApps(apps, { query = "", sort = "name", locale } = {}) {
  const needle = fold(query)
  const byName = (a, b) => a.name.localeCompare(b.name, locale)
  const cmp =
    sort === "people"
      ? (a, b) => b.people - a.people || byName(a, b)
      : sort === "pending"
        ? (a, b) => b.pending - a.pending || byName(a, b)
        : byName
  return GROUP_ORDER.map((id) => ({
    id,
    apps: (apps ?? [])
      .filter((a) => a.group === id && (!needle || fold(a.name).includes(needle)))
      .sort(cmp),
  })).filter((g) => g.apps.length > 0)
}

const hasKey = (row, key) => (row?.apps ?? []).some((a) => catalogNameKey(a) === key)
const byUpn = (a, b) => a.upn.localeCompare(b.upn)

export function appMembers(rows, key) {
  return (rows ?? []).filter((r) => hasKey(r, key)).sort(byUpn)
}

export function appAdmins(rows, key, adminBypass) {
  if (!adminBypass) return []
  return (rows ?? []).filter((r) => r.isAdmin && !hasKey(r, key)).sort(byUpn)
}

export function appRequests(requests, key) {
  return (requests ?? []).filter((r) => !r.isCompleted && catalogNameKey(r.app) === key)
}

export function findRow(rows, upn) {
  const k = String(upn ?? "")
    .trim()
    .toLowerCase()
  if (!k) return null
  return (rows ?? []).find((r) => r.upn.trim().toLowerCase() === k) ?? null
}

export const withoutApp = (apps, key) => (apps ?? []).filter((a) => catalogNameKey(a) !== key)

export function addPlan(rows, upn, key) {
  const trimmed = String(upn ?? "").trim()
  if (!trimmed) return { kind: "empty", row: null }
  if (!/^[^\s@]+@[^\s@]+$/.test(trimmed)) return { kind: "invalid", row: null }
  const row = findRow(rows, trimmed)
  if (!row) return { kind: "create", row: null }
  return { kind: hasKey(row, key) ? "already" : "update", row }
}
