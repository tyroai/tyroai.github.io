import { ymd } from "@/lib/leaveDays"
export const RELATION = Object.freeze({
  report: "report",
  manager: "manager",
  peer: "peer",
  self: "self",
})

export function relationOf(member) {
  const r = member?.relation
  return r === RELATION.report || r === RELATION.manager || r === RELATION.self ? r : RELATION.peer
}

export const isReport = (member) => member?.relation === RELATION.report

export const isSelf = (member) => member?.relation === RELATION.self

export const seesAll = (member) => isReport(member) || isSelf(member)

const isoDay = (d) => (d instanceof Date && !Number.isNaN(d.getTime()) ? ymd(d) : "")

export function selfMember(profile) {
  const address = lower(profile?.address)
  if (!address) return null
  return {
    id: "",
    name: profile.name || address,
    givenName: "",
    title: profile.title ?? "",
    department: profile.department ?? "",
    office: profile.office ?? "",
    company: profile.company ?? "",
    employeeId: profile.personnel ?? "",
    employeeType: profile.employeeType ?? "",
    employeeHireDate: isoDay(profile.hireDate),
    address,
    upn: lower(profile.upn) || address,
    relation: RELATION.self,
  }
}

const lower = (v) =>
  String(v ?? "")
    .trim()
    .toLowerCase()

export function buildTeam({ reports = [], manager = null, peers = [], self = {} } = {}) {
  const myIds = new Set((self.ids ?? []).map(lower).filter(Boolean))
  const myAddresses = new Set((self.addresses ?? []).map(lower).filter(Boolean))
  const seen = new Set()
  const out = []
  const add = (person, relation) => {
    if (!person) return
    const id = lower(person.id)
    const addresses = [person.address, person.upn].map(lower).filter(Boolean)
    if ((id && myIds.has(id)) || addresses.some((a) => myAddresses.has(a))) return
    const keys = [id && `id:${id}`, ...addresses.map((a) => `@${a}`)].filter(Boolean)
    if (!keys.length || keys.some((k) => seen.has(k))) return
    for (const k of keys) seen.add(k)
    out.push({ ...person, relation })
  }
  for (const p of reports ?? []) add(p, RELATION.report)
  add(manager, RELATION.manager)
  for (const p of peers ?? []) add(p, RELATION.peer)
  return out
}

export function teamCounts(people) {
  const list = people ?? []
  const reports = list.filter(isReport).length
  return { size: list.length, reports, teammates: list.length - reports }
}

const NOT_FAILED = new Set(["loading", "ready", "unauthenticated"])

export function teamStatus(parts) {
  const entries = Object.entries(parts ?? {})
  const statuses = entries.map(([, s]) => s)
  const status = statuses.includes("loading")
    ? "loading"
    : statuses.includes("ready")
      ? "ready"
      : (parts?.reports ?? statuses[0])
  const failed = entries.filter(([, s]) => !NOT_FAILED.has(s)).map(([name]) => name)
  return { status, failed }
}
