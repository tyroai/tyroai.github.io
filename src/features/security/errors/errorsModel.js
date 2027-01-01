
export const AREAS = ["selfservice", "tyro", "graph", "page", "app", "widget"]
export const KINDS = [
  "crash",
  "denied",
  "busy",
  "rejected",
  "server",
  "timeout",
  "network",
  "unknown",
  "bad",
  "noWorker",
  "auth",
  "error",
]

export function toRow(r) {
  return {
    id: r.tyro_clienterrorid,
    at: r.createdon ?? null,
    name: r.tyro_username ?? "",
    email: r.tyro_useremail ?? "",
    page: r.tyro_page ?? "",
    area: r.tyro_area ?? "app",
    op: r.tyro_operation ?? "",
    kind: r.tyro_kind ?? "error",
    status: r.tyro_httpstatus ?? null,
    message: r.tyro_message ?? "",
    detail: r.tyro_detail ?? "",
    build: r.tyro_buildversion ?? "",
    browser: r.tyro_browser ?? "",
  }
}

const fold = (s) => String(s ?? "").toLocaleLowerCase("tr")

export function filterRows(rows, { area = "all", query = "" } = {}) {
  const q = fold(query.trim())
  return rows.filter(
    (r) =>
      (area === "all" || r.area === area) &&
      (!q || [r.name, r.email, r.page, r.op, r.message, r.kind].some((v) => fold(v).includes(q))),
  )
}

export function areasOf(rows) {
  const n = new Map()
  for (const r of rows) n.set(r.area, (n.get(r.area) ?? 0) + 1)
  return [...n.entries()].sort((a, b) => b[1] - a[1]).map(([area]) => area)
}

export function summaryOf(rows) {
  return { count: rows.length, people: new Set(rows.map((r) => r.email || r.name)).size }
}
