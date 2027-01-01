import { useMemo } from "react"
import { SheetSelect } from "@/components/common/SheetSelect"
import { MorphSelect } from "@/components/ui/morph-select"
import { useIsMobile } from "@/hooks/use-mobile"
import { useLocale } from "@/hooks/useLocale"
import { usePrefetchUnits } from "./useUnitFields"
import { useSelfServiceV2 } from "./useSelfServiceV2"

const OWN = "own\u0001"

export function UnitSelect({ id, labelId, label, name, value, onSet, className }) {
  const { t } = useLocale()
  const mobile = useIsMobile()
  const v2 = useSelfServiceV2()
  const units = v2?.units ?? null
  usePrefetchUnits(true)

  const items = useMemo(() => {
    const center = name === "costCenter"
    const code = center ? units?.own?.center : ""
    const own = {
      value: OWN,
      label: t(center ? "selfService.v2.unit.ownCenter" : "selfService.v2.unit.ownDept"),
      meta: code || undefined,
    }
    const list = (center ? units?.centers : units?.departments) ?? []
    const rows = list.map((u) => ({
      value: u.value,
      label: u.text || u.value,
      meta: u.text ? u.value : undefined,
    }))
    if (value && !list.some((u) => u.value === value)) rows.unshift({ value, label: value })
    return [own, ...rows]
  }, [t, name, units, value])

  const notice = useMemo(() => {
    if (!units) return { kind: "loading", text: t("selfService.v2.unit.loading") }
    return units.failed ? { kind: "failed", text: t("selfService.v2.unit.failed") } : null
  }, [t, units])

  const strings = useMemo(
    () => ({
      clear: t("selfService.form.searchClear"),
      close: t("selfService.form.listClose"),
      empty: (q) => t("selfService.form.noMatch", { q }),
      count: (n) => t("selfService.form.matchCount", { n }),
    }),
    [t],
  )
  const common = {
    id,
    label,
    labelledBy: labelId,
    items,
    value: value || OWN,
    onValueChange: (v) => onSet(name, v === OWN ? "" : v),
    onReselect: (v) => v !== OWN && onSet(name, ""),
    placeholder: t("selfService.form.choose"),
    searchable: !units || items.length > 8,
    notice,
    searchPlaceholder: t("myspace.template.search"),
    strings,
    className,
  }
  if (mobile) return <SheetSelect {...common} />
  return <MorphSelect {...common} panelWidth={360} maxListHeight={320} />
}
