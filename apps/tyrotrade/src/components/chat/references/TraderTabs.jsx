import { forwardRef, useMemo, useSyncExternalStore } from "react"
import { Link } from "react-router-dom"
import { useLocale } from "@/hooks/useLocale"
import { freightReferenceData } from "@/freight/lib/references/freightReferenceData"
import { PROJECT_CACHE_SETS } from "@/freight/hooks/useRealProjects"
import { extractAvailableOptions } from "@/freight/lib/filters/projectFilters"
import { CACHE_UPDATED_EVENT, cacheFingerprint, readCache } from "@/freight/lib/storage/entityCache"
import { ENTITY_SETS } from "@/freight/lib/dataverse/refreshAll"
import { EXPENSE_ACCOUNTS, EXPENSE_CATEGORIES } from "@/freight/data/expenseAccounts"
import { categoryLabel, isDefaultCategory } from "@/freight/data/expenseCategoryLabels"
import { REPORT_COMPANIES } from "@/freight/lib/dataverse/fixedCosts"
import { ReferenceList } from "./ReferenceList"
import { filterRows, searchKey } from "./referenceSources"
import CargoShipIcon from "@hugeicons/core-free-icons/CargoShipIcon"
import ChartLineData01Icon from "@hugeicons/core-free-icons/ChartLineData01Icon"
import ClipboardIcon from "@hugeicons/core-free-icons/ClipboardIcon"
import Coins02Icon from "@hugeicons/core-free-icons/Coins02Icon"
import CompassIcon from "@hugeicons/core-free-icons/CompassIcon"
import UserGroupIcon from "@hugeicons/core-free-icons/UserGroupIcon"


function cacheVersion() {
  return [PROJECT_CACHE_SETS.projects, PROJECT_CACHE_SETS.ship, PROJECT_CACHE_SETS.lines, PROJECT_CACHE_SETS.subProject]
    .map((set) => cacheFingerprint(set))
    .join("|")
}

function subscribeCache(fn) {
  window.addEventListener(CACHE_UPDATED_EVENT, fn)
  return () => window.removeEventListener(CACHE_UPDATED_EVENT, fn)
}

function imoByVessel() {
  const rows = readCache(ENTITY_SETS.vesselTable)?.value ?? []
  const map = new Map()
  for (const r of rows) {
    const name = String(r["mserp_vesselname"] ?? "").trim()
    const imo = String(r["mserp_imonumber"] ?? "").trim()
    if (!name || !imo) continue
    const key = name.toLocaleUpperCase("tr")
    const seen = map.get(key)
    if (seen === undefined) map.set(key, imo)
    else if (seen !== imo) map.set(key, null)
  }
  return map
}

let optionsMemo = { key: "", value: null }

function optionsFor(projects) {
  const key = cacheVersion()
  if (optionsMemo.key === key && optionsMemo.value) return optionsMemo.value
  const value = extractAvailableOptions(projects)
  optionsMemo = { key, value }
  return value
}

function buildRows(tabId, projects, t) {
  const opts = optionsFor(projects)
  switch (tabId) {
    case "vessels": {
      const imo = imoByVessel()
      const voyages = new Map()
      for (const p of projects) {
        const v = p.vesselPlan?.vesselName?.trim()
        if (v) voyages.set(v, (voyages.get(v) ?? 0) + 1)
      }
      return opts.vessels.map((name) => {
        const code = imo.get(name.toLocaleUpperCase("tr")) ?? null
        return {
          id: `vessel-${name}`,
          icon: CargoShipIcon,
          title: name,
          meta: t("ref.count.voyages", { n: voyages.get(name) ?? 0 }),
          search: searchKey(name, code),
          token: code
            ? `${t("ref.token.vessel")} ${name} (IMO ${code})`
            : `${t("ref.token.vessel")} ${name}`,
        }
      })
    }
    case "projects": {
      const byNo = new Map(projects.map((p) => [p.projectNo, p]))
      return opts.projects.map((o) => {
        const p = byNo.get(o.value)
        const vessel = p?.vesselPlan?.vesselName?.trim()
        const name = p?.projectName?.trim() ?? ""
        return {
          id: `project-${o.value}`,
          icon: ClipboardIcon,
          title: o.label,
          subtitle: vessel ? `${t("ref.sub.vessel")}: ${vessel}` : "",
          search: searchKey(...o.keywords),
          token:
            name && name.length <= 40
              ? `${t("ref.token.project")} ${o.value} — ${name}`
              : `${t("ref.token.project")} ${o.value}`,
        }
      })
    }
    case "segments": {
      const count = new Map()
      for (const p of projects) if (p.segment) count.set(p.segment, (count.get(p.segment) ?? 0) + 1)
      return opts.segments.map((s) => ({
        id: `segment-${s}`,
        icon: ChartLineData01Icon,
        title: s,
        meta: t("ref.count.projects", { n: count.get(s) ?? 0 }),
        search: searchKey(s),
        token: `${t("ref.token.segment")} ${s}`,
      }))
    }
    case "ports": {
      const load = opts.loadingPorts.map((n) => ({ n, key: "loading" }))
      const disc = opts.dischargePorts.map((n) => ({ n, key: "discharge" }))
      return [...load, ...disc].map(({ n, key }) => ({
        id: `port-${key}-${n}`,
        icon: CompassIcon,
        title: n,
        badge: t(key === "loading" ? "ref.badge.loading" : "ref.badge.discharge"),
        search: searchKey(n),
        token: `${t(key === "loading" ? "ref.token.loadingPort" : "ref.token.dischargePort")} ${n}`,
      }))
    }
    case "parties": {
      const sup = opts.suppliers.map((n) => ({ n, key: "supplier" }))
      const buy = opts.buyers.map((n) => ({ n, key: "buyer" }))
      return [...sup, ...buy].map(({ n, key }) => ({
        id: `party-${key}-${n}`,
        icon: UserGroupIcon,
        title: n,
        badge: t(key === "supplier" ? "ref.badge.supplier" : "ref.badge.buyer"),
        search: searchKey(n),
        token: `${t(key === "supplier" ? "ref.token.supplier" : "ref.token.buyer")} ${n}`,
      }))
    }
    default:
      return []
  }
}

function accountRows(t) {
  const accounts = EXPENSE_ACCOUNTS.filter((a) => isDefaultCategory(a.category)).map((a) => ({
    id: `acc-${a.account}`,
    icon: Coins02Icon,
    title: `${a.account} — ${a.name}`,
    badge: categoryLabel(a.category),
    search: searchKey(a.account, a.name, a.category, categoryLabel(a.category)),
    token: `${t("ref.token.account")} ${a.account} — ${a.name}`,
  }))
  const categories = EXPENSE_CATEGORIES.map((c) => ({
    id: `cat-${c}`,
    icon: Coins02Icon,
    title: categoryLabel(c),
    badge: t("ref.badge.category"),
    search: searchKey(c, categoryLabel(c)),
    token: `${t("ref.token.category")} ${c}`,
  }))
  const companies = REPORT_COMPANIES.map((c) => ({
    id: `co-${c}`,
    icon: Coins02Icon,
    title: c.toLocaleUpperCase("tr"),
    badge: t("ref.badge.company"),
    search: searchKey(c),
    token: `${t("ref.token.company")} ${c.toLocaleUpperCase("tr")}`,
  }))
  return [...categories, ...companies, ...accounts]
}

export const TraderTab = forwardRef(function TraderTab({ tabId, query, onPick, compact, index, onIndexChange }, ref) {
  const { t } = useLocale()
  const bump = useSyncExternalStore(subscribeCache, cacheVersion, cacheVersion)
  const { projects, isEmpty, fetchedAt } = useMemo(
    () => freightReferenceData(),
    [bump],
  )

  const rows = useMemo(
    () => (tabId === "accounts" ? accountRows(t) : buildRows(tabId, projects, t)),
    [tabId, projects, t],
  )
  const hits = useMemo(() => filterRows(rows, query), [rows, query])

  const needsShip = tabId === "vessels" || tabId === "ports" || tabId === "parties"
  const shipMissing = needsShip && !fetchedAt.ship
  const source = needsShip ? fetchedAt.ship : fetchedAt.projects
  const stamp = source ? new Date(source) : null

  if (tabId !== "accounts" && (isEmpty || shipMissing)) {
    return (
      <div className="px-4 py-6 text-center">
        <p className="text-[0.75rem] leading-snug text-muted-foreground">
          {isEmpty ? t("ref.freightEmpty") : t("ref.shipMissing")}
        </p>
        {
}
        <Link
          to="/data"
          onMouseDown={(e) => e.preventDefault()}
          className="mt-2 inline-block text-[0.71875rem] font-medium text-brand-ink underline underline-offset-2"
        >
          {t("ref.freightEmptyLink")}
        </Link>
      </div>
    )
  }

  return (
    <ReferenceList
      ref={ref}
      status="ready"
      rows={hits.rows}
      total={hits.total}
      query={query}
      onPick={onPick}
      emptyKey="ref.empty.freight"
      listId="ref-list"
      compact={compact}
      index={index}
      onIndexChange={onIndexChange}
      footer={
        tabId === "accounts" ? null : (
          <p className="border-t border-border/60 px-3 py-1.5 text-[0.65625rem] text-muted-foreground">
            {stamp
              ? t("ref.mirrorStamp", {
                  date: `${String(stamp.getDate()).padStart(2, "0")}.${String(stamp.getMonth() + 1).padStart(2, "0")}.${stamp.getFullYear()}`,
                })
              : ""}
          </p>
        )
      }
    />
  )
})

export default TraderTab
