import { buildAlerts } from "@/lib/selfServiceAlerts"

const DATA_OF = { leave: "leaves", expense: "expenses", advance: "advances" }
const ACTION_ALERTS = ["returned", "unsubmitted", "unsettledAdvance"]

export function requestItems(data, { now = new Date(), dismissed = [], drafts = [] } = {}) {
  if (!data) return []
  const alerts = Object.fromEntries(buildAlerts(data, { now, dismissed }).map((a) => [a.id, a]))
  const out = []
  for (const id of ACTION_ALERTS) if (alerts[id]) out.push({ key: id, type: id, alert: alerts[id] })
  for (const { kind, at } of drafts) out.push({ key: `draft:${kind}`, type: "draft", kind, at })
  const pending = Object.entries(DATA_OF)
    .flatMap(([kind, list]) =>
      (data[list] ?? []).filter((r) => r.statusKind === "pending").map((r) => ({ kind, r })),
    )
    .sort((a, b) => (b.r.date?.getTime() ?? 0) - (a.r.date?.getTime() ?? 0))
  for (const { kind, r } of pending)
    out.push({ key: `pending:${kind}:${r.id}`, type: "pending", kind, record: r })
  if (alerts.yearEnd) out.push({ key: "yearEnd", type: "yearEnd", alert: alerts.yearEnd })
  return out
}

export function requestTarget(item) {
  if (item.type === "draft") return `/self-service?new=${item.kind}`
  if (item.type === "yearEnd") return "/self-service?new=leave"
  const records = item.record ? [item.record] : (item.alert?.records ?? [])
  const [first] = records
  if (!first) return "/self-service"
  if (records.length === 1)
    return `/self-service?tab=${first.kind}&ref=${encodeURIComponent(first.id)}`
  return `/self-service?tab=${first.kind}&status=${first.statusKind}`
}
