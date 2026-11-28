import { foldSearch } from "@/lib/foldSearch"

/**
 * Tanımlar sayfasının saf mantığı: sekmeler, arama ve gruplama. Veri `currentDefinitions()` —
 * uygulamanın O AN hesapladığı liste; sayfa ayrıca okumaz (iki kaynak ayrışmasın).
 */

export const TABS = [
  { id: "companies", labelKey: "defs.tab.companies" },
  { id: "centers", labelKey: "defs.tab.centers" },
  { id: "accounts", labelKey: "defs.tab.accounts" },
  { id: "rules", labelKey: "defs.tab.rules" },
]

export const RULE_ORDER = ["exclude", "include", "virmanExempt"]

/** Aramanın herhangi bir alanda geçip geçmediği (Türkçe katlamalı, `foldSearch`). */
export function matches(query, ...fields) {
  const q = foldSearch(query.trim())
  if (!q) return true
  return fields.some((f) => f && foldSearch(String(f)).includes(q))
}

/** Şirketler, tablodaki sırayla (rapor dışına alınanlar dahil: düzenlenebilsinler). */
export function companyRows(defs, query) {
  return defs.companies
    .filter((c) => matches(query, c.code, c.defaultCostCenter))
}

/**
 * Merkezler üst merkeze göre gruplu (TRADING CO…), grupsuzlar en sonda. Satır = tablodaki satır (ERP
 * adı): düzenlenen şey odur. Sıra ekrandaki ada, sonra ERP adına göre — aynı merkezin eski ve yeni
 * adları yan yana durur.
 */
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

/** Hesaplar kategoriye göre; kategori süzgeci "all" ya da ham kategori adı. */
export function accountGroups(defs, query, category) {
  const groups = new Map()
  for (const a of defs.accounts) {
    if (category !== "all" && a.category !== category) continue
    if (!matches(query, a.account, a.name)) continue
    if (!groups.has(a.category)) groups.set(a.category, [])
    groups.get(a.category).push(a)
  }
  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b, "tr"))
    .map(([cat, list]) => ({ category: cat, items: list }))
}

export function accountCategories(defs) {
  return [...new Set(defs.accounts.map((a) => a.category))].sort((a, b) => a.localeCompare(b, "tr"))
}

/** Fiş kuralları türe göre (çıkar · ekle · virman muafı). */
export function ruleGroups(defs, query) {
  return RULE_ORDER.map((type) => ({
    type,
    items: defs.voucherRules
      .filter((r) => r.type === type)
      .filter((r) => matches(query, r.voucher, r.company, r.category, r.costCenter)),
  })).filter((g) => g.items.length > 0)
}

export function tabCount(defs, tab) {
  if (tab === "companies") return defs.companies.length
  if (tab === "centers") return defs.costCenters.length
  if (tab === "accounts") return defs.accounts.length
  return defs.voucherRules.length
}
