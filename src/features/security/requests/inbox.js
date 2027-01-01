import { catalogNameKey } from "@/lib/agentName"
import { fold } from "@/lib/fold"

export const AGED_DAYS = 3

export function inboxCounts(requests) {
  const pending = (requests ?? []).filter((r) => !r.isCompleted).length
  return { pending, done: (requests ?? []).length - pending, all: (requests ?? []).length }
}

export function inboxView(requests, { segment = "pending", query = "" } = {}) {
  const needle = fold(query)
  const hit = (r) =>
    !needle || fold(`${r.upn} ${r.app} ${r.userNote} ${r.adminNote}`).includes(needle)
  const list = (requests ?? []).filter(hit)
  return {
    pending: segment === "done" ? [] : list.filter((r) => !r.isCompleted),
    done: segment === "pending" ? [] : list.filter((r) => r.isCompleted),
  }
}

export function groupRequests(list, by = "none") {
  if (by === "none") return [{ key: "all", label: "", items: list ?? [] }]
  const groups = new Map()
  for (const r of list ?? []) {
    const key = by === "person" ? r.upn.trim().toLowerCase() : catalogNameKey(r.app)
    if (!groups.has(key))
      groups.set(key, { key, label: by === "person" ? r.upn : r.app, items: [] })
    groups.get(key).items.push(r)
  }
  return [...groups.values()]
}

export function ageOf(createdOn, now = Date.now()) {
  const d = createdOn ? new Date(createdOn) : null
  if (!d || Number.isNaN(d.getTime())) return { days: 0, aged: false }
  const days = Math.floor((now - d.getTime()) / 86400000)
  return { days, aged: days >= AGED_DAYS }
}
