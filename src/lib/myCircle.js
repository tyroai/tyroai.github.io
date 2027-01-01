import { graphGet, STATUS } from "@/lib/graph"
import { loadErpTeam } from "@/lib/erpTeam"
import { readSnapshot, writeSnapshot } from "@/lib/snapshot"
import { onSessionClear } from "@/lib/sessionCache"

const SCOPES = ["User.Read.All"]
const MAX_PAGES = 5
const ME =
  "/me?$select=id,department,mail,userPrincipalName&$expand=manager($select=id,mail,userPrincipalName)"
const ADDR = "$select=mail,userPrincipalName"

let cache = null

export function clearMyCircleCache() {
  cache = null
}
onSessionClear(clearMyCircleCache)

export function addressesOf(user) {
  return [user?.mail, user?.userPrincipalName].filter(Boolean).map((s) => String(s).toLowerCase())
}

async function collect(instance, account, path, headers) {
  const users = []
  let next = path
  for (let page = 0; next && page < MAX_PAGES; page += 1) {
    const res = await graphGet(instance, account, { path: next, scopes: SCOPES, headers })
    if (res.status !== STATUS.ready)
      return page === 0 ? { status: res.status, users } : { status: STATUS.ready, users }
    users.push(...(res.data?.value ?? []))
    next = res.data?.["@odata.nextLink"] ?? null
  }
  return { status: STATUS.ready, users }
}

const odataString = (s) => String(s).replace(/'/g, "''")
const EMPTY = { status: STATUS.ready, users: [] }

export async function fetchMyCircle(instance, account) {
  const [me, erp] = await Promise.all([
    graphGet(instance, account, { path: ME, scopes: SCOPES }),
    loadErpTeam(instance, account),
  ])
  if (me.status !== STATUS.ready) return { status: me.status }
  if (erp.source === "erp" && erp.status !== STATUS.ready) return { status: erp.status }
  const entra = erp.source === "none"
  const department = String(me.data?.department ?? "").trim() || null
  const manager = me.data?.manager ?? null
  const [dept, peers, reports] = await Promise.all([
    department
      ? collect(
          instance,
          account,
          `/users?$filter=${encodeURIComponent(`department eq '${odataString(department)}'`)}&${ADDR}&$count=true&$top=999`,
          { ConsistencyLevel: "eventual" },
        )
      : EMPTY,
    entra && manager?.id
      ? collect(instance, account, `/users/${encodeURIComponent(manager.id)}/directReports?${ADDR}`)
      : EMPTY,
    entra ? collect(instance, account, `/me/directReports?${ADDR}`) : EMPTY,
  ])
  const self = new Set(addressesOf(me.data))
  const team = new Set([
    ...(entra ? addressesOf(manager) : erp.people.flatMap((p) => [p.address, p.upn])),
    ...peers.users.flatMap(addressesOf),
    ...reports.users.flatMap(addressesOf),
  ])
  const colleagues = new Set(dept.users.flatMap(addressesOf))
  for (const a of self) {
    team.delete(a)
    colleagues.delete(a)
  }
  return { status: STATUS.ready, department, team, colleagues }
}

export function circleOf(circle, mail) {
  if (circle?.status !== STATUS.ready || !mail) return null
  const m = String(mail).toLowerCase()
  if (circle.team.has(m)) return "team"
  if (circle.colleagues.has(m)) return "department"
  return null
}

const SNAPSHOT = "my-circle"

function savedCircle(key) {
  const saved = readSnapshot(SNAPSHOT, key)?.value
  if (!saved || !Array.isArray(saved.team) || !Array.isArray(saved.colleagues)) return null
  return {
    status: STATUS.ready,
    department: saved.department ?? null,
    team: new Set(saved.team),
    colleagues: new Set(saved.colleagues),
  }
}

export function loadMyCircle(instance, account) {
  const key = account?.homeAccountId
  if (!key) return Promise.resolve({ status: STATUS.unauthenticated })
  if (cache?.key === key) return cache.promise
  const saved = savedCircle(key)
  if (saved) {
    cache = { key, value: saved, promise: Promise.resolve(saved) }
    return cache.promise
  }
  const entry = { key, value: null, promise: null }
  entry.promise = fetchMyCircle(instance, account).then((value) => {
    if (cache === entry) {
      if (value.status === STATUS.ready) {
        entry.value = value
        writeSnapshot(SNAPSHOT, key, {
          department: value.department,
          team: [...value.team],
          colleagues: [...value.colleagues],
        })
      } else cache = null
    }
    return value
  })
  cache = entry
  return entry.promise
}

export function cachedMyCircle(key) {
  return cache?.key === key ? cache.value : null
}

const RANK = { team: 0, department: 1 }

export function circleCelebrations(celebrations, circle, isSelf = () => false) {
  if (!celebrations || circle?.status !== STATUS.ready) return []
  const pick = (list, kind) =>
    (list ?? [])
      .filter((p) => p.inDays === 0 && !isSelf(p.mail))
      .map((p) => ({ ...p, kind, circle: circleOf(circle, p.mail) }))
      .filter((p) => p.circle)
  return [
    ...pick(celebrations.birthdays, "birthday"),
    ...pick(celebrations.anniversaries, "anniversary"),
  ].sort((a, b) => RANK[a.circle] - RANK[b.circle] || a.name.localeCompare(b.name, "tr"))
}
