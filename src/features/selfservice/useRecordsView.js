import { useMemo } from "react"
import {
  applyFilters,
  facetOptions,
  monthOptions,
  statusOptions,
} from "@/features/selfservice/lib/selfServiceFilters"
import { groupByMonth, inYear } from "@/lib/selfServiceModel"
import { validFilters } from "@/features/selfservice/lib/selfServiceParams"
import { summarize } from "@/lib/selfServiceReport"
import { isPanelTab, PANEL_TABS, tabOf } from "./kinds"

export function useRecordsView({ data, sel, query }) {
  const { tab, year, status, facet, month } = sel
  const panel = isPanelTab(tab)
  const all = panel ? null : (data?.[tabOf(tab).data] ?? null)
  const periodRecords = useMemo(() => (all ? inYear(all, year) : []), [all, year])
  const filters = useMemo(
    () => validFilters({ status, facet, month }, periodRecords, year),
    [status, facet, month, periodRecords, year],
  )
  const shown = useMemo(
    () => applyFilters(periodRecords, { ...filters, query }),
    [periodRecords, filters, query],
  )
  const groups = useMemo(() => groupByMonth(shown), [shown])
  const narrowed = useMemo(
    () => applyFilters(periodRecords, { ...filters, status: null, query }),
    [periodRecords, filters, query],
  )
  const options = useMemo(() => {
    const counts = new Map(statusOptions(narrowed).map((o) => [o.id, o.count]))
    return {
      statusOptions: statusOptions(periodRecords).map((o) => ({
        ...o,
        count: counts.get(o.id) ?? 0,
      })),
      statusTotal: narrowed.length,
      facetOptions: facetOptions(periodRecords),
      monthOptions: monthOptions(periodRecords),
    }
  }, [periodRecords, narrowed])
  const summary = useMemo(() => (data ? summarize(data, year) : null), [data, year])
  const section = panel ? PANEL_TABS.find((p) => p.id === tab).data : tabOf(tab).data
  const truncated = useMemo(() => {
    if (!data?.truncated?.includes(section)) return false
    const years = (all ?? []).map((r) => r.date?.getFullYear()).filter((y) => y != null)
    return year == null || !years.length || year <= Math.min(...years)
  }, [data, section, all, year])
  return {
    failed: Boolean(data?.failed?.includes(section)),
    deniedDetail: data?.denied?.[section] ?? null,
    failDetail: data?.denied?.[section] ?? data?.errors?.[section] ?? null,
    statusUnknown: tab === "expense" && Boolean(data?.failed?.includes("expenseStatus")),
    truncated,
    periodRecords,
    filters,
    shown,
    groups,
    ...options,
    summary,
  }
}
