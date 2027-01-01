const ENABLED_YES = 200000001
const DOMAIN = "@tyrotech.example"
const HOUR = 3_600_000

const lower = (v) =>
  String(v ?? "")
    .trim()
    .toLowerCase()

export const userIdOf = (address) => lower(address).split("@")[0]

function dayOf(iso, back = 0) {
  const t = Date.parse(iso ?? "")
  if (!Number.isFinite(t)) return null
  const d = new Date(t - back)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

export function toDelegations(rows, uid) {
  const me = lower(uid)
  const out = []
  for (const r of rows ?? []) {
    const from = lower(r?.user)
    const to = lower(r?.delegateTo)
    const direction = from === me ? "out" : to === me ? "in" : null
    const user = direction === "out" ? to : from
    const start = dayOf(r?.from)
    if (!direction || !user || user === me || !start) continue
    out.push({
      id: r.id ?? `${from}|${to}|${r.from}`,
      direction,
      user,
      address: `${user}${DOMAIN}`,
      start,
      end: dayOf(r.to, 3 * HOUR) ?? start,
      enabled: r.enabled === ENABLED_YES,
    })
  }
  return out
}

export function delegationStatus(d, now = new Date()) {
  if (!d.enabled) return "closed"
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  if (d.end < today) return "ended"
  if (d.start > today) return "upcoming"
  return "active"
}

const ORDER = { active: 0, upcoming: 1, ended: 2, closed: 3 }

export function sortDelegations(items, now = new Date()) {
  return [...(items ?? [])]
    .map((d) => ({ ...d, status: delegationStatus(d, now) }))
    .sort((a, b) => {
      const o = ORDER[a.status] - ORDER[b.status]
      if (o) return o
      return a.status === "upcoming" ? a.start - b.start : b.start - a.start
    })
}

export const openDelegations = (items, now = new Date()) =>
  (items ?? []).filter((d) => ["active", "upcoming"].includes(delegationStatus(d, now))).length
