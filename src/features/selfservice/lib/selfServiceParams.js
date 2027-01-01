import { facetOptions, validStatus } from "@/features/selfservice/lib/selfServiceFilters"
import { foldText } from "@/lib/selfServiceStatus"


export const TAB_IDS = ["leave", "expense", "advance", "delegate"]
export const VIEW_IDS = ["me", "team"]
export const MONTH_RE = /^(\d{4})-(0[1-9]|1[0-2])$/

const tabOrDefault = (v) => (TAB_IDS.includes(v) ? v : TAB_IDS[0])

export function defaultYear(years, thisYear) {
  return years?.includes(thisYear) ? thisYear : (years?.[0] ?? thisYear)
}

export function readParams(params, { years = [], thisYear = new Date().getFullYear() } = {}) {
  const get = (k) => params.get(k) || null
  const y = get("year")
  const year =
    y === "all" ? null : y && /^\d{4}$/.test(y) ? Number(y) : defaultYear(years, thisYear)
  const m = get("m")
  return {
    view: get("view") === "team" ? "team" : "me",
    tab: tabOrDefault(get("tab")),
    ref: get("ref"),
    year,
    status: get("status"),
    facet: get("f"),
    month: m && MONTH_RE.test(m) ? m : null,
  }
}

const KEY = { facet: "f", month: "m" }

export function nextParams(prev, patch) {
  const next = new URLSearchParams(prev)
  const has = (k) => Object.prototype.hasOwnProperty.call(patch, k)
  if (has("tab") && tabOrDefault(patch.tab) !== tabOrDefault(prev.get("tab"))) {
    for (const k of ["status", "f", "m", "ref"]) next.delete(k)
  }
  if (has("year")) {
    const want = patch.year == null ? "all" : String(patch.year)
    if (want !== (prev.get("year") ?? "")) next.delete("m")
  }
  for (const [name, value] of Object.entries(patch)) {
    const key = KEY[name] ?? name
    const v = name === "year" ? (value == null ? "all" : value) : value
    if (v == null || v === "" || (name === "status" && v === "all")) next.delete(key)
    else next.set(key, String(v))
  }
  if (next.get("view") === "me") next.delete("view")
  return next
}

const same = (a, b) => foldText(a) === foldText(b)

export function validFilters({ status, facet, month } = {}, records = [], year = null) {
  const option = facet
    ? facetOptions(records).find((o) => same(o.key, facet) || same(o.label, facet))
    : null
  const inPeriod = month && (year == null || month.startsWith(`${year}-`))
  return {
    status: validStatus(status, records),
    facet: option?.key ?? null,
    month: inPeriod ? month : null,
  }
}
