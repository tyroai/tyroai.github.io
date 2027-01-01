import { recIdOf } from "@/lib/selfServiceLeaveFlow"
import { toBalance, toLeave } from "@/lib/selfServiceModel"
import { leaveIssue } from "@/lib/selfServiceSanity"
import { visibleLeaves } from "@/lib/selfServiceTeamPrivacy"
import { isReport, relationOf } from "@/lib/teamCircle"


const text = (s) => String(s ?? "").trim()
const lower = (s) => text(s).toLowerCase()

export const memberKey = (person) => text(person?.key) || text(person?.id) || lower(person?.address)

export function teamPeople(people) {
  return (people ?? [])
    .map((p) => ({
      key: memberKey(p),
      addresses: [...new Set([...(p.addresses ?? []), p.address, p.upn].map(lower))].filter(
        Boolean,
      ),
      employeeId: text(p.employeeId),
      relation: relationOf(p),
    }))
    .filter((p) => p.key && p.addresses.length)
}

const matched = (members) => Object.values(members ?? {}).filter((m) => m.personnel)

const copy = (members) =>
  Object.fromEntries(Object.entries(members ?? {}).map(([k, m]) => [k, { ...m }]))

export function withBalances(members, rows) {
  const out = copy(members)
  const byAlias = new Map(
    matched(out)
      .filter(isReport)
      .map((m) => [m.alias, m]),
  )
  for (const r of rows ?? []) {
    const m = byAlias.get(lower(r.alias))
    if (m && !m.balance) m.balance = toBalance(r)
  }
  return out
}

export const leaveRecId = (r) => recIdOf(r?.id)

export function withLeaves(members, rows, flows = null) {
  const out = copy(members)
  const byPersonnel = new Map(matched(out).map((m) => [m.personnel, m]))
  const raw = new Map([...byPersonnel].map(([p, m]) => [p, [...(m.leaves ?? [])]]))
  for (const r of rows ?? []) {
    const leave = toLeave(r, flows?.get(leaveRecId(r)) ?? null)
    if (!leaveIssue(leave)) raw.get(text(r.personnel))?.push(leave)
  }
  for (const [personnel, list] of raw) {
    const m = byPersonnel.get(personnel)
    m.leaves = visibleLeaves(m, list).sort((a, b) => (a.start ?? 0) - (b.start ?? 0))
  }
  return out
}
