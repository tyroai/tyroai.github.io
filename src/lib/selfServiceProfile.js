
import { companyLabel } from "./companyName"
import { initialsOf as graphemeInitials } from "./personInitials"

const DAY = 86400000
const YEAR = 365.2425 * DAY
const COMPANY_OFFSET_MS = 3 * 3600000

const text = (v) => String(v ?? "").trim()

const CHIPS = ["company", "department", "office", "employeeType"]

export function hireDayOf(value) {
  const s = text(value)
  const m =
    /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?(Z|[+-]\d{2}:?\d{2})?)?/.exec(
      s,
    )
  if (!m || +m[1] <= 1900) return null
  let [y, mo, d] = [+m[1], +m[2], +m[3]]
  if (m[4] != null) {
    const zone = m[7] ?? "Z"
    let offset = 0
    if (zone !== "Z") {
      const z = /([+-])(\d{2}):?(\d{2})/.exec(zone)
      offset = (z[1] === "-" ? -1 : 1) * (+z[2] * 60 + +z[3]) * 60000
    }
    const utc = Date.UTC(y, mo - 1, d, +m[4], +m[5], +(m[6] ?? 0)) - offset
    const local = new Date(utc + COMPANY_OFFSET_MS)
    ;[y, mo, d] = [local.getUTCFullYear(), local.getUTCMonth() + 1, local.getUTCDate()]
  }
  const out = new Date(y, mo - 1, d)
  return out.getMonth() === mo - 1 ? out : null
}

export function tenureOf(hireDate, now = new Date()) {
  if (!(hireDate instanceof Date) || Number.isNaN(hireDate.getTime())) return null
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const ms = today - hireDate
  if (ms < 0) return null
  let months =
    (today.getFullYear() - hireDate.getFullYear()) * 12 + today.getMonth() - hireDate.getMonth()
  if (today.getDate() < hireDate.getDate()) months -= 1
  return { years: Math.floor((ms / YEAR) * 10) / 10, months: Math.max(0, months) }
}

export function initialsOf(name) {
  return graphemeInitials(name, "tr")
}

function titleCase(raw) {
  const lower = (w) => (/^[\x20-\x7e]*$/.test(w) ? w.toLowerCase() : w.toLocaleLowerCase("tr"))
  return text(raw)
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toLocaleUpperCase("tr") + lower(w.slice(1)))
    .join(" ")
}

function first(...candidates) {
  for (const [value, source] of candidates) {
    if (value instanceof Date) return [value, source]
    if (text(value)) return [text(value), source]
  }
  return ["", null]
}

export function toEmployment(rows) {
  const list = (rows ?? [])
    .map((r) => ({
      company: text(r.company).toUpperCase(),
      start: hireDayOf(r.start),
    }))
    .filter((r) => r.start)
    .sort((a, b) => a.start - b.start)
  if (!list.length) return null
  const main = list.find((r) => r.company === "TYIK") ?? list[0]
  return { start: main.start, company: main.company, count: list.length }
}

export function buildProfile({
  graph,
  account,
  worker,
  employment,
  hrCompany = null,
  manager = null,
  reports = null,
  photo = null,
} = {}) {
  const g = graph ?? {}
  const sources = {}
  const set = (key, ...candidates) => {
    const [value, source] = first(...candidates)
    if (source) sources[key] = source
    return value
  }
  const name = set(
    "name",
    [g.displayName ?? g.name, "graph"],
    [worker?.name, "erp"],
    [account?.name, "account"],
  )
  const address = text(g.mail || g.address || g.upn || account?.username).toLowerCase()
  const hireDate =
    set("hireDate", [hireDayOf(g.employeeHireDate), "graph"], [employment?.start ?? null, "erp"]) ||
    null
  if (manager) sources.manager = "graph"
  if (reports != null) sources.reports = "graph"
  return {
    name,
    initials: initialsOf(name),
    address,
    upn: text(g.upn || g.userPrincipalName || account?.username).toLowerCase() || address,
    photo,
    personnel: set("personnel", [g.employeeId, "graph"], [worker?.personnel, "erp"]),
    title: set(
      "title",
      [g.jobTitle ?? g.title, "graph"],
      [worker?.position, "erp"],
      [titleCase(worker?.title), "erp"],
    ),
    employeeType: set("employeeType", [g.employeeType, "graph"]),
    department: set("department", [g.department, "graph"]),
    office: set("office", [g.officeLocation ?? g.office, "graph"]),
    company: set(
      "company",
      [hrCompany?.name || hrCompany?.code, "erp"],
      [g.companyName ?? g.company, "graph"],
      [employment?.company, "erp"],
    ),
    companyCode: text(hrCompany?.code),
    hireDate,
    manager,
    reports,
    sources,
  }
}

export function metaOf(profile, { omit = [], companyCode = false } = {}) {
  const seen = new Set()
  const fresh = (v) => {
    const k = text(v).toLocaleLowerCase("tr")
    if (!k || seen.has(k)) return false
    seen.add(k)
    return true
  }
  const title = fresh(profile?.title) ? text(profile.title) : ""
  const keys = CHIPS.filter((key) => !omit.includes(key))
  const chips = keys
    .filter((key) => fresh(profile?.[key]))
    .map((key) => {
      const raw = text(profile[key])
      const value = key === "company" ? companyLabel(profile.companyCode, raw) : raw
      const code = key === "company" && companyCode ? text(profile.companyCode) : ""
      if (code) return { key, value: code, full: value }
      return value === raw ? { key, value } : { key, value, raw }
    })
  return { title, chips }
}
