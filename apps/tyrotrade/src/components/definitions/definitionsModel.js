import { foldSearch } from "@/lib/foldSearch"
import { categoryLabel } from "@/freight/data/expenseCategoryLabels"


export const TABS = [
  { id: "companies", labelKey: "defs.tab.companies" },
  { id: "centers", labelKey: "defs.tab.centers" },
  { id: "accounts", labelKey: "defs.tab.accounts" },
  { id: "rules", labelKey: "defs.tab.rules" },
]

export const RULE_ORDER = ["exclude", "include", "virmanExempt"]

export function matches(query, ...fields) {
  const q = foldSearch(query.trim())
  if (!q) return true
  return fields.some((f) => f && foldSearch(String(f)).includes(q))
}

export function companyRows(defs, query) {
  return defs.companies
    .filter((c) => matches(query, c.code, c.defaultCostCenter))
}

export function centerGroups(defs, query) {
  const items = defs.costCenters
    .filter((c) => matches(query, c.raw, c.canonical, c.parent))
    .sort((a, b) => a.canonical.localeCompare(b.canonical, "en") || a.raw.localeCompare(b.raw, "en"))
  const groups = new Map()
  for (const i of items) {
    const key = i.parent || ""
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(i)
  }
  return [...groups.entries()]
    .sort(([a], [b]) => (a === "" ? 1 : b === "" ? -1 : a.localeCompare(b, "en")))
    .map(([parent, list]) => ({ parent, items: list }))
}

export function accountGroups(defs, query, category) {
  const groups = new Map()
  for (const a of defs.accounts) {
    if (category !== "all" && categoryLabel(a.category) !== category) continue
    if (!matches(query, a.account, a.name)) continue
    if (!groups.has(a.category)) groups.set(a.category, [])
    groups.get(a.category).push(a)
  }
  return [...groups.entries()]
    .sort(([a], [b]) => categoryLabel(a).localeCompare(categoryLabel(b), "tr") || a.localeCompare(b, "tr"))
    .map(([cat, list]) => ({ category: cat, items: list }))
}

export function accountCategories(defs) {
  const byLabel = new Map()
  for (const a of defs.accounts) {
    const label = categoryLabel(a.category)
    if (!byLabel.has(label)) byLabel.set(label, new Set())
    byLabel.get(label).add(a.category)
  }
  return [...byLabel.entries()]
    .sort(([a], [b]) => a.localeCompare(b, "tr"))
    .map(([label, raws]) => ({ label, raws: [...raws].sort((a, b) => a.localeCompare(b, "tr")) }))
}

export function ruleGroups(defs, query) {
  return RULE_ORDER.map((type) => ({
    type,
    items: defs.voucherRules
      .filter((r) => r.type === type)
      .filter((r) => matches(query, r.voucher, r.company, r.category, r.costCenter, r.account)),
  })).filter((g) => g.items.length > 0)
}

export function tabCount(defs, tab) {
  if (tab === "companies") return defs.companies.length
  if (tab === "centers") return defs.costCenters.length
  if (tab === "accounts") return defs.accounts.length
  return defs.voucherRules.length
}
