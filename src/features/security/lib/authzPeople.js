import { hasApp, isStale } from "@/lib/authzView"
import { fold } from "@/lib/fold"

export const ROLES = ["all", "admins", "stale"]

export function filterPeople(rows, { query = "", role = "all", apps = [], known }) {
  const needle = fold(query.trim())
  return (rows ?? []).filter((r) => {
    if (role === "admins" && !r.isAdmin) return false
    if (role === "stale" && !isStale(r, known)) return false
    if (apps.length && !apps.some((a) => hasApp(r, a))) return false
    return !needle || fold(`${r.upn} ${(r.apps ?? []).join(" ")}`).includes(needle)
  })
}

export function pageOf(list, page, size) {
  const pageCount = Math.max(1, Math.ceil(list.length / size))
  const at = Math.min(Math.max(1, page), pageCount)
  const start = (at - 1) * size
  return {
    page: at,
    pageCount,
    slice: list.slice(start, start + size),
    from: list.length ? start + 1 : 0,
    to: Math.min(start + size, list.length),
  }
}

export function rangeIds(ids, anchor, target) {
  const a = ids.indexOf(anchor)
  const b = ids.indexOf(target)
  if (b === -1) return []
  if (a === -1) return [target]
  return ids.slice(Math.min(a, b), Math.max(a, b) + 1)
}

export function initialsOf(upn) {
  const local = String(upn ?? "").split("@")[0]
  const parts = local.split(/[._\-\s]+/).filter(Boolean)
  const letters = (parts.length > 1 ? [parts[0], parts[parts.length - 1]] : [local])
    .map((p) => p.charAt(0))
    .join("")
  return letters.toLocaleUpperCase("tr").slice(0, 2) || "?"
}

export function peopleCsv(rows, { header, yes, no }) {
  const cell = (v) => {
    const text = String(v ?? "")
    const safe = /^[=+\-@]/.test(text) ? `'${text}` : text
    return `"${safe.replace(/"/g, '""')}"`
  }
  const lines = [header.map(cell).join(";")]
  for (const r of rows ?? []) {
    lines.push([r.upn, r.isAdmin ? yes : no, (r.apps ?? []).join(", ")].map(cell).join(";"))
  }
  return `\uFEFF${lines.join("\r\n")}\r\n`
}
